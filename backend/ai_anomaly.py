"""
PrithviNet – Enhanced Anomaly Detection
Isolation Forest + Z-score + Industry-wind correlation for CG stations
Uses actual station baselines from config.py (aqi_base values)
"""
import numpy as np
import random
import math
from datetime import datetime, timedelta
from sklearn.ensemble import IsolationForest

# Known CG industrial emitters with precise coordinates
CG_INDUSTRIES_LOC = [
    {"name": "NTPC Korba",           "lat": 22.3320, "lon": 82.7180, "type": "Thermal Power"},
    {"name": "BALCO Smelter",         "lat": 22.3679, "lon": 82.6901, "type": "Aluminium"},
    {"name": "CSEB Hasdeo TPS",       "lat": 22.4101, "lon": 82.7500, "type": "Thermal Power"},
    {"name": "Bhilai Steel Plant",    "lat": 21.1970, "lon": 81.3850, "type": "Steel"},
    {"name": "SAIL BSP Coke Ovens",   "lat": 21.2010, "lon": 81.3650, "type": "Steel"},
    {"name": "Monnet Raigarh",        "lat": 21.8900, "lon": 83.4200, "type": "Sponge Iron"},
    {"name": "SKS Ispat Raigarh",     "lat": 21.7800, "lon": 83.3100, "type": "Sponge Iron"},
    {"name": "Siltara GIDC",          "lat": 21.3502, "lon": 81.7890, "type": "Industrial Area"},
    {"name": "Hindalco Bilaspur",     "lat": 22.0901, "lon": 82.1600, "type": "Aluminium"},
    {"name": "Vedanta Jharsuguda",    "lat": 21.8530, "lon": 84.0050, "type": "Aluminium"},
    {"name": "ACC Cement Jamul",      "lat": 21.2350, "lon": 81.4000, "type": "Cement"},
    {"name": "Ambuja Cement Raipur",  "lat": 21.1800, "lon": 81.4200, "type": "Cement"},
]

# Cache trained models per station
_models: dict = {}

def _generate_historical(station_id: str, n_samples: int = 500) -> np.ndarray:
    """
    Generate realistic historical AQI data using actual aqi_base from config,
    with diurnal, seasonal, and weekday variation patterns.
    """
    from config import WAQI_STATIONS
    st_cfg = next((s for s in WAQI_STATIONS if s["id"] == station_id), None)
    base = st_cfg["aqi_base"] if st_cfg else 100

    history = []
    rng = np.random.default_rng(seed=hash(station_id) % 99999)
    for i in range(n_samples):
        dt = datetime.now() - timedelta(hours=n_samples - i)
        hour    = dt.hour
        weekday = dt.weekday()
        month   = dt.month
        # Diurnal: rush-hour peaks
        if 7 <= hour <= 9:    diurnal = 1.32
        elif 18 <= hour <= 20: diurnal = 1.28
        elif 0 <= hour <= 5:  diurnal = 0.75
        else:                  diurnal = 1.0
        # Weekend: 10% lower industry output
        weekend_factor = 0.90 if weekday >= 5 else 1.0
        # Seasonal: Oct-Feb haze, Jun-Sep monsoon washout
        if month in [10, 11, 12, 1, 2]:  seasonal = 1.25
        elif month in [6, 7, 8, 9]:      seasonal = 0.80
        else:                              seasonal = 1.0
        aqi = base * diurnal * weekend_factor * seasonal
        # Add noise: 80% normal, 20% higher-variance (heavy industry days)
        if rng.random() < 0.2:
            val = aqi + rng.normal(0, base * 0.20)
        else:
            val = aqi + rng.normal(0, base * 0.07)
        history.append(max(10, val))
    return np.array(history)

def train_anomaly_model(station_id: str):
    hist = _generate_historical(station_id)
    X = hist.reshape(-1, 1)
    model = IsolationForest(n_estimators=150, contamination=0.06,
                             random_state=42, n_jobs=-1)
    model.fit(X)
    _models[station_id] = {
        "model":  model,
        "mean":   float(np.mean(hist)),
        "std":    float(np.std(hist)),
        "p95":    float(np.percentile(hist, 95)),
        "p99":    float(np.percentile(hist, 99)),
        "hist":   hist,
    }

def _wind_to_vec(deg: float, speed: float) -> tuple:
    rad = math.radians(deg)
    return (-speed * math.sin(rad), -speed * math.cos(rad))

def _bearing_to_source(station_lat, station_lon, ind_lat, ind_lon):
    dlat = ind_lat - station_lat
    dlon = ind_lon - station_lon
    return math.degrees(math.atan2(dlon, dlat)) % 360

def detect_anomaly(station_id: str, current_aqi: float,
                   wind_dir_deg: float = 180, wind_speed_ms: float = 3.0) -> dict:
    if station_id not in _models:
        train_anomaly_model(station_id)
    m = _models[station_id]
    model = m["model"]

    # IF score
    score = float(model.decision_function([[current_aqi]])[0])
    is_if = bool(model.predict([[current_aqi]])[0] == -1)

    # Rolling Z-score
    z = (current_aqi - m["mean"]) / max(m["std"], 1)
    is_z = bool(abs(z) > 2.5)

    is_anomaly = is_if or is_z

    # Severity
    if current_aqi >= m["p99"]:      severity = "Critical"
    elif current_aqi >= m["p95"]:    severity = "High"
    elif is_anomaly:                  severity = "Medium"
    else:                             severity = "Normal"

    # Industry source tracing via wind vector
    probable_cause = "Natural variation"
    potential_sources = []
    if is_anomaly and wind_speed_ms > 0.8:
        from config import WAQI_STATIONS
        st = next((s for s in WAQI_STATIONS if s["id"] == station_id), None)
        if st:
            for ind in CG_INDUSTRIES_LOC:
                # Bearing from station to industry
                bearing = _bearing_to_source(st["lat"], st["lon"], ind["lat"], ind["lon"])
                # Check if wind comes FROM that industry (180° inversion)
                wind_from = (wind_dir_deg + 180) % 360
                angular_diff = abs((bearing - wind_from + 180) % 360 - 180)
                dist_km = math.sqrt((ind["lat"] - st["lat"])**2 + (ind["lon"] - st["lon"])**2) * 111
                if angular_diff < 30 and dist_km < 60:
                    # Travel time: plume moves ~3–5 km/h in calm wind
                    travel_h = round(dist_km / max(wind_speed_ms * 3.6, 1), 1)
                    potential_sources.append({
                        "name":      ind["name"],
                        "type":      ind["type"],
                        "dist_km":   round(dist_km, 1),
                        "bearing":   round(bearing, 1),
                        "travel_h":  travel_h,
                        "confidence": round(100 - angular_diff * 2, 0)
                    })

        if potential_sources:
            top = sorted(potential_sources, key=lambda x: -x["confidence"])[0]
            probable_cause = f"Plume from {top['name']} ({top['type']}, {top['dist_km']} km, ~{top['travel_h']}h travel)"
        else:
            probable_cause = "High vehicle traffic / biomass burning – no dominant point source in wind corridor"

    return {
        "station_id":        station_id,
        "current_aqi":       round(current_aqi),
        "mean_aqi":          round(m["mean"], 1),
        "std_aqi":           round(m["std"], 1),
        "z_score":           round(z, 2),
        "if_score":          round(score, 4),
        "is_anomaly":        is_anomaly,
        "severity":          severity,
        "probable_cause":    probable_cause,
        "potential_sources": potential_sources,
        "wind_dir_deg":      wind_dir_deg,
        "wind_speed_ms":     wind_speed_ms,
        "p95_threshold":     round(m["p95"], 1),
        "p99_threshold":     round(m["p99"], 1),
        "method":            "IsolationForest(n=150) + Z-score",
        "detected_at":       datetime.now().isoformat(),
    }

def run_batch_anomaly(station_list: list) -> list:
    return [detect_anomaly(s["station_id"], s["aqi"],
                           s.get("wind_dir", 180), s.get("wind_speed", 3))
            for s in station_list]
