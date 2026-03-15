"""
PrithviNet – AI Copilot Utilities
Data loading and helper functions for multi-pollutant simulations
"""
import json
import os
from typing import List, Dict, Any


def load_industries(data_dir: str = "../data") -> List[Dict[str, Any]]:
    """Load industries data from JSON file."""
    try:
        industries_file = os.path.join(data_dir, "cg_industries.json")
        with open(industries_file, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"Warning: Industries file not found at {industries_file}")
        return []


def load_air_stations(data_dir: str = "../data") -> List[Dict[str, Any]]:
    """Load air quality monitoring stations."""
    try:
        stations_file = os.path.join(data_dir, "cg_air_stations.json")
        with open(stations_file, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"Warning: Air stations file not found at {stations_file}")
        return []


def load_water_stations(data_dir: str = "../data") -> List[Dict[str, Any]]:
    """Load water quality monitoring stations."""
    try:
        # Try to load from water pollution file
        water_file = os.path.join(data_dir, "cg_water_stations.json")
        if not os.path.exists(water_file):
            # Return mock water stations if file doesn't exist
            return _get_mock_water_stations()
        
        with open(water_file, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return _get_mock_water_stations()


def load_noise_stations(data_dir: str = "../data") -> List[Dict[str, Any]]:
    """Load noise monitoring stations."""
    try:
        noise_file = os.path.join(data_dir, "cg_noise_stations.json")
        if not os.path.exists(noise_file):
            return _get_mock_noise_stations()
        
        with open(noise_file, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return _get_mock_noise_stations()


def get_current_metric(stations: List[Dict[str, Any]], metric_type: str = "aqi") -> float:
    """
    Calculate average current metric from monitoring stations.
    
    Args:
        stations: List of monitoring stations
        metric_type: "aqi", "wqi", or "db" (noise)
    
    Returns:
        Average metric value
    """
    if not stations:
        return {"aqi": 120.0, "wqi": 85.0, "db": 75.0}.get(metric_type, 120.0)
    
    if metric_type == "aqi":
        values = [s.get("base_aqi", 120) for s in stations if "base_aqi" in s]
    elif metric_type == "wqi":
        values = [s.get("base_wqi", 85) for s in stations if "base_wqi" in s]
    elif metric_type == "db":
        values = [s.get("base_db", 75) for s in stations if "base_db" in s]
    else:
        values = []
    
    if values:
        return sum(values) / len(values)
    
    return {"aqi": 120.0, "wqi": 85.0, "db": 75.0}.get(metric_type, 120.0)


def filter_industries_by_district(industries: List[Dict], district: str) -> List[Dict]:
    """Filter industries by district."""
    return [ind for ind in industries if ind.get("district", "").lower() == district.lower()]


def filter_industries_by_status(industries: List[Dict], status: str) -> List[Dict]:
    """Filter industries by compliance status."""
    return [ind for ind in industries if ind.get("status", "").lower() == status.lower()]


def get_top_polluters(industries: List[Dict], n: int = 5, metric: str = "emissions") -> List[Dict]:
    """Get top N polluting industries by specified metric."""
    if metric == "emissions":
        sorted_inds = sorted(industries, key=lambda x: x.get("base_emissions", 0), reverse=True)
    elif metric == "violations":
        sorted_inds = sorted(industries, key=lambda x: x.get("violations", 0), reverse=True)
    else:
        sorted_inds = sorted(industries, key=lambda x: (100 - x.get("green_score", 0)), reverse=True)
    
    return sorted_inds[:n]


# ─── Mock data generators for stations ────────────────────────────────
def _get_mock_water_stations() -> List[Dict[str, Any]]:
    """Generate mock water quality stations if file doesn't exist."""
    return [
        {"id": "cg_raipur_river", "name": "Kharun River, Raipur", "district": "Raipur", 
         "lat": 21.25, "lon": 81.63, "base_wqi": 78, "source": "River"},
        {"id": "cg_durg_river", "name": "Sheonath River, Durg", "district": "Durg",
         "lat": 21.19, "lon": 81.35, "base_wqi": 82, "source": "River"},
        {"id": "cg_korba_river", "name": "Hasdeo River, Korba", "district": "Korba",
         "lat": 22.36, "lon": 82.75, "base_wqi": 91, "source": "River"},
        {"id": "cg_bilaspur_river", "name": "Arpa River, Bilaspur", "district": "Bilaspur",
         "lat": 22.08, "lon": 82.14, "base_wqi": 77, "source": "River"},
    ]


def _get_mock_noise_stations() -> List[Dict[str, Any]]:
    """Generate mock noise monitoring stations if file doesn't exist."""
    return [
        {"id": "cg_raipur_noise", "name": "City Centre, Raipur", "district": "Raipur",
         "lat": 21.25, "lon": 81.63, "base_db": 72.5, "type": "Urban"},
        {"id": "cg_bhilai_noise", "name": "Steel City, Bhilai", "district": "Durg",
         "lat": 21.2, "lon": 81.35, "base_db": 78.3, "type": "Industrial"},
        {"id": "cg_korba_noise", "name": "Industrial Area, Korba", "district": "Korba",
         "lat": 22.36, "lon": 82.75, "base_db": 81.2, "type": "Industrial"},
        {"id": "cg_bilaspur_noise", "name": "City Centre, Bilaspur", "district": "Bilaspur",
         "lat": 22.08, "lon": 82.14, "base_db": 70.1, "type": "Urban"},
    ]


def find_nearest_station(stations: List[Dict[str, Any]], lat: float, lon: float, max_distance_km: float = 50) -> Dict[str, Any]:
    """Find the nearest monitoring station to given coordinates."""
    if not stations or (lat is None or lon is None):
        return stations[0] if stations else {}
    
    import math
    
    def haversine_distance(lat1, lon1, lat2, lon2):
        """Calculate distance in km between two coordinates."""
        R = 6371  # Earth's radius in km
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        return R * c
    
    # Find nearest station
    nearest = min(stations, key=lambda s: haversine_distance(lat, lon, s.get('lat', 21.25), s.get('lon', 81.63)))
    distance = haversine_distance(lat, lon, nearest.get('lat', 21.25), nearest.get('lon', 81.63))
    nearest['distance_km'] = round(distance, 2)
    
    return nearest


def filter_stations_by_location(stations: List[Dict[str, Any]], location: str = None, district: str = None, lat: float = None, lon: float = None) -> List[Dict[str, Any]]:
    """Filter monitoring stations by location, district, or coordinates."""
    filtered = stations
    
    # Filter by district if provided
    if district:
        filtered = [s for s in filtered if s.get('district', '').lower() == district.lower()]
    
    # Filter by location name if provided
    if location:
        location_lower = location.lower()
        filtered = [s for s in filtered if location_lower in s.get('name', '').lower() or location_lower in s.get('district', '').lower()]
    
    # Sort by proximity if lat/lon provided
    if lat is not None and lon is not None:
        import math
        def distance(s):
            lat1 = math.radians(lat)
            lon1 = math.radians(lon)
            lat2 = math.radians(s.get('lat', 21.25))
            lon2 = math.radians(s.get('lon', 81.63))
            dlat = lat2 - lat1
            dlon = lon2 - lon1
            a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
            c = 2 * math.asin(math.sqrt(a))
            return 6371 * c  # Earth's radius in km
        
        filtered = sorted(filtered, key=distance)
    
    return filtered if filtered else stations[:1]  # Return at least one station
