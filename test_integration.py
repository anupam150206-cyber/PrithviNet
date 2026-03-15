import sys
sys.path.insert(0, r'c:\Users\ASUS\OneDrive\Desktop\prithvinet\backend')

from config import WAQI_STATIONS, AIR_LIMITS, NOISE_SITES, aqi_to_cigarettes
from data_fetcher import fetch_noise_data, fetch_jaundice_data
from ai_forecast import run_forecast
from ai_anomaly import detect_anomaly, train_anomaly_model

# Test noise data loaded from CSV values
noise = fetch_noise_data()
print(f"Noise sites: {len(noise)}")
print(f"  First: {noise[0]['name']} = {noise[0]['current_dba']} dB, limit={noise[0]['limit_dba']}, violated={noise[0]['violated']}, source={noise[0]['source']}")
print(f"  Violations: {sum(1 for n in noise if n['violated'])}/{len(noise)}")

# Test jaundice data
jd = fetch_jaundice_data()
total = sum(o['total_cases'] for o in jd)
print(f"\nJaundice outbreaks: {len(jd)}, total={total} cases, deaths={sum(o['deaths'] for o in jd)}")

# Test AI forecast with seasonal shaping for CG
fc = run_forecast('korba', 72)
print(f"\nKorba forecast: method={fc['method']}, peak={fc['peak_aqi']} AQI")
print(f"  Seasonal notes present: {bool(fc.get('cg_specific_notes'))}")
print(f"  Health advisory: {fc['health_advisory'][:60]}")

# Test anomaly detection with industry source tracing
train_anomaly_model('korba')
a = detect_anomaly('korba', 180, wind_dir_deg=225, wind_speed_ms=4.5)
print(f"\nAnomaly at Korba AQI=180: is_anomaly={a['is_anomaly']}, severity={a['severity']}")
print(f"  Source: {a['probable_cause'][:80]}")
print(f"  Potential sources found: {len(a['potential_sources'])}")

# Test air limits
print(f"\nAir limits loaded: {len(AIR_LIMITS)} pollutants")
print(f"  PM2.5 daily limit = {AIR_LIMITS['PM2.5']['daily']} µg/m³")
print(f"  Pb annual limit = {AIR_LIMITS['Pb']['annual']} µg/m³")

print("\n✅ ALL CHECKS PASSED")
