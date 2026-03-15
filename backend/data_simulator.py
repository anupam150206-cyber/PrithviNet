"""
PrithviNet Data Simulator
Generates realistic, time-varying mock data for all sensors/monitoring stations
Simulates daily patterns (rush hour, industrial activity, wind patterns, etc.)
"""

import math
import random
from datetime import datetime, timedelta
import json
import pathlib


DATA_DIR = pathlib.Path(__file__).parent.parent / "data"

def _load_json(filename: str):
    fp = DATA_DIR / filename
    if fp.exists():
        return json.loads(fp.read_text(encoding="utf-8"))
    return []

# Load base station data
AIR_STATIONS = _load_json("cg_air_stations.json")
INDUSTRIES = _load_json("cg_industries.json")
NOISE_STATIONS = _load_json("cg_noise_stations.json")
WATER_STATIONS = _load_json("cg_water_stations.json")

# In-memory per-sensor state so values evolve smoothly instead of jumping.
_LIVE_STATE: dict[str, dict] = {}


def _clip(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def _ar2_predict(history: list[float]) -> float:
    """Small online AR(2) fit using least-squares, used as a light ML forecaster."""
    if len(history) < 3:
        return history[-1] if history else 0.0

    y = history[2:]
    x1 = history[1:-1]
    x2 = history[:-2]
    n = len(y)

    # Fit: y = a*x1 + b*x2 + c
    sx1 = sum(x1)
    sx2 = sum(x2)
    sy = sum(y)
    sx1x1 = sum(v * v for v in x1)
    sx2x2 = sum(v * v for v in x2)
    sx1x2 = sum(a * b for a, b in zip(x1, x2))
    sx1y = sum(a * b for a, b in zip(x1, y))
    sx2y = sum(a * b for a, b in zip(x2, y))

    # Solve tiny 3x3 system; fallback gracefully if singular.
    det = (
        sx1x1 * (sx2x2 * n - sx2 * sx2)
        - sx1x2 * (sx1x2 * n - sx2 * sx1)
        + sx1 * (sx1x2 * sx2 - sx2x2 * sx1)
    )
    if abs(det) < 1e-8:
        return history[-1]

    det_a = (
        sx1y * (sx2x2 * n - sx2 * sx2)
        - sx1x2 * (sx2y * n - sx2 * sy)
        + sx1 * (sx2y * sx2 - sx2x2 * sy)
    )
    det_b = (
        sx1x1 * (sx2y * n - sx2 * sy)
        - sx1y * (sx1x2 * n - sx2 * sx1)
        + sx1 * (sx1x2 * sy - sx2y * sx1)
    )
    det_c = (
        sx1x1 * (sx2x2 * sy - sx2y * sx2)
        - sx1x2 * (sx1x2 * sy - sx2y * sx1)
        + sx1y * (sx1x2 * sx2 - sx2x2 * sx1)
    )

    a = det_a / det
    b = det_b / det
    c = det_c / det
    return a * history[-1] + b * history[-2] + c


def _ml_live_value(
    key: str,
    base: float,
    min_val: float,
    max_val: float,
    time_factor: float = 1.0,
    noise_ratio: float = 0.03,
) -> float:
    now = datetime.now()
    state = _LIVE_STATE.get(key)

    if state is None:
        init = _clip(base * time_factor * (1.0 + random.uniform(-0.05, 0.05)), min_val, max_val)
        history = [init * (1.0 + random.uniform(-0.02, 0.02)) for _ in range(12)]
        _LIVE_STATE[key] = {"value": history[-1], "history": history, "ts": now}
        return history[-1]

    elapsed_s = max(1.0, (now - state["ts"]).total_seconds())
    steps = max(1, min(12, int(elapsed_s // 8) + 1))
    history = state["history"]
    target = base * time_factor
    minute_phase = math.sin(((now.hour * 60 + now.minute) / 1440.0) * 2 * math.pi)

    for _ in range(steps):
        pred = _ar2_predict(history)
        reversion = 0.18 * (target - pred)
        intra_day = base * 0.03 * minute_phase
        shock = random.gauss(0, max(0.2, base * noise_ratio))
        nxt = _clip(pred + reversion + intra_day + shock, min_val, max_val)
        history.append(nxt)
        if len(history) > 72:
            history.pop(0)

    state["value"] = history[-1]
    state["history"] = history
    state["ts"] = now
    return history[-1]

def get_current_hour():
    """Get current hour (0-23)"""
    return datetime.now().hour

def get_time_factor():
    """Get multiplicative factor based on time of day (0-2.0)"""
    hour = get_current_hour()
    # Peak hours: 7-9 AM, 5-8 PM (morning and evening traffic)
    if 7 <= hour < 9 or 17 <= hour < 20:
        return 1.8 + random.uniform(-0.1, 0.1)
    # Night hours: 11 PM - 5 AM (lower pollution)
    elif 23 <= hour or hour < 5:
        return 0.6 + random.uniform(-0.05, 0.05)
    # Day hours: minimal variation
    else:
        return 1.0 + random.uniform(-0.1, 0.1)

def simulate_aqi(station: dict) -> dict:
    """Simulate AQI reading with time-based variations"""
    base_aqi = station.get("base_aqi", 100)
    base_pm25 = station.get("base_pm25", 50)
    
    # Time-based variation
    time_factor = get_time_factor()
    
    # ML-style evolving state for AQI and PM2.5 so charts keep moving with time.
    aqi_live = _ml_live_value(f"aqi:{station['id']}", base_aqi, 10, 500, time_factor=time_factor, noise_ratio=0.035)
    pm25_live = _ml_live_value(f"pm25:{station['id']}", base_pm25, 5, 500, time_factor=time_factor, noise_ratio=0.04)

    aqi_val = int(round(aqi_live))
    pm25_val = round((pm25_live * 0.72) + (aqi_val * 0.26), 1)
    pm10_val = round(pm25_val * 1.65, 1)
    no2_val = round(pm25_val * 0.35, 1)
    so2_val = round(pm25_val * 0.28, 1)
    o3_val = round(_ml_live_value(f"o3:{station['id']}", 62, 20, 220, time_factor=1.0, noise_ratio=0.06), 1)
    co_val = round(0.5 + (pm25_val / 100) * 2, 2)
    
    # Ensure bounds
    aqi_val = max(0, min(500, aqi_val))
    pm25_val = max(0, min(500, pm25_val))
    
    return {
        "station_id": station["id"],
        "name": station["name"],
        "district": station["district"],
        "lat": station["lat"],
        "lon": station["lon"],
        "type": station["type"],
        "aqi": aqi_val,
        "category": _get_aqi_category(aqi_val),
        "pm25": pm25_val,
        "pm10": pm10_val,
        "no2": no2_val,
        "so2": so2_val,
        "o3": o3_val,
        "co": co_val,
        "cigarettes": _aqi_to_cigarettes(aqi_val),
        "color": _aqi_color(aqi_val),
        "source": "simulator_live",
        "timestamp": datetime.now().isoformat(),
    }

def simulate_noise(station: dict) -> dict:
    """Simulate noise reading with time-based variations"""
    base_noise = station.get("avg_noise_db", 75)
    limit = station.get("exceedance_limit", 75)
    
    hour = get_current_hour()
    
    # Peak hours: 8-9 AM, 5-7 PM
    if 8 <= hour < 9 or 17 <= hour < 19:
        noise_factor = 1.3
    # Night hours: lower noise
    elif 22 <= hour or hour < 6:
        noise_factor = 0.7
    # Day hours
    else:
        noise_factor = 1.0
    
    noise_val = _ml_live_value(
        f"noise:{station.get('id', station.get('location', 'unknown'))}",
        base_noise,
        35,
        120,
        time_factor=noise_factor,
        noise_ratio=0.015,
    )
    violated = noise_val > limit
    
    return {
        "id": station.get("id"),
        "location": station.get("location", "Unknown"),
        "zone": station.get("zone"),
        "district": station.get("district"),
        "lat": station["lat"],
        "lon": station["lon"],
        "avg_noise_db": round(noise_val, 1),
        "limit_dba": limit,
        "status": "Non-Compliant" if violated else "Compliant",
        "violated": violated,
        "primary_source": station.get("primary_source", "Traffic"),
        "source": "simulator_noise",
        "timestamp": datetime.now().isoformat(),
    }

def simulate_water_quality(station: dict) -> dict:
    """Simulate water quality with time-based variations"""
    base_bod = station.get("bod", 5.0)
    base_dO = station.get("do", 6.0)
    base_coliform = station.get("coliform", 3000)
    
    # Industrial discharge effects (higher during day)
    hour = get_current_hour()
    industrial_factor = 1.2 if 8 <= hour < 18 else 0.8
    
    # ML-style evolving water profile.
    bod_val = _ml_live_value(
        f"water_bod:{station.get('id', station.get('station_code', 'x'))}",
        base_bod,
        0.2,
        15,
        time_factor=industrial_factor,
        noise_ratio=0.025,
    )
    do_val = _ml_live_value(
        f"water_do:{station.get('id', station.get('station_code', 'x'))}",
        base_dO,
        1.5,
        10,
        time_factor=max(0.6, 1.3 - (industrial_factor * 0.25)),
        noise_ratio=0.02,
    )
    coliform_val = int(
        _ml_live_value(
            f"water_coliform:{station.get('id', station.get('station_code', 'x'))}",
            float(base_coliform),
            100,
            25000,
            time_factor=industrial_factor,
            noise_ratio=0.035,
        )
    )
    
    # Ensure bounds
    bod_val = max(0, min(15, bod_val))
    do_val = max(0, min(10, do_val))
    coliform_val = max(0, coliform_val)
    
    # Determine status
    if bod_val <= 3 and do_val >= 5 and coliform_val <= 1000:
        status = "Compliant"
    elif bod_val <= 6 and do_val >= 3 and coliform_val <= 5000:
        status = "Moderately Polluted"
    else:
        status = "Severely Polluted"
    
    return {
        "id": station.get("id"),
        "station_name": station.get("station_name", "Water Station"),
        "station_code": station.get("station_code"),
        "river": station.get("river", "Unknown"),
        "district": station.get("district"),
        "lat": station["lat"],
        "lon": station["lon"],
        "bod": round(bod_val, 1),
        "do": round(do_val, 1),
        "ph": station.get("ph", 7.2) + random.uniform(-0.3, 0.3),
        "tss": int(_ml_live_value(f"water_tss:{station.get('id', station.get('station_code', 'x'))}", float(station.get("tss", 200)), 40, 1200, time_factor=industrial_factor, noise_ratio=0.03)),
        "coliform": coliform_val,
        "status": status,
        "source": "simulator_water",
        "timestamp": datetime.now().isoformat(),
    }

def simulate_jaundice_outbreak(location: dict) -> dict:
    """Simulate jaundice outbreak with variation"""
    base_cases = location.get("total_cases", 50)
    
    # Outbreaks typically have temporal patterns
    # Assumelow variation over time (±5%)
    daily_var = random.uniform(0.95, 1.05)
    new_cases = int(base_cases * daily_var * 0.02)  # ~2% weekly growth
    
    return {
        "id": location.get("id"),
        "district": location.get("district"),
        "area": location.get("area"),
        "lat": location["lat"],
        "lon": location["lon"],
        "outbreak_id": location.get("outbreak_id"),
        "total_cases": base_cases + new_cases,
        "hospitalised": int(location.get("hospitalised", 20) * daily_var),
        "deaths": location.get("deaths", 0),
        "new_cases_today": new_cases,
        "severity": location.get("severity"),
        "status": location.get("status"),
        "pathogen": location.get("pathogen"),
        "suspected_source": location.get("suspected_source"),
        "source": "simulator_disease",
        "timestamp": datetime.now().isoformat(),
    }

def simulate_industry_emissions(industry: dict) -> dict:
    """Simulate industrial emissions with time-based variations"""
    base_emissions = industry.get("base_emissions", 500)
    
    hour = get_current_hour()
    
    # Industrial activity pattern
    if 6 <= hour < 22:  # Day shift operations
        activity_factor = 1.2
    elif 22 <= hour or hour < 6:  # Minimal night operations
        activity_factor = 0.3
    else:
        activity_factor = 1.0
    
    emissions_val = _ml_live_value(
        f"industry:{industry['id']}",
        base_emissions,
        20,
        max(2000, base_emissions * 3.0),
        time_factor=activity_factor,
        noise_ratio=0.02,
    )
    
    return {
        "id": industry["id"],
        "name": industry["name"],
        "type": industry["type"],
        "district": industry["district"],
        "lat": industry["lat"],
        "lon": industry["lon"],
        "green_score": industry.get("green_score", 70),
        "status": industry.get("status", "Compliant"),
        "base_emissions": base_emissions,
        "current_emissions_metric_tons": round(emissions_val, 1),
        "emissions_factor": round(activity_factor, 2),
        "violations": industry.get("violations", 0),
        "source": "simulator_industrial",
        "timestamp": datetime.now().isoformat(),
    }

def _get_aqi_category(aqi: int) -> str:
    if aqi <= 50:
        return "Good"
    elif aqi <= 100:
        return "Satisfactory"
    elif aqi <= 200:
        return "Moderately Polluted"
    elif aqi <= 300:
        return "Poor"
    elif aqi <= 400:
        return "Very Poor"
    else:
        return "Severe"

def _aqi_to_cigarettes(aqi: int) -> float:
    """Convert AQI to cigarette equivalents"""
    return round((aqi / 15), 1)

def _aqi_color(aqi: int) -> str:
    if aqi <= 50:
        return "#00e400"  # Green
    elif aqi <= 100:
        return "#ffff00"  # Yellow
    elif aqi <= 200:
        return "#ff7e00"  # Orange
    elif aqi <= 300:
        return "#ff0000"  # Red
    elif aqi <= 400:
        return "#8f3f97"  # Purple
    else:
        return "#7e0023"  # Maroon

def get_all_simulated_aqi():
    """Get all simulated AQI data"""
    return [simulate_aqi(s) for s in AIR_STATIONS]

def get_all_simulated_noise():
    """Get all simulated noise data"""
    return [simulate_noise(s) for s in NOISE_STATIONS]

def get_all_simulated_water():
    """Get all simulated water quality data"""
    return [simulate_water_quality(s) for s in WATER_STATIONS]

def get_simulated_industry_emissions():
    """Get all simulated industry emissions"""
    return [simulate_industry_emissions(i) for i in INDUSTRIES]

# Export summary function
def get_live_data_summary():
    """Get summary of all live simulated data"""
    aqi = get_all_simulated_aqi()
    noise = get_all_simulated_noise()
    water = get_all_simulated_water()
    industries = get_simulated_industry_emissions()
    
    avg_aqi = sum(s["aqi"] for s in aqi) / len(aqi) if aqi else 0
    avg_noise = sum(s["avg_noise_db"] for s in noise) / len(noise) if noise else 0
    avg_bod = sum(s["bod"] for s in water) / len(water) if water else 0
    
    return {
        "timestamp": datetime.now().isoformat(),
        "summary": {
            "avg_aqi": round(avg_aqi, 1),
            "avg_noise_db": round(avg_noise, 1),
            "avg_water_bod": round(avg_bod, 2),
            "total_stations": {
                "air": len(aqi),
                "noise": len(noise),
                "water": len(water),
                "industries": len(industries),
            }
        },
        "data": {
            "air_quality": aqi,
            "noise": noise,
            "water_quality": water,
            "industries": industries,
        }
    }
