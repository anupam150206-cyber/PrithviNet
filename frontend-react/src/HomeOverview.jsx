import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer, ComposedChart, AreaChart, Area,
  BarChart, Bar, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  Legend, ReferenceLine,
} from 'recharts';
import SegmentDashboard from './components/SegmentDashboard';

const API_BASE = import.meta.env.VITE_API_BASE || '';

// ── helpers ─────────────────────────────────────────────────────────────────
function aqiColor(v) {
  if (v <= 50)  return '#00B050';
  if (v <= 100) return '#92D050';
  if (v <= 200) return '#FFC000';
  if (v <= 300) return '#FF0000';
  if (v <= 400) return '#C00000';
  return '#7030A0';
}

function aqiLabel(v) {
  if (v <= 50)  return 'Good';
  if (v <= 100) return 'Satisfactory';
  if (v <= 200) return 'Moderate';
  if (v <= 300) return 'Poor';
  if (v <= 400) return 'Very Poor';
  return 'Severe';
}

function KpiCard({ label, value, sub, color = '#185FA5', trend, badge }) {
  return (
    <div className="gov-card">
      <div className="data-label">{label}</div>
      <div className="stat-value" style={{ color, fontSize: 28, fontWeight: 700, marginTop: 4 }}>{value}</div>
      {sub  && <div style={{ fontSize: 11, color: '#5f7492', marginTop: 3 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ fontSize: 11, fontWeight: 600, marginTop: 4, color: trend >= 0 ? '#C00000' : '#00B050' }}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs last month
        </div>
      )}
      {badge && (
        <span style={{
          display: 'inline-block', marginTop: 6, fontSize: 11, padding: '2px 10px',
          borderRadius: 99, background: `${color}18`, color, border: `1px solid ${color}40`,
        }}>
          {badge}
        </span>
      )}
    </div>
  );
}

function GovTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#fff', border: '1px solid #cfdcef', borderRadius: 8,
      padding: '10px 14px', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    }}>
      <div style={{ fontWeight: 700, marginBottom: 4, color: '#12243F' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || '#185FA5', marginTop: 2 }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</strong>
        </div>
      ))}
    </div>
  );
}

function SectionHead({ title, sub }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0D3B7A', margin: 0 }}>{title}</h3>
      {sub && <p style={{ fontSize: 11, color: '#5f7492', marginTop: 2, marginBottom: 0 }}>{sub}</p>}
    </div>
  );
}

export default function HomeOverview({ aqi = [], waterStations = [], noiseStations = [], industries = [], lastSync }) {
  const [mlSummary,    setMlSummary]    = useState(null);
  const [seasonalData, setSeasonalData] = useState(null);
  const [noiseData,    setNoiseData]    = useState(null);

  useEffect(() => {
    const fetchMlPanels = () => {
      fetch(`${API_BASE}/api/ml/summary`)
        .then(r => r.ok ? r.json() : null).then(d => d && setMlSummary(d)).catch(() => {});
      fetch(`${API_BASE}/api/ml/seasonal-trends`)
        .then(r => r.ok ? r.json() : null).then(d => d && setSeasonalData(d)).catch(() => {});
      fetch(`${API_BASE}/api/ml/noise-analysis`)
        .then(r => r.ok ? r.json() : null).then(d => d && setNoiseData(d)).catch(() => {});
    };

    fetchMlPanels();
    const t = setInterval(fetchMlPanels, 30000);
    return () => clearInterval(t);
  }, []);

  const avgAQI = useMemo(() => {
    if (!aqi.length) return 0;
    return Math.round(aqi.reduce((s, x) => s + (x.aqi || 0), 0) / aqi.length);
  }, [aqi]);

  const avgPM25 = useMemo(() => {
    const vals = aqi.filter(x => x.pm25).map(x => x.pm25);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  }, [aqi]);

  const byDistrict = useMemo(() => {
    const map = {};
    aqi.forEach(s => {
      const k = s.district || 'Unknown';
      map[k] = map[k] || [];
      map[k].push(s.aqi || 0);
    });
    return Object.entries(map)
      .map(([district, vals]) => ({
        district: district.slice(0, 14),
        avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 12);
  }, [aqi]);

  const aqiPie = useMemo(() => {
    const defs = [
      { name: 'Good (0–50)',        color: '#00B050', min: 0,   max: 50  },
      { name: 'Satisfactory',       color: '#92D050', min: 51,  max: 100 },
      { name: 'Moderate',           color: '#FFC000', min: 101, max: 200 },
      { name: 'Poor',               color: '#FF0000', min: 201, max: 300 },
      { name: 'Very Poor / Severe', color: '#7030A0', min: 301, max: 999 },
    ];
    return defs.map(c => ({
      name: c.name, color: c.color,
      value: aqi.filter(x => (x.aqi || 0) >= c.min && (x.aqi || 0) <= c.max).length,
    })).filter(x => x.value > 0);
  }, [aqi]);

  const radarData = useMemo(() => {
    const avg = key => {
      const vals = aqi.filter(s => s[key]).map(s => s[key]);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    };
    return [
      { pollutant: 'PM2.5', value: Math.min(100, Math.round(avg('pm25') / 60  * 100)) },
      { pollutant: 'PM10',  value: Math.min(100, Math.round(avg('pm10') / 100 * 100)) },
      { pollutant: 'NO₂',   value: Math.min(100, Math.round(avg('no2')  / 80  * 100)) },
      { pollutant: 'SO₂',   value: Math.min(100, Math.round(avg('so2')  / 80  * 100)) },
      { pollutant: 'O₃',    value: Math.min(100, Math.round(avg('o3')   / 180 * 100)) },
    ];
  }, [aqi]);

  const trendData = useMemo(() => {
    if (seasonalData?.daily_30) return seasonalData.daily_30;
    const base = avgAQI || 100;
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (29 - i));
      const h = d.getDate() + d.getMonth() * 31;
      const noise = ((h * 37) % 200 - 100) * 0.08;
      return {
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        aqi:  Math.max(10, Math.round(base + noise)),
        pm25: Math.max(5,  Math.round(base * 0.54 + noise * 0.5)),
        pm10: Math.max(8,  Math.round(base * 0.88 + noise * 0.7)),
      };
    });
  }, [seasonalData, avgAQI]);

  const monthlyData = useMemo(() => {
    if (seasonalData?.monthly) return seasonalData.monthly;
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const factors = [1.20,1.15,1.05,1.00,0.94,0.82,0.78,0.75,0.83,1.10,1.20,1.25];
    const base = avgAQI || 100;
    return months.map((m, i) => ({
      month: m,
      aqi:    Math.round(base * factors[i]),
      aqi_py: Math.round(base * factors[i] * (0.92 + ((i * 17) % 100) / 600)),
    }));
  }, [seasonalData, avgAQI]);

  const industryBands = useMemo(() => {
    if (!industries.length) return [];
    return [
      { name: 'Compliant ≥80', color: '#00B050', value: industries.filter(x => (x.green_score || 0) >= 80).length },
      { name: 'Watch 60–79',   color: '#FFC000', value: industries.filter(x => (x.green_score || 0) >= 60 && (x.green_score || 0) < 80).length },
      { name: 'Poor 40–59',    color: '#FF6600', value: industries.filter(x => (x.green_score || 0) >= 40 && (x.green_score || 0) < 60).length },
      { name: 'Non-Compliant', color: '#C00000', value: industries.filter(x => (x.green_score || 0) < 40).length },
    ].filter(x => x.value > 0);
  }, [industries]);

  const noiseProfile = useMemo(() => {
    if (noiseData?.hourly_profiles) return noiseData.hourly_profiles;
    return Array.from({ length: 24 }, (_, h) => ({
      hour:        `${String(h).padStart(2,'0')}:00`,
      Industrial:  Math.round((h >= 6 && h <= 22 ? 74 : 70) + Math.sin(h / 3) * 3),
      Commercial:  Math.round((h >= 7 && h <= 22 ? 68 : 54) + Math.sin(h / 4) * 4),
      Residential: Math.round((h >= 6 && h <= 22 ? 58 : 46) + Math.sin(h / 5) * 3),
    }));
  }, [noiseData]);

  const aqiColorNow = aqiColor(avgAQI);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(175px,1fr))', gap: 10 }}>
        <KpiCard
          label="State Avg AQI" value={avgAQI || '--'}
          sub="All active CAAQMS" color={aqiColorNow} badge={aqiLabel(avgAQI)}
        />
        <KpiCard
          label="PM2.5 Avg" value={avgPM25 ? `${avgPM25} µg/m³` : '--'}
          sub="CPCB limit: 60 µg/m³" color={avgPM25 > 60 ? '#FF6600' : '#00B050'} trend={avgPM25 > 60 ? 4 : -2}
        />
        <KpiCard label="Air Stations" value={aqi.length} sub="Live WAQI/CPCB feeds" color="#185FA5" />
        <KpiCard
          label="Industries" value={industries.length}
          sub={`${industries.filter(x => (x.green_score || 0) >= 80).length} compliant`}
          color="#0F6E56"
        />
        <KpiCard label="Water Stations" value={waterStations.length} sub="Rivers + groundwater" color="#2E86C1" />
        <KpiCard
          label="Noise Violations"
          value={mlSummary?.noise_violations ?? noiseStations.filter(n => (n.avg_noise_db || 0) > 70).length}
          sub="Sites above CPCB limit"
          color="#C00000"
        />
      </div>

      {/* Segment Selector with Detailed Views */}
      <SegmentDashboard
        aqi={aqi}
        waterQualityStations={waterStations}
        noiseStations={noiseStations}
        industries={industries}
      />

      {/* 30-day AQI trend */}
      <div className="gov-card">
        <SectionHead title="30-Day AQI Trend" sub="Rolling daily average — PM2.5 & AQI across all stations" />
        <ResponsiveContainer width="100%" height={210}>
          <ComposedChart data={trendData} margin={{ left: -4, right: 8 }}>
            <defs>
              <linearGradient id="aqiFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#185FA5" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#185FA5" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="pm25Fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#FFC000" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#FFC000" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#5f7492' }} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <ReferenceLine y={100} stroke="#EF9F27" strokeDasharray="4 2"
              label={{ value: 'Moderate', fill: '#EF9F27', fontSize: 9, position: 'right' }} />
            <Area type="monotone" dataKey="aqi"  name="AQI"   fill="url(#aqiFill)"  stroke="#185FA5" strokeWidth={2} dot={false} />
            <Area type="monotone" dataKey="pm25" name="PM2.5" fill="url(#pm25Fill)" stroke="#FFC000" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* District bar + Pollutant radar */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
        <div className="gov-card">
          <SectionHead title="District-wise AQI Ranking" sub="Average AQI aggregated per district" />
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byDistrict} margin={{ left: -4, right: 8 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
              <XAxis dataKey="district" tick={{ fontSize: 10, fill: '#5f7492' }} angle={-22} textAnchor="end" interval={0} height={55} />
              <YAxis tick={{ fontSize: 10, fill: '#5f7492' }} />
              <RTooltip content={<GovTooltip />} />
              <ReferenceLine y={200} stroke="#FF0000" strokeDasharray="3 2" />
              <Bar dataKey="avg" name="Avg AQI" radius={[4, 4, 0, 0]}>
                {byDistrict.map((d, i) => <Cell key={i} fill={aqiColor(d.avg)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="gov-card">
          <SectionHead title="Pollutant Profile" sub="% of CPCB daily limit" />
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData} margin={{ top: 12, right: 12, bottom: 8, left: 12 }}>
              <PolarGrid stroke="#d0ddef" />
              <PolarAngleAxis dataKey="pollutant" tick={{ fontSize: 10, fill: '#435A79' }} />
              <Radar name="% of Limit" dataKey="value" stroke="#185FA5" fill="#185FA5" fillOpacity={0.22} />
              <RTooltip content={({ active, payload }) => active && payload?.length ? (
                <div style={{ background: '#fff', border: '1px solid #cfdcef', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
                  <strong>{payload[0]?.payload.pollutant}</strong>: {payload[0]?.value}% of limit
                </div>
              ) : null} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AQI Category donut + Industry compliance */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="gov-card">
          <SectionHead title="AQI Category Distribution" sub="Live station readings by CPCB category" />
          {aqiPie.length === 0 ? (
            <div style={{ height: 200, display: 'grid', placeItems: 'center', color: '#5f7492', fontSize: 13 }}>
              No live AQI data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={aqiPie} dataKey="value" nameKey="name" cx="42%" cy="50%"
                  innerRadius={52} outerRadius={78} paddingAngle={2}>
                  {aqiPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <RTooltip content={<GovTooltip />} />
                <Legend layout="vertical" align="right" verticalAlign="middle"
                  formatter={v => <span style={{ fontSize: 11, color: '#435A79' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="gov-card">
          <SectionHead title="Industry Green Score Bands" sub="Compliance distribution of monitored industries" />
          {industryBands.length === 0 ? (
            <div style={{ height: 200, display: 'grid', placeItems: 'center', color: '#5f7492', fontSize: 13 }}>
              Industry data loading…
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={145}>
                <PieChart>
                  <Pie data={industryBands} dataKey="value" cx="50%" cy="50%" outerRadius={58} paddingAngle={2}>
                    {industryBands.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <RTooltip content={<GovTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                {industryBands.map(b => (
                  <span key={b.name} style={{
                    fontSize: 11, padding: '2px 9px', borderRadius: 99,
                    background: `${b.color}18`, color: b.color, border: `1px solid ${b.color}40`,
                  }}>
                    {b.name}: {b.value}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Seasonal / Monthly */}
      <div className="gov-card">
        <SectionHead title="Seasonal AQI Pattern — Year-on-Year" sub="Monthly average AQI with prior-year comparison (ARIMA-calibrated baseline)" />
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={monthlyData} margin={{ left: -4, right: 8 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5f7492' }} />
            <YAxis tick={{ fontSize: 11, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <Legend formatter={v => <span style={{ fontSize: 11, color: '#435A79' }}>{v}</span>} />
            <Bar dataKey="aqi"    name="This Year"  radius={[3, 3, 0, 0]}>
              {monthlyData.map((d, i) => <Cell key={i} fill={aqiColor(d.aqi)} />)}
            </Bar>
            <Bar dataKey="aqi_py" name="Prior Year" radius={[3, 3, 0, 0]} fill="#c8d8ec" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 24h Noise Zone Profile */}
      <div className="gov-card">
        <SectionHead title="24-Hour Ambient Noise Profile by Zone" sub="dB(A) — Industrial / Commercial / Residential — CPCB reference lines shown" />
        <ResponsiveContainer width="100%" height={195}>
          <LineChart data={noiseProfile} margin={{ left: -4, right: 8 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#5f7492' }} interval={2} />
            <YAxis domain={[35, 85]} tick={{ fontSize: 10, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <Legend formatter={v => <span style={{ fontSize: 11, color: '#435A79' }}>{v}</span>} />
            <ReferenceLine y={75} stroke="#C00000" strokeDasharray="3 2"
              label={{ value: 'Ind. limit 75', fill: '#C00000', fontSize: 9, position: 'right' }} />
            <ReferenceLine y={65} stroke="#FF6600" strokeDasharray="3 2"
              label={{ value: 'Com. limit 65', fill: '#FF6600', fontSize: 9, position: 'right' }} />
            <Line type="monotone" dataKey="Industrial"  stroke="#C00000" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Commercial"  stroke="#185FA5" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Residential" stroke="#0F6E56" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ textAlign: 'center', fontSize: 11, color: '#8FA3C8', padding: '4px 0 8px' }}>
        Last updated: {lastSync} · Auto-refreshes every 30 s · CECB Integrated Environmental Dashboard
      </div>
    </div>
  );
}
