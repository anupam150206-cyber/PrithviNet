import React, { useState, useEffect } from 'react';
import { AlertCircle, TrendingUp, TrendingDown, Droplet, Volume2, Wind, Zap } from 'lucide-react';

// ─── Air Quality Card ──────────────────────────────────────────────────────
export function AirQualityCard({ aqi = 120, pm25 = 45, pm10 = 78, no2 = 28, so2 = 12, o3 = 45, trend = 'stable', stations = 15 }) {
  const getAqiColor = (val) => {
    if (val <= 50) return '#00B050';
    if (val <= 100) return '#92D050';
    if (val <= 200) return '#FFC000';
    if (val <= 300) return '#FF0000';
    if (val <= 400) return '#C00000';
    return '#7030A0';
  };

  const getAqiLabel = (val) => {
    if (val <= 50) return 'Good';
    if (val <= 100) return 'Satisfactory';
    if (val <= 200) return 'Moderate';
    if (val <= 300) return 'Poor';
    if (val <= 400) return 'Very Poor';
    return 'Severe';
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, #f0f7ff 0%, #e8f4ff 100%)',
      border: '1px solid #b8d9f0',
      borderRadius: 12,
      padding: 16,
      flex: 1,
      minWidth: 220,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Wind size={20} color="#185FA5" />
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0D3B7A' }}>Air Quality</h4>
      </div>
      
      {/* Main AQI */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#5f7492', fontWeight: 500 }}>Current AQI</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: getAqiColor(aqi), marginTop: 4 }}>
          {aqi}
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: getAqiColor(aqi), marginTop: 2 }}>
          {getAqiLabel(aqi)}
        </div>
      </div>

      {/* Pollutants Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>PM2.5</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: pm25 > 60 ? '#FF6600' : '#00B050', marginTop: 2 }}>
            {pm25} µg/m³
          </div>
          <div style={{ fontSize: 9, color: '#999', marginTop: 1 }}>Limit: 60</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>PM10</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: pm10 > 100 ? '#FF6600' : '#00B050', marginTop: 2 }}>
            {pm10} µg/m³
          </div>
          <div style={{ fontSize: 9, color: '#999', marginTop: 1 }}>Limit: 100</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>NO₂</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#8B7355', marginTop: 2 }}>{no2}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>ppb</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>SO₂</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#8B7355', marginTop: 2 }}>{so2}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>ppb</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>O₃</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#8B7355', marginTop: 2 }}>{o3}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>ppb</div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid #d0e0f0', fontSize: 11 }}>
        <span style={{ color: '#5f7492' }}>{stations} stations</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: trend === 'up' ? '#C00000' : '#00B050' }}>
          {trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          {trend === 'up' ? 'Worsening' : 'Improving'}
        </div>
      </div>
    </div>
  );
}

// ─── Water Quality Card ──────────────────────────────────────────────────────
export function WaterQualityCard({ wqi = 65, tds = 450, bod = 3.2, ph = 7.2, dissolved_o2 = 6.8, heavy_metals = 2.5, status = 'Moderate', stations = 8 }) {
  const getWqiColor = (val) => {
    if (val <= 50) return '#00B050';
    if (val <= 100) return '#FFC000';
    if (val <= 150) return '#FF6600';
    return '#C00000';
  };

  const getWqiLabel = (val) => {
    if (val <= 50) return 'Excellent';
    if (val <= 100) return 'Good';
    if (val <= 150) return 'Poor';
    return 'Very Poor';
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, #e8f8f5 0%, #d0f0eb 100%)',
      border: '1px solid #7dd3c0',
      borderRadius: 12,
      padding: 16,
      flex: 1,
      minWidth: 220,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Droplet size={20} color="#0F6E56" />
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0D3B7A' }}>Water Quality</h4>
      </div>

      {/* Main WQI */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#5f7492', fontWeight: 500 }}>Water Quality Index</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: getWqiColor(wqi), marginTop: 4 }}>
          {wqi}
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: getWqiColor(wqi), marginTop: 2 }}>
          {getWqiLabel(wqi)}
        </div>
      </div>

      {/* Key Parameters Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>TDS</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: tds > 500 ? '#FF6600' : '#0F6E56', marginTop: 2 }}>
            {tds} mg/L
          </div>
          <div style={{ fontSize: 9, color: '#999', marginTop: 1 }}>Limit: 500</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>BOD</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: bod > 3 ? '#FF6600' : '#0F6E56', marginTop: 2 }}>
            {bod.toFixed(1)} mg/L
          </div>
          <div style={{ fontSize: 9, color: '#999', marginTop: 1 }}>Limit: 3.0</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>pH</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F6E56', marginTop: 2 }}>{ph.toFixed(1)}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>6.5-8.5 OK</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>DO</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F6E56', marginTop: 2 }}>{dissolved_o2}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>mg/L</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>Heavy Met.</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: heavy_metals > 2 ? '#FF6600' : '#0F6E56', marginTop: 2 }}>
            {heavy_metals.toFixed(1)}
          </div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>µg/L</div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid #a8e6dd', fontSize: 11 }}>
        <span style={{ color: '#5f7492' }}>{stations} stations</span>
        <span style={{ background: `${getWqiColor(wqi)}20`, color: getWqiColor(wqi), padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 600 }}>
          {status}
        </span>
      </div>
    </div>
  );
}

// ─── Noise Card ── ────────────────────────────────────────────────────────────
export function NoiseCard({ db = 72, day_db = 65, night_db = 55, industrial_db = 85, commercial_db = 72, residential_db = 58, violations = 3, stations = 6 }) {
  const getNoiseStatus = (val) => {
    if (val <= 50) return { color: '#00B050', label: 'Acceptable' };
    if (val <= 60) return { color: '#92D050', label: 'Satisfactory' };
    if (val <= 70) return { color: '#FFC000', label: 'Moderate' };
    if (val <= 80) return { color: '#FF6600', label: 'Poor' };
    return { color: '#C00000', label: 'Severe' };
  };

  const status = getNoiseStatus(db);
  const dayCat = getNoiseStatus(day_db);
  const nightCat = getNoiseStatus(night_db);

  return (
    <div style={{
      background: 'linear-gradient(135deg, #fff5e6 0%, #ffe6d5 100%)',
      border: '1px solid #f0a874',
      borderRadius: 12,
      padding: 16,
      flex: 1,
      minWidth: 220,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Volume2 size={20} color="#D97706" />
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0D3B7A' }}>Noise Pollution</h4>
      </div>

      {/* Current Noise Level */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#5f7492', fontWeight: 500 }}>Current Level</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: status.color, marginTop: 4 }}>
          {db} dB
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: status.color, marginTop: 2 }}>
          {status.label}
        </div>
      </div>

      {/* Day/Night */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>Daytime (6am-10pm)</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: dayCat.color, marginTop: 2 }}>
            {day_db} dB
          </div>
          <div style={{ fontSize: 9, color: '#999', marginTop: 1 }}>Limit: 65 dB</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>Night (10pm-6am)</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: nightCat.color, marginTop: 2 }}>
            {night_db} dB
          </div>
          <div style={{ fontSize: 9, color: '#999', marginTop: 1 }}>Limit: 55 dB</div>
        </div>
      </div>

      {/* Zone Profile */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>Industrial</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#D97706', marginTop: 2 }}>{industrial_db}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>dB</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>Commercial</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#D97706', marginTop: 2 }}>{commercial_db}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>dB</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 6, padding: 6, textAlign: 'center' }}>
          <div style={{ fontSize: 9, color: '#5f7492', fontWeight: 500 }}>Residential</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#D97706', marginTop: 2 }}>{residential_db}</div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>dB</div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid #e8d4c0', fontSize: 11 }}>
        <span style={{ color: '#5f7492' }}>{stations} stations</span>
        {violations > 0 && (
          <span style={{ background: '#FF660018', color: '#FF6600', padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertCircle size={12} /> {violations} violations
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Multi-Pollutant Card ─────────────────────────────────────────────────
export function MultiPollutantCard({ aqi = 120, wqi = 65, db = 72, health_impact = 'Moderate', affected_industries = 5, confidence = 82 }) {
  const getHealthColor = (impact) => {
    if (impact === 'Severe') return '#7030A0';
    if (impact === 'Very Poor') return '#C00000';
    if (impact === 'Poor') return '#FF0000';
    if (impact === 'Moderate') return '#FFC000';
    if (impact === 'Satisfactory') return '#92D050';
    return '#00B050';
  };

  const getHealthLabel = (impact) => {
    const iconMap = {
      'Severe': '🔴',
      'Very Poor': '🔴',
      'Poor': '🟠',
      'Moderate': '🟡',
      'Satisfactory': '🟢',
      'Good': '🟢',
    };
    return iconMap[impact] || '⚪';
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, #f3e8ff 0%, #ede9fe 100%)',
      border: '1px solid #d8b4fe',
      borderRadius: 12,
      padding: 16,
      flex: 1,
      minWidth: 220,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Zap size={20} color="#7C3AED" />
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0D3B7A' }}>Multi-Pollutant</h4>
      </div>

      {/* Health Impact */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#5f7492', fontWeight: 500 }}>Environmental Health</div>
        <div style={{ fontSize: 24, fontWeight: 700, marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>{getHealthLabel(health_impact)}</span>
          <span style={{ color: getHealthColor(health_impact), fontSize: 20 }}>{health_impact}</span>
        </div>
      </div>

      {/* Composite Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>Air Index</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: aqi > 150 ? '#C00000' : aqi > 100 ? '#FFC000' : '#00B050', marginTop: 3 }}>
            {aqi}
          </div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>AQI</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 8, padding: 8 }}>
          <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>Water Index</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: wqi < 50 ? '#00B050' : wqi < 80 ? '#FFC000' : '#C00000', marginTop: 3 }}>
            {wqi}
          </div>
          <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>WQI</div>
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: 8, padding: 8, marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>Noise Level</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: db > 75 ? '#C00000' : db > 65 ? '#FFC000' : '#00B050', marginTop: 3 }}>
          {db} dB
        </div>
        <div style={{ fontSize: 8, color: '#999', marginTop: 1 }}>Average</div>
      </div>

      {/* Affected Industries */}
      <div style={{ background: '#f5f3ff', borderRadius: 8, padding: 8, marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: '#5f7492', fontWeight: 500, marginBottom: 4 }}>Contributing Sources</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#7C3AED' }}>{affected_industries}</span>
          <span style={{ fontSize: 11, color: '#5f7492' }}>Industries</span>
        </div>
      </div>

      {/* Confidence */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10 }}>
        <span style={{ fontSize: 10, color: '#5f7492', fontWeight: 500 }}>Model Confidence</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#7C3AED' }}>{confidence}%</span>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid #ede9fe', fontSize: 10 }}>
        <span style={{ color: '#5f7492', fontWeight: 500 }}>Cross-Segment Analysis</span>
        <span style={{ background: '#7C3AED18', color: '#7C3AED', padding: '2px 8px', borderRadius: 99, fontSize: 9, fontWeight: 600 }}>
          Active
        </span>
      </div>
    </div>
  );
}
