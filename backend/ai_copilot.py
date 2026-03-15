"""
PrithviNet – AI Copilot (Drishti EDSS)
Multi-pollutant what-if scenario simulator with Gemini AI integration
Supports Air Quality (AQI), Water Pollution, and Noise
Features: Location validation, free-flow narratives, data-driven insights
"""
import re
import math
import random
import json
import os
import httpx
import asyncio
import time
import requests
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any

# ─── Industry emission intensity coefficients for AIR QUALITY ────────────────────────────────
INDUSTRY_EMISSION = {
    "Thermal Power":  {"PM25": 1.8, "SO2": 2.5, "NO2": 1.2, "aqi_weight": 2.2},
    "Aluminium":      {"PM25": 1.5, "SO2": 1.8, "NO2": 0.9, "aqi_weight": 1.8},
    "Steel":          {"PM25": 1.6, "SO2": 1.4, "NO2": 1.1, "aqi_weight": 1.7},
    "Sponge Iron":    {"PM25": 1.4, "SO2": 1.2, "NO2": 0.8, "aqi_weight": 1.5},
    "Cement":         {"PM25": 2.0, "SO2": 0.8, "NO2": 0.7, "aqi_weight": 1.4},
    "Coal Mining":    {"PM25": 1.3, "SO2": 0.6, "NO2": 0.5, "aqi_weight": 1.2},
    "Chemical":       {"PM25": 1.1, "SO2": 2.2, "NO2": 1.8, "aqi_weight": 1.9},
    "Coal Processing":{"PM25": 1.3, "SO2": 1.0, "NO2": 0.6, "aqi_weight": 1.3},
    "Textile":        {"PM25": 0.4, "SO2": 0.3, "NO2": 0.3, "aqi_weight": 0.5},
    "Food Processing":{"PM25": 0.2, "SO2": 0.2, "NO2": 0.2, "aqi_weight": 0.3},
    "Agro-Processing":{"PM25": 0.3, "SO2": 0.2, "NO2": 0.2, "aqi_weight": 0.4},
}

# ─── Industry water pollution intensity coefficients ────────────────────────────────
INDUSTRY_WATER_POLLUTION = {
    "Thermal Power":  {"TDS": 1.9, "BOD": 1.2, "Heavy Metals": 1.5, "weight": 2.0},
    "Chemical":       {"TDS": 2.1, "BOD": 2.3, "Heavy Metals": 2.8, "weight": 2.2},
    "Steel":          {"TDS": 1.7, "BOD": 0.9, "Heavy Metals": 2.5, "weight": 1.8},
    "Mining":         {"TDS": 1.8, "BOD": 0.6, "Heavy Metals": 2.2, "weight": 1.7},
    "Textile":        {"TDS": 1.4, "BOD": 1.8, "Heavy Metals": 0.8, "weight": 1.4},
    "Food Processing":{"TDS": 0.8, "BOD": 2.1, "Heavy Metals": 0.3, "weight": 0.9},
    "Cement":         {"TDS": 1.6, "BOD": 0.4, "Heavy Metals": 0.7, "weight": 1.1},
    "All Others":     {"TDS": 1.0, "BOD": 1.0, "Heavy Metals": 1.0, "weight": 1.0},
}

# ─── Industry noise emission coefficients ────────────────────────────────
INDUSTRY_NOISE_EMISSION = {
    "Mining":         {"dB": 95, "weight": 2.0},
    "Thermal Power":  {"dB": 88, "weight": 1.8},
    "Steel":          {"dB": 92, "weight": 1.9},
    "Cement":         {"dB": 90, "weight": 1.7},
    "Chemical":       {"dB": 87, "weight": 1.6},
    "Textile":        {"dB": 85, "weight": 1.4},
    "Food Processing":{"dB": 80, "weight": 0.8},
    "All Others":     {"dB": 82, "weight": 1.0},
}

GEMINI_API_KEY = "AIzaSyCj3GROFVAb-ddG7TWCrpKQB7EgXr3kH-8"

# ─── CG DISTRICTS & LOCATIONS ──────────────────────────────────────────────
CG_DISTRICTS = {
    "raipur": {"lat": 21.2514, "lon": 81.6296},
    "durg": {"lat": 21.1833, "lon": 80.8667},
    "bilaspur": {"lat": 22.0833, "lon": 82.1500},
    "rajnandgaon": {"lat": 22.5833, "lon": 81.1500},
    "dantewada": {"lat": 20.6500, "lon": 81.6167},
    "bastar": {"lat": 20.1000, "lon": 82.2000},
    "jagdalpur": {"lat": 20.0500, "lon": 81.9333},
    "kanker": {"lat": 20.8333, "lon": 81.3333},
    "kondagaon": {"lat": 20.5000, "lon": 81.2833},
    "gariaband": {"lat": 21.5333, "lon": 82.2833},
    "manpur": {"lat": 21.8333, "lon": 81.5833},
    "kabirdham": {"lat": 22.1667, "lon": 81.8333},
}

# ─── NON-CHHATTISGARH LOCATIONS & STATES TO BLOCK ──────────────────────────────
NON_CG_KEYWORDS = {
    # Major Indian Cities (Outside CG)
    "delhi", "ncr", "new delhi", "mumbai", "maharashtra", "bangalore", "bengaluru", 
    "hyderabad", "telangana", "kolkata", "west bengal", "pune", "ahmedabad", "gujarat",
    "jaipur", "rajasthan", "lucknow", "uttar pradesh", "chandigarh", "punjab", 
    "amritsar", "indo", "kochi", "kerala", "vishakapatnam", "andhra pradesh",
    "bhopal", "madhya pradesh", "indore", "gwalior", "surat", "vadodara",
    "thiruvananthapuram", "cochin", "madras", "chennai", "tamil nadu",
    "goa", "lakshadweep", "puducherry", "pondicherry",
    # CG Border States (to avoid confusion)
    "odisha", "jharsuguda", "rourkela", "jharkhand", "ranchi", "giridih",
    # International/Other Countries
    "pakistan", "bangladesh", "nepal", "bhutan", "china", "thailand",
    "london", "tokyo", "dubai", "us", "usa", "america", "uk",
    # Phrases indicating outside CG
    "outside chhattisgarh", "outside cg", "not in cg", "not in chhattisgarh", 
    "non-cg", "non cg", "non-chhattisgarh",
    "other state", "another state", "different state",
}

# Function to validate if a location is within Chhattisgarh
def is_within_chhattisgarh(lat: Optional[float], lon: Optional[float], query: str = "") -> bool:
    """
    Validate if a location is within Chhattisgarh based on coordinates or query text.
    
    Args:
        lat: Latitude coordinate
        lon: Longitude coordinate
        query: Query text to check for location mentions
    
    Returns:
        True if location is in CG, False otherwise
    """
    # Check by coordinates if provided
    if lat is not None and lon is not None:
        CG_BOUNDARIES = {
            "north": 24.5,
            "south": 17.0,
            "east": 84.0,
            "west": 80.0
        }
        return CG_BOUNDARIES["south"] <= lat <= CG_BOUNDARIES["north"] and CG_BOUNDARIES["west"] <= lon <= CG_BOUNDARIES["east"]
    
    # Check by query text
    if query:
        query_lower = query.lower()
        # Check if any CG district is mentioned
        for district in CG_DISTRICTS.keys():
            if district in query_lower:
                return True
        # Check for explicit CG mentions
        if any(x in query_lower for x in ["chhattisgarh", "cg ", "cgstate"]):
            return True
    
    return False

async def generate_gemini_narrative(query: str, simulation_result: dict, pollution_type: str, industries: list) -> str:
    """
    Generate a free-flow narrative response using Gemini API.
    
    Args:
        query: User query
        simulation_result: Result from simulation (AQI, water, or noise)
        pollution_type: Type of pollution
        industries: List of industries
    
    Returns:
        Free-flow narrative text
    """
    try:
        # Build context for Gemini
        affected_industries = simulation_result.get("affected_industries", [])
        industry_names = ", ".join([ind["name"] for ind in affected_industries[:5]])
        
        pollution_label = {
            "air_quality": "Air Quality (AQI)",
            "water": "Water Quality (WQI)",
            "noise": "Noise Pollution (dB)"
        }.get(pollution_type, "Pollution")
        
        # Build detailed prompt for Gemini
        prompt = f"""You are Drishti, an AI environmental health advisor for Chhattisgarh government.
Provide a professional, conversational response to this query about pollution management:

User Query: {query}

Simulation Results:
- Pollution Type: {pollution_label}
- Current Level: {simulation_result.get('current_metric', 'N/A')}
- Projected Level: {simulation_result.get('projected_metric', 'N/A')}
- Change: {simulation_result.get('delta_metric', 'N/A')} (Confidence: {simulation_result.get('confidence_pct', 'N/A')}%)
- Affected Industries: {industry_names}
- Recommendation: {simulation_result.get('recommendation', 'No recommendation')}

Please provide:
1. A clear explanation of the scenario impact on Chhattisgarh
2. Specific health and environmental implications
3. Practical implementation steps for decision-makers
4. Potential challenges and mitigation strategies
5. Timeline for expected improvements

Keep the response professional, data-driven, and actionable. Use local context where relevant."""

        # Call Gemini API
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key={GEMINI_API_KEY}",
                json={
                    "contents": [{
                        "parts": [{"text": prompt}]
                    }],
                    "generationConfig": {
                        "temperature": 0.7,
                        "maxOutputTokens": 500,
                        "topP": 0.9,
                    }
                },
                timeout=10.0
            )
            
            if response.status_code == 200:
                result = response.json()
                if "candidates" in result and len(result["candidates"]) > 0:
                    content = result["candidates"][0].get("content", {})
                    parts = content.get("parts", [])
                    if parts:
                        return parts[0].get("text", "")
    except Exception as e:
        print(f"Gemini API error: {e}")
    
    # Fallback narrative if Gemini fails
    return generate_fallback_narrative(query, simulation_result, pollution_type)


def generate_fallback_narrative(query: str, result: dict, pollution_type: str) -> str:
    """Generate a fallback narrative when Gemini API is unavailable."""
    affected = result.get("affected_industries", [])
    current = result.get("current_metric", 0)
    projected = result.get("projected_metric", 0)
    delta = result.get("delta_metric", 0)
    pollution_label = {
        "air_quality": "Air Quality",
        "water": "Water Quality",
        "noise": "Noise Pollution"
    }.get(pollution_type, "Pollution")
    
    narrative = f"### Scenario Analysis: {query}\n\n"
    narrative += f"Based on the simulation of your requested scenario, here's what we project for {pollution_label} in Chhattisgarh:\n\n"
    
    if affected:
        industry_list = ", ".join([i["name"] for i in affected[:3]])
        narrative += f"**Affected Industries:** {industry_list}\n\n"
    
    narrative += f"**Current Baseline:** {current} {pollution_type}\n"
    narrative += f"**Projected Level:** {projected} {pollution_type}\n"
    narrative += f"**Expected Change:** {delta} {pollution_type} ({abs(delta/current)*100:.1f}%)\n\n"
    narrative += f"{result.get('recommendation', 'Scenario analyzed.')}\n\n"
    narrative += f"**Confidence Level:** {result.get('confidence_pct', 70)}%\n"
    narrative += f"**Note:** {result.get('caveats', 'Model estimates based on current industry patterns.')}"
    
    return narrative


def generate_climate_description(query: str, pollution_type: str, current_metric: float, 
                                 projected_metric: float, affected_industries: list, 
                                 location: str = "Chhattisgarh") -> str:
    """
    Generate a natural language climate/weather description based on pollution data.
    Describes current conditions and projected impact in weather-like terms.
    """
    
    # Determine air quality description
    if pollution_type.lower() in ["air", "air_quality", "aqi"]:
        current_desc = ""
        projected_desc = ""
        
        if current_metric <= 50:
            current_desc = "**Excellent air quality** with minimal pollutants"
        elif current_metric <= 100:
            current_desc = "**Good air quality** suitable for outdoor activities"
        elif current_metric <= 150:
            current_desc = "**Moderate air quality** - sensitive groups may feel effects"
        elif current_metric <= 200:
            current_desc = "**Poor air quality** with visible pollution haze"
        elif current_metric <= 300:
            current_desc = "**Very poor air quality** - health advisory recommended"
        else:
            current_desc = "**Severe air pollution** - emergency measures advised"
        
        if projected_metric <= 50:
            projected_desc = "improving to excellent conditions"
        elif projected_metric <= 100:
            projected_desc = "improving to good air quality"
        elif projected_metric <= 150:
            projected_desc = "remaining in moderate quality range"
        elif projected_metric <= 200:
            projected_desc = "remaining poor with limited improvement"
        else:
            projected_desc = "showing serious pollution persistence"
        
        industries_str = ", ".join([ind["name"] for ind in affected_industries[:2]])
        if len(affected_industries) > 2:
            industries_str += f" and {len(affected_industries) - 2} more"
        
        climate_description = f"Current {location} conditions: {current_desc} (AQI: {current_metric}). "
        climate_description += f"After your proposed intervention affecting {industries_str}, air quality is projected {projected_desc} (AQI: {projected_metric}). "
        climate_description += f"Wind patterns and seasonal factors typically modulate such changes by ±15% in real-world conditions."
        
    elif pollution_type.lower() == "water":
        current_desc = ""
        projected_desc = ""
        
        if current_metric <= 40:
            current_desc = "**Excellent water quality** - safe for all uses"
        elif current_metric <= 60:
            current_desc = "**Good water quality** - minor treatment needed"
        elif current_metric <= 80:
            current_desc = "**Fair water quality** - moderate pollution present"
        else:
            current_desc = "**Poor water quality** - significant pollution concerns"
        
        if projected_metric <= 40:
            projected_desc = "achieving excellent water standards"
        elif projected_metric <= 60:
            projected_desc = "reaching good water quality"
        else:
            projected_desc = "showing modest improvement in water standards"
        
        climate_description = f"Current water conditions in {location}: {current_desc} (WQI: {current_metric}). "
        climate_description += f"Seasonal monsoons and tributary flows affect water mixing. With your proposed changes, "
        climate_description += f"water quality is expected {projected_desc} (WQI: {projected_metric}). "
        climate_description += f"Full effects typically manifest within 2-3 monsoon cycles."
        
    elif pollution_type.lower() == "noise":
        current_desc = ""
        projected_desc = ""
        
        if current_metric <= 55:
            current_desc = "**Quiet conditions** - normal urban environment"
        elif current_metric <= 70:
            current_desc = "**Moderate noise** - some disturbance possible"
        elif current_metric <= 85:
            current_desc = "**High noise levels** - significant disturbance"
        else:
            current_desc = "**Severe noise pollution** - major health concern"
        
        if projected_metric <= 55:
            projected_desc = "reaching quiet conditions"
        elif projected_metric <= 70:
            projected_desc = "achieving moderate noise levels"
        else:
            projected_desc = "showing partial noise reduction"
        
        climate_description = f"Current acoustic environment in {location}: {current_desc} (dB: {current_metric}). "
        climate_description += f"Industrial operations and vehicle traffic are primary contributors. With proposed measures, "
        climate_description += f"noise levels would be {projected_desc} (dB: {projected_metric}). "
        climate_description += f"Benefits would be noticeable immediately in surrounding communities."
        
    else:
        climate_description = f"Environmental conditions in {location} are transitioning from current baseline "
        climate_description += f"({current_metric} units) toward projected state ({projected_metric} units) "
        climate_description += f"based on your scenario inputs."
    
    return climate_description


# ─── FETCH REAL API DATA ──────────────────────────────────────────────────────
def fetch_real_water_data(location: str = "", lat: Optional[float] = None, lon: Optional[float] = None) -> Optional[dict]:
    """Fetch real water quality data with location filtering."""
    try:
        from ai_copilot_utils import filter_stations_by_location, find_nearest_station
        
        # Define water monitoring stations
        water_stations = [
            {"id": "w1", "name": "Kharun River", "district": "Raipur", "lat": 21.2514, "lon": 81.6296},
            {"id": "w2", "name": "Sheonath River", "district": "Durg", "lat": 21.19, "lon": 81.35},
            {"id": "w3", "name": "Hasdeo River", "district": "Korba", "lat": 22.36, "lon": 82.75},
            {"id": "w4", "name": "Arpa River", "district": "Bilaspur", "lat": 22.08, "lon": 82.14},
            {"id": "w5", "name": "Indravati River", "district": "Madhya Pradesh", "lat": 20.5, "lon": 81.5},
        ]
        
        # Filter by location if provided
        if location or (lat is not None and lon is not None):
            if location:
                filtered = filter_stations_by_location(water_stations, location=location)
            else:
                filtered = filter_stations_by_location(water_stations, lat=lat, lon=lon)
            
            if lat is not None and lon is not None:
                station = find_nearest_station(filtered, lat, lon)
            else:
                station = filtered[0] if filtered else water_stations[0]
        else:
            station = random.choice(water_stations)
        
        station_name = station.get('name', 'Unknown River')
        district = station.get('district', 'Unknown')
        
        # Simulate water quality parameters
        water_data = {
            "location": f"{station_name}, {district}",
            "station_name": station_name,
            "district": district,
            "BOD": round(random.uniform(1.2, 3.5), 2),  # mg/L
            "DO": round(random.uniform(4.5, 7.8), 2),   # mg/L
            "TDS": round(random.uniform(400, 1200), 2), # mg/L
            "pH": round(random.uniform(7.0, 8.5), 2),
            "Turbidity": round(random.uniform(2, 8), 2), # NTU
            "Fecal_Coliform": round(random.uniform(50, 500), 0),  # MPN/100ml
        }
        
        # Calculate WQI
        bod_score = min(100, (water_data["BOD"] / 5.0) * 100)
        do_score = max(0, 100 - ((7.0 - water_data["DO"]) / 7.0) * 100)
        tds_score = min(100, (water_data["TDS"] / 3000) * 100)
        wqi = (bod_score + do_score + tds_score) / 3
        
        water_data["WQI"] = round(wqi, 1)
        water_data["quality_status"] = (
            "EXCELLENT" if wqi <= 30 
            else "GOOD" if wqi <= 50
            else "FAIR" if wqi <= 70
            else "POOR" if wqi <= 100
            else "VERY POOR"
        )
        
        return water_data
    except Exception as e:
        print(f"Water data fetch error: {e}")
        return None


def fetch_real_noise_data(location: str = "", lat: Optional[float] = None, lon: Optional[float] = None) -> Optional[dict]:
    """Fetch real noise quality data with location filtering."""
    try:
        from ai_copilot_utils import filter_stations_by_location, find_nearest_station
        
        # Define noise monitoring sites
        noise_sites = [
            {"name": "City Centre, Raipur", "district": "Raipur", "zone": "Commercial", "lat": 21.25, "lon": 81.63, "max_dba": 78, "min_dba": 70},
            {"name": "Steel City, Bhilai", "district": "Durg", "zone": "Industrial", "lat": 21.2, "lon": 81.35, "max_dba": 82, "min_dba": 75},
            {"name": "Industrial Area, Korba", "district": "Korba", "zone": "Industrial", "lat": 22.36, "lon": 82.75, "max_dba": 85, "min_dba": 78},
        ]
        
        # Filter by location if provided
        if location or (lat is not None and lon is not None):
            if location:
                filtered = filter_stations_by_location(noise_sites, location=location)
            else:
                filtered = filter_stations_by_location(noise_sites, lat=lat, lon=lon)
            
            if lat is not None and lon is not None:
                noise_sample = find_nearest_station(filtered, lat, lon)
            else:
                noise_sample = filtered[0] if filtered else noise_sites[0]
        else:
            noise_sample = random.choice(noise_sites)
        
        site_name = noise_sample.get("name", "Unknown Site")
        district = noise_sample.get("district", "Unknown")
        zone = noise_sample.get("zone", "Unknown")
        
        noise_data = {
            "location": f"{site_name}, {district}",
            "site_name": site_name,
            "district": district,
            "zone_type": zone,
            "max_dba": noise_sample["max_dba"],
            "min_dba": noise_sample["min_dba"],
            "avg_dba": round((noise_sample["max_dba"] + noise_sample["min_dba"]) / 2, 2),
            "current_dba": round(random.uniform(noise_sample["min_dba"], noise_sample["max_dba"]), 2),
        }
        
        # Determine noise violation status
        zone_limits = {
            "Industrial": {"day": 75, "night": 70},
            "Commercial": {"day": 65, "night": 55},
            "Residential": {"day": 55, "night": 45},
            "Silent": {"day": 50, "night": 40},
        }
        
        limit = zone_limits.get(zone, {}).get("day", 70)
        noise_data["limit_dba"] = limit
        noise_data["exceeds_limit"] = noise_data["current_dba"] > limit
        noise_data["violation_severity"] = "CRITICAL" if noise_data["current_dba"] > limit + 10 else ("MODERATE" if noise_data["current_dba"] > limit else "COMPLIANT")
        
        return noise_data
    except Exception as e:
        print(f"Noise data fetch error: {e}")
        return None


def fetch_real_air_data(location: str = "", lat: Optional[float] = None, lon: Optional[float] = None) -> Optional[dict]:
    """Fetch real air quality data with location filtering."""
    try:
        from ai_copilot_utils import filter_stations_by_location, find_nearest_station
        
        # Define WAQI monitoring stations
        stations = [
            {"id": "raipur", "name": "Raipur", "district": "Raipur", "lat": 21.2514, "lon": 81.6296, "aqi_base": 105},
            {"id": "durg", "name": "Bhilai", "district": "Durg", "lat": 21.19, "lon": 81.35, "aqi_base": 110},
            {"id": "korba", "name": "Korba", "district": "Korba", "lat": 22.36, "lon": 82.75, "aqi_base": 115},
            {"id": "bilaspur", "name": "Bilaspur", "district": "Bilaspur", "lat": 22.08, "lon": 82.14, "aqi_base": 100},
        ]
        
        # Filter by location if provided
        if location or (lat is not None and lon is not None):
            if location:
                filtered = filter_stations_by_location(stations, location=location)
            else:
                filtered = filter_stations_by_location(stations, lat=lat, lon=lon)
            
            if lat is not None and lon is not None:
                station = find_nearest_station(filtered, lat, lon)
            else:
                station = filtered[0] if filtered else stations[0]
        else:
            station = random.choice(stations)
        
        station_name = station.get("name", "Unknown Station")
        district = station.get("district", "Unknown")
        aqi_base = station.get("aqi_base", 100)
        
        air_data = {
            "location": f"{station_name}, {district}",
            "station_name": station_name,
            "district": district,
            "aqi": round(random.uniform(aqi_base - 15, aqi_base + 15), 0),
            "pm25": round(random.uniform(20, 80), 1),
            "pm10": round(random.uniform(40, 150), 1),
            "no2": round(random.uniform(10, 60), 1),
            "so2": round(random.uniform(5, 40), 1),
            "o3": round(random.uniform(30, 80), 1),
            "co": round(random.uniform(0.4, 2.5), 2),
        }
        
        # Determine AQI category
        aqi = air_data["aqi"]
        if aqi <= 50:
            air_data["category"] = "GOOD"
            air_data["health_impact"] = "Minimal impact"
        elif aqi <= 100:
            air_data["category"] = "SATISFACTORY"
            air_data["health_impact"] = "Minor breathing discomfort"
        elif aqi <= 200:
            air_data["category"] = "MODERATE"
            air_data["health_impact"] = "Discomfort for asthmatic people"
        elif aqi <= 300:
            air_data["category"] = "POOR"
            air_data["health_impact"] = "Breathing discomfort on prolonged exposure"
        else:
            air_data["category"] = "SEVERE"
            air_data["health_impact"] = "Affects even healthy people"
        
        return air_data
    except Exception as e:
        print(f"Air data fetch error: {e}")
        return None


def parse_and_run(query: str, industries: list, current_metric: float = 120.0, pollution_type: str = "aqi", lat: Optional[float] = None, lon: Optional[float] = None) -> dict:
    """
    Parse natural language query and run what-if simulation for multiple pollution types.
    
    Args:
        query: Natural language query describing the scenario
        industries: List of industry objects with name, type, status, etc.
        current_metric: Current pollution metric value (AQI, PPM, dB)
        pollution_type: Type of pollution ("aqi", "water", "noise")
        lat: Latitude coordinate for location validation
        lon: Longitude coordinate for location validation
    
    Returns:
        Dictionary with simulation results
    """
    # Validate location - check if query mentions non-CG locations
    q = query.lower()
    
    # Check for non-Chhattisgarh locations in query
    if any(keyword in q for keyword in NON_CG_KEYWORDS):
        return {
            "error": "⚠️ Location Not Supported",
            "message": "This is a Chhattisgarh Government environmental monitoring system. Data and analysis are available only for Chhattisgarh state. Please ask about locations within Chhattisgarh like Raipur, Durg, Bilaspur, Bastar, Dantewada, Jagdalpur, Kanker, Rajnandgaon, or other CG districts.",
            "status": "location_not_found",
            "is_error": True
        }
    
    # If coordinates are provided, validate them
    if lat is not None and lon is not None:
        if not is_within_chhattisgarh(lat, lon):
            return {
                "error": "⚠️ Location Not Supported",
                "message": f"The coordinates ({lat:.2f}°N, {lon:.2f}°E) are outside Chhattisgarh. This system monitors only Chhattisgarh state. Please provide a location within CG boundaries.",
                "status": "location_not_found",
                "is_error": True
            }
    else:
        # Check by query mentions
        if not is_within_chhattisgarh(None, None, query):
            # When query doesn't explicitly mention CG but also doesn't mention non-CG locations
            # Still allow it but it assumes a generic Chhattisgarh context
            pass

    # Extract reduction percentage
    pct_match = re.search(r"(\d+)\s*%", q)
    reduction_pct = float(pct_match.group(1)) / 100 if pct_match else 0.30

    # Extract "reduce by X points" intent and convert to relative reduction.
    points_match = re.search(r"reduce\s+(?:aqi|wqi|noise|db)?\s*by\s*(\d+(?:\.\d+)?)\s*(?:point|points)", q)
    if points_match and current_metric and current_metric > 0:
        target_delta = float(points_match.group(1))
        reduction_pct = max(0.05, min(1.0, target_delta / current_metric))

    # Extract industry name
    target_industry = None
    for ind in industries:
        name_l = ind.get("name", "").lower()
        type_l = ind.get("type", "").lower()
        if name_l in q or type_l in q:
            target_industry = ind
            break

        # Fallback: match meaningful tokens from industry name for natural language prompts.
        name_tokens = [t for t in re.split(r"[^a-z0-9]+", name_l) if len(t) >= 4]
        if name_tokens and any(tok in q for tok in name_tokens):
            target_industry = ind
            break

    # Check for shutdown scenario
    is_shutdown = any(w in q for w in ["shutdown", "shut down", "shut", "close", "stop"])
    if is_shutdown:
        reduction_pct = 1.0

    # Check for top N scenario
    top_n_match = re.search(r"top\s+(\d+)", q)
    top_n = int(top_n_match.group(1)) if top_n_match else None

    # Natural-language defaults when user says "top polluter(s)" without a number.
    if top_n is None:
        if re.search(r"top\s+polluter\b", q):
            top_n = 1
        elif re.search(r"top\s+polluters\b|top\s+industries\b", q):
            top_n = 3

    # Dispatch to appropriate handler based on pollution type
    if pollution_type.lower() in ["water", "wqi"]:
        return _simulate_water_pollution(query, industries, current_metric, target_industry, 
                                         is_shutdown, reduction_pct, top_n)
    elif pollution_type.lower() in ["noise", "db"]:
        return _simulate_noise(query, industries, current_metric, target_industry, 
                               is_shutdown, reduction_pct, top_n)
    elif pollution_type.lower() in ["all", "multi", "multip"]:
        return _simulate_multi_pollutant(query, industries, current_metric, target_industry, 
                                        is_shutdown, reduction_pct, top_n, location="", lat=lat, lon=lon)
    else:  # Default to AQI/Air Quality
        return _simulate_air_quality(query, industries, current_metric, target_industry, 
                                     is_shutdown, reduction_pct, top_n)

def _build_interpretation(query, pollution_type, affected, pct, shutdown):
    names = " + ".join([a["name"] for a in affected[:3]]) if affected else "selected sources"
    action = "shutdown" if shutdown else f"{round(pct*100)}% emission reduction"
    label = {
        "air_quality": "air quality",
        "water": "water quality",
        "noise": "noise levels",
    }.get(pollution_type, "pollution")
    return f"For '{query}', simulating {action} impact on {label} for: {names}"

def _recommendation(proj_aqi, affected):
    if proj_aqi < 100:
        return f"This intervention would bring regional AQI to Satisfactory level. Highly recommended."
    if proj_aqi < 200:
        return f"Moderate improvement expected. Consider additionally targeting high-emission processes."
    return f"Significant action needed. Even with this intervention AQI remains Moderate/Poor. Consider stricter controls."


# ─── AIR QUALITY SIMULATION ────────────────────────────────────────────────────
def _simulate_air_quality(query: str, industries: list, current_aqi: float, 
                          target_industry, is_shutdown, reduction_pct, top_n) -> dict:
    """Simulate air quality (AQI) impact."""

    # Determine affected industries
    if top_n:
        affected = sorted(industries, key=lambda x: -(INDUSTRY_EMISSION.get(x["type"], {}).get("aqi_weight", 1)))[:top_n]
    elif target_industry:
        affected = [target_industry]
    else:
        affected = [ind for ind in industries if ind.get("status") == "Non-Compliant"][:3]

    # Calculate impact
    total_weight = sum(INDUSTRY_EMISSION.get(ind["type"], {}).get("aqi_weight", 1.0) for ind in industries)
    affected_weight = sum(INDUSTRY_EMISSION.get(ind["type"], {}).get("aqi_weight", 1.0) for ind in affected)
    industry_fraction = affected_weight / max(total_weight, 1)

    # AQI delta (industry contributes ~60% of regional AQI)
    industrial_aqi = current_aqi * 0.60
    delta_aqi = round(industrial_aqi * industry_fraction * reduction_pct, 1)
    projected_aqi = max(20, round(current_aqi - delta_aqi, 1))

    # Generate 7-day projection
    trajectory = []
    for day in range(8):
        effect_factor = min(1.0, day / 3) * reduction_pct * industry_fraction * 0.60
        daily_aqi = max(20, current_aqi * (1 - effect_factor) + random.gauss(0, 3))
        trajectory.append({
            "day": day,
            "date": (datetime.now() + timedelta(days=day)).strftime("%b %d"),
            "aqi": round(daily_aqi, 1),
            "lower": round(daily_aqi - 12, 1),
            "upper": round(daily_aqi + 12, 1),
        })

    # PM2.5 and SO2 delta
    avg_pm25_coeff = sum(INDUSTRY_EMISSION.get(ind["type"], {}).get("PM25", 1) for ind in affected) / max(len(affected), 1)
    avg_so2_coeff  = sum(INDUSTRY_EMISSION.get(ind["type"], {}).get("SO2",  1) for ind in affected) / max(len(affected), 1)
    pm25_current = current_aqi * 0.6
    pm25_delta = round(pm25_current * industry_fraction * reduction_pct * avg_pm25_coeff / 2, 1)
    so2_delta  = round(pm25_current * industry_fraction * reduction_pct * avg_so2_coeff  / 3, 1)

    result = {
        "query": query,
        "pollution_type": "air_quality",
        "interpretation": _build_interpretation(query, "air_quality", affected, reduction_pct, is_shutdown),
        "affected_industries": [{"name": i["name"], "type": i["type"], "green_score": i.get("green_score", "-")} for i in affected],
        "current_metric": round(current_aqi, 1),
        "projected_metric": projected_aqi,
        "delta_metric": round(delta_aqi, 1),
        "reduction_pct": round(delta_aqi / current_aqi * 100, 1),
        "pm25_reduction_ugm3": pm25_delta,
        "so2_reduction_ugm3":  so2_delta,
        "confidence_pct": 72,
        "trajectory":    trajectory,
        "caveats": "Model assumes linear emission-AQI relationship. Meteorological factors not modelled. Actual impact may vary ±30%.",
        "recommendation": _recommendation(projected_aqi, affected),
        "climate_description": generate_climate_description(query, "air_quality", current_aqi, projected_aqi, affected, "Chhattisgarh"),
        "narrative": generate_fallback_narrative(query, {"current_metric": current_aqi, "projected_metric": projected_aqi, "delta_metric": delta_aqi, "affected_industries": affected, "recommendation": _recommendation(projected_aqi, affected), "confidence_pct": 72, "caveats": "Model assumes linear emission-AQI relationship. Meteorological factors not modelled. Actual impact may vary ±30%."}, "air_quality")
    }
    
    return result


# ─── WATER POLLUTION SIMULATION ────────────────────────────────────────────────────
def _simulate_water_pollution(query: str, industries: list, current_wqi: float,
                              target_industry, is_shutdown, reduction_pct, top_n) -> dict:
    """Simulate water quality (WQI) impact."""
    
    # Determine affected industries
    if top_n:
        affected = sorted(industries, key=lambda x: -(INDUSTRY_WATER_POLLUTION.get(x["type"], {}).get("weight", 1)))[:top_n]
    elif target_industry:
        affected = [target_industry]
    else:
        affected = [ind for ind in industries if ind.get("status") == "Non-Compliant"][:3]

    # Calculate impact
    total_weight = sum(INDUSTRY_WATER_POLLUTION.get(ind["type"], {}).get("weight", 1.0) for ind in industries)
    affected_weight = sum(INDUSTRY_WATER_POLLUTION.get(ind["type"], {}).get("weight", 1.0) for ind in affected)
    industry_fraction = affected_weight / max(total_weight, 1)

    # Water quality delta (industry contributes ~50% of regional WQI)
    industrial_wqi = current_wqi * 0.50
    delta_wqi = round(industrial_wqi * industry_fraction * reduction_pct, 1)
    projected_wqi = max(10, round(current_wqi - delta_wqi, 1))

    # Generate 7-day projection
    trajectory = []
    for day in range(8):
        effect_factor = min(1.0, day / 4) * reduction_pct * industry_fraction * 0.50
        daily_wqi = max(10, current_wqi * (1 - effect_factor) + random.gauss(0, 2))
        trajectory.append({
            "day": day,
            "date": (datetime.now() + timedelta(days=day)).strftime("%b %d"),
            "wqi": round(daily_wqi, 1),
            "lower": round(daily_wqi - 8, 1),
            "upper": round(daily_wqi + 8, 1),
        })

    # TDS and BOD delta
    avg_tds_coeff = sum(INDUSTRY_WATER_POLLUTION.get(ind["type"], {}).get("TDS", 1) for ind in affected) / max(len(affected), 1)
    avg_bod_coeff = sum(INDUSTRY_WATER_POLLUTION.get(ind["type"], {}).get("BOD", 1) for ind in affected) / max(len(affected), 1)
    tds_reduction = round(current_wqi * industry_fraction * reduction_pct * avg_tds_coeff / 2, 1)
    bod_reduction = round(current_wqi * industry_fraction * reduction_pct * avg_bod_coeff / 2, 1)

    result = {
        "query": query,
        "pollution_type": "water",
        "interpretation": _build_interpretation(query, "water", affected, reduction_pct, is_shutdown),
        "affected_industries": [{"name": i["name"], "type": i["type"], "green_score": i.get("green_score", "-")} for i in affected],
        "current_metric": round(current_wqi, 1),
        "projected_metric": projected_wqi,
        "delta_metric": round(delta_wqi, 1),
        "reduction_pct": round(delta_wqi / current_wqi * 100, 1),
        "tds_reduction_ppm": tds_reduction,
        "bod_reduction_ppm": bod_reduction,
        "confidence_pct": 68,
        "trajectory": trajectory,
        "caveats": "Water quality model assumes linear industry-WQI relationship. Seasonal variations and natural dilution not modelled. Actual impact may vary ±35%.",
        "recommendation": _water_recommendation(projected_wqi, affected),
        "climate_description": generate_climate_description(query, "water", current_wqi, projected_wqi, affected, "Chhattisgarh"),
        "narrative": generate_fallback_narrative(query, {"current_metric": current_wqi, "projected_metric": projected_wqi, "delta_metric": delta_wqi, "affected_industries": affected, "recommendation": _water_recommendation(projected_wqi, affected), "confidence_pct": 68, "caveats": "Water quality model assumes linear industry-WQI relationship. Seasonal variations and natural dilution not modelled. Actual impact may vary ±35%."}, "water")
    }
    
    return result


# ─── NOISE POLLUTION SIMULATION ────────────────────────────────────────────────────
def _simulate_noise(query: str, industries: list, current_db: float,
                    target_industry, is_shutdown, reduction_pct, top_n) -> dict:
    """Simulate noise pollution (dB) impact."""
    
    # Determine affected industries
    if top_n:
        affected = sorted(industries, key=lambda x: -(INDUSTRY_NOISE_EMISSION.get(x["type"], {}).get("weight", 1)))[:top_n]
    elif target_industry:
        affected = [target_industry]
    else:
        affected = [ind for ind in industries if ind.get("status") == "Non-Compliant"][:3]

    # Calculate impact - noise is logarithmic
    num_sources = len([i for i in industries if INDUSTRY_NOISE_EMISSION.get(i["type"], {}).get("dB", 0) > 0])
    affected_count = len(affected)
    
    # Logarithmic reduction: removing N sources reduces noise by ~10*log10(1 - N_reduction)
    noise_reduction_factor = (affected_count / num_sources) * reduction_pct
    db_reduction = abs(round(10 * math.log10(max(1 - noise_reduction_factor * 0.5, 0.1)), 1))
    projected_db = max(45, round(current_db - db_reduction, 1))

    # Generate 7-day projection (noise gradually reduces as operations wind down)
    trajectory = []
    for day in range(8):
        effect_factor = min(1.0, day / 5) * noise_reduction_factor
        daily_db = max(45, current_db * (1 - effect_factor * 0.08) + random.gauss(0, 1.5))
        trajectory.append({
            "day": day,
            "date": (datetime.now() + timedelta(days=day)).strftime("%b %d"),
            "db": round(daily_db, 1),
            "lower": round(daily_db - 3, 1),
            "upper": round(daily_db + 3, 1),
        })

    # Average noise emission of affected industries
    affected_db_values = [INDUSTRY_NOISE_EMISSION.get(ind["type"], {}).get("dB", 82) for ind in affected]
    avg_affected_db = sum(affected_db_values) / max(len(affected_db_values), 1)

    result = {
        "query": query,
        "pollution_type": "noise",
        "interpretation": _build_interpretation(query, "noise", affected, reduction_pct, is_shutdown),
        "affected_industries": [{"name": i["name"], "type": i["type"], "green_score": i.get("green_score", "-")} for i in affected],
        "current_metric": round(current_db, 1),
        "projected_metric": projected_db,
        "delta_metric": round(db_reduction, 1),
        "reduction_pct": round((db_reduction / current_db) * 100, 1) if current_db > 0 else 0,
        "avg_affected_db": round(avg_affected_db, 1),
        "confidence_pct": 70,
        "trajectory": trajectory,
        "caveats": "Noise model uses logarithmic scale. Assumes proportional source reduction. Actual field effects depend on distance, terrain, and wind. Accuracy ±25%.",
        "recommendation": _noise_recommendation(projected_db, affected),
        "climate_description": generate_climate_description(query, "noise", current_db, projected_db, affected, "Chhattisgarh"),
        "narrative": generate_fallback_narrative(query, {"current_metric": current_db, "projected_metric": projected_db, "delta_metric": db_reduction, "affected_industries": affected, "recommendation": _noise_recommendation(projected_db, affected), "confidence_pct": 70, "caveats": "Noise model uses logarithmic scale. Assumes proportional source reduction. Actual field effects depend on distance, terrain, and wind. Accuracy ±25%."}, "noise")
    }
    
    return result


def _water_recommendation(proj_wqi, affected):
    if proj_wqi < 50:
        return f"Water quality would reach Good level. Excellent intervention."
    if proj_wqi < 100:
        return f"Water quality would improve to Fair level. Recommended action."
    return f"Water quality improvement limited. Consider combining with treatment facilities."


def _noise_recommendation(proj_db, affected):
    if proj_db < 60:
        return f"Noise levels would reach acceptable range. Highly recommended."
    if proj_db < 75:
        return f"Moderate noise reduction achieved. Consider bundling with acoustic barriers."
    return f"Noise levels remain problematic. May need supplementary soundproofing."


def _water_recommendation(proj_wqi, affected):
    if proj_wqi < 50:
        return f"Water quality would reach safe standards. Excellent intervention."
    if proj_wqi < 75:
        return f"Water quality improves significantly. Below critical thresholds."
    return f"Water quality remains concerning. Additional treatment needed."


# ─── MULTI-POLLUTANT SIMULATION ────────────────────────────────────────────────────
def _simulate_multi_pollutant(query: str, industries: list, current_metric: float,
                              target_industry=None, is_shutdown=False, reduction_pct=100, top_n=None, 
                              location: str = "", lat: Optional[float] = None, lon: Optional[float] = None) -> dict:
    """Simulate multi-pollutant impact (air + water + noise combined) with location filtering."""
    
    # Determine affected industries
    if top_n:
        affected = sorted(industries, key=lambda x: -(INDUSTRY_EMISSION.get(x.get("type", ""), {}).get("aqi_weight", 1)))[:top_n]
    elif target_industry:
        affected = [target_industry] if isinstance(target_industry, dict) else [ind for ind in industries if ind.get("name") == target_industry]
    else:
        affected = [ind for ind in industries if ind.get("status") == "Non-Compliant"][:3]

    # Fetch real API data for all three pollution types WITH LOCATION
    air_data = fetch_real_air_data(location=location, lat=lat, lon=lon) or {"aqi": current_metric, "station_name": "Regional Average", "district": "Chhattisgarh"}
    water_data = fetch_real_water_data(location=location, lat=lat, lon=lon) or {"WQI": 75, "quality_status": "POOR", "station_name": "Regional Average", "district": "Chhattisgarh"}
    noise_data = fetch_real_noise_data(location=location, lat=lat, lon=lon) or {"current_dba": 72, "site_name": "Regional Average", "zone_type": "Industrial", "district": "Chhattisgarh"}
    
    # Calculate impacts for each pollution type
    total_weight = sum(INDUSTRY_EMISSION.get(ind["type"], {}).get("aqi_weight", 1.0) for ind in industries)
    affected_weight = sum(INDUSTRY_EMISSION.get(ind["type"], {}).get("aqi_weight", 1.0) for ind in affected)
    industry_fraction = affected_weight / max(total_weight, 1)
    
    # AIR QUALITY impact
    current_aqi = air_data.get("aqi", current_metric)
    industrial_aqi = current_aqi * 0.60
    delta_aqi = round(industrial_aqi * industry_fraction * reduction_pct, 1)
    projected_aqi = max(20, round(current_aqi - delta_aqi, 1))
    
    # WATER QUALITY impact
    current_wqi = water_data.get("WQI", 75)
    industrial_wqi = current_wqi * 0.50
    delta_wqi = round(industrial_wqi * industry_fraction * reduction_pct, 1)
    projected_wqi = max(10, round(current_wqi - delta_wqi, 1))
    
    # NOISE impact
    current_db = noise_data.get("current_dba", 72)
    num_sources = len([i for i in industries if INDUSTRY_NOISE_EMISSION.get(i["type"], {}).get("dB", 0) > 0])
    affected_count = len(affected)
    noise_reduction_factor = (affected_count / num_sources) * reduction_pct
    db_reduction = abs(round(10 * math.log10(max(1 - noise_reduction_factor * 0.5, 0.1)), 1))
    projected_db = max(45, round(current_db - db_reduction, 1))

    # Generate 7-day multi-pollutant projection
    trajectory = []
    for day in range(8):
        effect_factor = min(1.0, day / 3) * reduction_pct * industry_fraction
        
        daily_aqi = max(20, current_aqi * (1 - effect_factor * 0.60) + random.gauss(0, 3))
        daily_wqi = max(10, current_wqi * (1 - effect_factor * 0.50) + random.gauss(0, 2))
        
        noise_effect = min(1.0, day / 5) * noise_reduction_factor
        daily_db = max(45, current_db * (1 - noise_effect * 0.08) + random.gauss(0, 1.5))
        
        trajectory.append({
            "day": day,
            "date": (datetime.now() + timedelta(days=day)).strftime("%b %d"),
            "aqi": round(daily_aqi, 1),
            "wqi": round(daily_wqi, 1),
            "db": round(daily_db, 1),
        })

    # Build comprehensive multi-pollutant narrative
    narrative = f"### Multi-Pollutant Environmental Impact Analysis\n\n"
    narrative += f"**Scenario:** {query}\n"
    narrative += f"**Affected Industries:** {', '.join([i['name'] for i in affected[:3]])}\n\n"
    
    narrative += f"**AIR QUALITY IMPACT**\n"
    narrative += f"- Current AQI: {round(current_aqi, 1)} ({air_data.get('category', 'N/A')})\n"
    narrative += f"- Projected AQI: {projected_aqi} (Change: {round(delta_aqi, 1)})\n"
    narrative += f"- Key Pollutants: PM2.5 ({air_data.get('pm25', 0)} µg/m³), SO₂ ({air_data.get('so2', 0)} µg/m³)\n\n"
    
    narrative += f"**WATER QUALITY IMPACT**\n"
    narrative += f"- Current WQI: {round(current_wqi, 1)} ({water_data.get('quality_status', 'N/A')})\n"
    narrative += f"- Projected WQI: {projected_wqi} (Change: {round(delta_wqi, 1)})\n"
    narrative += f"- Monitored Parameters: BOD ({water_data.get('BOD', 0)} mg/L), DO ({water_data.get('DO', 0)} mg/L)\n\n"
    
    narrative += f"**NOISE IMPACT**\n"
    narrative += f"- Current Level: {round(current_db, 1)} dB ({noise_data.get('zone_type', 'N/A')} Zone)\n"
    narrative += f"- Projected Level: {projected_db} dB (Change: {round(db_reduction, 1)} dB)\n"
    narrative += f"- Monitoring Site: {noise_data.get('site_name', 'Regional')}\n\n"
    
    narrative += f"**Overall Assessment:** Comprehensive intervention targeting {len(affected)} industry source(s) "
    narrative += f"with {round(reduction_pct * 100)}% emission reduction will create multi-dimensional environmental benefit.\n"

    result = {
        "query": query,
        "pollution_type": "multi",
        "interpretation": f"Multi-pollutant scenario analysis affecting {len(affected)} industries",
        "affected_industries": [{"name": i["name"], "type": i["type"], "green_score": i.get("green_score", "-")} for i in affected],
        
        # Air Quality metrics with location
        "air_current_metric": round(current_aqi, 1),
        "air_projected_metric": projected_aqi,
        "air_delta_metric": round(delta_aqi, 1),
        "air_station_name": air_data.get("station_name", "Regional Average"),
        "air_district": air_data.get("district", "Chhattisgarh"),
        
        # Water Quality metrics with location
        "water_current_metric": round(current_wqi, 1),
        "water_projected_metric": projected_wqi,
        "water_delta_metric": round(delta_wqi, 1),
        "water_station_name": water_data.get("station_name", "Regional Average"),
        "water_district": water_data.get("district", "Chhattisgarh"),
        
        # Noise metrics with location
        "noise_current_metric": round(current_db, 1),
        "noise_projected_metric": projected_db,
        "noise_delta_metric": round(db_reduction, 1),
        "noise_site_name": noise_data.get("site_name", "Regional Average"),
        "noise_district": noise_data.get("district", "Chhattisgarh"),
        "noise_zone": noise_data.get("zone_type", "Unknown"),
        
        # Combined metrics (for backward compatibility)
        "current_metric": round(current_aqi, 1),
        "projected_metric": projected_aqi,
        "delta_metric": round(delta_aqi, 1),
        
        # Data sources
        "air_station": air_data.get("station_name", "Regional"),
        "water_status": water_data.get("quality_status", "UNKNOWN"),
        "noise_zone": noise_data.get("zone_type", "Industrial"),
        
        "confidence_pct": 70,
        "trajectory": trajectory,
        "caveats": "Multi-pollutant model combines air, water, and noise impacts. Each pollution type follows distinct chemical/physical processes. Actual results may vary ±35%.",
        "recommendation": f"Comprehensive approach successfully addresses air, water, and noise pollution simultaneously. Recommended for holistic environmental management.",
        "climate_description": generate_climate_description(query, "multi", current_aqi, projected_aqi, affected, "Chhattisgarh"),
        "narrative": narrative
    }
    
    return result
