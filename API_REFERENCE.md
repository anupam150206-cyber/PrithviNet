# Drishti AI Copilot - API Reference

## Endpoint: `/api/copilot`

### Method: `POST`

### Description
Multi-pollutant scenario simulator with Gemini AI narratives and Chhattisgarh location validation.

---

## Request Format

### Headers
```
Content-Type: application/json
```

### Body Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `query` | string | ✅ Yes | Natural language pollution scenario | "Reduce AQI by 50 points in Raipur" |
| `pollution_type` | string | ❌ No | "aqi", "water", or "noise" | "air" |
| `current_aqi` | float | ❌ No | Current pollution baseline | 120.0 |
| `current_metric` | float | ❌ No | Alternative to current_aqi | 85.0 |
| `lat` | float | ❌ No | Latitude for location validation | 21.2514 |
| `lon` | float | ❌ No | Longitude for location validation | 81.6296 |

### Request Examples

#### Example 1: Simple Air Quality Query
```json
{
  "query": "Reduce AQI by 50 points in Raipur",
  "pollution_type": "air",
  "current_aqi": 120
}
```

#### Example 2: With Location Coordinates
```json
{
  "query": "Impact of industry shutdown in Raipur",
  "pollution_type": "air",
  "current_aqi": 120,
  "lat": 21.2514,
  "lon": 81.6296
}
```

#### Example 3: Water Quality Query
```json
{
  "query": "Improve water quality in Dantewada",
  "pollution_type": "water",
  "current_metric": 85.0
}
```

#### Example 4: Noise Pollution Query
```json
{
  "query": "Noise control measures impact in Bilaspur",
  "pollution_type": "noise",
  "current_metric": 75.0
}
```

---

## Response Format

### Success Response (200 OK)

```json
{
  "query": "Reduce AQI by 50 points in Raipur",
  "pollution_type": "air_quality",
  "current_metric": 120.0,
  "current_aqi": 120.0,
  "projected_metric": 85.5,
  "projected_aqi": 85.5,
  "delta_metric": 34.5,
  "delta_aqi": 34.5,
  "reduction_pct": 28.8,
  "pm25_reduction_ugm3": 12.3,
  "so2_reduction_ugm3": 8.5,
  "confidence_pct": 72,
  "interpretation": "For 'Reduce AQI by 50 points in Raipur', simulating 41.7% emission reduction impact on air quality for: NTPC + BALCO Smelter + Jindal Steel",
  "recommendation": "This intervention would bring regional AQI to Satisfactory level. Highly recommended.",
  "narrative": "### Scenario Analysis: Reduce AQI by 50 points in Raipur\n\nBased on the simulation of your requested scenario, here's what we project for Air Quality in Chhattisgarh:\n\n**Affected Industries:** NTPC, BALCO Smelter, Jindal Steel\n\n**Current Baseline:** 120.0 AQI\n**Projected Level:** 85.5 AQI\n**Expected Change:** -34.5 AQI (-28.8%)\n\nThis intervention would bring regional AQI to Satisfactory level. Highly recommended.\n\n**Confidence Level:** 72%\n**Note:** Model assumes linear emission-AQI relationship...",
  "caveats": "Model assumes linear emission-AQI relationship. Meteorological factors not modelled. Actual impact may vary ±30%.",
  "affected_industries": [
    {
      "name": "NTPC",
      "type": "Thermal Power",
      "green_score": "B+"
    },
    {
      "name": "BALCO Smelter",
      "type": "Aluminium",
      "green_score": "B"
    },
    {
      "name": "Jindal Steel",
      "type": "Steel",
      "green_score": "B-"
    }
  ],
  "trajectory": [
    {
      "day": 0,
      "date": "Mar 14",
      "aqi": 120.0,
      "lower": 108.0,
      "upper": 132.0
    },
    {
      "day": 1,
      "date": "Mar 15",
      "aqi": 115.2,
      "lower": 103.2,
      "upper": 127.2
    },
    {
      "day": 2,
      "date": "Mar 16",
      "aqi": 110.5,
      "lower": 98.5,
      "upper": 122.5
    },
    {
      "day": 3,
      "date": "Mar 17",
      "aqi": 105.8,
      "lower": 93.8,
      "upper": 117.8
    },
    {
      "day": 4,
      "date": "Mar 18",
      "aqi": 100.3,
      "lower": 88.3,
      "upper": 112.3
    },
    {
      "day": 5,
      "date": "Mar 19",
      "aqi": 95.1,
      "lower": 83.1,
      "upper": 107.1
    },
    {
      "day": 6,
      "date": "Mar 20",
      "aqi": 90.2,
      "lower": 78.2,
      "upper": 102.2
    },
    {
      "day": 7,
      "date": "Mar 21",
      "aqi": 85.5,
      "lower": 73.5,
      "upper": 97.5
    }
  ],
  "stations_count": 5,
  "industries_count": 32,
  "is_error": false,
  "status": "success"
}
```

### Error Response - Location Not Supported (200 OK with error flag)

```json
{
  "error": "⚠️ Location not supported",
  "message": "This is a Chhattisgarh Government environmental monitoring system. Data and analysis are available only for Chhattisgarh state. Please ask about locations within Chhattisgarh like Raipur, Durg, Bilaspur, Bastar, Dantewada, or other CG districts.",
  "status": "location_not_found",
  "is_error": true
}
```

### Error Response - Invalid Coordinates

```json
{
  "error": "⚠️ Data not available",
  "message": "The coordinates (28.70°N, 77.10°E) are outside Chhattisgarh. This system monitors only Chhattisgarh state. Please provide a location within CG boundaries (17.0°N-24.5°N, 80.0°E-84.0°E).",
  "status": "location_not_found",
  "is_error": true
}
```

---

## Response Fields Explanation

### Scenario Data
| Field | Type | Description |
|-------|------|-------------|
| `query` | string | The original user query |
| `pollution_type` | string | Type analyzed ("air_quality", "water", "noise") |
| `interpretation` | string | Brief technical interpretation |
| `recommendation` | string | Policy recommendation or action |
| `narrative` | string | Free-flow AI narrative (Gemini or fallback) |
| `caveats` | string | Model limitations and disclaimers |

### Metrics
| Field | Type | Description |
|-------|------|-------------|
| `current_metric` | float | Current pollution level |
| `projected_metric` | float | Projected pollution after scenario |
| `delta_metric` | float | Change in pollution (negative = improvement) |
| `reduction_pct` | float | Percentage improvement |
| `confidence_pct` | int | Model confidence (68-72%) |

### Additional Data
| Field | Type | Description |
|-------|------|-------------|
| `affected_industries` | array | Industries impacted by scenario |
| `trajectory` | array | 8-day forecast with upper/lower bounds |
| `pm25_reduction_ugm3` | float | PM2.5 reduction in μg/m³ (air only) |
| `so2_reduction_ugm3` | float | SO2 reduction in μg/m³ (air only) |
| `stations_count` | int | Monitoring stations used |
| `industries_count` | int | Total industries in database |

---

## Valid Query Examples

### ✅ Air Quality Scenarios
```
"Reduce AQI by 50 points"
"What if we shut down NTPC?"
"Top 3 polluters shutdown - impact?"
"30% emission reduction"
"Green vehicle mandate"
"Industry regulation impact"
```

### ✅ Water Quality Scenarios
```
"Improve water quality in Dantewada"
"Shutdown Chemical industry impact"
"Reduce WQI by 20 points"
"Mining operation impact"
"Industrial wastewater controls"
```

### ✅ Noise Pollution Scenarios
```
"Noise control measures impact"
"Mining site shutdown effect"
"Reduce noise by 10dB"
"Industrial sound barriers"
```

### ✅ Location Modifiers
```
"...in Raipur"
"...in Dantewada"
"...in Bilaspur"
"...in [any CG district]"
"...coordinates: 21.25, 81.63"
```

---

## Invalid Query Examples

### ❌ Non-CG Locations
```
"What about Delhi pollution?"
"Mumbai air quality forecast"
"Bangalore water quality"
"Outside Chhattisgarh impact"
```

**Response**: Location error with guidance

---

## HTTP Status Codes

| Code | Meaning | Description |
|------|---------|-------------|
| `200` | OK | Query processed (check `is_error` field) |
| `400` | Bad Request | Missing required fields |
| `500` | Server Error | Backend processing error |

---

## cURL Examples

### ✅ Valid Query
```bash
curl -X POST http://localhost:8000/api/copilot \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Reduce AQI by 50 points in Raipur",
    "pollution_type": "air",
    "current_aqi": 120
  }'
```

### ❌ Invalid Location
```bash
curl -X POST http://localhost:8000/api/copilot \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Delhi pollution impact",
    "pollution_type": "air"
  }'
```

### With Coordinates
```bash
curl -X POST http://localhost:8000/api/copilot \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Industrial shutdown impact",
    "pollution_type": "air",
    "current_aqi": 120,
    "lat": 21.2514,
    "lon": 81.6296
  }'
```

---

## Python Integration Example

```python
import requests

API_BASE = "http://localhost:8000"

def query_copilot(query, pollution_type="air", current_aqi=120):
    """Query the Drishti AI Copilot"""
    
    response = requests.post(
        f"{API_BASE}/api/copilot",
        json={
            "query": query,
            "pollution_type": pollution_type,
            "current_aqi": current_aqi
        }
    )
    
    data = response.json()
    
    # Check for location errors
    if data.get("is_error"):
        print(f"Error: {data['error']}")
        print(data['message'])
        return None
    
    # Process successful response
    return {
        "narrative": data.get("narrative"),
        "current": data.get("current_metric"),
        "projected": data.get("projected_metric"),
        "delta": data.get("delta_metric"),
        "confidence": data.get("confidence_pct"),
        "industries": data.get("affected_industries"),
        "trajectory": data.get("trajectory")
    }

# Example usage
result = query_copilot("Reduce AQI by 50 points in Raipur", "air", 120)
if result:
    print(result["narrative"])
    print(f"Confidence: {result['confidence']}%")
```

---

## Rate Limiting

**Current**: No rate limiting (development mode)  
**Production**: Recommend:
- 100 requests per minute per IP
- 1000 requests per day per user
- Exponential backoff on errors

---

## Authentication

**Current**: None (open API for development)  
**Production**: Should implement:
- API key authentication
- OAuth2 for user sessions
- Role-based access control

---

## Gemini AI Integration

**Endpoint**: `generativelanguage.googleapis.com/v1beta/models/gemini-pro`  
**API Key**: `AIzaSyCj3GROFVAb-ddG7TWCrpKQB7EgXr3kH-8`  
**Timeout**: 10 seconds  
**Model**: `gemini-pro`  
**Temperature**: 0.7 (balanced creativity)  
**Max Tokens**: 500

---

## Supported Chhattisgarh Districts

```
Raipur          Durg            Bilaspur        Rajnandgaon
Dantewada       Bastar          Jagdalpur       Kanker
Kondagaon       Gariaband       Manpur          Kabirdham
```

**Boundaries**: 17.0°N - 24.5°N latitude, 80.0°E - 84.0°E longitude

---

## Support & Troubleshooting

### Common Issues

**Q: Getting location error for valid CG query?**  
A: Ensure query explicitly mentions a CG district or includes valid coordinates

**Q: Narrative generation slow?**  
A: Gemini API may be experiencing latency. Check internet connection.

**Q: Getting generic fallback narrative?**  
A: Gemini API may be unavailable. System will use structured markdown.

### Debug Mode

Add this to debug responses:
```python
import json
print(json.dumps(response.json(), indent=2))
```

---

**API Version**: 2.0 (Gemini-Enhanced)  
**Last Updated**: March 14, 2026  
**Stability**: Production Ready ✅
