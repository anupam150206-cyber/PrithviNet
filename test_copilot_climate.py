#!/usr/bin/env python3
"""Quick test of copilot climate description feature"""

import requests
import json
import time

API_URL = "http://localhost:8000/api/copilot"

test_queries = [
    {
        "query": "Reduce AQI by 50 points in Raipur",
        "current_aqi": 120,
        "pollution_type": "air"
    },
    {
        "query": "Improve water quality in Dantewada",
        "current_metric": 85,
        "pollution_type": "water"
    },
    {
        "query": "Reduce noise pollution in Bilaspur",
        "current_metric": 75,
        "pollution_type": "noise"
    }
]

print("=" * 70)
print("TESTING COPILOT CLIMATE DESCRIPTION FEATURE")
print("=" * 70)

for idx, query_data in enumerate(test_queries, 1):
    print(f"\n📌 Test {idx}: {query_data['query']}")
    print("-" * 70)
    
    try:
        response = requests.post(API_URL, json=query_data, timeout=15)
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get("is_error"):
                print(f"❌ Location Error: {data.get('message')}")
            else:
                print(f"\n🌍 CLIMATE DESCRIPTION:")
                print(f"   {data.get('climate_description', 'N/A')}")
                
                print(f"\n📊 METRICS:")
                print(f"   Current: {data.get('current_metric')} {query_data.get('pollution_type', 'unit')}")
                print(f"   Projected: {data.get('projected_metric')} {query_data.get('pollution_type', 'unit')}")
                print(f"   Change: {data.get('delta_metric')} ({data.get('reduction_pct')}%)")
                print(f"   Confidence: {data.get('confidence_pct')}%")
                
                print(f"\n✅ Affected Industries: {len(data.get('affected_industries', []))} found")
                for ind in data.get('affected_industries', [])[:2]:
                    print(f"   - {ind['name']} ({ind['type']})")
        else:
            print(f"❌ API Error: {response.status_code}")
            print(f"   {response.text}")
    
    except Exception as e:
        print(f"❌ Request Error: {str(e)}")
    
    print()

print("=" * 70)
print("✅ Climate Description Feature Test Complete")
print("=" * 70)
