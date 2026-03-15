"""
PrithviNet – Main FastAPI Application
Serves all AI/ML endpoints + static frontend
"""
import json
import os
import pathlib
import re
import sys
from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import asyncio
from datetime import datetime

# Add backend dir to sys.path
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))

from config import WAQI_STATIONS, aqi_to_cigarettes, aqi_category
from data_fetcher import (fetch_all_stations, fetch_core_stations, fetch_weather, fetch_noise_data,
                          fetch_jaundice_data, fetch_cg_water_stations,
                          fetch_all_waqi_for_map, fetch_industry_emissions)
from ai_anomaly import detect_anomaly, run_batch_anomaly
from ai_forecast import run_forecast, batch_forecast
from ai_kriging import get_compact_heatmap_data
from ai_copilot import parse_and_run
from ml_predictor import (predict_aqi_risk, predict_water_quality,
                           noise_trend_analysis, district_health_risk,
                           seasonal_trends, pollutant_correlation)
from ai_copilot_utils import (load_industries, load_air_stations, load_water_stations, 
                               load_noise_stations, get_current_metric, get_top_polluters)
from geospatial_fusion import build_unified_geospatial, aggregate_by_zoom
from middleware.scope_guard import get_scope_context, apply_district_scope

app = FastAPI(
    title="PrithviNet API",
    description="AI-powered Environmental Monitoring for Chhattisgarh",
    version="1.0.0",
    docs_url="/docs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Load Static Data ────────────────────────────────────────────────────────
DATA_DIR = pathlib.Path(__file__).parent.parent / "data"

def _load_json(filename: str):
    fp = DATA_DIR / filename
    if fp.exists():
        return json.loads(fp.read_text(encoding="utf-8"))
    return []

INDUSTRIES       = _load_json("cg_industries.json")
RIVERS           = _load_json("cg_polluted_rivers.json")
AIR_STATIONS     = _load_json("cg_air_stations.json")
LIMITS           = _load_json("cg_pollution_limits.json")
NOISE_STATIONS   = _load_json("cg_noise_stations_expanded.json") if (DATA_DIR / "cg_noise_stations_expanded.json").exists() else _load_json("cg_noise_stations.json")
WATER_STATIONS   = _load_json("cg_water_stations.json")
JAUNDICE_LOCS    = _load_json("cg_jaundice_locations.json")
BOUNDARIES       = _load_json("cg_boundaries.geojson")

_ALERT_DELIVERIES: List[Dict[str, Any]] = [
    {
        "id": "DLV-001",
        "alert_id": "ALT-001",
        "recipient": "+91 9876543210",
        "phone": "+91 9876543210",
        "channel": "sms",
        "status": "delivered",
        "message_body": "PrithviNet alert for Korba Thermal Zone. AQI has crossed the critical threshold.",
        "sent_at": datetime.utcnow().isoformat(),
    }
]
_SMS_SUBSCRIPTIONS: List[Dict[str, Any]] = []
_CPCB_STATUS_OVERRIDES: Dict[str, Dict[str, Any]] = {}


def _load_env_file(path: pathlib.Path) -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        raw = line.strip()
        if not raw or raw.startswith("#") or "=" not in raw:
            continue
        k, v = raw.split("=", 1)
        key = k.strip()
        value = v.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


# Load environment values from common local files for easier local setup.
PROJECT_ROOT = pathlib.Path(__file__).parent.parent
_load_env_file(PROJECT_ROOT / ".env")
_load_env_file(pathlib.Path(__file__).parent / ".env")


def _normalize_phone(phone_raw: str) -> Optional[str]:
    """Normalize phone numbers to E.164.

    - Indian local 10-digit numbers become +91XXXXXXXXXX
    - E.164-like numbers (+<country><number>) are accepted if 8-15 digits
    """
    raw = str(phone_raw or "").strip()
    if raw.startswith("+"):
        digits = re.sub(r"\D", "", raw)
        if 8 <= len(digits) <= 15:
            return f"+{digits}"
        return None

    digits = re.sub(r"\D", "", str(phone_raw or ""))
    if digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    if len(digits) != 10 or digits[0] not in {"6", "7", "8", "9"}:
        return None
    return f"+91{digits}"


def _is_twilio_sms_configured() -> bool:
    return bool(
        os.environ.get("TWILIO_ACCOUNT_SID")
        and os.environ.get("TWILIO_AUTH_TOKEN")
        and (os.environ.get("TWILIO_SMS_FROM") or os.environ.get("TWILIO_MESSAGING_SERVICE_SID"))
    )


def _slug(text: str) -> str:
    return ''.join(ch.lower() if ch.isalnum() else '-' for ch in str(text)).strip('-')


def _resolve_zone_context(zone_id: Optional[str] = None) -> Dict[str, Any]:
    normalized = (zone_id or '').strip().lower()
    district = None
    if 'bhilai' in normalized or 'durg' in normalized:
        district = 'Durg'
    elif 'raipur' in normalized:
        district = 'Raipur'
    elif 'korba' in normalized:
        district = 'Korba'
    elif 'raigarh' in normalized:
        district = 'Raigarh'

    air_candidates = fetch_core_stations()
    if district:
        district_air = [s for s in air_candidates if str(s.get('district', '')).lower() == district.lower()]
        if district_air:
            air_candidates = district_air
    air_station = air_candidates[0] if air_candidates else {"station_id": zone_id or "cg-zone", "name": zone_id or "Unknown", "district": district or "Chhattisgarh", "aqi": 0, "pm25": 0}

    water_candidates = WATER_STATIONS
    if district:
        district_water = [w for w in WATER_STATIONS if str(w.get('district', '')).lower() == district.lower()]
        if district_water:
            water_candidates = district_water
    water_station = water_candidates[0] if water_candidates else {"station_name": "Water Station", "district": district or "Chhattisgarh", "ph": 7.0, "bod": 3.0, "do": 5.0, "tss": 100}

    noise_candidates = NOISE_STATIONS
    if district:
        district_noise = [n for n in NOISE_STATIONS if str(n.get('district', '')).lower() == district.lower()]
        if district_noise:
            noise_candidates = district_noise
    noise_station = noise_candidates[0] if noise_candidates else {"location": "Noise Station", "district": district or "Chhattisgarh", "avg_noise_db": 65, "exceedance_limit": 70, "status": "Compliant"}

    industry_candidates = INDUSTRIES
    if district:
        district_inds = [i for i in INDUSTRIES if str(i.get('district', '')).lower() == district.lower()]
        if district_inds:
            industry_candidates = district_inds
    industry = industry_candidates[0] if industry_candidates else {"name": "CG Industry", "district": district or "Chhattisgarh", "green_score": 70, "violations": 0, "type": "Mixed"}

    return {
        "district": district or air_station.get('district') or water_station.get('district') or noise_station.get('district') or 'Chhattisgarh',
        "air": air_station,
        "water": water_station,
        "noise": noise_station,
        "industry": industry,
    }


def _build_zone_rows() -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    districts = sorted({s.get('district') for s in fetch_core_stations() if s.get('district')})
    for district in districts:
        air = next((s for s in fetch_core_stations() if s.get('district') == district), None)
        water = next((w for w in WATER_STATIONS if w.get('district') == district), None)
        noise = next((n for n in NOISE_STATIONS if n.get('district') == district), None)
        if not air:
            continue
        rows.append({
            "zone_id": _slug(f"{district}-zone"),
            "station_id": air.get("station_id"),
            "station_name": air.get("name"),
            "aqi": float(air.get("aqi", 0)),
            "pm25": air.get("pm25", 0),
            "water_ph": water.get("ph", 7.0) if water else 7.0,
            "noise_db": noise.get("avg_noise_db", 65) if noise else 65,
            "status": "non_compliant" if (air.get("aqi", 0) >= 200 or (noise and noise.get("avg_noise_db", 0) > noise.get("exceedance_limit", 70))) else "compliant",
            "district": district,
            "updated_at": datetime.utcnow().isoformat(),
        })
    return rows


def _pm25_history(zone_id: str, hours: int) -> List[Dict[str, Any]]:
    context = _resolve_zone_context(zone_id)
    base_pm25 = float(context["air"].get("pm25", 45))
    base_aqi = float(context["air"].get("aqi", 110))
    rows: List[Dict[str, Any]] = []
    for idx in range(hours):
        ts = datetime.utcnow() - _dt.timedelta(hours=hours - idx)
        wave = ((idx % 6) - 2) * 1.8
        rows.append({
            "time": ts.isoformat(),
            "pm25": round(max(8.0, base_pm25 + wave), 1),
            "value": round(max(8.0, base_pm25 + wave), 1),
            "aqi": round(max(20.0, base_aqi + wave * 2.1), 1),
        })
    return rows


def _resolve_station_ref(ref: Optional[str]) -> Optional[Dict[str, Any]]:
    if not ref:
        return None
    stations = fetch_core_stations()
    needle = str(ref).strip().lower()
    slug_needle = _slug(needle)

    for s in stations:
        sid = str(s.get("station_id", "")).strip().lower()
        name = str(s.get("name", "")).strip().lower()
        district = str(s.get("district", "")).strip().lower()
        if needle in {sid, name, district}:
            return s
        if slug_needle in {_slug(sid), _slug(name), _slug(district)}:
            return s
    return None


async def _dispatch_sms(phone: str, message: str) -> Dict[str, Any]:
    record = {
        "id": f"SMS-{len(_ALERT_DELIVERIES) + 1:03d}",
        "recipient": phone,
        "phone": phone,
        "channel": "sms",
        "status": "queued",
        "message_body": message,
        "sent_at": datetime.utcnow().isoformat(),
    }
    try:
        if _is_twilio_sms_configured():
            from integrations.twilio_client import TwilioClient

            client = TwilioClient()
            sid = await client.send_sms(phone, message)
            record["status"] = "delivered"
            record["twilio_sid"] = sid
        else:
            record["status"] = "failed"
            record["error"] = "SMS gateway not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_SMS_FROM or TWILIO_MESSAGING_SERVICE_SID."
    except Exception as exc:
        record["status"] = "failed"
        record["error"] = str(exc)
    _ALERT_DELIVERIES.insert(0, record)
    return record

# ─── Serve Frontend (React build first, legacy static fallback) ─────────────
PROJECT_ROOT = pathlib.Path(__file__).parent.parent
REACT_DIST_DIR = PROJECT_ROOT / "frontend-react" / "dist"
LEGACY_FRONTEND_DIR = PROJECT_ROOT / "frontend"

if REACT_DIST_DIR.exists():
    if (REACT_DIST_DIR / "assets").exists():
        app.mount("/assets", StaticFiles(directory=str(REACT_DIST_DIR / "assets")), name="assets")
    # Keep legacy static endpoint for older frontend references
    if LEGACY_FRONTEND_DIR.exists():
        app.mount("/static", StaticFiles(directory=str(LEGACY_FRONTEND_DIR)), name="static")
    FRONTEND_INDEX = REACT_DIST_DIR / "index.html"
elif LEGACY_FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(LEGACY_FRONTEND_DIR)), name="static")
    FRONTEND_INDEX = LEGACY_FRONTEND_DIR / "index.html"
else:
    FRONTEND_INDEX = None


@app.get("/", include_in_schema=False)
async def root():
    if FRONTEND_INDEX and FRONTEND_INDEX.exists():
        return FileResponse(str(FRONTEND_INDEX))
    return {"message": "PrithviNet API running. Open /docs for API reference."}

# ─── Health ──────────────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat(),
        "service": "PrithviNet",
        "region": "Chhattisgarh",
    }

# ─── Live AQI ────────────────────────────────────────────────────────────────
import datetime as _dt

@app.get("/api/aqi")
async def get_aqi(station_id: Optional[str] = None):
    all_data = fetch_core_stations()
    if station_id:
        resolved = _resolve_station_ref(station_id)
        if resolved:
            return resolved
        return {}
    return {
        "stations": all_data,
        "count": len(all_data),
        "last_refreshed": _dt.datetime.now().isoformat(),
    }

@app.get("/api/aqi/all")
async def get_aqi_all_cg():
    """
    Returns ALL WAQI stations discovered in Chhattisgarh geographic bounds.
    This calls the WAQI /map/bounds API for real-time discovery.
    """
    bounds = fetch_all_waqi_for_map()
    # Keep the live-map layer populated even if WAQI geo-bounds is empty/unavailable.
    if not bounds:
        bounds = fetch_all_stations()
    return {
        "stations": bounds,
        "count": len(bounds),
        "source": "waqi_geo_bounds" if bounds and any(s.get("source") == "live_waqi_bounds" for s in bounds) else "fallback_simulated",
        "bounds": "17.78,80.25,24.10,84.40",
        "last_refreshed": _dt.datetime.now().isoformat(),
    }

# ─── Weather ─────────────────────────────────────────────────────────────────
@app.get("/api/weather")
async def get_weather(lat: float = 21.2514, lon: float = 81.6296):
    return fetch_weather(lat, lon)

# ─── Noise ───────────────────────────────────────────────────────────────────
@app.get("/api/noise")
async def get_noise():
    return {"locations": fetch_noise_data()}

# ─── Forecast ────────────────────────────────────────────────────────────────
@app.get("/api/forecast")
async def get_forecast(station_id: str = "raipur", horizon: int = 72):
    resolved = _resolve_station_ref(station_id)
    resolved_station_id = resolved.get("station_id") if resolved else station_id
    return run_forecast(resolved_station_id, min(horizon, 72))

@app.get("/api/forecast/all")
async def get_forecast_all():
    ids = [s["id"] for s in WAQI_STATIONS]
    return {"forecasts": batch_forecast(ids)}

# ─── Anomaly Detection ───────────────────────────────────────────────────────
@app.get("/api/anomaly")
async def get_anomaly(station_id: str = "korba"):
    stations = fetch_core_stations()
    st = next((s for s in stations if s["station_id"] == station_id), None)
    aqi_val = st["aqi"] if st else 120
    weather = fetch_weather(21.2514, 81.6296)
    return detect_anomaly(station_id, aqi_val,
                          weather.get("wind_dir_deg", 180),
                          weather.get("wind_speed_ms", 3))

@app.get("/api/anomaly/all")
async def get_anomaly_all():
    stations = fetch_core_stations()
    weather  = fetch_weather(21.2514, 81.6296)
    payload  = [{"station_id": s["station_id"], "aqi": s["aqi"],
                 "wind_dir": weather["wind_dir_deg"],
                 "wind_speed": weather["wind_speed_ms"]} for s in stations]
    results = run_batch_anomaly(payload)
    flagged = [r for r in results if r["is_anomaly"]]
    return {"anomalies": results, "flagged_count": len(flagged)}

# ─── Heatmap (Kriging) ───────────────────────────────────────────────────────
@app.get("/api/heatmap")
async def get_heatmap():
    stations = fetch_core_stations()
    pts = [{"lat": s["lat"], "lon": s["lon"], "aqi": s["aqi"]} for s in stations]
    return {"heatmap_points": get_compact_heatmap_data(pts)}

@app.get("/api/heatmap/district-precision")
async def get_heatmap_district_precision():
    """District-level precise heatmap aggregation."""
    stations = fetch_core_stations()
    districts = {}
    for s in stations:
        d = s.get("district", "Unknown")
        if d not in districts:
            districts[d] = []
        districts[d].append(s.get("aqi", 0))
    
    result = []
    for district, aqi_values in districts.items():
        avg_aqi = sum(aqi_values) / len(aqi_values)
        count = len(aqi_values)
        result.append({
            "district": district,
            "avg_aqi": round(avg_aqi, 1),
            "count": count,
            "category": "Good" if avg_aqi <= 50 else "Satisfactory" if avg_aqi <= 100 else "Moderate" if avg_aqi <= 200 else "Poor" if avg_aqi <= 300 else "Very Poor" if avg_aqi <= 400 else "Severe"
        })
    return {"district_precision_heatmap": sorted(result, key=lambda x: x["avg_aqi"], reverse=True)}


@app.get("/api/geospatial/unified")
async def geospatial_unified():
    """Unified geospatial payload with normalized records for all layers."""
    return build_unified_geospatial()


@app.get("/api/geospatial/aggregate")
async def geospatial_aggregate(zoom: int = 7):
    """Zoom-aware aggregation: state(1-5), district(6-10), local(11-18)."""
    unified = build_unified_geospatial()
    z = max(1, min(18, int(zoom)))
    return aggregate_by_zoom(unified, z)

# ─── AI Copilot ──────────────────────────────────────────────────────────────
class CopilotQuery(BaseModel):
    query: str
    current_metric: Optional[float] = None
    current_aqi: Optional[float] = None  # Backward compatibility
    pollution_type: Optional[str] = "aqi"  # "aqi", "water", "noise"
    lat: Optional[float] = None  # Location validation
    lon: Optional[float] = None  # Location validation

@app.post("/api/copilot")
async def copilot(body: CopilotQuery):
    """
    Multi-pollutant what-if scenario simulator with Gemini AI integration.
    
    Query examples:
    - "What if NTPC reduces emissions by 50%?"
    - "Shutdown BALCO Smelter - what happens?"
    - "Top 5 industries shutdown - impact on water quality"
    
    Returns:
    - Simulation results with card-based data
    - Free-flow narrative from Gemini AI
    - Climate description based on WAQI data
    - Location validation for Chhattisgarh boundary
    """
    pollution_type = body.pollution_type.lower() if body.pollution_type else "aqi"
    
    # Get appropriate stations and current metric based on pollution type
    if pollution_type == "water":
        stations = load_water_stations(str(DATA_DIR))
        current_metric = body.current_metric or get_current_metric(stations, "wqi")
    elif pollution_type == "noise":
        stations = load_noise_stations(str(DATA_DIR))
        current_metric = body.current_metric or get_current_metric(stations, "db")
    else:  # Default to AQI
        stations = load_air_stations(str(DATA_DIR))
        current_metric = body.current_metric or body.current_aqi or get_current_metric(stations, "aqi")
    
    # Run simulation with location validation
    result = parse_and_run(
        body.query, 
        INDUSTRIES, 
        current_metric,
        pollution_type,
        lat=body.lat,
        lon=body.lon
    )
    
    # Check if location validation failed
    if result.get("is_error"):
        # Return location error
        return {
            "error": result.get("error"),
            "message": result.get("message"),
            "status": result.get("status"),
            "is_error": True
        }
    
    # Add a small delay to simulate data fetching (ensures thinking animation shows)
    await asyncio.sleep(1.0)
    
    # Backward-compatible aliases for frontend cards using AQI-style keys.
    if "current_metric" in result and "current_aqi" not in result:
        result["current_aqi"] = result.get("current_metric")
    if "projected_metric" in result and "projected_aqi" not in result:
        result["projected_aqi"] = result.get("projected_metric")
    if "delta_metric" in result and "delta_aqi" not in result:
        result["delta_aqi"] = result.get("delta_metric")
    
    # Add metadata
    result["stations_count"] = len(stations)
    result["industries_count"] = len(INDUSTRIES)
    
    return result
    result["industries_count"] = len(INDUSTRIES)
    
    return result

# ─── Multi-Pollutant Analysis Endpoints ──────────────────────────────────────

@app.get("/api/copilot/metrics")
async def get_pollution_metrics():
    """Get current pollution metrics across all pollution types."""
    air_stations = load_air_stations(str(DATA_DIR))
    water_stations = load_water_stations(str(DATA_DIR))
    noise_stations = load_noise_stations(str(DATA_DIR))
    
    return {
        "air_quality": {
            "aqi": get_current_metric(air_stations, "aqi"),
            "stations": len(air_stations),
            "category": "Good" if get_current_metric(air_stations, "aqi") < 100 else "Poor"
        },
        "water_quality": {
            "wqi": get_current_metric(water_stations, "wqi"),
            "stations": len(water_stations),
            "category": "Good" if get_current_metric(water_stations, "wqi") < 50 else "Poor"
        },
        "noise_levels": {
            "db": get_current_metric(noise_stations, "db"),
            "stations": len(noise_stations),
            "category": "Acceptable" if get_current_metric(noise_stations, "db") < 60 else "Unacceptable"
        }
    }

@app.get("/api/copilot/top-polluters")
async def get_top_polluters_endpoint(n: Optional[int] = 5, metric: Optional[str] = "emissions"):
    """Get top N polluting industries by specified metric."""
    polluters = get_top_polluters(INDUSTRIES, n, metric)
    return {
        "top_polluters": polluters,
        "count": len(polluters),
        "total_industries": len(INDUSTRIES),
        "metric": metric
    }

@app.get("/api/copilot/scenarios")
async def get_predefined_scenarios():
    """Get predefined what-if scenarios for user guidance."""
    return {
        "air_quality": [
            {"title": "Reduce Top 5 Industries by 30%", "query": "What if top 5 industries reduce emissions by 30%?", "pollution_type": "aqi"},
            {"title": "Shutdown Thermal Plants", "query": "Impact of shutting down all thermal power stations?", "pollution_type": "aqi"},
            {"title": "50% Emission Cut", "query": "If all industries cut emissions by 50%?", "pollution_type": "aqi"},
        ],
        "water_quality": [
            {"title": "Control Industrial Discharge", "query": "Reduce chemical industry water discharge by 40%?", "pollution_type": "water"},
            {"title": "Treat Steel Waste", "query": "What if steel plants treat 80% of wastewater?", "pollution_type": "water"},
            {"title": "Mining Impact", "query": "Reduce mining TDS discharge by 50%?", "pollution_type": "water"},
        ],
        "noise": [
            {"title": "Industrial Soundproofing", "query": "Reduce mining noise by 30%?", "pollution_type": "noise"},
            {"title": "Operational Limits", "query": "Limit thermal plant operations evening hours?", "pollution_type": "noise"},
            {"title": "Top Noise Sources", "query": "Shutdown top 5 noise polluters?", "pollution_type": "noise"},
        ]
    }


# ─── Drishti EDSS (causal simulation) ───────────────────────────────────────
class DrishtiSimulateRequest(BaseModel):
    query: str
    wind_speed_kmh: float = 12.0
    wind_direction_deg: float = 270.0
    temperature_c: float = 28.0
    humidity_pct: float = 65.0
    lat: Optional[float] = None  # Location validation
    lon: Optional[float] = None  # Location validation


def _drishti_get_industry(industry_id: str) -> Optional[Dict]:
    alias_map = {
        "demo_bhilai_steel": "bhilai",
        "demo_korba_power": "korba",
        "demo_raipur_cement": "raipur",
    }
    alias = alias_map.get(industry_id)

    for ind in INDUSTRIES:
        ind_id = str(ind.get("id", "")).lower()
        ind_name = str(ind.get("name", "")).lower()
        if ind.get("id") == industry_id or (alias and (alias in ind_id or alias in ind_name)):
            return {
                "id": ind.get("id"),
                "name": ind.get("name"),
                "emission_rate_pm25": float(ind.get("current_pm25", ind.get("baseline_pm25", 300))),
                "distance_to_station_km": float(ind.get("distance_km", 5.0)),
                "nearest_station_id": ind.get("nearest_station_id", "raipur"),
            }
    return None


def _drishti_get_current_aqi(station_id: str) -> float:
    stations = fetch_core_stations()
    st = next((s for s in stations if s.get("station_id") == station_id or s.get("id") == station_id), None)
    if st:
        return float(st.get("aqi", 120.0))
    return 120.0


@app.post("/api/drishti/simulate")
async def drishti_simulate(req: DrishtiSimulateRequest):
    # Import locally so existing app still starts even before drishti artifacts are created
    from drishti.nl_parser import parse_query
    from drishti.model import predict_intervention
    
    # First validate location using the same logic as copilot
    location_check = parse_and_run(
        req.query, 
        INDUSTRIES, 
        current_metric=120.0,
        pollution_type="aqi",
        lat=req.lat,
        lon=req.lon
    )
    
    # If location validation failed, return error
    if location_check.get("is_error"):
        return {
            "error": location_check.get("error"),
            "message": location_check.get("message"),
            "status": location_check.get("status"),
            "is_error": True
        }

    intent = parse_query(req.query)

    if intent.get("industry_id"):
        industry = _drishti_get_industry(intent["industry_id"])
        if not industry:
            raise HTTPException(status_code=404, detail="Industry not found")
        baseline_emission = industry["emission_rate_pm25"]
        distance_km = industry["distance_to_station_km"]
        station_id = industry["nearest_station_id"]
    else:
        baseline_emission = 400.0
        distance_km = 5.0
        station_id = "raipur"

    reduction_pct = float(intent.get("emission_reduction_pct", 0))
    reduction_pct = max(0.0, min(100.0, reduction_pct))
    reduced_emission = baseline_emission * (1 - reduction_pct / 100)

    result = predict_intervention(
        {
            "emission_rate_pm25": reduced_emission,
            "wind_speed_kmh": req.wind_speed_kmh,
            "wind_direction_deg": req.wind_direction_deg,
            "temperature_c": req.temperature_c,
            "humidity_pct": req.humidity_pct,
            "distance_km": distance_km,
        }
    )

    baseline_aqi = _drishti_get_current_aqi(station_id)

    return {
        "query": req.query,
        "intent": intent,
        "aqi_delta": round(float(result["aqi_delta"]), 1),
        "lower": round(float(result["lower"]), 1),
        "upper": round(float(result["upper"]), 1),
        "confidence_pct": int(result.get("confidence", 80)),
        "baseline_aqi": baseline_aqi,
        "scenario_aqi": round(baseline_aqi + float(result["aqi_delta"]), 1),
    }

# ─── Industries ──────────────────────────────────────────────────────────────
@app.get("/api/industries")
async def get_industries():
    """Returns all industries with time-varying emissions data."""
    industries = fetch_industry_emissions()
    return {"industries": industries, "count": len(industries)}

@app.get("/api/industries/leaderboard")
async def green_score_leaderboard():
    """Green score leaderboard (from static data)."""
    sorted_inds = sorted(INDUSTRIES, key=lambda x: x.get("green_score", 0), reverse=True)
    return {"leaderboard": sorted_inds}

@app.get("/api/industries/violations")
async def get_violations():
    """Compliance violations (from static data)."""
    violators = [i for i in INDUSTRIES if i.get("status") == "Non-Compliant"]
    violators_sorted = sorted(violators, key=lambda x: x.get("violations", 0), reverse=True)
    return {"violators": violators_sorted, "count": len(violators_sorted)}

# ─── Rivers & Water ──────────────────────────────────────────────────────────
@app.get("/api/rivers")
async def get_rivers():
    return {"rivers": RIVERS, "count": len(RIVERS)}

@app.get("/api/jaundice")
async def get_jaundice():
    """Jaundice outbreak data from jaundice_outbreak_chhattisgarh.json – linked to water pollution."""
    data = fetch_jaundice_data()
    total_cases = sum(d["total_cases"] for d in data)
    total_deaths = sum(d["deaths"] for d in data)
    return {"outbreaks": data, "total_cases": total_cases, "total_deaths": total_deaths}

@app.get("/api/water-stations")
async def get_water_stations():
    """Water monitoring stations filtered for Chhattisgarh from stations_water.csv."""
    stations = fetch_cg_water_stations()
    return {"stations": stations, "count": len(stations)}

# ─── Noise Stations with Precise Coordinates ─────────────────────────────────
@app.get("/api/noise-stations")
async def get_noise_stations():
    """Noise monitoring stations with precise lat/lon coordinates."""
    return {"stations": NOISE_STATIONS, "count": len(NOISE_STATIONS)}

# ─── Water Quality Stations with Precise Coordinates ───────────────────────────
@app.get("/api/water-quality-stations")
async def get_water_quality_stations():
    """Water quality monitoring stations with precise lat/lon coordinates."""
    return {"stations": WATER_STATIONS, "count": len(WATER_STATIONS)}

# ─── Jaundice Outbreak Locations with Precise Coordinates ───────────────────────
@app.get("/api/jaundice-locations")
async def get_jaundice_locations():
    """Jaundice outbreak locations with precise lat/lon coordinates."""
    return {"locations": JAUNDICE_LOCS, "count": len(JAUNDICE_LOCS)}

# ─── State/District Boundaries ─────────────────────────────────────────────────
@app.get("/api/boundaries")
async def get_boundaries():
    """Chhattisgarh state and district boundaries as GeoJSON for precise map rendering."""
    return BOUNDARIES

@app.get("/api/boundaries/district/{district_name}")
async def get_district_boundary(district_name: str):
    """Get specific district boundary by name."""
    if not BOUNDARIES or "features" not in BOUNDARIES:
        return {"error": "Boundaries not loaded"}
    matching = [f for f in BOUNDARIES["features"] if f.get("properties", {}).get("name", "").lower() == district_name.lower()]
    if matching:
        return {"type": "FeatureCollection", "features": matching}
    return {"error": f"District {district_name} not found"}

# ─── Pollution Limits ────────────────────────────────────────────────────────
@app.get("/api/limits")
async def get_limits():
    return LIMITS

# ─── Health Story (Citizen) ──────────────────────────────────────────────────
@app.get("/api/health-story")
async def health_story(lat: float = 21.2514, lon: float = 81.6296):
    stations = fetch_all_stations()
    # Find nearest station
    best = min(stations, key=lambda s: (s["lat"] - lat)**2 + (s["lon"] - lon)**2)
    aqi = best["aqi"]
    cigs = aqi_to_cigarettes(aqi)
    cat, color = aqi_category(aqi)
    forecast = run_forecast(best["station_id"], 24)
    peak_tomorrow = max(forecast["forecast"], key=lambda x: x["forecast_aqi"])

    return {
        "nearest_station": best["name"],
        "current_aqi": aqi,
        "category": cat,
        "color": color,
        "cigarette_equivalent": cigs,
        "story": _gen_story(aqi, cigs, cat),
        "advice": _gen_advice(aqi),
        "tomorrow_peak": peak_tomorrow["forecast_aqi"],
        "tomorrow_category": peak_tomorrow["category"],
        "forecast_24h": forecast["forecast"][:24],
    }


@app.get("/api/citizen/aqi")
async def citizen_aqi(lat: float = 21.2514, lng: Optional[float] = None, lon: Optional[float] = None):
    """Citizen-friendly AQI endpoint (kept for portal compatibility)."""
    resolved_lon = lon if lon is not None else (lng if lng is not None else 81.6296)
    return await health_story(lat=lat, lon=resolved_lon)


@app.get("/api/citizen/air-story")
async def citizen_air_story(lat: float = 21.2514, lon: float = 81.6296):
    story = await health_story(lat=lat, lon=lon)
    return {
        "zone_id": _slug(story.get("nearest_station", "cg-zone")),
        "zone_name": story.get("nearest_station", "Nearest Zone"),
        "aqi": story.get("current_aqi", 0),
        "category": story.get("category", "Unknown"),
        "cigarette_equivalent": story.get("cigarette_equivalent", 0),
        "health_advice": story.get("advice", "Stay informed and reduce exposure where possible."),
        "nearest_water_quality": {"status": "moderate"},
        "nearest_noise": {"status": "elevated"},
    }

def _gen_story(aqi, cigs, cat):
    if cigs < 0.5:
        return f"🌿 Great news! Today's air in your area (AQI {aqi}) is clean. Enjoy the fresh air!"
    if cigs < 2:
        return f"😷 You are breathing air equivalent to smoking {cigs} cigarettes today (AQI {aqi} – {cat}). Reduce outdoor time."
    return f"🚨 Dangerous! Today's pollution is equivalent to {cigs} cigarettes (AQI {aqi} – {cat}). Stay indoors!"

def _gen_advice(aqi):
    if aqi <= 100:  return "Outdoor activities are safe. Ideal for exercise."
    if aqi <= 200:  return "Wear an N95 mask. Avoid morning jog near roads."
    if aqi <= 300:  return "Stay indoors. Close windows. Use air purifier if available."
    return "Health emergency. Vulnerable groups must stay indoors. Seek shelter."


@app.get("/api/readings/latest")
async def readings_latest(per_zone: bool = False, type: Optional[str] = None, zone_id: Optional[str] = None):
    type_key = (type or '').lower()
    if per_zone:
        return {"rows": _build_zone_rows()}

    context = _resolve_zone_context(zone_id)
    if type_key == 'water':
        water = context["water"]
        base_tss = float(water.get("tss", water.get("tds", 200)))
        trend = [{"x": i, "y": round(max(40.0, base_tss + ((i % 5) - 2) * 12), 1)} for i in range(24)]
        return [{
            "zone_id": zone_id or _slug(context["district"]),
            "ph": float(water.get("ph", 7.2)),
            "bod": float(water.get("bod", 3.0)),
            "do": float(water.get("do", water.get("dissolved_oxygen", 5.0))),
            "tds": float(water.get("tss", water.get("tds", 220))),
            "trend": trend,
        }]
    if type_key == 'noise':
        noise = context["noise"]
        level = float(noise.get("avg_noise_db", noise.get("current_db", 68)))
        return [{
            "zone_id": zone_id or _slug(context["district"]),
            "time": datetime.utcnow().isoformat(),
            "laeq": level,
            "value": level,
        } for _ in range(24)]

    air = context["air"]
    return {
        "zone_id": zone_id or air.get("station_id"),
        "aqi": float(air.get("aqi", 0)),
        "pm25": float(air.get("pm25", 0)),
        "updated_at": datetime.utcnow().isoformat(),
        "station_name": air.get("name"),
        "district": context["district"],
    }


@app.get("/api/readings/{zone_id}/history")
async def readings_history(zone_id: str, hours: int = 24):
    capped = max(1, min(72, int(hours)))
    return _pm25_history(zone_id, capped)


@app.post("/api/simulation/festival")
async def festival_simulation(payload: Dict[str, Any]):
    festival_name = str(payload.get("festival_name", "Custom"))
    unit_ids = list(payload.get("unit_ids", []))
    start_date = str(payload.get("start_date", ""))
    end_date = str(payload.get("end_date", ""))
    selected = [i for i in INDUSTRIES if str(i.get("id")) in unit_ids]
    avg_score = sum(float(i.get("green_score", 60)) for i in selected) / max(len(selected), 1) if selected else 60.0
    closure_factor = min(len(unit_ids), 10) / 10.0
    aqi_delta = round(-1 * (18 + closure_factor * 32 + max(0.0, (100 - avg_score) / 8)), 1)
    frames = []
    for day in range(7):
      frames.append([
          {"position": [81.6296, 21.2514], "value": round(abs(aqi_delta) * (0.35 + day * 0.12), 1)},
          {"position": [81.4245, 21.2156], "value": round(abs(aqi_delta) * (0.22 + day * 0.1), 1)},
          {"position": [82.7289, 22.3834], "value": round(abs(aqi_delta) * (0.18 + day * 0.08), 1)},
      ])
    return {
        "festival_name": festival_name,
        "start_date": start_date,
        "end_date": end_date,
        "aqi_delta": aqi_delta,
        "confidence_low": round(aqi_delta - 6, 1),
        "confidence_high": round(aqi_delta + 6, 1),
        "affected_citizens": int(250000 + closure_factor * 1250000),
        "heatmap_frames": frames,
        "zone_improvements": [
            {"zone": "Raipur", "delta": round(aqi_delta * 0.6, 1)},
            {"zone": "Bhilai", "delta": round(aqi_delta * 0.8, 1)},
            {"zone": "Korba", "delta": round(aqi_delta * 0.9, 1)},
        ],
    }


@app.get("/api/health/impact")
async def health_impact(zone_id: str, period: str = "month"):
    context = _resolve_zone_context(zone_id)
    risk_rows = district_health_risk()
    district_row = next((r for r in risk_rows if str(r.get("district", "")).lower() == str(context["district"]).lower()), None)
    risk_score = float(district_row.get("risk_score", 3.2) if district_row else 3.2)
    dominant = district_row.get("dominant_factor", "PM2.5") if district_row else "PM2.5"
    daly = round(max(0.8, risk_score / 12.0), 1)
    history = [
        {"label": f"W{i+1}", "daly": round(max(0.5, daly + ((i % 4) - 1.5) * 0.18), 1)}
        for i in range(8)
    ]
    return {
        "zone_id": zone_id,
        "zone_name": context["district"],
        "period": period,
        "daly_per_1000": daly,
        "life_years_lost": round(daly * 120, 1),
        "dominant_pollutant": dominant,
        "population_estimate": 250000,
        "history": history,
    }


@app.get("/api/industries/green-scores")
async def industries_green_scores():
    rows = []
    for idx, ind in enumerate(fetch_industry_emissions()):
        score = float(ind.get("green_score", 0))
        rows.append({
            "id": str(ind.get("id", idx)),
            "name": ind.get("name"),
            "category": ind.get("type", "Industrial"),
            "score": round(score, 1),
            "trend_3m": round(((idx % 5) - 2) * 1.7, 1),
            "cpcb_status": "compliant" if score >= 80 else "watch" if score >= 60 else "non_compliant",
        })
    return {"rows": rows}


@app.get("/api/alerts/deliveries")
async def alert_deliveries():
    return {"deliveries": _ALERT_DELIVERIES}


class SMSSubscription(BaseModel):
    phone: str
    district: Optional[str] = None
    language: Optional[str] = "en"


class SMSRequest(BaseModel):
    phone: str
    message: str


@app.post("/api/citizen/subscribe-sms")
async def citizen_subscribe_sms(body: SMSSubscription):
    normalized_phone = _normalize_phone(body.phone)
    if not normalized_phone:
        raise HTTPException(status_code=400, detail="Enter a valid mobile number (E.164 like +919876543210, or Indian 10-digit format).")

    payload = {
        "phone": normalized_phone,
        "district": body.district or "Chhattisgarh",
        "language": body.language or "en",
        "subscribed_at": datetime.utcnow().isoformat(),
    }
    _SMS_SUBSCRIPTIONS.insert(0, payload)
    delivery = await _dispatch_sms(payload["phone"], f"PrithviNet SMS alerts enabled for {payload['district']}. You will receive public air quality updates.")
    if delivery.get("status") != "delivered":
        raise HTTPException(
            status_code=502,
            detail=f"Subscription saved but SMS delivery failed: {delivery.get('error', 'Unknown gateway error')}",
        )
    return {"status": "subscribed", "subscription": payload, "delivery": delivery}


@app.post("/api/sms/send-test")
async def send_sms_test(body: SMSRequest):
    normalized_phone = _normalize_phone(body.phone)
    if not normalized_phone:
        raise HTTPException(status_code=400, detail="Enter a valid mobile number (E.164 like +919876543210, or Indian 10-digit format).")
    delivery = await _dispatch_sms(normalized_phone, body.message)
    return {"status": delivery.get("status"), "delivery": delivery}


@app.get("/api/reports")
async def reports(verified: Optional[bool] = None):
    rows = []
    for idx, industry in enumerate(fetch_industry_emissions()[:8]):
        report_id = f"RPT-{idx + 1:03d}"
        override = _CPCB_STATUS_OVERRIDES.get(report_id, {})
        rows.append({
            "id": report_id,
            "period_start": "2026-03-01",
            "period_end": "2026-03-14",
            "zone_id": industry.get("district", "Chhattisgarh"),
            "zone_name": industry.get("district", "Chhattisgarh"),
            "verified_at": datetime.utcnow().isoformat(),
            "verified": True,
            "cpcb_status": override.get("cpcb_status", "not_submitted"),
            "cpcb_error_code": override.get("cpcb_error_code"),
        })
    if verified is not None:
        rows = [r for r in rows if bool(r.get("verified")) == verified]
    return {"reports": rows}


class CPCBSubmitRequest(BaseModel):
    report_id: str


@app.post("/api/cpcb/submit")
async def cpcb_submit(body: CPCBSubmitRequest):
    _CPCB_STATUS_OVERRIDES[body.report_id] = {
        "cpcb_status": "submitted",
        "submitted_at": datetime.utcnow().isoformat(),
    }
    return {"status": "submitted", "report_id": body.report_id}

# ─── Whistleblower ───────────────────────────────────────────────────────────
import hashlib
import time as _time
complaints_db = []

class Complaint(BaseModel):
    description: str
    lat:  float
    lon:  float
    photo_data: Optional[str] = None  # base64 preview
    wind_dir_input: Optional[float] = None

@app.post("/api/whistleblower")
async def submit_complaint(c: Complaint):
    token = hashlib.sha256(f"{c.lat}{c.lon}{_time.time()}".encode()).hexdigest()[:12].upper()
    # Validate: must be within Chhattisgarh bounds
    valid = (17.78 <= c.lat <= 24.10) and (80.25 <= c.lon <= 84.40)
    if not valid:
        return {"status": "rejected", "reason": "Location outside Chhattisgarh boundary"}
    # Find nearest industry for routing
    from math import sqrt
    nearest_ind = min(INDUSTRIES, key=lambda i: sqrt((i["lat"]-c.lat)**2 + (i["lon"]-c.lon)**2))
    complaints_db.append({
        "token": token, "lat": c.lat, "lon": c.lon,
        "description": c.description, "status": "Received",
        "routed_to": "Regional Officer – " + nearest_ind["district"],
    })
    return {
        "status": "submitted",
        "token": token,
        "message": f"Your complaint (#{token}) has been anonymously routed to the Regional Officer.",
        "nearest_industry": nearest_ind["name"],
        "district": nearest_ind["district"],
    }

@app.get("/api/whistleblower/track/{token}")
async def track_complaint(token: str):
    c = next((x for x in complaints_db if x["token"] == token), None)
    if not c: return {"status": "not_found"}
    return c

# ─── Alerts & Escalation (in-memory) ────────────────────────────────────────
import uuid as _uuid
import datetime as _datetime

_ALERTS: list = [
    {
        "id": "ALT-001",
        "type": "AQI_BREACH",
        "station_name": "Korba Thermal Zone",
        "station_id": "CG-KOR-01",
        "district": "Korba",
        "severity": "CRITICAL",
        "status": "OPEN",
        "breach_value": 312,
        "prescribed_limit": 200,
        "unit": "AQI",
        "escalation_level": 3,
        "created_at": (_datetime.datetime.now() - _datetime.timedelta(minutes=47)).isoformat(),
        "acknowledged_at": None,
        "acknowledged_by": None,
        "escalated_at": None,
        "notes": ["NTPC Korba plume detected by satellite at 06:20 IST."],
    },
    {
        "id": "ALT-002",
        "type": "WATER_BREACH",
        "station_name": "Sheonath River – Durg Stretch",
        "station_id": "RIV-SGH-04",
        "district": "Durg",
        "severity": "HIGH",
        "status": "OPEN",
        "breach_value": 18.4,
        "prescribed_limit": 6.0,
        "unit": "BOD mg/L",
        "escalation_level": 2,
        "created_at": (_datetime.datetime.now() - _datetime.timedelta(hours=2, minutes=12)).isoformat(),
        "acknowledged_at": None,
        "acknowledged_by": None,
        "escalated_at": None,
        "notes": [],
    },
    {
        "id": "ALT-003",
        "type": "AQI_BREACH",
        "station_name": "Raigarh Industrial Cluster",
        "station_id": "CG-RGH-02",
        "district": "Raigarh",
        "severity": "HIGH",
        "status": "ESCALATED",
        "breach_value": 278,
        "prescribed_limit": 200,
        "unit": "AQI",
        "escalation_level": 2,
        "created_at": (_datetime.datetime.now() - _datetime.timedelta(hours=5)).isoformat(),
        "acknowledged_at": (_datetime.datetime.now() - _datetime.timedelta(hours=4)).isoformat(),
        "acknowledged_by": "District Officer Raigarh",
        "escalated_at": (_datetime.datetime.now() - _datetime.timedelta(hours=3)).isoformat(),
        "notes": ["Escalated to Regional Environmental Officer.", "Follow-up inspection scheduled."],
    },
    {
        "id": "ALT-004",
        "type": "NOISE_BREACH",
        "station_name": "Bhilai Steel Plant Zone",
        "station_id": "NS-BSP-01",
        "district": "Durg",
        "severity": "MEDIUM",
        "status": "ACKNOWLEDGED",
        "breach_value": 87,
        "prescribed_limit": 75,
        "unit": "dB",
        "escalation_level": 1,
        "created_at": (_datetime.datetime.now() - _datetime.timedelta(hours=8)).isoformat(),
        "acknowledged_at": (_datetime.datetime.now() - _datetime.timedelta(hours=7)).isoformat(),
        "acknowledged_by": "CPCB Bhilai Monitor",
        "escalated_at": None,
        "notes": ["Night-shift blast furnace operations detected."],
    },
    {
        "id": "ALT-005",
        "type": "SENSOR_OFFLINE",
        "station_name": "Jagdalpur Air Monitor",
        "station_id": "CG-JDP-01",
        "district": "Bastar",
        "severity": "HIGH",
        "status": "OPEN",
        "breach_value": 0,
        "prescribed_limit": 0,
        "unit": "N/A",
        "escalation_level": 2,
        "created_at": (_datetime.datetime.now() - _datetime.timedelta(hours=6, minutes=30)).isoformat(),
        "acknowledged_at": None,
        "acknowledged_by": None,
        "escalated_at": None,
        "notes": ["Sensor reported power failure. Field team dispatched."],
    },
    {
        "id": "ALT-006",
        "type": "AQI_BREACH",
        "station_name": "Raipur Central Station",
        "station_id": "CG-RAI-01",
        "district": "Raipur",
        "severity": "MEDIUM",
        "status": "RESOLVED",
        "breach_value": 185,
        "prescribed_limit": 150,
        "unit": "AQI",
        "escalation_level": 1,
        "created_at": (_datetime.datetime.now() - _datetime.timedelta(hours=20)).isoformat(),
        "acknowledged_at": (_datetime.datetime.now() - _datetime.timedelta(hours=18)).isoformat(),
        "acknowledged_by": "Raipur Control Room",
        "escalated_at": None,
        "notes": ["Construction dust event resolved after road-watering."],
    },
]


class AlertAction(BaseModel):
    note: Optional[str] = None
    officer_name: Optional[str] = None


@app.get("/api/alerts")
async def get_alerts(
    status: Optional[str] = None,
    district: Optional[str] = None,
    severity: Optional[str] = None,
    scope: dict = Depends(get_scope_context),
):
    result = list(_ALERTS)
    result = apply_district_scope(result, scope)
    if status:
        result = [a for a in result if a["status"] == status]
    if district:
        result = [a for a in result if a["district"] == district]
    if severity:
        result = [a for a in result if a["severity"] == severity]
    open_count = sum(1 for a in result if a["status"] in {"OPEN", "ESCALATED"})
    return {"alerts": result, "total": len(result), "count": open_count}


@app.put("/api/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str, body: AlertAction = AlertAction()):
    a = next((x for x in _ALERTS if x["id"] == alert_id), None)
    if not a:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Alert not found")
    a["status"] = "ACKNOWLEDGED"
    a["acknowledged_at"] = _datetime.datetime.now().isoformat()
    a["acknowledged_by"] = body.officer_name or "Control Room"
    if body.note:
        a["notes"].append(body.note)
    return {**a}


@app.put("/api/alerts/{alert_id}/resolve")
async def resolve_alert(alert_id: str, body: AlertAction = AlertAction()):
    a = next((x for x in _ALERTS if x["id"] == alert_id), None)
    if not a:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Alert not found")
    a["status"] = "RESOLVED"
    if body.note:
        a["notes"].append(body.note)
    return {**a}


@app.put("/api/alerts/{alert_id}/escalate")
async def escalate_alert(alert_id: str, body: AlertAction = AlertAction()):
    a = next((x for x in _ALERTS if x["id"] == alert_id), None)
    if not a:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Alert not found")
    a["status"] = "ESCALATED"
    a["escalation_level"] = min(a.get("escalation_level", 1) + 1, 3)
    a["escalated_at"] = _datetime.datetime.now().isoformat()
    if body.note:
        a["notes"].append(body.note)
    return {**a}


@app.post("/api/alerts/remind/{station_id}")
async def send_reminder(station_id: str):
    delivery = await _dispatch_sms(
        "+91 9876543210",
        f"PrithviNet reminder: field action required for station {station_id}. Please review the latest incident status."
    )
    return {"status": delivery.get("status"), "station_id": station_id, "message": f"Reminder dispatched for {station_id}.", "delivery": delivery}


# ─── WebSocket Live Feed ─────────────────────────────────────────────────────
active_ws: list = []

@app.websocket("/ws/live")
async def websocket_live(ws: WebSocket):
    await ws.accept()
    active_ws.append(ws)
    try:
        while True:
            data = {
                "type":    "aqi_update",
                "stations": fetch_core_stations(),
                "noise":    fetch_noise_data()[:4],
                "weather":  fetch_weather(21.2514, 81.6296),
                "ts":       _dt.datetime.now().isoformat(),
            }
            await ws.send_json(data)
            await asyncio.sleep(10)  # push every 10 seconds for near-live UI updates
    except WebSocketDisconnect:
        if ws in active_ws:
            active_ws.remove(ws)


# ─── ML Prediction Endpoints ──────────────────────────────────────────────────

@app.get("/api/ml/aqi-risk")
async def ml_aqi_risk(station_id: str = "raipur", horizon: int = 24):
    """Random Forest AQI risk classification for next N hours."""
    return predict_aqi_risk(station_id, min(max(horizon, 1), 72))


@app.get("/api/ml/water-quality")
async def ml_water_quality():
    """Gradient Boosting river water quality predictions + 30-day trend."""
    return predict_water_quality()


@app.get("/api/ml/noise-analysis")
async def ml_noise_analysis():
    """Hourly noise profiles + 7-day trend + site compliance."""
    return noise_trend_analysis()


@app.get("/api/ml/district-risk")
async def ml_district_risk():
    """Composite health risk score per CG district (air + water + industry)."""
    return {"districts": district_health_risk(), "generated_at": _dt.datetime.now().isoformat()}


@app.get("/api/ml/seasonal-trends")
async def ml_seasonal_trends():
    """12-month AQI seasonal patterns + 30-day rolling average."""
    return seasonal_trends()


@app.get("/api/ml/pollutant-profile")
async def ml_pollutant_profile(station_id: str = "korba"):
    """30-day multi-pollutant time series + Pearson correlation matrix."""
    return pollutant_correlation(station_id)


@app.get("/api/ml/summary")
async def ml_summary():
    """High-level ML summary: overall risk, top district, water status, noise status."""
    stations  = fetch_core_stations()
    avg_aqi   = round(sum(s["aqi"] for s in stations) / max(len(stations), 1)) if stations else 0
    risk_dist = district_health_risk()
    top_risk  = risk_dist[0] if risk_dist else {}
    noise_data = noise_trend_analysis()
    violations = sum(1 for s in noise_data["site_compliance"] if s["status"] == "Violation")
    exceedances = sum(1 for s in noise_data["site_compliance"] if s["status"] == "Exceedance")
    water       = predict_water_quality()
    critical_rivers = sum(1 for r in water["rivers"] if r["status"] in ["Critical", "Poor"])
    return {
        "avg_aqi":          avg_aqi,
        "aqi_stations":     len(stations),
        "top_risk_district":top_risk.get("district", "N/A"),
        "top_risk_score":   top_risk.get("risk_score", 0),
        "top_risk_level":   top_risk.get("risk_level", "N/A"),
        "noise_violations": violations,
        "noise_exceedances":exceedances,
        "critical_rivers":  critical_rivers,
        "generated_at":     _dt.datetime.now().isoformat(),
    }


@app.get("/{full_path:path}", include_in_schema=False)
async def spa_fallback(full_path: str):
    # Keep backend routes untouched; only fallback non-API paths to frontend index.
    blocked_prefixes = ("api/", "docs", "openapi.json", "redoc", "ws/", "assets/", "static/")
    if full_path.startswith(blocked_prefixes):
        return {"detail": "Not Found"}
    if FRONTEND_INDEX and FRONTEND_INDEX.exists():
        return FileResponse(str(FRONTEND_INDEX))
    return {"detail": "Not Found"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
