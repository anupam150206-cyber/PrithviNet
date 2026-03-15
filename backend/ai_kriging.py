"""
PrithviNet – Kriging Interpolation
Estimates AQI at unmonitored locations across Chhattisgarh
"""
import numpy as np
import json
import math
from datetime import datetime

try:
    from pykrige.ok import OrdinaryKriging
    PYKRIGE_AVAILABLE = True
except ImportError:
    PYKRIGE_AVAILABLE = False

# ─── Grid parameters ────────────────────────────────────────────────────────
GRID_SIZE = 60  # 60×60 grid over CG for higher precision coverage

def generate_heatmap(station_readings: list) -> dict:
    """
    station_readings: [{"lat":..., "lon":..., "aqi":...}]
    Returns GeoJSON FeatureCollection with interpolated AQI grid
    """
    lats = np.array([s["lat"] for s in station_readings])
    lons = np.array([s["lon"] for s in station_readings])
    aqis = np.array([s["aqi"] for s in station_readings], dtype=float)

    # Chhattisgarh grid
    lat_range = np.linspace(17.78, 24.10, GRID_SIZE)
    lon_range = np.linspace(80.25, 84.40, GRID_SIZE)

    if PYKRIGE_AVAILABLE and len(station_readings) >= 4:
        grid_aqi = _kriging_interpolate(lats, lons, aqis, lat_range, lon_range)
    else:
        grid_aqi = _idw_interpolate(lats, lons, aqis, lat_range, lon_range)

    # Build GeoJSON points
    features = []
    for i, lat in enumerate(lat_range):
        for j, lon in enumerate(lon_range):
            val = round(float(grid_aqi[i, j]), 1)
            cat, color = _aqi_cat(val)
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lon, lat]},
                "properties": {
                    "aqi": val,
                    "category": cat,
                    "color": color,
                    "intensity": min(1.0, val / 300)
                }
            })

    return {
        "type": "FeatureCollection",
        "generated_at": datetime.now().isoformat(),
        "method": "OrdinaryKriging" if PYKRIGE_AVAILABLE else "IDW",
        "grid_size": GRID_SIZE,
        "features": features
    }

def _kriging_interpolate(lats, lons, vals, lat_range, lon_range):
    try:
        OK = OrdinaryKriging(lons, lats, vals, variogram_model="gaussian",
                             enable_plotting=False, verbose=False)
        z, _ = OK.execute("grid", lon_range, lat_range)
        return np.clip(z, 0, 500)
    except Exception:
        return _idw_interpolate(lats, lons, vals, lat_range, lon_range)

def _idw_interpolate(lats, lons, vals, lat_range, lon_range, power=2):
    """Inverse Distance Weighting fallback."""
    grid = np.zeros((len(lat_range), len(lon_range)))
    for i, lat in enumerate(lat_range):
        for j, lon in enumerate(lon_range):
            distances = np.sqrt((lats - lat)**2 + (lons - lon)**2)
            if np.min(distances) < 1e-6:
                grid[i, j] = vals[np.argmin(distances)]
            else:
                weights = 1.0 / distances**power
                grid[i, j] = np.sum(weights * vals) / np.sum(weights)
    return np.clip(grid, 0, 500)

def _aqi_cat(aqi):
    cats = [(0,50,"Good","#00e400"),(51,100,"Satisfactory","#ffff00"),
            (101,200,"Moderate","#ff7e00"),(201,300,"Poor","#ff0000"),
            (301,400,"Very Poor","#8f3f97"),(401,999,"Severe","#7e0023")]
    for lo, hi, lbl, col in cats:
        if lo <= aqi <= hi:
            return lbl, col
    return "Severe", "#7e0023"

def get_compact_heatmap_data(station_readings: list) -> list:
    """Returns array of [lat, lon, intensity] for Leaflet.heat plugin."""
    lats = np.array([s["lat"] for s in station_readings])
    lons = np.array([s["lon"] for s in station_readings])
    aqis = np.array([s["aqi"] for s in station_readings], dtype=float)
    lat_range = np.linspace(17.78, 24.10, 30)
    lon_range = np.linspace(80.25, 84.40, 30)
    grid = _idw_interpolate(lats, lons, aqis, lat_range, lon_range)
    result = []
    for i, lat in enumerate(lat_range):
        for j, lon in enumerate(lon_range):
            intensity = min(1.0, float(grid[i, j]) / 300)
            if intensity > 0.1:
                result.append([round(lat, 4), round(lon, 4), round(intensity, 3)])
    return result
