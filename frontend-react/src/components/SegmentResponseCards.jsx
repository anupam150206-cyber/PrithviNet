import React from 'react';
import { TrendingUp, TrendingDown, Zap } from 'lucide-react';

// ─── AIR QUALITY RESPONSE CARDS ─────────────────────────────────────────────
function AirResponseCard({ baseline, scenario, delta, confidence, narrative, climateDescription, pm25, pm10, no2, so2, o3 }) {
  const getAqiColor = (val) => {
    if (val <= 50) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
    if (val <= 100) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
    if (val <= 200) return { bg: '#FFE0B2', border: '#FB8C00', text: '#E65100' };
    if (val <= 300) return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
    return { bg: '#F3E5F5', border: '#7030A0', text: '#4A148C' };
  };

  const getAqiLabel = (val) => {
    if (val <= 50) return 'GOOD';
    if (val <= 100) return 'SATISFACTORY';
    if (val <= 200) return 'MODERATE';
    if (val <= 300) return 'POOR';
    return 'SEVERE';
  };

  const getMetricColor = (value, limit, isLower = false) => {
    if (isLower) {
      if (value <= limit * 0.5) return { bg: '#E8F5E9', color: '#1B5E20' };
      if (value <= limit) return { bg: '#FFF9C4', color: '#F57F17' };
      return { bg: '#FFCDD2', color: '#B71C1C' };
    }
    if (value <= limit * 0.5) return { bg: '#E8F5E9', color: '#1B5E20' };
    if (value <= limit) return { bg: '#FFF9C4', color: '#F57F17' };
    return { bg: '#FFCDD2', color: '#B71C1C' };
  };

  const baselineColor = getAqiColor(baseline);
  const scenarioColor = getAqiColor(scenario);
  const deltaValue = Math.round(baseline - scenario);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Main Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {/* Current AQI */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: baselineColor.bg,
          border: `2px solid ${baselineColor.border}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: baselineColor.text, marginBottom: 4 }}>
            CURRENT AQI
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: baselineColor.text }}>
            {baseline}
          </div>
          <div style={{ fontSize: 9, color: baselineColor.text, marginTop: 2 }}>
            {getAqiLabel(baseline)}
          </div>
        </div>

        {/* Projected AQI */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: scenarioColor.bg,
          border: `2px solid ${scenarioColor.border}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: scenarioColor.text, marginBottom: 4 }}>
            PROJECTED AQI
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: scenarioColor.text }}>
            {scenario}
          </div>
          <div style={{ fontSize: 9, color: scenarioColor.text, marginTop: 2 }}>
            {getAqiLabel(scenario)}
          </div>
        </div>

        {/* Change */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: deltaValue > 0 ? '#E8F5E9' : '#FFCDD2',
          border: `2px solid ${deltaValue > 0 ? '#4CAF50' : '#E53935'}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C', marginBottom: 4 }}>
            CHANGE
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C' }}>
              {deltaValue > 0 ? '+' : ''}{deltaValue}
            </div>
            {deltaValue > 0 ? <TrendingUp size={20} color="#1B5E20" /> : <TrendingDown size={20} color="#B71C1C" />}
          </div>
          <div style={{ fontSize: 9, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C', marginTop: 2 }}>
            {deltaValue > 0 ? 'Improvement' : 'Worsening'}
          </div>
        </div>
      </div>

      {/* Detailed Pollutant Metrics */}
      <div style={{
        padding: 12,
        borderRadius: 8,
        background: '#F5F5F5',
        border: '1px solid #E0E0E0',
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#0D3B7A', marginBottom: 10 }}>
          🌫️ DETAILED POLLUTANT LEVELS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
          {/* PM2.5 */}
          <div style={{ padding: 10, borderRadius: 6, background: '#fff', border: '1px solid #E0E0E0' }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#0D3B7A', marginBottom: 3 }}>PM2.5</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: pm25 > 60 ? '#C00000' : '#00B050' }}>{pm25 || 45}</div>
            <div style={{ fontSize: 8, color: '#5f7492', marginTop: 2 }}>µg/m³ (Limit: 60)</div>
          </div>

          {/* PM10 */}
          <div style={{ padding: 10, borderRadius: 6, background: '#fff', border: '1px solid #E0E0E0' }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#0D3B7A', marginBottom: 3 }}>PM10</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: pm10 > 100 ? '#C00000' : '#00B050' }}>{pm10 || 78}</div>
            <div style={{ fontSize: 8, color: '#5f7492', marginTop: 2 }}>µg/m³ (Limit: 100)</div>
          </div>

          {/* NO2 */}
          <div style={{ padding: 10, borderRadius: 6, background: '#fff', border: '1px solid #E0E0E0' }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#0D3B7A', marginBottom: 3 }}>NO₂</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#185FA5' }}>{no2 || 28}</div>
            <div style={{ fontSize: 8, color: '#5f7492', marginTop: 2 }}>ppb</div>
          </div>

          {/* SO2 */}
          <div style={{ padding: 10, borderRadius: 6, background: '#fff', border: '1px solid #E0E0E0' }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#0D3B7A', marginBottom: 3 }}>SO₂</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#185FA5' }}>{so2 || 12}</div>
            <div style={{ fontSize: 8, color: '#5f7492', marginTop: 2 }}>ppb</div>
          </div>

          {/* O3 */}
          <div style={{ padding: 10, borderRadius: 6, background: '#fff', border: '1px solid #E0E0E0' }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#0D3B7A', marginBottom: 3 }}>O₃</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#185FA5' }}>{o3 || 45}</div>
            <div style={{ fontSize: 8, color: '#5f7492', marginTop: 2 }}>ppb</div>
          </div>

          {/* AQI Composition */}
          <div style={{ padding: 10, borderRadius: 6, background: '#fff', border: '1px solid #E0E0E0' }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#0D3B7A', marginBottom: 3 }}>Composition</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#185FA5' }}>6 params</div>
            <div style={{ fontSize: 8, color: '#5f7492', marginTop: 2 }}>Analyzed</div>
          </div>
        </div>
      </div>

      {/* Confidence */}
      <div style={{
        padding: 10,
        borderRadius: 8,
        background: '#E3F2FD',
        border: '1px solid #90CAF9',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#1565C0' }}>Model Confidence</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#1565C0' }}>{confidence}%</div>
      </div>

      {/* Narrative */}
      {narrative && (
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#F5F5F5',
          border: '1px solid #E0E0E0',
          fontSize: 11,
          lineHeight: 1.6,
          color: '#424242',
        }}>
          {narrative}
        </div>
      )}

      {/* Climate Insights */}
      {climateDescription && (
        <div style={{
          padding: 10,
          borderRadius: 8,
          background: '#E0F2F1',
          border: '1px solid #80DEEA',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#00695C', marginBottom: 6 }}>
            🌍 CLIMATE INSIGHTS
          </div>
          <div style={{ fontSize: 10, lineHeight: 1.5, color: '#00695C' }}>
            {climateDescription}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── WATER QUALITY RESPONSE CARDS ──────────────────────────────────────────
function WaterResponseCard({ baseline, scenario, delta, confidence, narrative, climateDescription, tds = 450, bod = 3.5, ph = 7.2, dissolved_o2 = 6.8, heavy_metals = 0.05 }) {
  const getWqiColor = (val) => {
    if (val >= 80) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
    if (val >= 60) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
    if (val >= 40) return { bg: '#FFE0B2', border: '#FB8C00', text: '#E65100' };
    return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
  };

  const getWqiLabel = (val) => {
    if (val >= 80) return 'GOOD';
    if (val >= 60) return 'MODERATE';
    if (val >= 40) return 'POOR';
    return 'VERY POOR';
  };

  const getParameterColor = (param, val) => {
    switch (param) {
      case 'tds': // Target < 500 mg/L
        if (val <= 500) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
        if (val <= 800) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
        if (val <= 1200) return { bg: '#FFE0B2', border: '#FB8C00', text: '#E65100' };
        return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
      case 'bod': // Target < 3 mg/L
        if (val <= 3) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
        if (val <= 6) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
        if (val <= 10) return { bg: '#FFE0B2', border: '#FB8C00', text: '#E65100' };
        return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
      case 'ph': // Range 6.5-8.5
        if (val >= 6.5 && val <= 8.5) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
        if (val >= 6 && val <= 9) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
        return { bg: '#FFE0B2', border: '#FB8C00', text: '#E65100' };
      case 'do': // Target > 5 mg/L
        if (val >= 5) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
        if (val >= 3) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
        return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
      case 'hm': // Heavy metals target < 0.1 mg/L
        if (val <= 0.1) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
        if (val <= 0.25) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
        return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
      default:
        return { bg: '#F5F5F5', border: '#E0E0E0', text: '#424242' };
    }
  };

  const baselineColor = getWqiColor(baseline);
  const scenarioColor = getWqiColor(scenario);
  const deltaValue = Math.round(scenario - baseline); // Higher is better for WQI

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Main Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {/* Current WQI */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: baselineColor.bg,
          border: `2px solid ${baselineColor.border}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: baselineColor.text, marginBottom: 4 }}>
            CURRENT WQI
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: baselineColor.text }}>
            {baseline}
          </div>
          <div style={{ fontSize: 9, color: baselineColor.text, marginTop: 2 }}>
            {getWqiLabel(baseline)}
          </div>
        </div>

        {/* Projected WQI */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: scenarioColor.bg,
          border: `2px solid ${scenarioColor.border}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: scenarioColor.text, marginBottom: 4 }}>
            PROJECTED WQI
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: scenarioColor.text }}>
            {scenario}
          </div>
          <div style={{ fontSize: 9, color: scenarioColor.text, marginTop: 2 }}>
            {getWqiLabel(scenario)}
          </div>
        </div>

        {/* Change */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: deltaValue > 0 ? '#E8F5E9' : '#FFCDD2',
          border: `2px solid ${deltaValue > 0 ? '#4CAF50' : '#E53935'}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C', marginBottom: 4 }}>
            IMPROVEMENT
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C' }}>
              {deltaValue > 0 ? '+' : ''}{Math.abs(deltaValue)}
            </div>
            {deltaValue > 0 ? <TrendingUp size={20} color="#1B5E20" /> : <TrendingDown size={20} color="#B71C1C" />}
          </div>
          <div style={{ fontSize: 9, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C', marginTop: 2 }}>
            Points
          </div>
        </div>
      </div>

      {/* Detailed Water Quality Parameters */}
      <div style={{
        padding: 12,
        borderRadius: 8,
        background: '#FAFAFA',
        border: '1px solid #E0E0E0',
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#00695C', marginBottom: 10 }}>
          💧 DETAILED WATER QUALITY PARAMETERS
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
        }}>
          {/* TDS */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: getParameterColor('tds', tds).bg,
            border: `1px solid ${getParameterColor('tds', tds).border}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: getParameterColor('tds', tds).text, marginBottom: 3 }}>
              TDS Level
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: getParameterColor('tds', tds).text }}>
              {tds}
            </div>
            <div style={{ fontSize: 8, color: getParameterColor('tds', tds).text, marginTop: 2 }}>
              mg/L (Target: &lt;500)
            </div>
          </div>

          {/* BOD */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: getParameterColor('bod', bod).bg,
            border: `1px solid ${getParameterColor('bod', bod).border}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: getParameterColor('bod', bod).text, marginBottom: 3 }}>
              BOD
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: getParameterColor('bod', bod).text }}>
              {bod}
            </div>
            <div style={{ fontSize: 8, color: getParameterColor('bod', bod).text, marginTop: 2 }}>
              mg/L (Target: &lt;3)
            </div>
          </div>

          {/* pH */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: getParameterColor('ph', ph).bg,
            border: `1px solid ${getParameterColor('ph', ph).border}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: getParameterColor('ph', ph).text, marginBottom: 3 }}>
              pH Level
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: getParameterColor('ph', ph).text }}>
              {ph}
            </div>
            <div style={{ fontSize: 8, color: getParameterColor('ph', ph).text, marginTop: 2 }}>
              Range: 6.5–8.5
            </div>
          </div>

          {/* Dissolved Oxygen */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: getParameterColor('do', dissolved_o2).bg,
            border: `1px solid ${getParameterColor('do', dissolved_o2).border}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: getParameterColor('do', dissolved_o2).text, marginBottom: 3 }}>
              Dissolved O₂
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: getParameterColor('do', dissolved_o2).text }}>
              {dissolved_o2}
            </div>
            <div style={{ fontSize: 8, color: getParameterColor('do', dissolved_o2).text, marginTop: 2 }}>
              mg/L (Target: &gt;5)
            </div>
          </div>

          {/* Heavy Metals */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: getParameterColor('hm', heavy_metals).bg,
            border: `1px solid ${getParameterColor('hm', heavy_metals).border}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: getParameterColor('hm', heavy_metals).text, marginBottom: 3 }}>
              Heavy Metals
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: getParameterColor('hm', heavy_metals).text }}>
              {heavy_metals}
            </div>
            <div style={{ fontSize: 8, color: getParameterColor('hm', heavy_metals).text, marginTop: 2 }}>
              mg/L (Target: &lt;0.1)
            </div>
          </div>

          {/* WQI Status */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: baselineColor.bg,
            border: `1px solid ${baselineColor.border}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: baselineColor.text, marginBottom: 3 }}>
              Overall Status
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: baselineColor.text }}>
              {getWqiLabel(baseline)}
            </div>
            <div style={{ fontSize: 8, color: baselineColor.text, marginTop: 2 }}>
              WQI: {baseline}
            </div>
          </div>
        </div>
      </div>

      {/* Confidence */}
      <div style={{
        padding: 10,
        borderRadius: 8,
        background: '#E3F2FD',
        border: '1px solid #90CAF9',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#1565C0' }}>Model Confidence</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#1565C0' }}>{confidence}%</div>
      </div>

      {/* Narrative */}
      {narrative && (
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#F5F5F5',
          border: '1px solid #E0E0E0',
          fontSize: 11,
          lineHeight: 1.6,
          color: '#424242',
        }}>
          {narrative}
        </div>
      )}

      {/* Climate Insights */}
      {climateDescription && (
        <div style={{
          padding: 10,
          borderRadius: 8,
          background: '#E0F2F1',
          border: '1px solid #80DEEA',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#00695C', marginBottom: 6 }}>
            💧 WATER INSIGHTS
          </div>
          <div style={{ fontSize: 10, lineHeight: 1.5, color: '#00695C' }}>
            {climateDescription}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── NOISE RESPONSE CARDS ──────────────────────────────────────────────────
function NoiseResponseCard({ baseline, scenario, delta, confidence, narrative, climateDescription, day_db = 72, night_db = 68, industrial_limit = 75, commercial_limit = 65, residential_limit = 55, violations = 0 }) {
  const getDbColor = (val) => {
    if (val <= 55) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
    if (val <= 65) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
    if (val <= 75) return { bg: '#FFE0B2', border: '#FB8C00', text: '#E65100' };
    return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
  };

  const getDbLabel = (val) => {
    if (val <= 55) return 'ACCEPTABLE';
    if (val <= 65) return 'CAUTION';
    if (val <= 75) return 'WARNING';
    return 'VIOLATION';
  };

  const getZoneComplianceColor = (db, limit) => {
    if (db <= limit) return { bg: '#E8F5E9', border: '#4CAF50', text: '#1B5E20' };
    if (db <= limit + 10) return { bg: '#FFF9C4', border: '#FDB813', text: '#F57F17' };
    return { bg: '#FFCDD2', border: '#E53935', text: '#B71C1C' };
  };

  const baselineColor = getDbColor(baseline);
  const scenarioColor = getDbColor(scenario);
  const deltaValue = Math.round(baseline - scenario); // Lower is better

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Main Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {/* Current dB */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: baselineColor.bg,
          border: `2px solid ${baselineColor.border}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: baselineColor.text, marginBottom: 4 }}>
            CURRENT dB
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: baselineColor.text }}>
            {baseline}
          </div>
          <div style={{ fontSize: 9, color: baselineColor.text, marginTop: 2 }}>
            {getDbLabel(baseline)}
          </div>
        </div>

        {/* Projected dB */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: scenarioColor.bg,
          border: `2px solid ${scenarioColor.border}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: scenarioColor.text, marginBottom: 4 }}>
            PROJECTED dB
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: scenarioColor.text }}>
            {scenario}
          </div>
          <div style={{ fontSize: 9, color: scenarioColor.text, marginTop: 2 }}>
            {getDbLabel(scenario)}
          </div>
        </div>

        {/* Reduction */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: deltaValue > 0 ? '#E8F5E9' : '#FFCDD2',
          border: `2px solid ${deltaValue > 0 ? '#4CAF50' : '#E53935'}`,
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C', marginBottom: 4 }}>
            REDUCTION
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C' }}>
              {deltaValue > 0 ? '−' : '+'}{Math.abs(deltaValue)}
            </div>
            {deltaValue > 0 ? <TrendingDown size={20} color="#1B5E20" /> : <TrendingUp size={20} color="#B71C1C" />}
          </div>
          <div style={{ fontSize: 9, color: deltaValue > 0 ? '#1B5E20' : '#B71C1C', marginTop: 2 }}>
            dB(A)
          </div>
        </div>
      </div>

      {/* Zone Compliance */}
      <div style={{
        padding: 12,
        borderRadius: 8,
        background: '#FAFAFA',
        border: '1px solid #E0E0E0',
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#BF360C', marginBottom: 10 }}>
          🔊 DETAILED ZONE COMPLIANCE & TIME PERIODS
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
        }}>
          {/* Day Time */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: '#FFF8E1',
            border: '1px solid #FBC02D',
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#F57F17', marginBottom: 3 }}>
              Day Time
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#F57F17' }}>
              {day_db}
            </div>
            <div style={{ fontSize: 8, color: '#F57F17', marginTop: 2 }}>
              dB(A) • Avg Period
            </div>
          </div>

          {/* Night Time */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: '#E0E0E0',
            border: '1px solid #616161',
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: '#424242', marginBottom: 3 }}>
              Night Time
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#424242' }}>
              {night_db}
            </div>
            <div style={{ fontSize: 8, color: '#424242', marginTop: 2 }}>
              dB(A) • 22:00–06:00
            </div>
          </div>

          {/* Violations */}
          <div style={{
            padding: 10,
            borderRadius: 6,
            background: violations > 0 ? '#FFCDD2' : '#E8F5E9',
            border: `1px solid ${violations > 0 ? '#E53935' : '#4CAF50'}`,
          }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: violations > 0 ? '#B71C1C' : '#1B5E20', marginBottom: 3 }}>
              Violations
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: violations > 0 ? '#B71C1C' : '#1B5E20' }}>
              {violations}
            </div>
            <div style={{ fontSize: 8, color: violations > 0 ? '#B71C1C' : '#1B5E20', marginTop: 2 }}>
              {violations > 0 ? 'Limits Exceeded' : 'Within Limits'}
            </div>
          </div>
        </div>

        {/* Zone Limits Grid */}
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #E0E0E0' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#424242', marginBottom: 8 }}>
            ZONE TYPE LIMITS
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
          }}>
            {/* Industrial Zone */}
            <div style={{
              padding: 10,
              borderRadius: 6,
              ...getZoneComplianceColor(baseline, industrial_limit),
            }}>
              <div style={{ fontSize: 9, fontWeight: 600, marginBottom: 2 }}>
                Industrial Zone
              </div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>
                Limit: {industrial_limit} dB
              </div>
              <div style={{ fontSize: 8, marginTop: 2, opacity: 0.8 }}>
                Current: {baseline} dB
              </div>
            </div>

            {/* Commercial Zone */}
            <div style={{
              padding: 10,
              borderRadius: 6,
              ...getZoneComplianceColor(baseline, commercial_limit),
            }}>
              <div style={{ fontSize: 9, fontWeight: 600, marginBottom: 2 }}>
                Commercial Zone
              </div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>
                Limit: {commercial_limit} dB
              </div>
              <div style={{ fontSize: 8, marginTop: 2, opacity: 0.8 }}>
                Current: {baseline} dB
              </div>
            </div>

            {/* Residential Zone */}
            <div style={{
              padding: 10,
              borderRadius: 6,
              ...getZoneComplianceColor(baseline, residential_limit),
            }}>
              <div style={{ fontSize: 9, fontWeight: 600, marginBottom: 2 }}>
                Residential Zone
              </div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>
                Limit: {residential_limit} dB
              </div>
              <div style={{ fontSize: 8, marginTop: 2, opacity: 0.8 }}>
                Current: {baseline} dB
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confidence */}
      <div style={{
        padding: 10,
        borderRadius: 8,
        background: '#E3F2FD',
        border: '1px solid #90CAF9',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#1565C0' }}>Model Confidence</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#1565C0' }}>{confidence}%</div>
      </div>

      {/* Narrative */}
      {narrative && (
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#F5F5F5',
          border: '1px solid #E0E0E0',
          fontSize: 11,
          lineHeight: 1.6,
          color: '#424242',
        }}>
          {narrative}
        </div>
      )}

      {/* Climate Insights */}
      {climateDescription && (
        <div style={{
          padding: 10,
          borderRadius: 8,
          background: '#FCE4EC',
          border: '1px solid #F48FB1',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#880E4F', marginBottom: 6 }}>
            🔊 NOISE ANALYSIS
          </div>
          <div style={{ fontSize: 10, lineHeight: 1.5, color: '#880E4F' }}>
            {climateDescription}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MULTI-POLLUTANT RESPONSE CARDS ────────────────────────────────────────
function MultiPollutantResponseCard({ baseline, scenario, delta, confidence, narrative, climateDescription, aqi, wqi, db }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Composite Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {/* Air */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#E3F2FD',
          border: '2px solid #1976D2',
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#0D47A1', marginBottom: 4 }}>
            AIR (AQI)
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0D47A1' }}>
            {aqi || baseline}
          </div>
          <div style={{ fontSize: 9, color: '#0D47A1', marginTop: 2 }}>
            Current Status
          </div>
        </div>

        {/* Water */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#E0F2F1',
          border: '2px solid #00897B',
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#004D40', marginBottom: 4 }}>
            WATER (WQI)
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#004D40' }}>
            {wqi || scenario}
          </div>
          <div style={{ fontSize: 9, color: '#004D40', marginTop: 2 }}>
            Current Status
          </div>
        </div>

        {/* Noise */}
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#FFF3E0',
          border: '2px solid #F57C00',
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#E65100', marginBottom: 4 }}>
            NOISE (dB)
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#E65100' }}>
            {db || 72}
          </div>
          <div style={{ fontSize: 9, color: '#E65100', marginTop: 2 }}>
            Current Status
          </div>
        </div>
      </div>

      {/* Health Impact Index */}
      <div style={{
        padding: 12,
        borderRadius: 8,
        background: '#F3E5F5',
        border: '2px solid #7030A0',
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#4A148C', marginBottom: 8 }}>
          🏥 COMPOSITE HEALTH IMPACT
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <div>
            <div style={{ fontSize: 9, color: '#4A148C', marginBottom: 4 }}>Respiratory Risk</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#4A148C' }}>Moderate</div>
          </div>
          <div>
            <div style={{ fontSize: 9, color: '#4A148C', marginBottom: 4 }}>Waterborne Risk</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#4A148C' }}>Low</div>
          </div>
          <div>
            <div style={{ fontSize: 9, color: '#4A148C', marginBottom: 4 }}>Noise Impact</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#4A148C' }}>Moderate</div>
          </div>
        </div>
      </div>

      {/* Confidence */}
      <div style={{
        padding: 10,
        borderRadius: 8,
        background: '#E3F2FD',
        border: '1px solid #90CAF9',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#1565C0' }}>Model Confidence</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#1565C0' }}>{confidence}%</div>
      </div>

      {/* Narrative */}
      {narrative && (
        <div style={{
          padding: 12,
          borderRadius: 8,
          background: '#F5F5F5',
          border: '1px solid #E0E0E0',
          fontSize: 11,
          lineHeight: 1.6,
          color: '#424242',
        }}>
          {narrative}
        </div>
      )}

      {/* Analysis */}
      {climateDescription && (
        <div style={{
          padding: 10,
          borderRadius: 8,
          background: '#EDE7F6',
          border: '1px solid #B39DDB',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#512DA8', marginBottom: 6 }}>
            📊 CROSS-SEGMENT ANALYSIS
          </div>
          <div style={{ fontSize: 10, lineHeight: 1.5, color: '#512DA8' }}>
            {climateDescription}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN EXPORT ───────────────────────────────────────────────────────────
export default function SegmentResponseCards({ segment, response }) {
  if (!response) return null;

  const { baseline = 100, scenario = 100, delta = 0, confidence = 85, narrative, climateDescription, aqi, wqi, db } = response;

  switch (segment) {
    case 'air':
      return <AirResponseCard baseline={baseline} scenario={scenario} delta={delta} confidence={confidence} narrative={narrative} climateDescription={climateDescription} />;
    
    case 'water':
      return <WaterResponseCard baseline={baseline} scenario={scenario} delta={delta} confidence={confidence} narrative={narrative} climateDescription={climateDescription} />;
    
    case 'noise':
      return <NoiseResponseCard baseline={baseline} scenario={scenario} delta={delta} confidence={confidence} narrative={narrative} climateDescription={climateDescription} />;
    
    case 'multi':
      return <MultiPollutantResponseCard baseline={baseline} scenario={scenario} delta={delta} confidence={confidence} narrative={narrative} climateDescription={climateDescription} aqi={aqi} wqi={wqi} db={db} />;
    
    default:
      return <AirResponseCard baseline={baseline} scenario={scenario} delta={delta} confidence={confidence} narrative={narrative} climateDescription={climateDescription} />;
  }
}
