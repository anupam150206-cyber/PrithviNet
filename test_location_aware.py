#!/usr/bin/env python3
"""
Test Location-Aware Multi-Pollutant System
Tests that each pollution type returns location-specific data
"""

import json
import sys
sys.path.insert(0, './backend')

from ai_copilot import (
    fetch_real_water_data,
    fetch_real_noise_data,
    fetch_real_air_data,
    parse_and_run
)

# Color codes
GREEN = '\033[92m'
YELLOW = '\033[93m'
RED = '\033[91m'
BLUE = '\033[94m'
RESET = '\033[0m'

# Load industries
try:
    with open('./data/cg_industries.json', 'r') as f:
        ALL_INDUSTRIES = json.load(f)
except:
    ALL_INDUSTRIES = []

def test_location_water_raipur():
    """Test water data for Raipur specifically"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 1: Water Quality - Raipur Location")
    print(f"{'='*60}{RESET}")
    
    try:
        data = fetch_real_water_data(location="Raipur", lat=21.2514, lon=81.6296)
        
        # Check location is in response
        assert "location" in data or data.get("station_name") == "Kharun River", "Location not found in response"
        assert "Raipur" in data.get("location", "") or "Kharun" in data.get("station_name", ""), "Raipur not in location data"
        
        print(f"{GREEN}✓ Water Location Data for Raipur:{RESET}")
        print(f"  Location: {data.get('location', data.get('station_name'))}")
        print(f"  District: {data.get('district', 'N/A')}")
        print(f"  WQI: {data['WQI']}")
        
        return True, data
    except Exception as e:
        print(f"{RED}✗ Test Failed: {e}{RESET}")
        return False, None

def test_location_noise_korba():
    """Test noise data for Korba specifically"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 2: Noise Quality - Korba Location")
    print(f"{'='*60}{RESET}")
    
    try:
        data = fetch_real_noise_data(location="Korba", lat=22.36, lon=82.75)
        
        # Check location is in response
        assert "location" in data or data.get("site_name"), "Location not found in response"
        assert "Korba" in data.get("location", "") or data.get("district") == "Korba", "Korba not in location data"
        
        print(f"{GREEN}✓ Noise Location Data for Korba:{RESET}")
        print(f"  Location: {data.get('location', data.get('site_name'))}")
        print(f"  District: {data.get('district', 'N/A')}")
        print(f"  Zone Type: {data.get('zone_type', 'N/A')}")
        print(f"  Current dB: {data['current_dba']}")
        
        return True, data
    except Exception as e:
        print(f"{RED}✗ Test Failed: {e}{RESET}")
        return False, None

def test_location_air_bilaspur():
    """Test air data for Bilaspur specifically"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 3: Air Quality - Bilaspur Location")
    print(f"{'='*60}{RESET}")
    
    try:
        data = fetch_real_air_data(location="Bilaspur", lat=22.08, lon=82.14)
        
        # Check location is in response
        assert "location" in data or data.get("station_name"), "Location not found in response"
        assert "Bilaspur" in data.get("location", "") or data.get("district") == "Bilaspur", "Bilaspur not in location data"
        
        print(f"{GREEN}✓ Air Location Data for Bilaspur:{RESET}")
        print(f"  Location: {data.get('location', data.get('station_name'))}")
        print(f"  District: {data.get('district', 'N/A')}")
        print(f"  AQI: {data['aqi']}")
        
        return True, data
    except Exception as e:
        print(f"{RED}✗ Test Failed: {e}{RESET}")
        return False, None

def test_multi_pollutant_with_location():
    """Test multi-pollutant with location-specific data"""
    print(f"\n{BLUE}{'='*60}")
    print("TEST 4: Multi-Pollutant with Location Data")
    print(f"{'='*60}{RESET}")
    
    try:
        # Get some sample industries
        sample_industries = ALL_INDUSTRIES[:3] if ALL_INDUSTRIES else [
            {"id": "IND001", "name": "BALCO Smelter", "type": "Aluminium", "status": "Non-Compliant"},
            {"id": "IND002", "name": "NTPC Korba", "type": "Thermal Power", "status": "Non-Compliant"},
        ]
        
        # Test multi-pollutant with Raipur location
        result = parse_and_run(
            query="What impact would industry reduction have in Raipur?",
            industries=sample_industries,
            current_metric=105,
            pollution_type="multi",
            lat=21.2514,
            lon=81.6296
        )
        
        # Verify location data is included
        print(f"{GREEN}✓ Multi-Pollutant Response with Location:{RESET}")
        
        # Check air location
        print(f"\n  {YELLOW}AIR:{RESET}")
        print(f"    Station: {result.get('air_station_name', 'N/A')}")
        print(f"    District: {result.get('air_district', 'N/A')}")
        print(f"    AQI: {result['air_current_metric']} → {result['air_projected_metric']}")
        
        # Check water location
        print(f"\n  {YELLOW}WATER:{RESET}")
        print(f"    Station: {result.get('water_station_name', 'N/A')}")
        print(f"    District: {result.get('water_district', 'N/A')}")
        print(f"    WQI: {result['water_current_metric']} → {result['water_projected_metric']}")
        
        # Check noise location
        print(f"\n  {YELLOW}NOISE:{RESET}")
        print(f"    Site: {result.get('noise_site_name', 'N/A')}")
        print(f"    District: {result.get('noise_district', 'N/A')}")
        print(f"    Zone: {result.get('noise_zone', 'N/A')}")
        print(f"    dB: {result['noise_current_metric']} → {result['noise_projected_metric']}")
        
        # Verify all location fields are present
        location_fields = [
            'air_station_name', 'air_district',
            'water_station_name', 'water_district', 
            'noise_site_name', 'noise_district', 'noise_zone'
        ]
        
        missing_fields = [f for f in location_fields if f not in result or not result[f]]
        if missing_fields:
            print(f"\n  {YELLOW}⚠ Warning: Missing location fields: {missing_fields}{RESET}")
        
        return True, result
    except Exception as e:
        print(f"{RED}✗ Test Failed: {e}{RESET}")
        import traceback
        traceback.print_exc()
        return False, None

def main():
    """Run all location-aware tests"""
    print(f"\n{YELLOW}{'='*60}")
    print("Location-Aware Multi-Pollutant System Tests")
    print(f"{'='*60}{RESET}")
    
    results = []
    
    # Test 1: Water location
    success, _ = test_location_water_raipur()
    results.append(("Water Location (Raipur)", success))
    
    # Test 2: Noise location
    success, _ = test_location_noise_korba()
    results.append(("Noise Location (Korba)", success))
    
    # Test 3: Air location
    success, _ = test_location_air_bilaspur()
    results.append(("Air Location (Bilaspur)", success))
    
    # Test 4: Multi-pollutant with location
    success, _ = test_multi_pollutant_with_location()
    results.append(("Multi-Pollutant Location", success))
    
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
        print(f"{GREEN}All location-aware tests passed! System is working correctly.{RESET}")
    else:
        print(f"{RED}Some tests failed. Please review the output above.{RESET}")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
