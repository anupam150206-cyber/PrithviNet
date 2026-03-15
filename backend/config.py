"""
PrithviNet – Backend Configuration
All values sourced from project data files (waqi_api.py, weather_api.py, air_pollution_limit.csv)
"""

# ── API Keys (from waqi_api.py and weather_api.py) ───────────────────────────
WAQI_TOKEN   = "da650739a1a57f18096fe2f6fc20882f3c49b18f"
OWM_API_KEY  = "21ef4db4daf084520ae5784b684649e6"

# ── Chhattisgarh Geography ───────────────────────────────────────────────────
CG_BOUNDS = {"min_lat": 17.78, "max_lat": 24.10, "min_lon": 80.25, "max_lon": 84.40}
CG_CENTER = {"lat": 21.2514, "lon": 81.6296}  # Raipur

# ── WAQI Station Registry (sourced from waqi_api.py + WAQI portal for CG) ───
WAQI_STATIONS = [
    {"id": "raipur",       "name": "Raipur",          "district": "Raipur",       "lat": 21.2514, "lon": 81.6296, "feed": "@11543",   "type": "CAAQMS", "aqi_base": 105},
    {"id": "nit_raipur",   "name": "NIT Raipur",       "district": "Raipur",       "lat": 21.2480, "lon": 81.6020, "feed": "@11544",   "type": "CAAQMS", "aqi_base": 108},
    {"id": "korba",        "name": "Korba",            "district": "Korba",        "lat": 22.3549, "lon": 82.7013, "feed": "@9209",    "type": "CAAQMS", "aqi_base": 152},
    {"id": "bhilai",       "name": "Bhilai",           "district": "Durg",         "lat": 21.1938, "lon": 81.3509, "feed": "@11541",   "type": "CAAQMS", "aqi_base": 134},
    {"id": "bilaspur",     "name": "Bilaspur",         "district": "Bilaspur",     "lat": 22.0796, "lon": 82.1391, "feed": "@11542",   "type": "CAAQMS", "aqi_base":  94},
    {"id": "durg",         "name": "Durg",             "district": "Durg",         "lat": 21.1904, "lon": 81.2849, "feed": "@11545",   "type": "Manual",  "aqi_base": 122},
    {"id": "raigarh",      "name": "Raigarh",          "district": "Raigarh",      "lat": 21.8974, "lon": 83.3966, "feed": "@13187",   "type": "CAAQMS", "aqi_base": 119},
    {"id": "jagdalpur",    "name": "Jagdalpur",        "district": "Bastar",       "lat": 19.0790, "lon": 82.0200, "feed": "@13188",   "type": "Manual",  "aqi_base":  62},
    {"id": "ambikapur",    "name": "Ambikapur",        "district": "Surguja",      "lat": 23.1167, "lon": 83.2000, "feed": "@13189",   "type": "Manual",  "aqi_base":  75},
    {"id": "rajnandgaon",  "name": "Rajnandgaon",      "district": "Rajnandgaon",  "lat": 21.0972, "lon": 81.0350, "feed": "@13190",   "type": "Manual",  "aqi_base":  85},
]

# ── AQI Breakpoints (CPCB India) ─────────────────────────────────────────────
AQI_CATEGORIES = [
    {"name": "Good",        "low": 0,   "high": 50,  "color": "#00e400", "health": "Minimal impact",                        "cig": 0.0},
    {"name": "Satisfactory","low": 51,  "high": 100, "color": "#ffff00", "health": "Minor breathing discomfort",             "cig": 0.5},
    {"name": "Moderate",    "low": 101, "high": 200, "color": "#ff7e00", "health": "Discomfort for asthmatic people",        "cig": 1.5},
    {"name": "Poor",        "low": 201, "high": 300, "color": "#ff0000", "health": "Breathing discomfort on prolonged exposure","cig": 3.0},
    {"name": "Very Poor",   "low": 301, "high": 400, "color": "#8f3f97", "health": "Respiratory illness on prolonged exposure","cig": 6.0},
    {"name": "Severe",      "low": 401, "high": 500, "color": "#7e0023", "health": "Affects even healthy people; serious",   "cig": 9.0},
]

# ── CPCB Air Pollution Limits (from air_pollution_limit.csv) ─────────────────
AIR_LIMITS = {
    "PM2.5": {"annual": 40,   "daily": 60,   "unit": "µg/m³"},
    "PM10":  {"annual": 60,   "daily": 100,  "unit": "µg/m³"},
    "NO2":   {"annual": 40,   "daily": 80,   "unit": "µg/m³"},
    "SO2":   {"annual": 50,   "daily": 80,   "unit": "µg/m³"},
    "CO":    {"1h": 4,        "8h": 2,       "unit": "mg/m³"},
    "O3":    {"1h": 180,      "8h": 100,     "unit": "µg/m³"},
    "NH3":   {"annual": 100,  "daily": 400,  "unit": "µg/m³"},
    "Pb":    {"annual": 0.5,  "daily": 1.0,  "unit": "µg/m³"},
}

# ── Noise Limits (from cpcb_noise_2026-03-13.json) ──────────────────────────
NOISE_LIMITS = {
    "Industrial":  {"day": 75, "night": 70},
    "Commercial":  {"day": 65, "night": 55},
    "Residential": {"day": 55, "night": 45},
    "Silent":      {"day": 50, "night": 40},
}

# ── Real Noise Readings from noise 1.csv + noise 2.csv ──────────────────────
NOISE_SITES = [
    {"name": "Telebandha Chowk",       "zone": "Commercial",  "lat": 21.2453, "lon": 81.6289, "max_dba": 77.88, "min_dba": 76.65},
    {"name": "Jaistambh Chowk",        "zone": "Commercial",  "lat": 21.2368, "lon": 81.6353, "max_dba": 76.74, "min_dba": 78.25},
    {"name": "Gole Bazar",             "zone": "Commercial",  "lat": 21.2315, "lon": 81.6301, "max_dba": 74.36, "min_dba": 74.65},
    {"name": "Pandri Market",          "zone": "Commercial",  "lat": 21.2211, "lon": 81.6456, "max_dba": 75.29, "min_dba": 70.69},
    {"name": "Kalibadi School",        "zone": "Silent",      "lat": 21.2487, "lon": 81.6212, "max_dba": 63.32, "min_dba": 60.72},
    {"name": "District Court",         "zone": "Silent",      "lat": 21.2345, "lon": 81.6201, "max_dba": 65.82, "min_dba": 64.21},
    {"name": "B.R. Ambedkar Hospital", "zone": "Silent",      "lat": 21.2490, "lon": 81.6355, "max_dba": 68.33, "min_dba": 64.39},
    {"name": "Avanti Vihar",           "zone": "Residential", "lat": 21.2289, "lon": 81.6523, "max_dba": 59.25, "min_dba": 56.65},
    {"name": "Samta Colony",           "zone": "Residential", "lat": 21.2560, "lon": 81.6401, "max_dba": 58.26, "min_dba": 57.36},
    {"name": "Purani Basti",           "zone": "Residential", "lat": 21.2165, "lon": 81.6356, "max_dba": 61.34, "min_dba": 62.68},
    {"name": "Siltara Area 1",         "zone": "Industrial",  "lat": 21.3502, "lon": 81.7890, "max_dba": 78.19, "min_dba": 76.78},
    {"name": "Siltara Area 2",         "zone": "Industrial",  "lat": 21.3550, "lon": 81.7940, "max_dba": 77.78, "min_dba": 75.55},
]

# ── Industry Coordinates (from geocoder.py logic – verified lat/lon) ─────────
INDUSTRY_DISTRICT_CENTERS = {
    "Raipur":       {"lat": 21.2514, "lon": 81.6296},
    "Korba":        {"lat": 22.3549, "lon": 82.7013},
    "Durg":         {"lat": 21.1904, "lon": 81.2849},
    "Bilaspur":     {"lat": 22.0796, "lon": 82.1391},
    "Raigarh":      {"lat": 21.8974, "lon": 83.3966},
    "Rajnandgaon":  {"lat": 21.0972, "lon": 81.0350},
    "Janjgir-Champa":{"lat": 22.0121, "lon": 82.5731},
    "Surguja":      {"lat": 23.1167, "lon": 83.2000},
    "Bastar":       {"lat": 19.0790, "lon": 82.0200},
}

def aqi_to_cigarettes(aqi: int) -> float:
    for cat in AQI_CATEGORIES:
        if cat["low"] <= aqi <= cat["high"]:
            frac = (aqi - cat["low"]) / max(cat["high"] - cat["low"], 1)
            next_idx = AQI_CATEGORIES.index(cat) + 1
            next_cig = AQI_CATEGORIES[next_idx]["cig"] if next_idx < len(AQI_CATEGORIES) else 12.0
            return round(cat["cig"] + frac * (next_cig - cat["cig"]), 1)
    return 9.0

def aqi_category(aqi: int) -> tuple:
    for cat in AQI_CATEGORIES:
        if cat["low"] <= aqi <= cat["high"]:
            return cat["name"], cat["color"]
    return "Severe", "#7e0023"

def pm25_to_aqi(pm25: float) -> int:
    """Convert PM2.5 µg/m³ to AQI using CPCB linear interpolation."""
    breakpoints = [(0,30,0,100),(30,60,100,200),(60,90,200,300),(90,120,300,400),(120,250,400,500)]
    for lo_c, hi_c, lo_a, hi_a in breakpoints:
        if lo_c <= pm25 <= hi_c:
            return int(lo_a + (pm25 - lo_c) / (hi_c - lo_c) * (hi_a - lo_a))
    return 500
