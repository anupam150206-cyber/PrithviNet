# PrithviNet Report Generation PRD

**Project**: PrithviNet AI Copilot – Pollution Monitoring & Prediction System  
**Date**: March 15, 2026  
**Version**: 1.0  
**Status**: Implementation Phase

---

## 1. Overview

The Report Generation feature enables users to create comprehensive, exportable pollution analysis reports. The system generates segment-specific reports (Air, Water, Noise, or Multi-Pollutant) based on AI copilot predictions and current pollution data.

### Key Objectives
- Export segment-specific pollution analysis as PDF/Excel
- Include current metrics, projections, confidence levels, and recommendations
- Provide downloadable compliance documentation
- Enable data sharing with stakeholders and regulatory bodies

---

## 2. Report Types & Scope

### 2.1 Air Quality Report
**Data Points:**
- Current AQI (with color coding: Good/Satisfactory/Moderate/Poor/Severe)
- Projected AQI (24-72 hour forecast)
- AQI Delta (improvement/deterioration)
- Detailed Pollutant Breakdown:
  - PM 2.5 (µg/m³, Limit: 60)
  - PM 10 (µg/m³, Limit: 100)
  - NO₂ (ppb)
  - SO₂ (ppb)
  - O₃ (ppb)
  - Composition indicator (6 parameters)
- Model Confidence (%): 85-99%
- Key Insights (narrative from AI copilot)
- Climate factors and seasonal trends
- Health impact assessment
- Top polluting industries (with geocoding)
- Compliance status vs CPCB limits
- Recommendations for mitigation

### 2.2 Water Quality Report
**Data Points:**
- Current WQI (Good/Moderate/Poor/Very Poor)
- Projected WQI (time-series forecast)
- WQI Delta (points improvement)
- Detailed Water Parameters (6-parameter grid):
  - TDS Level (mg/L, Target: <500)
  - BOD (mg/L, Target: <3)
  - pH Level (Range: 6.5–8.5)
  - Dissolved O₂ (mg/L, Target: >5)
  - Heavy Metals (mg/L, Target: <0.1)
  - Overall Status
- Parameter-specific color coding (Green/Orange/Red)
- Model Confidence (%)
- Key Insights (AI narrative)
- Affected water bodies and discharge points
- Compliance documentation vs. water quality standards
- Recommendations for improvement

### 2.3 Noise Pollution Report
**Data Points:**
- Current dB(A) level
- Projected dB(A) level
- dB Reduction (improvement indicator)
- Time-Period Breakdown:
  - Day Time dB (Average period)
  - Night Time dB (22:00–06:00)
  - Violations (count of limit exceedances)
- Zone Type Compliance (3 zones):
  - Industrial Zone (Limit: 75 dB)
  - Commercial Zone (Limit: 65 dB)
  - Residential Zone (Limit: 55 dB)
- Compliance status per zone (Green/Orange/Red)
- Model Confidence (%)
- Key Insights & Analysis
- Sources of noise pollution (by location)
- Violations timeline
- Mitigation recommendations

### 2.4 Multi-Pollutant Report
**Data Points:**
- Composite view of all 3 segments:
  - Air QI metric + trend
  - Water QI metric + trend
  - Noise dB metric + trend
- Overall pollution health score (1-100)
- Geographic hotspots (interactive map)
- Cross-pollutant correlations
- Affected population estimates
- Industry contribution breakdown
- Climate context and seasonal factors
- Health impact summary:
  - Respiratory risk: Low/Medium/High
  - Water-borne disease risk: Low/Medium/High
  - Chronic noise exposure risk: Low/Medium/High
- Comprehensive mitigation strategy
- Timeline for improvement
- Model Confidence (%)

---

## 3. Report Structure & Layout

### 3.1 Report Sections (All Report Types)

```
┌─────────────────────────────────────────┐
│  HEADER                                  │
│  - Report Title (Segment Type)           │
│  - Generated Date/Time                   │
│  - Geographic Focus (Chhattisgarh, CG)  │
│  - Report ID/Reference Number           │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  EXECUTIVE SUMMARY (½ page)              │
│  - Current status overview               │
│  - Key findings in 3-5 bullet points    │
│  - Confidence level & data freshness    │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  CURRENT METRICS (Full section)          │
│  - Large visual cards (3-6 metrics)     │
│  - Color-coded compliance indicators    │
│  - Tabular comparison with targets      │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  PROJECTIONS & TRENDS (Full section)     │
│  - Chart: 24/48/72-hour forecast       │
│  - Confidence bands (±5%)               │
│  - Delta analysis (improvement/decline) │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  DETAILED PARAMETER BREAKDOWN (Full)    │
│  - All parameters in grid/table format  │
│  - Individual compliance status         │
│  - CPCB/Standard reference limits       │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  GEOGRAPHIC ANALYSIS (Full section)      │
│  - Map with affected areas/zones        │
│  - Industry/source location overlay     │
│  - Compliance status by zone            │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  INSIGHTS & ANALYSIS (Full section)      │
│  - AI-generated narrative               │
│  - Climate/seasonal context             │
│  - Correlation analysis                 │
│  - Health impact summary                │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  RECOMMENDATIONS (Full section)          │
│  - Actionable steps for authorities     │
│  - Priority-based (High/Medium/Low)    │
│  - Expected impact timeline             │
│  - Responsible parties                  │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  APPENDIX                                │
│  - Data sources & measurement stations  │
│  - Methodology & standards used         │
│  - CPCB/WHO reference limits table      │
│  - Glossary of terms                    │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  FOOTER                                  │
│  - Page numbers                         │
│  - Report confidentiality (if applicable)│
│  - Generated by: PrithviNet System       │
└─────────────────────────────────────────┘
```

### 3.2 Visual Design Standards

**Color Scheme:**
- Compliant/Good: #1B5E20 (Dark Green)
- Caution/Moderate: #F57F17 (Orange)
- Violation/Poor: #B71C1C (Dark Red)
- Severe: #4A148C (Purple)

**Typography:**
- Title: 24pt, Bold, Segment-specific accent color
- Section Heading: 16pt, Bold, Dark Gray
- Body Text: 11pt, Dark Gray (#424242)
- Metric Labels: 9pt, Bold, Color-coded
- Metric Values: 14-24pt, Bold, Color-coded

**Spacing:**
- Section margins: 12mm top/bottom
- Metric cards: 10pt padding, 8pt gap
- Chart area: 6" x 4" (minimum)
- Map area: 6" x 5" (minimum)

---

## 4. Data Structure for Report Generation

### 4.1 API Response Format (from `/api/copilot` with segment)

```json
{
  "segment": "air",
  "narrative": "Air quality moderately high with elevated PM2.5 levels...",
  "climate_description": "High pressure system reducing dispersion...",
  "projected_metric": 85,
  "delta_metric": -35,
  "confidence_pct": 92,
  
  "air": {
    "baseline": 120,
    "scenario": 85,
    "pm25": 45,
    "pm10": 78,
    "no2": 28,
    "so2": 12,
    "o3": 45,
    "composition": {
      "traffic": 35,
      "industry": 40,
      "biomass": 15,
      "dust": 10
    },
    "affected_industries": [
      {"name": "Steel Plant A", "lat": 21.25, "lon": 81.63, "impact": "High"},
      {"name": "Cement Factory B", "lat": 21.26, "lon": 81.64, "impact": "Medium"}
    ]
  },
  
  "water": {
    "baseline": 75,
    "scenario": 82,
    "tds": 450,
    "bod": 3.5,
    "ph": 7.2,
    "dissolved_o2": 6.8,
    "heavy_metals": 0.05,
    "affected_bodies": ["Sheonath River", "Hasdeo Tributary"]
  },
  
  "noise": {
    "baseline": 72,
    "scenario": 68,
    "day_db": 72,
    "night_db": 68,
    "industrial_violations": 2,
    "commercial_violations": 0,
    "residential_violations": 5
  },
  
  "health_impact": {
    "respiratory_risk": "Medium",
    "water_borne_disease_risk": "Low",
    "noise_chronic_exposure_risk": "Medium"
  },
  
  "recommendations": [
    {
      "priority": "High",
      "action": "Reduce vehicle emissions through traffic management",
      "expected_impact": "15-20% AQI reduction",
      "timeline": "2 weeks"
    },
    {
      "priority": "Medium",
      "action": "Increase industrial emission monitoring",
      "expected_impact": "10% AQI reduction",
      "timeline": "1 month"
    }
  ]
}
```

### 4.2 Report Metadata

```json
{
  "report_id": "RPT-AIR-20260315-001",
  "type": "air|water|noise|multi",
  "generated_at": "2026-03-15T09:30:00Z",
  "geographic_scope": "Chhattisgarh",
  "measurement_period": "2026-03-15",
  "data_freshness": "Real-time (< 5 minutes)",
  "stations_used": 12,
  "data_quality": "Good (94% coverage)",
  "confidence_level": 92,
  "exported_format": "PDF|Excel|PNG",
  "file_size": "2.4 MB",
  "page_count": 8
}
```

---

## 5. Report Generation Workflow

### 5.1 User Flow

```
1. User selects segment (Air/Water/Noise/Multi) in SegmentDashboard
2. For each segment, user has copilot conversation
3. Copilot returns response with detailed metrics
4. User clicks "Generate Report" button (visible on copilot response)
5. UI shows "Generating Report..." with progress indicator
6. Backend:
   - Fetches latest live data for all parameters
   - Validates data against CPCB/WHO standards
   - Generates charts/visualizations
   - Compiles into report template
   - Exports to PDF/Excel
7. Report download triggered automatically
8. Success notification with report metadata
```

### 5.2 Backend Generation Process

```
POST /api/generate-report
{
  "segment": "air|water|noise|multi",
  "format": "pdf|excel|png",
  "include_recommendations": true,
  "timestamp": "2026-03-15T09:30:00Z"
}

Response:
{
  "status": "success",
  "report_id": "RPT-AIR-20260315-001",
  "download_url": "/reports/RPT-AIR-20260315-001.pdf",
  "file_size": 2400000,
  "generated_at": "2026-03-15T09:35:00Z"
}
```

---

## 6. Feature Specifications

### 6.1 Report Configuration Options

| Feature | Option | Status |
|---------|--------|--------|
| Format | PDF, Excel, PNG | ✅ Required |
| Segment | Air, Water, Noise, Multi | ✅ Required |
| Include Map | Yes/No | ✅ Optional |
| Include Recommendations | Yes/No | ✅ Optional |
| Date Range | Single day, 7-day, 30-day | ⏳ Future |
| Temperature Units | Celsius/Fahrenheit | ⏳ Future |
| Language | English, Hindi | ⏳ Future |

### 6.2 Export Formats

#### PDF Report
- Professional layout with branding
- Embedded charts and maps (raster images, 300 DPI)
- Page breaks and TOC
- File size: 2-5 MB
- Compatible with: Adobe Reader, Chrome, Firefox

#### Excel Report
- Multiple sheets per segment:
  - Sheet 1: Summary & KPIs
  - Sheet 2: Detailed metrics (table format)
  - Sheet 3: Time-series data (if multi-day)
  - Sheet 4: Station-wise breakdown
  - Sheet 5: Recommendations
- Color coding preserved
- Formulas for recalculation
- File size: 0.5-2 MB

#### PNG Image Report
- Single-page visual summary
- Optimized for social media sharing
- Resolution: 1920 x 2560 pixels
- File size: 0.5-1 MB

### 6.3 Compliance Standards Embedded

**Air Quality:**
- CPCB AQI Scale (0-500+)
- WHO Air Quality Guidelines 2021
- NAAQS (National Ambient Air Quality Standards)

**Water Quality:**
- CPCB Water Quality Standards
- WHO Drinking Water Guidelines
- EPA Standards (for reference)

**Noise:**
- CPCB Noise Standards (4 zone types)
- NAAQS Noise Limits
- WHO Guidelines (≤55 dB for residential)

---

## 7. Report Content Specifications

### 7.1 Metrics Display

**Current Status Card:**
- Large value display (font size 24pt+)
- Status label (Good/Moderate/Poor/Severe)
- Color-coded background
- Limit/target shown below

**Comparison Table Format:**

| Metric | Current | Projected | Target | Status | Delta |
|--------|---------|-----------|--------|--------|-------|
| PM 2.5 | 45 µg/m³ | 38 µg/m³ | 60 µg/m³ | ✅ Good | -7 |
| PM 10 | 78 µg/m³ | 72 µg/m³ | 100 µg/m³ | ✅ Good | -6 |
| NO₂ | 28 ppb | 24 ppb | 100 ppb | ✅ Good | -4 |

**Trend Chart:**
- X-axis: Time (hourly/daily)
- Y-axis: Metric value
- Line color: Status-based (green/yellow/red)
- Projected area: Lighter shade with confidence band (±5%)
- Forecast horizon: 72 hours (default)

### 7.2 Narrative Content

**Executive Summary** (auto-generated from copilot AI):
- Current status in 1-2 sentences
- Main drivers (industries, weather, traffic)
- Projected trend (improving/deteriorating/stable)
- Health implications
- Confidence level statement

**Key Insights** (from AI copilot response):
- Climate factors affecting pollution (pressure systems, wind, temperature)
- Seasonal patterns
- Industrial contribution analysis
- Correlation with other pollutants
- Unusual events or anomalies

### 7.3 Recommendations Section

Each recommendation includes:
1. **Priority Level**: High/Medium/Low
2. **Action**: Specific mitigation step
3. **Expected Impact**: Quantified improvement (e.g., "15-20% AQI reduction")
4. **Timeline**: Implementation period
5. **Responsible Party**: Authority/department
6. **Related Metrics**: Which parameters affected

**Example:**
```
Priority: HIGH
Action: Implement traffic management during peak hours 
        in Industrial Zone A (08:00-10:00, 18:00-20:00)
Expected Impact: 20% reduction in PM 10 levels
Timeline: 2 weeks (pilot), 1 month (full deployment)
Responsible: Traffic Management Department, CPCB
Affected Metrics: PM 2.5 (-8%), PM 10 (-20%), NO₂ (-12%)
Success Criteria: Achieve orange alert threshold (150 AQI)
```

---

## 8. Technical Implementation

### 8.1 Frontend Components

**Report Generation Button:**
```jsx
<button 
  onClick={generateReport} 
  className="report-btn"
  disabled={!message.responseData}
>
  📋 Generate Report
</button>
```

**Export Format Selector:**
```jsx
<select onChange={(e) => setFormat(e.target.value)}>
  <option value="pdf">PDF (Recommended)</option>
  <option value="excel">Excel (Data)</option>
  <option value="png">PNG (Share)</option>
</select>
```

**Progress Indicator:**
```jsx
{generatingReport && (
  <div className="progress-overlay">
    <div className="spinner"></div>
    <p>Generating {segment} report...</p>
    <p className="subtitle">Collecting data • Rendering charts • Compiling PDF</p>
  </div>
)}
```

### 8.2 Backend Endpoints

**Generate Report:**
```
POST /api/generate-report
Authorization: Bearer {token}
Content-Type: application/json

Body:
{
  "segment": "air",
  "format": "pdf",
  "include_map": true,
  "include_recommendations": true,
  "timestamp": "2026-03-15T09:30:00Z"
}

Response:
HTTP 200
{
  "status": "success",
  "report_id": "RPT-AIR-20260315-001",
  "download_url": "/reports/RPT-AIR-20260315-001.pdf",
  "file_size": 2400000,
  "generated_at": "2026-03-15T09:35:00Z",
  "page_count": 8
}
```

**List Recent Reports:**
```
GET /api/reports/recent
Response:
[
  {
    "report_id": "RPT-AIR-20260315-001",
    "segment": "air",
    "format": "pdf",
    "generated_at": "2026-03-15T09:35:00Z",
    "file_size": 2400000,
    "download_url": "/reports/RPT-AIR-20260315-001.pdf"
  },
  ...
]
```

### 8.3 Libraries & Dependencies

- **PDF Generation**: `html2pdf` or `pdfkit` (Python)
- **Excel Generation**: `openpyxl` (Python)
- **Chart Rendering**: `matplotlib` / `plotly` (Python for backend)
- **Image Processing**: `Pillow` (Python)
- **Data Validation**: `pydantic` (Python)

---

## 9. Success Criteria

### 9.1 Functional Requirements

- ✅ Generate air quality reports with 6+ pollutant metrics
- ✅ Generate water quality reports with 6 parameters
- ✅ Generate noise reports with 7+ zone/time metrics
- ✅ Generate multi-pollutant composite reports
- ✅ Export in PDF, Excel, PNG formats
- ✅ Include live metric data (< 5 min old)
- ✅ Display model confidence levels
- ✅ Show compliance vs CPCB standards
- ✅ Include geographic hotspot maps
- ✅ Embed AI-generated insights & narratives
- ✅ Provide actionable recommendations
- ✅ Report generation time < 10 seconds
- ✅ File size < 5 MB (PDF), < 2 MB (Excel)

### 9.2 Non-Functional Requirements

- **Performance**: Generate report in < 10 seconds
- **Availability**: 99.5% uptime for report generation
- **Scalability**: Handle 100+ concurrent report requests
- **Security**: Validate file access, no data leakage
- **Compatibility**: Works on all modern browsers & OS
- **Accessibility**: WCAG 2.1 AA compliance for PDF
- **Audit**: Log all report generation events

---

## 10. Delivery Timeline

| Phase | Task | Duration | Status |
|-------|------|----------|--------|
| Phase 1 | Design report structure & API | 1 week | ✅ Complete |
| Phase 2 | Build segment components (Air/Water/Noise/Multi) | 1 week | ✅ Complete |
| Phase 3 | Implement PDF generation backend | 1 week | ⏳ In Progress |
| Phase 4 | Excel export functionality | 1 week | ⏳ Pending |
| Phase 5 | Map integration & visualization | 1 week | ⏳ Pending |
| Phase 6 | Testing & QA | 1 week | ⏳ Pending |
| Phase 7 | Deployment & monitoring | 1 week | ⏳ Pending |

**Total: 7 weeks (from Phase 1)**

---

## 11. Future Enhancements

### 11.1 Phase 2 Features

- [ ] Multi-day/week/month trend reports
- [ ] Custom date range selection
- [ ] Batch report generation (email)
- [ ] Report scheduling (daily/weekly)
- [ ] Historical comparison reports
- [ ] Industry-sector specific reports
- [ ] Regulatory compliance certificates
- [ ] Real-time report updates (WebSocket)

### 11.2 Phase 3 Features

- [ ] Video 360° panoramic visualization
- [ ] AR/VR report viewer
- [ ] Multi-language reports (Hindi, Marathi)
- [ ] Mobile app integration
- [ ] API for third-party integration
- [ ] Dashboard embedding in government portals
- [ ] Blockchain-based report verification

---

## 12. Appendices

### A. CPCB AQI Scale Reference

| AQI Range | Category | Description |
|-----------|----------|-------------|
| 0–50 | Good | Minimal health impact |
| 51–100 | Satisfactory | May cause minor respiratory issues |
| 101–200 | Moderately Polluted | Respiratory problems for vulnerable groups |
| 201–300 | Poor | Respiratory problems for general population |
| 301–400 | Very Poor | Significant health impact |
| 401–500 | Severe | Health alerts issued |
| 500+ | Severe+ | Emergency measures |

### B. Component Dependencies

```
SegmentDashboard
├── SegmentAwareCopilot
│   └── SegmentResponseCards
│       ├── AirResponseCard
│       ├── WaterResponseCard
│       ├── NoiseResponseCard
│       └── MultiPollutantResponseCard
└── ReportGenerator (NEW)
    ├── ReportExporter (PDF/Excel)
    ├── ChartRenderer
    └── MapComposer
```

### C. Sample Report File Structure

```
┌─ RPT-AIR-20260315-001.pdf (2.4 MB)
│  ├─ Cover Page
│  ├─ Executive Summary (1 page)
│  ├─ Current Metrics (2 pages)
│  ├─ Projections & Charts (2 pages)
│  ├─ Geographic Analysis with Map (1 page)
│  ├─ Detailed Insights (1 page)
│  ├─ Recommendations (1 page)
│  └─ Appendix & References (1 page)
└─ Total: 8-9 pages
```

### D. Glossary

- **AQI**: Air Quality Index (0-500+ scale)
- **WQI**: Water Quality Index (0-100 scale)
- **CPCB**: Central Pollution Control Board (India)
- **NAAQS**: National Ambient Air Quality Standards
- **dB(A)**: Decibels (A-weighted, for noise)
- **PM 2.5**: Particulate Matter < 2.5 micrometers
- **BOD**: Biological Oxygen Demand
- **TDS**: Total Dissolved Solids
- **ppb**: Parts Per Billion

---

**Document Version**: 1.0  
**Last Updated**: March 15, 2026  
**Owner**: PrithviNet Development Team  
**Status**: Ready for Implementation
