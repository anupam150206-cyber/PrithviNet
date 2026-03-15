"""
PrithviNet – Data Fetcher
Integrates waqi_api.py, weather_api.py, noise 1.csv, noise 2.csv sources
with intelligent live/simulation fallback + data_simulator for time-varying data
"""
import requests
import time
import random
import math
from datetime import datetime
from config import (WAQI_TOKEN, OWM_API_KEY, WAQI_STATIONS, NOISE_SITES,
                    NOISE_LIMITS, aqi_to_cigarettes, aqi_category, pm25_to_aqi)
from data_simulator import (get_all_simulated_aqi, get_all_simulated_noise,
                            get_all_simulated_water, get_simulated_industry_emissions)

# ── Simple in-memory cache (5-min TTL) ──────────────────────────────────────
_cache: dict = {}
CACHE_TTL = 45


def _cache_ttl_for(key: str) -> int:
    # Keep simulated/live charts responsive while preserving external API quotas.
    if key.startswith("simulated_"):
        return 12
    if key.startswith("weather_"):
        return 25
    if key.startswith("waqi_bounds"):
        return 300
    return CACHE_TTL

def _cached(key, fn):
    now = time.time()
    ttl = _cache_ttl_for(key)
    if key in _cache and now - _cache[key]["ts"] < ttl:
        return _cache[key]["data"]
    data = fn()
    _cache[key] = {"ts": now, "data": data}
    return data

# ── WAQI Live AQI (from waqi_api.py) ────────────────────────────────────────
def _fetch_waqi_live(station: dict) -> dict | None:
    """Exact pattern from waqi_api.py – corrected for project integration."""
    try:
        feed = station["feed"]
        url = f"https://api.waqi.info/feed/{feed}/?token={WAQI_TOKEN}"
        r = requests.get(url, timeout=6).json()
        if r.get("status") == "ok":
            d   = r["data"]
            aqi_val = d.get("aqi", 0)
            if isinstance(aqi_val, str): aqi_val = 0
            iaqi = d.get("iaqi", {})
            _v = lambda k: iaqi.get(k, {}).get("v")
            pm25 = _v("pm25") or _sim_pm25(aqi_val)
            pm10 = _v("pm10") or round(pm25 * 1.65, 1)
            no2  = _v("no2")  or _sim_no2(aqi_val)
            so2  = _v("so2")  or _sim_so2(aqi_val)
            o3   = _v("o3")   or round(random.uniform(30, 80), 1)
            co_m = _v("co")   or round(random.uniform(0.4, 2.0), 2)
            nh3  = _v("nh3")
            cat, col = aqi_category(aqi_val)
            return {
                "station_id":  station["id"],
                "name":        station["name"],
                "district":    station["district"],
                "lat":         station["lat"],
                "lon":         station["lon"],
                "type":        station["type"],
                "aqi":         aqi_val,
                "category":    cat,
                "color":       col,
                "pm25":        pm25,
                "pm10":        pm10,
                "no2":         no2,
                "so2":         so2,
                "o3":          o3,
                "co":          co_m,
                "nh3":         nh3,
                "cigarettes":  aqi_to_cigarettes(aqi_val),
                "source":      "live_waqi",
                "updated_at":  datetime.now().isoformat(),
            }
    except Exception:
        pass
    return None

def _fetch_waqi_bounds() -> list:
    """
    Fetches ALL WAQI stations within Chhattisgarh geographic bounds.
    API: https://api.waqi.info/map/bounds/?latlng={lat1,lon1,lat2,lon2}&token=...
    Returns list of station dicts ready for the map.
    """
    try:
        url = (f"https://api.waqi.info/map/bounds/"
               f"?latlng=17.78,80.25,24.10,84.40&token={WAQI_TOKEN}")
        r = requests.get(url, timeout=4).json()
        if r.get("status") == "ok":
            out = []
            for s in r.get("data", []):
                aqi_raw = s.get("aqi", "0")
                try:
                    aqi_val = int(str(aqi_raw).strip())
                except (ValueError, TypeError):
                    aqi_val = 0
                if aqi_val <= 0:
                    continue
                name = s.get("station", {}).get("name", "Unknown")
                # Strip ", India" suffix for cleaner labels
                name = name.replace(", India", "").strip()
                cat, col = aqi_category(aqi_val)
                pm25 = _sim_pm25(aqi_val)
                out.append({
                    "station_id":  f"waqi_{s['uid']}",
                    "uid":         s["uid"],
                    "name":        name,
                    "district":    _infer_district(s["lat"], s["lon"]),
                    "lat":         s["lat"],
                    "lon":         s["lon"],
                    "type":        "CPCB/WAQI",
                    "aqi":         aqi_val,
                    "category":    cat,
                    "color":       col,
                    "pm25":        pm25,
                    "pm10":        round(pm25 * 1.65, 1),
                    "no2":         _sim_no2(aqi_val),
                    "so2":         _sim_so2(aqi_val),
                    "o3":          round(random.uniform(30, 80), 1),
                    "co":          round(random.uniform(0.4, 2.2), 2),
                    "nh3":         None,
                    "cigarettes":  aqi_to_cigarettes(aqi_val),
                    "source":      "live_waqi_bounds",
                    "updated_at":  s.get("station", {}).get("time", datetime.now().isoformat()),
                })
            return out
    except Exception as e:
        print(f"[WAQI bounds] Error: {e}")
    return []

# CG district centers for rough nearest-district lookup (from geocoder.py pattern)
_CG_DISTRICTS = [
    (21.2514, 81.6296, "Raipur"), (22.3549, 82.7013, "Korba"),
    (21.1904, 81.2849, "Durg"),   (22.0796, 82.1391, "Bilaspur"),
    (21.8974, 83.3966, "Raigarh"),(21.0972, 81.0350, "Rajnandgaon"),
    (19.0790, 82.0200, "Bastar"), (23.1167, 83.2000, "Surguja"),
    (22.0121, 82.5731, "Janjgir-Champa"),(21.8530, 84.0050, "Raigarh-border"),
]

def _infer_district(lat: float, lon: float) -> str:
    best = min(_CG_DISTRICTS, key=lambda d: (d[0]-lat)**2+(d[1]-lon)**2)
    return best[2]


def _simulated_station(station: dict) -> dict:
    """
    Realistic simulation using actual aqi_base from WAQI station data.
    Includes diurnal variation and week-day penalty.
    Based on Korba (152), Bhilai (134), Raipur (105), Jagdalpur (62) baselines.
    """
    random.seed(int(time.time() / 3600) + hash(station["id"]) % 9999)
    base = station.get("aqi_base", 100)
    hour = datetime.now().hour
    if 7 <= hour <= 9:    factor = 1.30
    elif 18 <= hour <= 20: factor = 1.25
    elif 23 <= hour <= 5:  factor = 0.80
    else:                   factor = 1.0
    aqi_val = max(20, min(500, int(base * factor + random.gauss(0, 8))))
    cat, col = aqi_category(aqi_val)
    pm25 = _sim_pm25(aqi_val)
    return {
        "station_id":  station["id"],
        "name":        station["name"],
        "district":    station["district"],
        "lat":         station["lat"],
        "lon":         station["lon"],
        "type":        station["type"],
        "aqi":         aqi_val,
        "category":    cat,
        "color":       col,
        "pm25":        pm25,
        "pm10":        round(pm25 * 1.65, 1),
        "no2":         _sim_no2(aqi_val),
        "so2":         _sim_so2(aqi_val),
        "o3":          round(random.uniform(30, 80), 1),
        "co":          round(random.uniform(0.4, 2.2), 2),
        "nh3":         None,
        "cigarettes":  aqi_to_cigarettes(aqi_val),
        "source":      "simulated",
        "updated_at":  datetime.now().isoformat(),
    }

def _sim_pm25(aqi): return round(max(5, aqi * 0.55 + random.gauss(0, 4)), 1)
def _sim_no2(aqi):  return round(max(5, aqi * 0.32 + random.gauss(0, 3)), 1)
def _sim_so2(aqi):  return round(max(2, aqi * 0.28 + random.gauss(0, 3)), 1)

def fetch_aqi_station(station: dict) -> dict:
    def _fetch():
        live = _fetch_waqi_live(station)
        return live if live else _simulated_station(station)
    return _cached(f"aqi_{station['id']}", _fetch)

def fetch_all_stations() -> list:
    """
    Returns merged station list with time-varying data:
    1. All pre-configured CG stations (uses simulator for realistic time-of-day variations)
    2. All additional stations discovered via WAQI geo-bounds API (live only)
    Deduplicates by lat/lon proximity (>0.01 deg = same location).
    """
    # Use simulator for all configured stations (time-based variations)
    configured = _cached("simulated_aqi", get_all_simulated_aqi)
    
    # Try to get live WAQI bounds (but NOT required for main functionality)
    bounds_stations = _cached("waqi_bounds", _fetch_waqi_bounds)

    # Deduplicate: skip bounds station if a simulated one is nearby
    configured_coords = [(s["lat"], s["lon"]) for s in configured]
    new_stations = []
    for bs in bounds_stations:
        is_dup = any(
            abs(bs["lat"] - cl) < 0.05 and abs(bs["lon"] - cn) < 0.05
            for cl, cn in configured_coords
        )
        if not is_dup:
            new_stations.append(bs)

    return configured + new_stations


def fetch_core_stations() -> list:
    """Fast core station list without WAQI geo-bounds network call."""
    return _cached("simulated_aqi", get_all_simulated_aqi)

def fetch_all_waqi_for_map() -> list:
    """Returns ALL WAQI real-time stations in CG – for the live map endpoint."""
    return _cached("waqi_bounds", _fetch_waqi_bounds)


# ── OpenWeatherMap (from weather_api.py) ──────────────────────────────────────
def fetch_weather(lat: float = 21.2514, lon: float = 81.6296) -> dict:
    """Exact integration from weather_api.py for wind direction + temperature."""
    def _fetch():
        try:
            url = (f"https://api.openweathermap.org/data/2.5/weather"
                   f"?lat={lat}&lon={lon}&appid={OWM_API_KEY}&units=metric")
            r = requests.get(url, timeout=6).json()
            if "main" in r:
                wind = r.get("wind", {})
                return {
                    "lat":            lat,
                    "lon":            lon,
                    "temp_c":         round(r["main"]["temp"], 1),
                    "feels_like_c":   round(r["main"].get("feels_like", r["main"]["temp"]), 1),
                    "humidity_pct":   r["main"]["humidity"],
                    "pressure_hpa":   r["main"]["pressure"],
                    "wind_speed_ms":  round(wind.get("speed", 0), 2),
                    "wind_dir_deg":   wind.get("deg", 180),
                    "wind_gust_ms":   wind.get("gust"),
                    "description":    r["weather"][0]["description"] if r.get("weather") else "",
                    "icon":           r["weather"][0]["icon"] if r.get("weather") else "",
                    "visibility_m":   r.get("visibility", 10000),
                    "clouds_pct":     r.get("clouds", {}).get("all", 0),
                    "source":         "live_owm",
                    "updated_at":     datetime.now().isoformat(),
                }
        except Exception:
            pass
        # Fallback: realistic Raipur weather
        return {
            "lat": lat, "lon": lon,
            "temp_c":         round(28 + random.gauss(0, 3), 1),
            "feels_like_c":   round(30 + random.gauss(0, 2), 1),
            "humidity_pct":   round(random.uniform(35, 75)),
            "pressure_hpa":   1012,
            "wind_speed_ms":  round(random.uniform(1.5, 6.5), 1),
            "wind_dir_deg":   random.randint(0, 359),
            "wind_gust_ms":   None,
            "description":    "partly cloudy",
            "icon":           "02d",
            "visibility_m":   8000,
            "clouds_pct":     random.randint(10, 60),
            "source":         "simulated",
            "updated_at":     datetime.now().isoformat(),
        }
    return _cached(f"weather_{round(lat,2)}_{round(lon,2)}", _fetch)

# ── Noise Data (using real readings + simulator for time-based variations) ────
def fetch_noise_data() -> list:
    """
    Uses actual measured dB values from noise 1.csv + noise 2.csv with time-varying
    simulation overlay to create realistic daily patterns (peaks at rush hours).
    """
    # Use simulator for time-varying noise data
    return _cached("simulated_noise", get_all_simulated_noise)

# ── Jaundice Outbreak (from jaundice_outbreak_chhattisgarh.json) ─────────────
def fetch_jaundice_data() -> list:
    """Load jaundice outbreak data – correlates with water pollution events."""
    import json
    import pathlib
    fp = pathlib.Path(__file__).parent.parent / "jaundice_outbreak_chhattisgarh.json"
    if fp.exists():
        raw = json.loads(fp.read_text(encoding="utf-8"))
        result = []
        for d in raw.get("districts", []):
            if d.get("outbreaks"):
                for ob in d["outbreaks"]:
                    result.append({
                        "district":          d["district"],
                        "district_code":     d.get("district_code"),
                        "outbreak_id":       ob["outbreak_id"],
                        "start_date":        ob["start_date"],
                        "total_cases":       ob["total_cases"],
                        "deaths":            ob.get("deaths", 0),
                        "suspected_source":  ob["suspected_source"],
                        "pathogen":          ob["pathogen_suspected"],
                        "status":            ob["status"],
                    })
        return result
    return []

# ── Water stations with time-varying quality data ──────────────────────────────
def fetch_cg_water_stations() -> list:
    """
    Returns water quality data for Chhattisgarh with time-varying simulations
    to show industrial discharge patterns and daily variations.
    """
    return _cached("simulated_water", get_all_simulated_water)

# ── Industry emissions with time-varying data ───────────────────────────────────
def fetch_industry_emissions() -> list:
    """
    Returns industrial facility data with time-varying emissions based on
    operational hours (day shift: 1.2x, night shift: 0.3x).
    """
    return _cached("simulated_industries", get_simulated_industry_emissions)
