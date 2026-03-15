#!/usr/bin/env python3
"""
Test Multi-Pollutant Copilot API Integration
Tests the unified air + water + noise analysis
"""

import asyncio
import json
import sys
sys.path.insert(0, './backend')

from ai_copilot import (
    fetch_real_water_data,
    fetch_real_noise_data,
    fetch_real_air_data,
    parse_and_run
)

# Load industries from JSON
try:
    with open('./data/cg_industries.json', 'r') as f:
        ALL_INDUSTRIES = json.load(f)
except:
    ALL_INDUSTRIES = [
        {"id": "IND001", "name": "BALCO Smelter", "type": "Aluminium", "district": "Korba"},
        {"id": "IND002", "name": "NTPC Korba", "type": "Thermal Power", "district": "Korba"},
        {"id": "IND004", "name": "Bhilai Steel Plant", "type": "Steel", "district": "Durg"},
    ]

# Color codes for terminal output
GREEN = '\033[92m'
YELLOW = '\033[93m'
RED = '\033[91m'
BLUE = '\033[94m'
RESET = '\033[0m'

def test_water_api():
    """Test water quality data fetching"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 1: Water Quality API (WQI)")
    print(f"{'='*60}{RESET}")
    
    try:
        data = fetch_real_water_data("Raipur")
        
        # Validate structure
        required_fields = ['BOD', 'DO', 'TDS', 'pH', 'Turbidity', 'WQI', 'quality_status']
        for field in required_fields:
            assert field in data, f"Missing field: {field}"
        
        # Print data
        print(f"{GREEN}✓ Water Data Retrieved:{RESET}")
        print(f"  BOD: {data['BOD']} mg/L")
        print(f"  DO: {data['DO']} mg/L")
        print(f"  TDS: {data['TDS']} mg/L")
        print(f"  pH: {data['pH']}")
        print(f"  Turbidity: {data['Turbidity']} NTU")
        print(f"  WQI (Calculated): {data['WQI']}")
        print(f"  Status: {data['quality_status']}")
        
        return True, data
    except Exception as e:
        print(f"{RED}✗ Water API Test Failed: {e}{RESET}")
        return False, None

def test_noise_api():
    """Test noise quality data fetching"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 2: Noise Quality API (dB)")
    print(f"{'='*60}{RESET}")
    
    try:
        data = fetch_real_noise_data("Raipur")
        
        # Validate structure
        required_fields = ['site_name', 'zone_type', 'current_dba', 'limit_dba', 'exceeds_limit', 'violation_severity']
        for field in required_fields:
            assert field in data, f"Missing field: {field}"
        
        # Print data
        print(f"{GREEN}✓ Noise Data Retrieved:{RESET}")
        print(f"  Site: {data['site_name']}")
        print(f"  Zone Type: {data['zone_type']}")
        print(f"  Current Level: {data['current_dba']} dB")
        print(f"  Zone Limit: {data['limit_dba']} dB")
        print(f"  Exceeds Limit: {data['exceeds_limit']}")
        if data['exceeds_limit']:
            print(f"  Violation Severity: {data['violation_severity']}")
        
        return True, data
    except Exception as e:
        print(f"{RED}✗ Noise API Test Failed: {e}{RESET}")
        return False, None

def test_air_api():
    """Test air quality data fetching"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 3: Air Quality API (AQI)")
    print(f"{'='*60}{RESET}")
    
    try:
        data = fetch_real_air_data("Raipur")
        
        # Validate structure
        required_fields = ['station_name', 'aqi', 'pm25', 'pm10', 'no2', 'so2', 'o3', 'co', 'category', 'health_impact']
        for field in required_fields:
            assert field in data, f"Missing field: {field}"
        
        # Print data
        print(f"{GREEN}✓ Air Data Retrieved:{RESET}")
        print(f"  Station: {data['station_name']}")
        print(f"  AQI: {data['aqi']}")
        print(f"  PM2.5: {data['pm25']} µg/m³")
        print(f"  PM10: {data['pm10']} µg/m³")
        print(f"  NO2: {data['no2']} ppb")
        print(f"  SO2: {data['so2']} ppb")
        print(f"  O3: {data['o3']} ppb")
        print(f"  CO: {data['co']} ppm")
        print(f"  Category: {data['category']}")
        print(f"  Health Impact: {data['health_impact']}")
        
        return True, data
    except Exception as e:
        print(f"{RED}✗ Air API Test Failed: {e}{RESET}")
        return False, None

def test_multi_pollutant_api():
    """Test multi-pollutant unified API"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 4: Multi-Pollutant Unified API")
    print(f"{'='*60}{RESET}")
    
    try:
        # Get some sample industries from the loaded list
        sample_industries = ALL_INDUSTRIES[:3] if ALL_INDUSTRIES else [
            {"id": "IND001", "name": "BALCO Smelter"},
            {"id": "IND002", "name": "NTPC Korba"},
            {"id": "IND004", "name": "Bhilai Steel Plant"},
        ]
        
        # Query that triggers multi-pollutant mode
        query = "What would happen if all industries in Raipur shutdown completely?"
        
        result = parse_and_run(
            query=query,
            industries=sample_industries,
            current_metric=105,  # Current AQI
            pollution_type="multi"
        )
        
        # Validate unified response structure
        required_fields = [
            'air_current_metric', 'air_projected_metric', 'air_delta_metric',
            'water_current_metric', 'water_projected_metric', 'water_delta_metric',
            'noise_current_metric', 'noise_projected_metric', 'noise_delta_metric',
            'trajectory', 'narrative'
        ]
        
        for field in required_fields:
            assert field in result, f"Missing field: {field}"
        
        # Print unified results
        print(f"{GREEN}✓ Multi-Pollutant Data Retrieved:{RESET}")
        print(f"\n  {YELLOW}AIR QUALITY (AQI){RESET}")
        print(f"    Current: {result['air_current_metric']}")
        print(f"    Projected: {result['air_projected_metric']}")
        print(f"    Δ: {result['air_delta_metric']}")
        
        print(f"\n  {YELLOW}WATER QUALITY (WQI){RESET}")
        print(f"    Current: {result['water_current_metric']}")
        print(f"    Projected: {result['water_projected_metric']}")
        print(f"    Δ: {result['water_delta_metric']}")
        
        print(f"\n  {YELLOW}NOISE (dB){RESET}")
        print(f"    Current: {result['noise_current_metric']}")
        print(f"    Projected: {result['noise_projected_metric']}")
        print(f"    Δ: {result['noise_delta_metric']}")
        
        print(f"\n  {YELLOW}TRAJECTORY (8-day projection){RESET}")
        if result['trajectory']:
            print(f"    Days included: {len(result['trajectory'])}")
            for i, day_data in enumerate(result['trajectory'][:3]):  # Show first 3 days
                print(f"    Day {i}: AQI={day_data.get('aqi', 'N/A')}, WQI={day_data.get('wqi', 'N/A')}, dB={day_data.get('db', 'N/A')}")
            if len(result['trajectory']) > 3:
                print(f"    ... and {len(result['trajectory']) - 3} more days")
        
        print(f"\n  {YELLOW}NARRATIVE (first 200 chars){RESET}")
        narrative_preview = result['narrative'][:200] if result['narrative'] else "N/A"
        print(f"    {narrative_preview}...")
        
        return True, result
    except Exception as e:
        print(f"{RED}✗ Multi-Pollutant API Test Failed: {e}{RESET}")
        import traceback
        traceback.print_exc()
        return False, None

def main():
    """Run all tests"""
    print(f"\n{YELLOW}{'='*60}")
    print("Multi-Pollutant Copilot API Test Suite")
    print(f"{'='*60}{RESET}")
    
    results = []
    
    # Test 1: Water API
    success, water_data = test_water_api()
    results.append(("Water API", success))
    
    # Test 2: Noise API
    success, noise_data = test_noise_api()
    results.append(("Noise API", success))
    
    # Test 3: Air API
    success, air_data = test_air_api()
    results.append(("Air API", success))
    
    # Test 4: Multi-Pollutant API
    success, multi_data = test_multi_pollutant_api()
    results.append(("Multi-Pollutant API", success))
    
    # Summary
    print(f"\n{BLUE}{'='*60}")
    print("TEST SUMMARY")
    print(f"{'='*60}{RESET}")
    
    passed = sum(1 for _, success in results if success)
    total = len(results)
    
    for test_name, success in results:
        status = f"{GREEN}✓ PASS{RESET}" if success else f"{RED}✗ FAIL{RESET}"
        print(f"{test_name}: {status}")
    
    print(f"\n{YELLOW}Total: {passed}/{total} tests passed{RESET}")
    
    if passed == total:
        print(f"{GREEN}All tests passed! Multi-pollutant API is working correctly.{RESET}")
    else:
        print(f"{RED}Some tests failed. Please review the output above.{RESET}")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
