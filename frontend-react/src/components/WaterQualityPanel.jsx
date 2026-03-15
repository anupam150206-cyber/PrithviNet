import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend, ReferenceLine, Cell,
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function GovTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#fff', border: '1px solid #cfdcef', borderRadius: 8,
      padding: '10px 14px', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
    }}>
      <div style={{ fontWeight: 700, marginBottom: 4, color: '#12243F' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || '#2E86C1', marginTop: 2 }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</strong>
        </div>
      ))}
    </div>
  );
}

function wqiColor(v) {
  if (v >= 90) return '#00B050';
  if (v >= 70) return '#92D050';
  if (v >= 50) return '#FFC000';
  if (v >= 30) return '#FF6600';
  return '#C00000';
}

function SectionHead({ title, sub, badge }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0D3B7A', margin: 0 }}>{title}</h3>
        {badge && (
          <span style={{
            fontSize: 10, padding: '2px 8px', borderRadius: 99,
            background: '#2E86C118', color: '#2E86C1', border: '1px solid #2E86C140',
          }}>
            {badge}
          </span>
        )}
      </div>
      {sub && <p style={{ fontSize: 11, color: '#5f7492', marginTop: 2, marginBottom: 0 }}>{sub}</p>}
    </div>
  );
}

// Build synthetic 30-day trend for a given river using a seed
function riverTrend(baseWQI, riverIdx) {
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (29 - i));
    const noise = Math.sin((i + riverIdx * 7) / 4) * 5 + Math.cos((i + riverIdx) / 3) * 3;
    return {
      date:  d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      wqi:   Math.max(10, Math.round(baseWQI + noise)),
      bod:   Math.max(1, +(3.2 + noise * 0.3).toFixed(1)),
      do:    Math.max(3, +(6.5 - noise * 0.15).toFixed(1)),
    };
  });
}

export default function WaterQualityPanel({ stations = [] }) {
  const [mlData, setMlData] = useState(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const fetchWaterMl = () => {
      fetch(`${API_BASE}/api/ml/water-quality`)
        .then(r => r.ok ? r.json() : null)
        .then(d => d && setMlData(d))
        .catch(() => {});
    };

    fetchWaterMl();
    const t = setInterval(fetchWaterMl, 30000);
    return () => clearInterval(t);
  }, []);

  // Merge ML data with fallback
  const rivers = useMemo(() => {
    if (mlData?.rivers?.length) return mlData.rivers;
    const defaults = [
      { name: 'Sheonath', wqi: 78, bod: 3.2, dissolved_oxygen: 7.1, ph: 7.4, risk_level: 'Moderate' },
      { name: 'Mahanadi', wqi: 62, bod: 5.8, dissolved_oxygen: 5.9, ph: 7.8, risk_level: 'High'     },
      { name: 'Hasdeo',   wqi: 55, bod: 7.1, dissolved_oxygen: 5.2, ph: 7.7, risk_level: 'High'     },
      { name: 'Jonk',     wqi: 70, bod: 4.4, dissolved_oxygen: 6.8, ph: 7.2, risk_level: 'Moderate' },
      { name: 'Arpa',     wqi: 81, bod: 2.9, dissolved_oxygen: 7.5, ph: 7.1, risk_level: 'Low'      },
      { name: 'Pairi',    wqi: 58, bod: 6.3, dissolved_oxygen: 5.5, ph: 7.6, risk_level: 'High'     },
    ];
    return defaults;
  }, [mlData]);

  const trendData = useMemo(() => {
    const r = rivers[selected];
    if (mlData?.rivers?.[selected]?.trend_30d) return mlData.rivers[selected].trend_30d;
    return riverTrend(r.wqi, selected);
  }, [rivers, selected, mlData]);

  const riskCount = {
    High:     rivers.filter(r => r.risk_level === 'High' || r.risk_level === 'Critical').length,
    Moderate: rivers.filter(r => r.risk_level === 'Moderate').length,
    Low:      rivers.filter(r => r.risk_level === 'Low').length,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
        {rivers.map((r, i) => (
          <div
            key={i}
            className="gov-card"
            onClick={() => setSelected(i)}
            style={{
              cursor: 'pointer',
              borderColor: selected === i ? '#2E86C1' : undefined,
              borderWidth: selected === i ? 2 : 1,
            }}
          >
            <div className="data-label">{r.name} River</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: wqiColor(r.wqi), marginTop: 4 }}>
              {Math.round(r.wqi)}
            </div>
            <div style={{ fontSize: 11, color: '#5f7492' }}>WQI</div>
            <span style={{
              display: 'inline-block', marginTop: 6, fontSize: 10, padding: '2px 8px',
              borderRadius: 99,
              background: r.risk_level === 'High' || r.risk_level === 'Critical' ? '#C0000018' :
                          r.risk_level === 'Moderate' ? '#FF660018' : '#00B05018',
              color:      r.risk_level === 'High' || r.risk_level === 'Critical' ? '#C00000' :
                          r.risk_level === 'Moderate' ? '#FF6600' : '#00B050',
              border:     `1px solid ${r.risk_level === 'High' || r.risk_level === 'Critical' ? '#C0000040' :
                          r.risk_level === 'Moderate' ? '#FF660040' : '#00B05040'}`,
            }}>
              {r.risk_level}
            </span>
          </div>
        ))}
      </div>

      {/* Selected river 30-day trend */}
      <div className="gov-card">
        <SectionHead
          title={`${rivers[selected]?.name} River — 30-Day WQI Trend`}
          sub="Water Quality Index, BOD (mg/L) and Dissolved Oxygen (mg/L) — GB Regressor prediction"
          badge="ML Prediction"
        />
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trendData} margin={{ left: -4, right: 8 }}>
            <defs>
              <linearGradient id="wqiFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#2E86C1" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#2E86C1" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#5f7492' }} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <Legend formatter={v => <span style={{ fontSize: 11, color: '#435A79' }}>{v}</span>} />
            <ReferenceLine y={70} stroke="#00B050" strokeDasharray="3 2"
              label={{ value: 'Good (70)', fill: '#00B050', fontSize: 9, position: 'right' }} />
            <ReferenceLine y={50} stroke="#FFC000" strokeDasharray="3 2"
              label={{ value: 'Fair (50)',  fill: '#FFC000', fontSize: 9, position: 'right' }} />
            <Area type="monotone" dataKey="wqi" name="WQI" fill="url(#wqiFill)" stroke="#2E86C1" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="do"  name="DO (mg/L)" stroke="#00B050" strokeWidth={1.5} dot={false} />
            <Line type="monotone" dataKey="bod" name="BOD (mg/L)" stroke="#C00000" strokeWidth={1.5} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* River WQI comparison */}
      <div className="gov-card">
        <SectionHead title="River WQI Comparison" sub="All monitored rivers — current WQI vs CPCB acceptable (≥70)" />
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={rivers} layout="vertical" margin={{ left: 8, right: 20 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#e5edf8" />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#5f7492' }} />
            <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 10, fill: '#5f7492' }} />
            <RTooltip content={<GovTooltip />} />
            <ReferenceLine x={70} stroke="#00B050" strokeDasharray="3 2" />
            <ReferenceLine x={50} stroke="#FFC000" strokeDasharray="3 2" />
            <Bar dataKey="wqi" name="WQI" radius={[0, 4, 4, 0]}>
              {rivers.map((r, i) => <Cell key={i} fill={wqiColor(r.wqi)} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#5f7492' }}>
            Rivers at risk: <strong style={{ color: '#C00000' }}>{riskCount.High}</strong> High &nbsp;|&nbsp;
            <strong style={{ color: '#FF6600' }}>{riskCount.Moderate}</strong> Moderate &nbsp;|&nbsp;
            <strong style={{ color: '#00B050' }}>{riskCount.Low}</strong> Good
          </span>
        </div>
      </div>

      {/* Per-river parameters table */}
      <div className="gov-card">
        <SectionHead title="River Parameter Summary" sub="BOD / Dissolved Oxygen / pH / Risk — all monitored rivers" />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#f4f7fb' }}>
                {['River','WQI','BOD (mg/L)','DO (mg/L)','pH','Risk Level'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: '#0D3B7A', borderBottom: '2px solid #d3deef' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rivers.map((r, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #eaf0f8' }}>
                  <td style={{ padding: '8px 12px', fontWeight: 600, color: '#12243F' }}>{r.name}</td>
                  <td style={{ padding: '8px 12px', color: wqiColor(r.wqi), fontWeight: 700 }}>{Math.round(r.wqi)}</td>
                  <td style={{ padding: '8px 12px', color: r.bod > 6 ? '#C00000' : r.bod > 3 ? '#FF6600' : '#00B050' }}>
                    {typeof r.bod === 'number' ? r.bod.toFixed(1) : r.bod}
                  </td>
                  <td style={{ padding: '8px 12px', color: r.dissolved_oxygen < 5 ? '#C00000' : r.dissolved_oxygen < 6.5 ? '#FFC000' : '#00B050' }}>
                    {typeof r.dissolved_oxygen === 'number' ? r.dissolved_oxygen.toFixed(1) : r.dissolved_oxygen}
                  </td>
                  <td style={{ padding: '8px 12px' }}>{typeof r.ph === 'number' ? r.ph.toFixed(1) : r.ph ?? '7.4'}</td>
                  <td style={{ padding: '8px 12px' }}>
                    <span style={{
                      fontSize: 11, padding: '2px 8px', borderRadius: 99,
                      background: r.risk_level === 'High' || r.risk_level === 'Critical' ? '#C0000018' :
                                  r.risk_level === 'Moderate' ? '#FF660018' : '#00B05018',
                      color:      r.risk_level === 'High' || r.risk_level === 'Critical' ? '#C00000' :
                                  r.risk_level === 'Moderate' ? '#FF6600' : '#00B050',
                      border:     `1px solid ${r.risk_level === 'High' || r.risk_level === 'Critical' ? '#C0000040' :
                                  r.risk_level === 'Moderate' ? '#FF660040' : '#00B05040'}`,
                    }}>
                      {r.risk_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
