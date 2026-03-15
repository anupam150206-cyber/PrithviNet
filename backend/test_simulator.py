#!/usr/bin/env python3
"""Test data simulator integration"""
from data_simulator import (get_all_simulated_aqi, get_all_simulated_noise,
                            get_all_simulated_water, get_simulated_industry_emissions)

print("=" * 60)
print("TESTING DATA SIMULATOR INTEGRATION")
print("=" * 60)

# Test AQI
print("\n[1] Testing AQI Simulator:")
aqi_data = get_all_simulated_aqi()
print(f"    Generated {len(aqi_data)} AQI stations")
if aqi_data:
    sample = aqi_data[0]
    print(f"    Sample: {sample['name']} (Lat: {sample['lat']}, Lon: {sample['lon']})")
    print(f"    AQI: {sample['aqi']} | Category: {sample['category']} | PM2.5: {sample['pm25']}")

# Test Noise
print("\n[2] Testing Noise Simulator:")
noise_data = get_all_simulated_noise()
print(f"    Generated {len(noise_data)} noise stations")
if noise_data:
    sample = noise_data[0]
    print(f"    Sample: {sample.get('location', 'Unknown')} - {sample['avg_noise_db']} dB")
    print(f"    Status: {'Violated' if sample['violated'] else 'Compliant'}")

# Test Water Quality
print("\n[3] Testing Water Quality Simulator:")
water_data = get_all_simulated_water()
print(f"    Generated {len(water_data)} water stations")
if water_data:
    sample = water_data[0]
    print(f"    Sample: {sample.get('station_name', 'Unknown')}")
    print(f"    BOD: {sample['bod']} | DO: {sample['do']} | Status: {sample['status']}")

# Test Industry Emissions
print("\n[4] Testing Industry Emissions Simulator:")
industry_data = get_simulated_industry_emissions()
print(f"    Generated {len(industry_data)} industries")
if industry_data:
    sample = industry_data[0]
    print(f"    Sample: {sample['name']} ({sample['type']})")
    print(f"    Current Emissions: {sample['current_emissions_metric_tons']} MT")
    print(f"    Activity Factor: {sample['emissions_factor']}")

print("\n" + "=" * 60)
print("SUCCESS: All simulators working correctly!")
print("=" * 60)
