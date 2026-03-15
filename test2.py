import sys, traceback
sys.path.insert(0, r'c:\Users\ASUS\OneDrive\Desktop\prithvinet\backend')

print("Testing noise...")
from data_fetcher import fetch_noise_data, fetch_jaundice_data
noise = fetch_noise_data()
print(f"OK: {len(noise)} noise sites")
jd = fetch_jaundice_data()
print(f"OK: {len(jd)} jaundice outbreaks")

print("Testing forecast...")
try:
    from ai_forecast import run_forecast
    fc = run_forecast('raipur', 24)
    print(f"OK: {fc['method']} peak={fc['peak_aqi']}")
except Exception as e:
    traceback.print_exc()

print("Testing anomaly...")
try:
    from ai_anomaly import train_anomaly_model, detect_anomaly
    train_anomaly_model('korba')
    a = detect_anomaly('korba', 195, 230, 4.5)
    print(f"OK: anomaly={a['is_anomaly']}, severity={a['severity']}")
    print(f"   Source: {a['probable_cause'][:80]}")
except Exception as e:
    traceback.print_exc()

print("ALL DONE")
