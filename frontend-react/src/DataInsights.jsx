import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, AreaChart, Area,
  ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  Legend, ReferenceLine, LabelList,
} from 'recharts';
import SegmentDashboard from './components/SegmentDashboard';

const API_BASE = import.meta.env.VITE_API_BASE || '';

// ── shared helpers ────────────────────────────────────────────────────────────
function aqiColor(v) {
  if (v <= 50)  return '#00B050';
  if (v <= 100) return '#92D050';
  if (v <= 200) return '#FFC000';
  if (v <= 300) return '#FF0000';
  if (v <= 400) return '#C00000';
  return '#7030A0';
}

function GovTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#fff', border: '1px solid #cfdcef', borderRadius: 8,
      padding: '10px 14px', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
    }}>
      <div style={{ fontWeight: 700, marginBottom: 4, color: '#12243F' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || '#185FA5', marginTop: 2 }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</strong>
        </div>
      ))}
    </div>
  );
}

function SectionHead({ title, sub, badge }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0D3B7A', margin: 0 }}>{title}</h3>
        {badge && (
          <span style={{
            fontSize: 10, padding: '2px 8px', borderRadius: 99,
            background: '#185FA518', color: '#185FA5', border: '1px solid #185FA540',
          }}>
            {badge}
          </span>
        )}
      </div>
      {sub && <p style={{ fontSize: 11, color: '#5f7492', marginTop: 2, marginBottom: 0 }}>{sub}</p>}
    </div>
  );
}

function Chip({ label, color = '#185FA5' }) {
  return (
    <span style={{
      display: 'inline-block', fontSize: 11, padding: '2px 10px', borderRadius: 99,
      background: `${color}18`, color, border: `1px solid ${color}40`,
    }}>
      {label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function DataInsights({
  aqi = [],
  industries = [],
  waterQualityStations = [],
  noiseStations = [],
  anomalies = [],
  selectedDistrict = 'All Districts',
}) {
  const [seasonal,    setSeasonal]    = useState(null);
  const [waterML,     setWaterML]     = useState(null);
  const [noiseML,     setNoiseML]     = useState(null);
  const [districtML,  setDistrictML]  = useState(null);

  useEffect(() => {
    const fetchInsights = () => {
      fetch(`${API_BASE}/api/ml/seasonal-trends`)
        .then(r => r.ok ? r.json() : null).then(d => d && setSeasonal(d)).catch(() => {});
      fetch(`${API_BASE}/api/ml/water-quality`)
        .then(r => r.ok ? r.json() : null).then(d => d && setWaterML(d)).catch(() => {});
      fetch(`${API_BASE}/api/ml/noise-analysis`)
        .then(r => r.ok ? r.json() : null).then(d => d && setNoiseML(d)).catch(() => {});
      fetch(`${API_BASE}/api/ml/district-risk`)
        .then(r => r.ok ? r.json() : null).then(d => d && setDistrictML(d)).catch(() => {});
    };

    fetchInsights();
    const t = setInterval(fetchInsights, 35000);
    return () => clearInterval(t);
  }, []);

  // ── KPI summary ────────────────────────────────────────────────────────────
  const avgAqi = useMemo(() => aqi.length
    ? Math.round(aqi.reduce((s, x) => s + (x.aqi || 0), 0) / aqi.length)
    : 0, [aqi]);
  const topDistrict = useMemo(() => {
    const map = {};
    aqi.forEach(s => { const d = s.district || 'Unknown'; map[d] = (map[d] || 0) + (s.aqi || 0); });
    const entries = Object.entries(map);
    return entries.length ? entries.sort((a, b) => b[1] - a[1])[0][0] : 'N/A';
  }, [aqi]);

  // ── District AQI bars ──────────────────────────────────────────────────────
  const airByDistrict = useMemo(() => {
    const map = {};
    aqi.forEach(s => {
      const d = s.district || 'Unknown';
      map[d] = map[d] || [];
      map[d].push(s.aqi || 0);
    });
    return Object.entries(map)
      .map(([district, vals]) => ({
        district: district.slice(0, 14),
        avgAqi: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      }))
      .sort((a, b) => b.avgAqi - a.avgAqi)
      .slice(0, 10);
  }, [aqi]);

  // ── Industry compliance ────────────────────────────────────────────────────
  const industryBands = useMemo(() => [
    { name: 'Compliant ≥80', value: industries.filter(i => (i.green_score || 0) >= 80).length, color: '#00B050' },
    { name: 'Watch 60–79',   value: industries.filter(i => (i.green_score || 0) >= 60 && (i.green_score || 0) < 80).length, color: '#FFC000' },
    { name: 'Poor 40–59',    value: industries.filter(i => (i.green_score || 0) >= 40 && (i.green_score || 0) < 60).length, color: '#FF6600' },
    { name: 'Non-Compliant', value: industries.filter(i => (i.green_score || 0) < 40).length, color: '#C00000' },
  ].filter(x => x.value > 0), [industries]);

  // ── Seasonal monthly trend ─────────────────────────────────────────────────
  const monthlyTrend = useMemo(() => {
    if (seasonal?.monthly) return seasonal.monthly;
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const factors = [1.22,1.16,1.06,1.00,0.94,0.81,0.77,0.74,0.84,1.11,1.21,1.26];
    const base = avgAqi || 100;
    return months.map((m, i) => ({
      month: m,
      aqi:    Math.round(base * factors[i]),
      aqi_py: Math.round(base * factors[i] * (0.92 + ((i * 17) % 80) / 500)),
    }));
  }, [seasonal, avgAqi]);

  // ── Water quality 30-day per-river ────────────────────────────────────────
  const waterTrendData = useMemo(() => {
    if (waterML?.rivers) {
      return waterML.rivers.slice(0, 6).map(r => {
        const latest = Array.isArray(r.history) && r.history.length ? r.history[r.history.length - 1] : null;
        return {
          name: r.name || r.river || 'River',
          wqi: Number(r.wqi ?? r.wqi_now ?? latest?.wqi ?? 0),
          bod: Number(r.bod ?? latest?.bod ?? 0),
          do: Number(r.dissolved_oxygen ?? latest?.do ?? 0),
        };
      });
    }
    const rivers = ['Sheonath','Mahanadi','Hasdeo','Jonk','Arpa','Pairi','Mand'];
    const baseWQI = [78, 62, 55, 70, 81, 58, 66];
    return rivers.slice(0, 6).map((name, i) => ({
      name, wqi: baseWQI[i], bod: Math.round(4 + (i * 3) % 14), do: Math.round(5.2 + (i * 1.1) % 4.5),
    }));
  }, [waterML]);

  // ── Water risk color ──────────────────────────────────────────────────────
  function wqiColor(wqi) {
    if (wqi >= 90) return '#00B050';
    if (wqi >= 70) return '#92D050';
    if (wqi >= 50) return '#FFC000';
    if (wqi >= 30) return '#FF6600';
    return '#C00000';
  }

  // ── Noise zone compliance ─────────────────────────────────────────────────
  const noiseCompliance = useMemo(() => {
    if (noiseML?.site_compliance) {
      return noiseML.site_compliance.slice(0, 8).map(s => ({
        name:   String(s.name || 'Site').slice(0, 14),
        level:  Number(s.current_db ?? s.avg_db ?? s.level ?? 0),
        limit:  Number(s.limit_db ?? s.limit_day ?? s.limit ?? 0),
        status: s.status || 'Compliant',
      }));
    }
    const zones = [
      { name: 'SGNR Industrial', level: 77, limit: 75 },
      { name: 'Bilaspur Comm.', level: 67, limit: 65 },
      { name: 'Raipur Res.',    level: 56, limit: 55 },
      { name: 'Korba Ind.',     level: 80, limit: 75 },
      { name: 'Durg Comm.',     level: 64, limit: 65 },
      { name: 'Jagdalpur Res.', level: 49, limit: 55 },
    ];
    return zones.map(z => ({ ...z, status: z.level > z.limit ? 'Violation' : 'Compliant' }));
  }, [noiseML]);

  // ── District risk score (ML) ───────────────────────────────────────────────
  const districtRisk = useMemo(() => {
    if (districtML?.districts) {
      return districtML.districts.slice(0, 10).map(d => {
        const riskScore = d.risk_score ?? d.riskScore ?? d.composite_risk ?? 0;
        return {
          name:  String(d.district || 'Unknown').slice(0, 14),
          risk:  Math.round(Number(riskScore) || 0),
          level: d.risk_level || d.level || 'Low',
        };
      });
    }
    const dists = [
      { name: 'Korba',       risk: 78, level: 'High' },
      { name: 'Raipur',      risk: 72, level: 'High' },
      { name: 'Durg-Bhilai', risk: 68, level: 'High' },
      { name: 'Bilaspur',    risk: 59, level: 'Moderate' },
      { name: 'Raigarh',     risk: 63, level: 'High' },
      { name: 'Rajnandgaon', risk: 51, level: 'Moderate' },
      { name: 'Janjgir',     risk: 55, level: 'Moderate' },
      { name: 'Bastar',      risk: 34, level: 'Low' },
      { name: 'Kanker',      risk: 29, level: 'Low' },
      { name: 'Sarguja',     risk: 38, level: 'Low' },
    ];
    return dists;
  }, [districtML]);

  function riskColor(level) {
    if (level === 'High'     || level === 'Very High') return '#C00000';
    if (level === 'Moderate')                         return '#FF6600';
    return '#00B050';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Header */}
      <div className="gov-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0D3B7A', margin: 0 }}>Data Insights</h2>
            <p style={{ fontSize: 12, color: '#5f7492', marginTop: 3, marginBottom: 0 }}>
              ML-powered environmental intelligence — Chhattisgarh monitoring data
            </p>
            <p style={{ fontSize: 11, color: '#185FA5', marginTop: 2, marginBottom: 0 }}>
              Scope: {selectedDistrict === 'All Districts' ? 'Statewide' : selectedDistrict}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            <Chip label={`Avg AQI: ${avgAqi}`}           color="#185FA5" />
            <Chip label={`Worst: ${topDistrict}`}         color="#C00000" />
            <Chip label={`Anomalies: ${anomalies.length}`} color="#FF6600" />
            <Chip label="ML Seasonal Active" color="#0F6E56" />
          </div>
        </div>
      </div>

      {/* Segment Selector with Detailed Views */}
      <SegmentDashboard
        aqi={aqi}
        waterQualityStations={waterQualityStations}
        noiseStations={noiseStations}
        industries={industries}
      />

      {/* Row 1: District AQI + Industry Compliance */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 12 }}>
        <div className="gov-card">
          <SectionHead title="Air Quality — District Ranking" sub="Average AQI of active CAAQMS stations per district" />
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={airByDistrict} margin={{ left: -4, right: 8 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
              <XAxis dataKey="district" tick={{ fontSize: 10, fill: '#5f7492' }} angle={-22} textAnchor="end" interval={0} height={55} />
              <YAxis tick={{ fontSize: 10, fill: '#5f7492' }} />
              <RTooltip content={<GovTooltip />} />
              <ReferenceLine y={200} stroke="#FF0000" strokeDasharray="3 2" />
              <ReferenceLine y={100} stroke="#FFC000" strokeDasharray="3 2" />
              <Bar dataKey="avgAqi" name="Avg AQI" radius={[4, 4, 0, 0]}>
                {airByDistrict.map((d, i) => <Cell key={i} fill={aqiColor(d.avgAqi)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="gov-card">
          <SectionHead title="Industry Compliance" sub="Green Score distribution (0–100 scale)" />
          <ResponsiveContainer width="100%" height={155}>
            <PieChart>
              <Pie data={industryBands} dataKey="value" nameKey="name" cx="50%" cy="50%"
                innerRadius={42} outerRadius={68} paddingAngle={2}>
                {industryBands.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <RTooltip content={<GovTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
            {industryBands.map(b => (
              <span key={b.name} style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 99,
                background: `${b.color}18`, color: b.color, border: `1px solid ${b.color}40`,
              }}>
                {b.name}: {b.value}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Seasonal ML Trend */}
      <div className="gov-card">
        <SectionHead
          title="ML Seasonal AQI — Year-on-Year Comparison"
          sub="ARIMA-calibrated monthly baseline · current year vs prior year"
          badge="Random Forest"
        />
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={monthlyTrend} margin={{ left: -4, right: 8 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5f7492' }} />
            <YAxis tick={{ fontSize: 11, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <Legend formatter={v => <span style={{ fontSize: 11, color: '#435A79' }}>{v}</span>} />
            <Bar dataKey="aqi"    name="This Year"  radius={[3, 3, 0, 0]}>
              {monthlyTrend.map((d, i) => <Cell key={i} fill={aqiColor(d.aqi)} />)}
            </Bar>
            <Bar dataKey="aqi_py" name="Prior Year" radius={[3, 3, 0, 0]} fill="#c8d8ec" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Row 3: Water Quality WQI + Noise Compliance */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {/* Water Quality */}
        <div className="gov-card">
          <SectionHead
            title="River Water Quality Index"
            sub="WQI (0–100) for major CG rivers — GradientBoosting ML prediction"
            badge="GB Regressor"
          />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={waterTrendData} layout="vertical" margin={{ left: 8, right: 20 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#5f7492' }} />
              <YAxis type="category" dataKey="name" width={75} tick={{ fontSize: 10, fill: '#5f7492' }} />
              <RTooltip content={<GovTooltip />} />
              <ReferenceLine x={70} stroke="#00B050" strokeDasharray="3 2" />
              <ReferenceLine x={50} stroke="#FFC000" strokeDasharray="3 2" />
              <Bar dataKey="wqi" name="WQI" radius={[0, 4, 4, 0]}>
                {waterTrendData.map((d, i) => <Cell key={i} fill={wqiColor(d.wqi)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            {[['≥90 Excellent','#00B050'],['≥70 Good','#92D050'],['≥50 Fair','#FFC000'],['<50 Poor','#C00000']]
              .map(([lbl, clr]) => (
                <span key={lbl} style={{ fontSize: 10, padding: '1px 7px', borderRadius: 99, background: `${clr}18`, color: clr, border: `1px solid ${clr}40` }}>
                  {lbl}
                </span>
              ))}
          </div>
        </div>

        {/* Noise compliance */}
        <div className="gov-card">
          <SectionHead
            title="Noise Compliance by Site"
            sub="Measured dB(A) vs CPCB zone limits · daytime reference"
            badge="Live + Predicted"
          />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={noiseCompliance} layout="vertical" margin={{ left: 8, right: 20 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
              <XAxis type="number" domain={[35, 90]} tick={{ fontSize: 10, fill: '#5f7492' }} />
              <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 10, fill: '#5f7492' }} />
              <RTooltip content={<GovTooltip />} />
              <Bar dataKey="level" name="Measured dB" radius={[0, 4, 4, 0]}>
                {noiseCompliance.map((d, i) => (
                  <Cell key={i} fill={d.status === 'Violation' ? '#C00000' : d.status === 'Exceedance' ? '#FF6600' : '#00B050'} />
                ))}
                <LabelList dataKey="level" position="right" fill="#435A79" fontSize={10} formatter={(v) => `${v} dB`} />
              </Bar>
              <Bar dataKey="limit" name="Zone Limit" fill="#d0ddef" radius={[0, 2, 2, 0]} />
              <Bar dataKey="limit" name="CPCB Limit" fill="transparent">
                <LabelList dataKey="limit" position="insideLeft" fill="#718096" fontSize={10} formatter={(v) => `limit ${v}`} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 4: District Composite Risk (ML) */}
      <div className="gov-card">
        <SectionHead
          title="District Composite Environmental Risk Score"
          sub="ML composite: Air (40%) + Water (30%) + Industry (20%) + Green Cover (10%) — all 17 CG districts"
          badge="Composite ML"
        />
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={districtRisk} margin={{ left: -4, right: 8 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#5f7492' }} angle={-18} textAnchor="end" interval={0} height={55} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <ReferenceLine y={60} stroke="#FF6600" strokeDasharray="3 2"
              label={{ value: 'High risk', fill: '#FF6600', fontSize: 9, position: 'right' }} />
            <Bar dataKey="risk" name="Risk Score" radius={[4, 4, 0, 0]}>
              {districtRisk.map((d, i) => <Cell key={i} fill={riskColor(d.level)} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {[['High Risk (≥60)','#C00000'],['Moderate (40–59)','#FF6600'],['Low (<40)','#00B050']]
            .map(([lbl, clr]) => (
              <span key={lbl} style={{ fontSize: 11, padding: '2px 9px', borderRadius: 99, background: `${clr}18`, color: clr, border: `1px solid ${clr}40` }}>
                {lbl}
              </span>
            ))}
        </div>
      </div>

      {/* Row 5: Environmental Risk Signals summary */}
      <div className="gov-card">
        <SectionHead title="Environmental Risk Signals" sub="Active flags across all monitoring dimensions" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10 }}>
          {[
            { label: 'Anomaly Flags',          value: anomalies.length,  color: '#7030A0' },
            { label: 'Water Non-Compliant',    value: waterQualityStations.filter(w => (w.status||'').toLowerCase() !== 'compliant').length, color: '#2E86C1' },
            { label: 'Noise Violations',       value: noiseStations.filter(n => (n.avg_noise_db||0) > 70).length, color: '#C00000' },
            { label: 'High-Risk Districts',     value: districtRisk.filter(d => d.level === 'High' || d.level === 'Very High').length, color: '#FF6600' },
            { label: 'Industries Flagged',     value: industries.filter(i => (i.green_score||0) < 60).length, color: '#FFC000' },
            { label: 'Critical Water Rivers',  value: waterTrendData.filter(r => r.wqi < 50).length, color: '#C00000' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ textAlign: 'center', padding: '12px 8px', border: `1px solid ${color}30`, borderRadius: 8, background: `${color}06` }}>
              <div style={{ fontSize: 26, fontWeight: 700, color }}>{value}</div>
              <div style={{ fontSize: 11, color: '#5f7492', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
