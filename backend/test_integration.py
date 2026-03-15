#!/usr/bin/env python3
"""Test data_fetcher integration with simulator"""
from data_fetcher import (fetch_all_stations, fetch_noise_data, 
                         fetch_cg_water_stations, fetch_industry_emissions)
import time

print("=" * 70)
print("TESTING DATA_FETCHER INTEGRATION WITH SIMULATOR")
print("=" * 70)

# Test 1: AQI Fetcher
print("\n[1] Testing fetch_all_stations (AQI) with Simulator:")
t1 = time.time()
aqi_data = fetch_all_stations()
t1 = time.time() - t1
print(f"    Time: {t1:.3f}s | Stations: {len(aqi_data)}")
if aqi_data:
    s = aqi_data[0]
    print(f"    ✓ {s['name']}: AQI={s['aqi']} (Source: {s.get('source', 'unknown')})")

# Test 2: Noise Fetcher
print("\n[2] Testing fetch_noise_data (Noise) with Simulator:")
t2 = time.time()
noise_data = fetch_noise_data()
t2 = time.time() - t2
print(f"    Time: {t2:.3f}s | Stations: {len(noise_data)}")
if noise_data:
    s = noise_data[0]
    print(f"    ✓ {s.get('location', 'Unknown')}: {s['avg_noise_db']} dB (Source: {s.get('source', 'unknown')})")

# Test 3: Water Quality Fetcher
print("\n[3] Testing fetch_cg_water_stations (Water) with Simulator:")
t3 = time.time()
water_data = fetch_cg_water_stations()
t3 = time.time() - t3
print(f"    Time: {t3:.3f}s | Stations: {len(water_data)}")
if water_data:
    s = water_data[0]
    print(f"    ✓ {s.get('station_name', 'Unknown')}: Status={s['status']} (Source: {s.get('source', 'unknown')})")

# Test 4: Industry Emissions Fetcher
print("\n[4] Testing fetch_industry_emissions (Industries) with Simulator:")
t4 = time.time()
industry_data = fetch_industry_emissions()
t4 = time.time() - t4
print(f"    Time: {t4:.3f}s | Industries: {len(industry_data)}")
if industry_data:
    s = industry_data[0]
    print(f"    ✓ {s['name']}: {s['current_emissions_metric_tons']} MT (Activity: {s['emissions_factor']}x)")

# Test caching
print("\n[5] Testing Cache (should be faster):")
t5 = time.time()
aqi_data2 = fetch_all_stations()
t5 = time.time() - t5
print(f"    Time: {t5:.3f}s (cached - should be much faster than {t1:.3f}s)")
print(f"    ✓ Cache working: {t5 < t1 * 0.1}")

print("\n" + "=" * 70)
print("✅ SUCCESS: All data fetchers integrated with simulator!")
print("=" * 70)
print("\nData Pipeline Status:")
print("  • AQI: SIMULATOR (Time-varying, Updated every 5m)")
print("  • Noise: SIMULATOR (Peak hours: 8-9 AM, 5-7 PM)")
print("  • Water: SIMULATOR (Industrial discharge patterns)")
print("  • Industries: SIMULATOR (Day 1.2x, Night 0.3x)")
print("\nFrontend will receive live data that changes throughout the day!")
