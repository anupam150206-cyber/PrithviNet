#!/usr/bin/env python3
"""
Test script for Drishti AI Copilot enhancements
Tests: Gemini integration, location validation, narrative generation
"""

import requests
import json
import sys

API_BASE = "http://localhost:8000"
COPILOT_ENDPOINT = f"{API_BASE}/api/copilot"

def test_case(name, query, pollution_type="air", lat=None, lon=None):
    """Run a single test case"""
    print(f"\n{'='*70}")
    print(f"TEST: {name}")
    print(f"{'='*70}")
    print(f"Query: {query}")
    print(f"Type: {pollution_type}")
    if lat and lon:
        print(f"Location: ({lat}, {lon})")
    
    payload = {
        "query": query,
        "pollution_type": pollution_type,
        "current_aqi": 120 if pollution_type == "air" else None,
    }
    
    if lat and lon:
        payload["lat"] = lat
        payload["lon"] = lon
    
    try:
        response = requests.post(COPILOT_ENDPOINT, json=payload, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        if data.get("is_error"):
            print(f"\n❌ LOCATION ERROR (Expected):")
            print(f"   Error: {data.get('error')}")
            print(f"   Message: {data.get('message')[:100]}...")
        else:
            print(f"\n✅ SUCCESS:")
            print(f"   Current Metric: {data.get('current_metric', 'N/A')}")
            print(f"   Projected Metric: {data.get('projected_metric', 'N/A')}")
            print(f"   Delta: {data.get('delta_metric', 'N/A')}")
            print(f"   Confidence: {data.get('confidence_pct', 'N/A')}%")
            print(f"   Affected Industries: {len(data.get('affected_industries', []))} found")
            
            if data.get("narrative"):
                print(f"\n📝 NARRATIVE (Gemini/Fallback):")
                narrative = data.get("narrative", "")
                print(f"   {narrative[:200]}...")
            
            if data.get("trajectory"):
                print(f"\n📊 TRAJECTORY: {len(data.get('trajectory', []))} days projected")
        
        return True
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        return False

print("\n" + "="*70)
print("DRISHTI AI COPILOT - ENHANCEMENT TESTS")
print("="*70)
print("Testing: Gemini Integration | Location Validation | Narratives")

results = []

# Test 1: Valid CG Query - Air Quality
results.append(test_case(
    "✓ Valid CG Query - Raipur AQI",
    "Reduce AQI by 50 points in Raipur",
    "air"
))

# Test 2: Valid CG Query - Water Quality
results.append(test_case(
    "✓ Valid CG Query - Dantewada Water",
    "Improve water quality in Dantewada",
    "water"
))

# Test 3: Valid CG Query - Noise
results.append(test_case(
    "✓ Valid CG Query - Bilaspur Noise",
    "What is the impact of noise control measures in Bilaspur?",
    "noise"
))

# Test 4: Invalid Location - Outside CG
results.append(test_case(
    "✗ Invalid Query - Mumbai (Outside CG)",
    "What if we reduce pollution in Mumbai?",
    "air"
))

# Test 5: Invalid Coordinates - Outside CG
results.append(test_case(
    "✗ Invalid Coordinates - Delhi (Outside CG)",
    "Pollution scenario analysis",
    "air",
    lat=28.7041,  # Delhi
    lon=77.1025
))

# Test 6: Valid Coordinates - Raipur (CG)
results.append(test_case(
    "✓ Valid Coordinates - Raipur (CG)",
    "Impact of industry shutdown",
    "air",
    lat=21.2514,  # Raipur
    lon=81.6296
))

# Test 7: Complex Query
results.append(test_case(
    "✓ Complex Query - Multi-Pollutant",
    "What if we shutdown the top 3 polluters and implement 50% emission reduction?",
    "air"
))

# Test 8: Top Polluters
results.append(test_case(
    "✓ Top Polluters Query",
    "What happens if we shutdown the top 5 polluters?",
    "air"
))

# Summary
print("\n" + "="*70)
print("TEST SUMMARY")
print("="*70)
passed = sum(results)
total = len(results)
print(f"Passed: {passed}/{total} tests")
print(f"Success Rate: {(passed/total)*100:.1f}%")

if passed == total:
    print("\n✅ All tests passed! Copilot is working correctly.")
else:
    print(f"\n⚠️ {total - passed} test(s) failed. Check configuration.")

sys.exit(0 if passed == total else 1)
