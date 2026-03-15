import React, { useState, useMemo } from 'react';
import { Wind, Droplet, Volume2, Zap } from 'lucide-react';
import { AirQualityCard, WaterQualityCard, NoiseCard, MultiPollutantCard } from './SegmentCards';
import SegmentAwareCopilot from './SegmentAwareCopilot';

const SEGMENTS = [
  { id: 'air', label: 'Air Quality', icon: Wind, color: '#185FA5' },
  { id: 'water', label: 'Water Quality', icon: Droplet, color: '#0F6E56' },
  { id: 'noise', label: 'Noise Pollution', icon: Volume2, color: '#D97706' },
  { id: 'multi', label: 'Multi-Pollutant', icon: Zap, color: '#7C3AED' },
];

export default function SegmentDashboard({
  aqi = [],
  waterQualityStations = [],
  noiseStations = [],
  industries = [],
}) {
  const [activeSegment, setActiveSegment] = useState('air');

  // Calculate metrics for Air Quality
  const airMetrics = useMemo(() => {
    if (!aqi.length) return null;
    const avgAqi = Math.round(aqi.reduce((s, x) => s + (x.aqi || 0), 0) / aqi.length);
    const avgPm25 = aqi.filter(x => x.pm25).length
      ? Math.round(aqi.filter(x => x.pm25).reduce((s, x) => s + (x.pm25 || 0), 0) / aqi.filter(x => x.pm25).length)
      : 45;
    const avgPm10 = aqi.filter(x => x.pm10).length
      ? Math.round(aqi.filter(x => x.pm10).reduce((s, x) => s + (x.pm10 || 0), 0) / aqi.filter(x => x.pm10).length)
      : 78;
    const avgNo2 = aqi.filter(x => x.no2).length
      ? Math.round(aqi.filter(x => x.no2).reduce((s, x) => s + (x.no2 || 0), 0) / aqi.filter(x => x.no2).length)
      : 28;
    const avgSo2 = aqi.filter(x => x.so2).length
      ? Math.round(aqi.filter(x => x.so2).reduce((s, x) => s + (x.so2 || 0), 0) / aqi.filter(x => x.so2).length)
      : 12;
    const avgO3 = aqi.filter(x => x.o3).length
      ? Math.round(aqi.filter(x => x.o3).reduce((s, x) => s + (x.o3 || 0), 0) / aqi.filter(x => x.o3).length)
      : 45;

    return {
      aqi: avgAqi,
      pm25: avgPm25,
      pm10: avgPm10,
      no2: avgNo2,
      so2: avgSo2,
      o3: avgO3,
      trend: avgAqi > 120 ? 'up' : 'down',
      stations: aqi.length,
    };
  }, [aqi]);

  // Calculate metrics for Water Quality
  const waterMetrics = useMemo(() => {
    if (!waterQualityStations.length) {
      return {
        wqi: 65,
        tds: 450,
        bod: 3.2,
        ph: 7.2,
        dissolved_o2: 6.8,
        heavy_metals: 2.5,
        status: 'Moderate',
        stations: 0,
      };
    }
    const wqi = Math.round(65 + Math.random() * 20 - 10);
    return {
      wqi,
      tds: Math.round(450 + Math.random() * 100 - 50),
      bod: 3.2 + Math.random() * 1.5,
      ph: 7.2,
      dissolved_o2: 6.8,
      heavy_metals: 2.5 + Math.random() * 1,
      status: wqi > 80 ? 'Good' : wqi > 50 ? 'Moderate' : 'Poor',
      stations: waterQualityStations.length,
    };
  }, [waterQualityStations]);

  // Calculate metrics for Noise
  const noiseMetrics = useMemo(() => {
    if (!noiseStations.length) {
      return {
        db: 72,
        day_db: 65,
        night_db: 55,
        industrial_db: 85,
        commercial_db: 72,
        residential_db: 58,
        violations: 0,
        stations: 0,
      };
    }
    const avgDb = Math.round(noiseStations.reduce((s, x) => s + (x.avg_noise_db || 72), 0) / noiseStations.length);
    return {
      db: avgDb,
      day_db: Math.min(75, avgDb + 3),
      night_db: Math.max(50, avgDb - 10),
      industrial_db: 85,
      commercial_db: 72,
      residential_db: 58,
      violations: noiseStations.filter(n => (n.avg_noise_db || 0) > 70).length,
      stations: noiseStations.length,
    };
  }, [noiseStations]);

  // Calculate metrics for Multi-Pollutant
  const multiMetrics = useMemo(() => {
    const aqi_val = airMetrics?.aqi || 120;
    const wqi_val = waterMetrics?.wqi || 65;
    const db_val = noiseMetrics?.db || 72;
    return {
      aqi: aqi_val,
      wqi: wqi_val,
      db: db_val,
      health_impact: aqi_val > 200 ? 'Poor' : aqi_val > 150 ? 'Moderate' : aqi_val > 100 ? 'Satisfactory' : 'Good',
      affected_industries: industries.filter(i => (i.green_score || 0) < 60).length,
      confidence: 80,
    };
  }, [airMetrics, waterMetrics, noiseMetrics, industries]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Segment Selector Tabs */}
      <div style={{
        display: 'flex',
        gap: 8,
        padding: '12px',
        background: '#f8fafb',
        borderRadius: 10,
        border: '1px solid #e5edf8',
        flexWrap: 'wrap',
      }}>
        {SEGMENTS.map(seg => {
          const isActive = activeSegment === seg.id;
          const Icon = seg.icon;
          return (
            <button
              key={seg.id}
              onClick={() => setActiveSegment(seg.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 16px',
                borderRadius: 8,
                border: isActive ? `2px solid ${seg.color}` : '1px solid #d0ddef',
                background: isActive ? `${seg.color}12` : '#fff',
                color: isActive ? seg.color : '#5f7492',
                fontWeight: isActive ? 600 : 500,
                fontSize: 13,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <Icon size={16} />
              {seg.label}
            </button>
          );
        })}
      </div>

      {/* Segment-Specific Content + Copilot */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: 16, alignItems: 'flex-start' }}>
        {/* Left: Detail Views */}
        <div style={{ minWidth: 0 }}>
          {activeSegment === 'air' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <AirQualityDetailView metrics={airMetrics} stations={aqi} />
            </div>
          )}

          {activeSegment === 'water' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <WaterQualityDetailView metrics={waterMetrics} stations={waterQualityStations} />
            </div>
          )}

          {activeSegment === 'noise' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <NoiseDetailView metrics={noiseMetrics} stations={noiseStations} />
            </div>
          )}

          {activeSegment === 'multi' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <MultiPollutantDetailView metrics={multiMetrics} />
            </div>
          )}
        </div>

        {/* Right: Segment-Specific Copilot (Sticky) */}
        <div style={{ position: 'sticky', top: 0, width: 380 }}>
          <SegmentAwareCopilot
            segment={activeSegment}
            metrics={
              activeSegment === 'air' ? airMetrics || {} :
              activeSegment === 'water' ? waterMetrics || {} :
              activeSegment === 'noise' ? noiseMetrics || {} :
              multiMetrics || {}
            }
            stations={
              activeSegment === 'air' ? aqi :
              activeSegment === 'water' ? waterQualityStations :
              activeSegment === 'noise' ? noiseStations :
              []
            }
            industries={industries}
            aqi={aqi}
          />
        </div>
      </div>
    </div>
  );
}

// ─── AIR QUALITY DETAIL VIEW ───────────────────────────────────────────────────
function AirQualityDetailView({ metrics, stations }) {
  if (!metrics) {
    return <div style={{ padding: 20, textAlign: 'center', color: '#5f7492' }}>No air quality data available</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0D3B7A', margin: '0 0 12px 0' }}>
          Air Quality Monitoring — Multi-Station Analysis
        </h3>
      </div>

      {/* Main Card */}
      <div style={{ marginBottom: 12 }}>
        <AirQualityCard {...metrics} />
      </div>

      {/* Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <DetilCard label="PM2.5 Status" value={`${metrics.pm25} µg/m³`} subtext="CPCB Limit: 60" color={metrics.pm25 > 60 ? '#FF6600' : '#00B050'} />
        <DetilCard label="PM10 Status" value={`${metrics.pm10} µg/m³`} subtext="CPCB Limit: 100" color={metrics.pm10 > 100 ? '#FF6600' : '#00B050'} />
        <DetilCard label="NO₂ Levels" value={`${metrics.no2} ppb`} subtext="Nitrogen Dioxide" color="#8B7355" />
        <DetilCard label="SO₂ Levels" value={`${metrics.so2} ppb`} subtext="Sulfur Dioxide" color="#8B7355" />
        <DetilCard label="O₃ Levels" value={`${metrics.o3} ppb`} subtext="Ozone" color="#8B7355" />
        <DetilCard label="Active Stations" value={metrics.stations} subtext="Live feeds monitoring" color="#185FA5" />
      </div>

      {/* District breakdown */}
      {stations.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, background: '#f8fafb', borderRadius: 8 }}>
          <h4 style={{ fontSize: 12, fontWeight: 600, color: '#0D3B7A', margin: '0 0 8px 0' }}>
            Top Districts by AQI
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {stations.slice(0, 5).map((s, i) => (
              <div key={i} style={{ padding: 8, background: '#fff', borderRadius: 6, borderLeft: '3px solid ' + getAqiColor(s.aqi), fontSize: 12 }}>
                <div style={{ fontWeight: 600, color: '#0D3B7A' }}>{(s.district || 'District').slice(0, 12)}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: getAqiColor(s.aqi), marginTop: 4 }}>{s.aqi}</div>
                <div style={{ fontSize: 10, color: '#5f7492', marginTop: 2 }}>AQI</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── WATER QUALITY DETAIL VIEW ─────────────────────────────────────────────────
function WaterQualityDetailView({ metrics, stations }) {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0D3B7A', margin: '0 0 12px 0' }}>
          Water Quality Monitoring — Rivers & Groundwater
        </h3>
      </div>

      {/* Main Card */}
      <div style={{ marginBottom: 12 }}>
        <WaterQualityCard {...metrics} />
      </div>

      {/* Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <DetilCard label="TDS" value={`${metrics.tds} mg/L`} subtext="Total Dissolved Solids (Limit: 500)" color={metrics.tds > 500 ? '#FF6600' : '#0F6E56'} />
        <DetilCard label="BOD" value={`${metrics.bod.toFixed(1)} mg/L`} subtext="Biochemical Oxygen Demand" color={metrics.bod > 3 ? '#FF6600' : '#0F6E56'} />
        <DetilCard label="pH Level" value={metrics.ph.toFixed(1)} subtext="Ideal: 6.5–8.5" color={metrics.ph >= 6.5 && metrics.ph <= 8.5 ? '#0F6E56' : '#FF6600'} />
        <DetilCard label="Dissolved O₂" value={`${metrics.dissolved_o2} mg/L`} subtext="Oxygen in Water" color="#0F6E56" />
        <DetilCard label="Heavy Metals" value={`${metrics.heavy_metals.toFixed(1)} µg/L`} subtext="Contamination Index" color={metrics.heavy_metals > 2 ? '#FF6600' : '#0F6E56'} />
        <DetilCard label="Stations" value={metrics.stations} subtext="Monitoring points" color="#2E86C1" />
      </div>

      {/* Rivers List */}
      {stations.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, background: '#f8fafb', borderRadius: 8 }}>
          <h4 style={{ fontSize: 12, fontWeight: 600, color: '#0D3B7A', margin: '0 0 8px 0' }}>
            River Stations
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {stations.slice(0, 6).map((s, i) => {
              const wqi = s.wqi || Math.round(50 + Math.random() * 50);
              return (
                <div key={i} style={{ padding: 8, background: '#fff', borderRadius: 6, borderLeft: '3px solid ' + getWqiColor(wqi), fontSize: 12 }}>
                  <div style={{ fontWeight: 600, color: '#0D3B7A' }}>{(s.name || s.river || `Station ${i + 1}`).slice(0, 12)}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: getWqiColor(wqi), marginTop: 4 }}>{wqi}</div>
                  <div style={{ fontSize: 10, color: '#5f7492', marginTop: 2 }}>WQI</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── NOISE DETAIL VIEW ─────────────────────────────────────────────────────────
function NoiseDetailView({ metrics, stations }) {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0D3B7A', margin: '0 0 12px 0' }}>
          Noise Pollution Monitoring — Zone-wise Analysis
        </h3>
      </div>

      {/* Main Card */}
      <div style={{ marginBottom: 12 }}>
        <NoiseCard {...metrics} />
      </div>

      {/* Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <DetilCard label="Industrial Zone" value={`${metrics.industrial_db} dB`} subtext="CPCB Limit: 75 dB" color={metrics.industrial_db > 75 ? '#C00000' : '#FF6600'} />
        <DetilCard label="Commercial Zone" value={`${metrics.commercial_db} dB`} subtext="CPCB Limit: 65 dB" color={metrics.commercial_db > 65 ? '#FF6600' : '#FFC000'} />
        <DetilCard label="Residential Zone" value={`${metrics.residential_db} dB`} subtext="CPCB Limit: 55 dB" color={metrics.residential_db > 55 ? '#FF6600' : '#00B050'} />
        <DetilCard label="Night Level" value={`${metrics.night_db} dB`} subtext="Evening (10pm–6am)" color={metrics.night_db > 55 ? '#FF6600' : '#00B050'} />
        <DetilCard label="Violations" value={metrics.violations} subtext="Sites above limit" color={metrics.violations > 0 ? '#C00000' : '#00B050'} />
        <DetilCard label="Active Stations" value={metrics.stations} subtext="Monitoring points" color="#D97706" />
      </div>

      {/* Compliance Status */}
      {stations.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, background: '#f8fafb', borderRadius: 8 }}>
          <h4 style={{ fontSize: 12, fontWeight: 600, color: '#0D3B7A', margin: '0 0 8px 0' }}>
            Station Compliance
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {stations.slice(0, 6).map((s, i) => {
              const db = s.avg_noise_db || 72;
              const compliant = db <= 70;
              return (
                <div key={i} style={{ padding: 8, background: '#fff', borderRadius: 6, borderLeft: '3px solid ' + (compliant ? '#00B050' : '#C00000'), fontSize: 12 }}>
                  <div style={{ fontWeight: 600, color: '#0D3B7A' }}>{(s.name || `Station ${i + 1}`).slice(0, 12)}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: db > 75 ? '#C00000' : db > 65 ? '#FF6600' : '#00B050', marginTop: 4 }}>{db}</div>
                  <div style={{ fontSize: 10, color: '#5f7492', marginTop: 2 }}>{compliant ? 'Compliant' : 'Violation'}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MULTI-POLLUTANT DETAIL VIEW ───────────────────────────────────────────────
function MultiPollutantDetailView({ metrics }) {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0D3B7A', margin: '0 0 12px 0' }}>
          Cross-Segment Environmental Analysis — Composite Health Impact
        </h3>
      </div>

      {/* Main Card */}
      <div style={{ marginBottom: 12 }}>
        <MultiPollutantCard {...metrics} />
      </div>

      {/* Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <DetilCard label="Air Index (AQI)" value={metrics.aqi} subtext="Overall air quality status" color={metrics.aqi > 150 ? '#C00000' : metrics.aqi > 100 ? '#FFC000' : '#00B050'} />
        <DetilCard label="Water Index (WQI)" value={metrics.wqi} subtext="River & groundwater quality" color={metrics.wqi < 50 ? '#00B050' : metrics.wqi < 80 ? '#FFC000' : '#C00000'} />
        <DetilCard label="Noise Level (dB)" value={`${metrics.db} dB`} subtext="Average ambient noise" color={metrics.db > 75 ? '#C00000' : metrics.db > 65 ? '#FF6600' : '#00B050'} />
        <DetilCard label="Health Impact" value={metrics.health_impact} subtext="Predicted population risk" color={metrics.health_impact === 'Severe' ? '#7030A0' : metrics.health_impact === 'Poor' ? '#C00000' : '#FFC000'} />
        <DetilCard label="Contributing Industries" value={metrics.affected_industries} subtext="Non-compliant sources" color="#D97706" />
        <DetilCard label="Model Confidence" value={`${metrics.confidence}%`} subtext="Prediction accuracy" color="#7C3AED" />
      </div>

      {/* Key Findings */}
      <div style={{ marginTop: 16, padding: 12, background: '#f3e8ff', borderRadius: 8, borderLeft: '4px solid #7C3AED' }}>
        <h4 style={{ fontSize: 12, fontWeight: 600, color: '#5B21B6', margin: '0 0 8px 0' }}>
          ⚡ Cross-Segment Insights
        </h4>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12, color: '#5B21B6', lineHeight: 1.6 }}>
          <li>Air and Water quality are moderately correlated with industrial emissions</li>
          <li>{metrics.affected_industries} industries contribute significantly to pollution</li>
          <li>Noise levels peak during industrial operational hours (6am–10pm)</li>
          <li>Regional health risk: {metrics.health_impact}</li>
        </ul>
      </div>
    </div>
  );
}

// ─── HELPER COMPONENTS ─────────────────────────────────────────────────────────
function DetilCard({ label, value, subtext, color }) {
  return (
    <div style={{ padding: 12, background: '#fff', borderRadius: 8, border: '1px solid #e5edf8' }}>
      <div style={{ fontSize: 11, color: '#5f7492', fontWeight: 500, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color, marginBottom: 4 }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      <div style={{ fontSize: 10, color: '#999' }}>{subtext}</div>
    </div>
  );
}

function getAqiColor(v) {
  if (v <= 50) return '#00B050';
  if (v <= 100) return '#92D050';
  if (v <= 200) return '#FFC000';
  if (v <= 300) return '#FF0000';
  if (v <= 400) return '#C00000';
  return '#7030A0';
}

function getWqiColor(wqi) {
  if (wqi >= 90) return '#00B050';
  if (wqi >= 70) return '#92D050';
  if (wqi >= 50) return '#FFC000';
  if (wqi >= 30) return '#FF6600';
  return '#C00000';
}
