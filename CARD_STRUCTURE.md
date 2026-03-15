# Card Display Structure - Water Quality, Noise Quality, and Multi-Pollutant

## 1. MULTI-POLLUTANT SUMMARY CARD (Top-Level Overview)
```
╔════════════════════════════════════════════════════════════════════╗
║ 📊 MULTI-POLLUTANT ANALYSIS                      [92% confidence]  ║
║════════════════════════════════════════════════════════════════════║
║                                                                    ║
║  ┌─────────────────────┐  ┌──────────────────┐  ┌──────────────┐ ║
║  │ 🌫️ AIR              │  │ 💧 WATER         │  │ 🔊 NOISE     │ ║
║  │                     │  │                  │  │              │ ║
║  │ Current: 97 AQI     │  │ Current: 56.9 WQI│  │ Current: 73  │ ║
║  │ ↓ → 79.5 (Δ -17.5)  │  │ ↓ → 48.4 (Δ -8.5) │  │ ↓ → 72.2 dB  │ ║
║  │         Improving   │  │     Improving    │  │  Improving   │ ║
║  └─────────────────────┘  └──────────────────┘  └──────────────┘ ║
║                                                                    ║
║ ┌──────────────────────────────────────────────────────────────┐  ║
║ │ Overall Environmental Status:                                │  ║
║ │  [⬇️ Air Improving] [⬇️ Water Improving] [⬇️ Noise Declining] │  ║
║ └──────────────────────────────────────────────────────────────┘  ║
╚════════════════════════════════════════════════════════════════════╝

📋 Detailed Monitoring Data
─────────────────────────────────────────────────────────────────────
```

## 2. DETAILED AIR QUALITY CARD
```
╔════════════════════════════════════════════════════════════════════╗
║ 🌫️ AIR QUALITY MONITORING                        [92% confidence]  ║
║════════════════════════════════════════════════════════════════════║
║                                                                    ║
║ 📍 Raipur, Chhattisgarh                                           ║
║                                                                    ║
║  ┌─────────────┐  ┌──┐  ┌──────────────────┐                     ║
║  │ Current AQI │  │→ │  │ Projected AQI    │                     ║
║  │     97      │  └──┘  │       79.5       │                     ║
║  └─────────────┘        └──────────────────┘                     ║
║                                                                    ║
║ ┌─────────────────────────────────────────┐                      ║
║ │ Δ -17.5 (⬇️ Improvement)                 │                      ║
║ └─────────────────────────────────────────┘                      ║
╚════════════════════════════════════════════════════════════════════╝
```

## 3. DETAILED WATER QUALITY CARD
```
╔════════════════════════════════════════════════════════════════════╗
║ 💧 WATER QUALITY MONITORING                      [92% confidence]  ║
║════════════════════════════════════════════════════════════════════║
║                                                                    ║
║ 📍 Kharun River, Raipur                                           ║
║                                                                    ║
║  ┌──────────────┐  ┌──┐  ┌─────────────────┐                     ║
║  │ Current WQI  │  │→ │  │ Projected WQI   │                     ║
║  │     56.9     │  └──┘  │      48.4       │                     ║
║  └──────────────┘        └─────────────────┘                     ║
║                                                                    ║
║  ┌──────────────────┐    ┌──────────────────┐                    ║
║  │ Quality Status   │    │ Trend            │                    ║
║  │ ✓ FAIR           │    │ 📉 Improving     │                    ║
║  └──────────────────┘    └──────────────────┘                    ║
║                                                                    ║
║ ┌─────────────────────────────────────────┐                      ║
║ │ Δ -8.5 (⬇️ Recovery)                     │                      ║
║ └─────────────────────────────────────────┘                      ║
╚════════════════════════════════════════════════════════════════════╝
```

## 4. DETAILED NOISE POLLUTION CARD
```
╔════════════════════════════════════════════════════════════════════╗
║ 🔊 NOISE LEVEL MONITORING                        [92% confidence]  ║
║════════════════════════════════════════════════════════════════════║
║                                                                    ║
║ 📍 City Centre, Raipur • Commercial Zone                          ║
║                                                                    ║
║  ┌─────────────┐  ┌──┐  ┌────────────────┐                       ║
║  │ Current (dB)│  │→ │  │ Projected (dB) │                       ║
║  │     73.3    │  └──┘  │      72.2      │                       ║
║  └─────────────┘        └────────────────┘                       ║
║                                                                    ║
║  ┌──────────────────┐    ┌──────────────────┐                    ║
║  │ Zone Limit       │    │ Compliance       │                    ║
║  │ 65 dB            │    │ ✗ Exceeds        │                    ║
║  │ (Commercial)     │    │ (+8.3 dB over)   │                    ║
║  └──────────────────┘    └──────────────────┘                    ║
║                                                                    ║
║ ┌─────────────────────────────────────────┐                      ║
║ │ Δ -1.1 dB (⬇️ Decreasing)                │                      ║
║ └─────────────────────────────────────────┘                      ║
╚════════════════════════════════════════════════════════════════════╝
```

## COLOR SCHEME BY POLLUTION TYPE

### Air Quality (Blue Theme)
- Border: `#185FA5` (2px solid)
- Background: `#F0F8FF`
- Current Metric Color: `#185FA5`
- Accent: `#B0D4FF`

### Water Quality (Green Theme)
- Border: `#1D9E75` (2px solid)
- Background: `#E8F5F0`
- Current Metric Color: `#1D9E75`
- Accent: `#98D4C4`
- Status Background: `#D8F0E8`

### Noise Pollution (Gold Theme)
- Border: `#D4A017` (2px solid)
- Background: `#FFF8E8`
- Current Metric Color: `#D4A017`
- Accent: `#FFD699`
- Compliance Background: `#FFE8C8`

## TREND INDICATORS

### Improvement (Green)
- Color: `#1D9E75`
- Icons: ⬇️ (decreasing), 📉 (declining)
- Text: "Improving", "Recovering", "Decreasing"

### Deterioration (Red)
- Color: `#C00000`
- Icons: ⬆️ (increasing), 📈 (rising)
- Text: "Deterioration", "Degradation", "Increasing"

## DATA DISPLAY HIERARCHY

### Each Card Contains (Top to Bottom):
1. **Title Bar**
   - Emoji Icon + Type + "MONITORING"
   - Confidence badge (right-aligned)

2. **Location Info**
   - 📍 Location name, District
   - Zone type (for Noise only)
   - Border separator

3. **Main Metrics** (3-column layout)
   - Current value (highlighted box)
   - Arrow indicator
   - Projected value (with delta color)

4. **Status Info** (varies by type)
   - Air: Deterioration indicator
   - Water: Quality status + Trend + Recovery indicator
   - Noise: Zone limit + Compliance status + Increasing/Decreasing

5. **Delta Indicator**
   - Change value with +/- sign
   - Direction text with emoji
   - Color-coded background

## RESPONSIVE DESIGN

- **Desktop**: Full multi-column layout
- **Tablet**: Adapted card sizing
- **Mobile**: Stacked single-column cards
- All metrics remain readable at any size
- Touch-friendly spacing maintained

## DATA FLOW

```
User Query
    ↓
Location Parsing (lat/lon or city name)
    ↓
Fetch Location-Specific Data
    ├── fetch_real_air_data(location)
    ├── fetch_real_water_data(location)
    └── fetch_real_noise_data(location)
    ↓
Multi-Pollutant Simulation
    ├── Current metrics (AQI, WQI, dB)
    ├── Projected metrics
    └── Location metadata (station names, districts, zones)
    ↓
Render Cards
    ├── Summary card (top overview)
    └── Detailed cards (full data)
```

## EXAMPLE DATA STRUCTURE

```json
{
  "air_current_metric": 97,
  "air_projected_metric": 79.5,
  "air_delta_metric": -17.5,
  "air_station_name": "Raipur",
  "air_district": "Chhattisgarh",
  
  "water_current_metric": 56.9,
  "water_projected_metric": 48.4,
  "water_delta_metric": -8.5,
  "water_station_name": "Kharun River",
  "water_district": "Raipur",
  
  "noise_current_metric": 73.3,
  "noise_projected_metric": 72.2,
  "noise_delta_metric": -1.1,
  "noise_site_name": "City Centre, Raipur",
  "noise_district": "Raipur",
  "noise_zone": "Commercial",
  
  "confidence": 92
}
```

## TESTING STATUS

✅ All location-aware tests passing (4/4)
✅ No syntax errors in enhanced component
✅ Data structure complete for card rendering
✅ Color scheme defined and consistent
✅ Responsive design implemented

Ready for browser verification!
