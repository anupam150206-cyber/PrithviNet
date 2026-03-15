import React, { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';

function getApiBaseCandidates() {
  const bases: string[] = [];
  if (API_BASE) bases.push(API_BASE);
  bases.push('');
  if (!API_BASE && window.location.hostname === 'localhost') {
    bases.push('http://127.0.0.1:8000');
    bases.push('http://localhost:8000');
  }
  return Array.from(new Set(bases));
}

async function fetchCitizenJson(path: string) {
  for (const base of getApiBaseCandidates()) {
    try {
      const r = await fetch(`${base}${path}`);
      if (!r.ok) continue;
      return await r.json();
    } catch {
      // Try next base URL candidate
    }
  }
  return null;
}

const LIMITS: Record<string, number> = { PM25: 60, PM10: 100, SO2: 80, NO2: 80, CO: 2, O3: 100 };

function aqiEmoji(aqi: number) {
  if (aqi <= 50) return '😊 Good';
  if (aqi <= 100) return '😐 Moderate';
  if (aqi <= 150) return '😷 Unhealthy';
  if (aqi <= 200) return '😰 Very Unhealthy';
  return '🚫 Hazardous';
}

export default function CitizenAirQuality() {
  const [station, setStation] = useState('');
  const [stations, setStations] = useState<any[]>([]);
  const [aqiNow, setAqiNow] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let disposed = false;
    const loadStations = async () => {
      try {
        const data = await fetchCitizenJson('/api/aqi');
        const rows = data?.stations || [];
        if (disposed) return;
        setStations(rows);
        if (rows.length > 0) {
          setStation(rows[0].station_id);
        }
      } catch {
        if (!disposed) setError('Unable to load station list.');
      }
    };
    void loadStations();
    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    if (!station) return;
    void fetchDetails();
  }, [station]);

  const fetchDetails = async () => {
    if (!station) return;
    setLoading(true);
    setError('');
    const [a, f] = await Promise.all([
      fetchCitizenJson(`/api/aqi?station_id=${station}`),
      fetchCitizenJson(`/api/forecast?station_id=${station}&horizon=72`),
    ]);
    if (!a || Object.keys(a).length === 0) {
      setError('No station data available for selected location.');
    }
    setAqiNow(a);
    setForecast(f);
    setLoading(false);
  };

  const trend24 = useMemo(() => {
    const src = forecast?.forecast?.slice(0, 24) || [];
    return src.map((x: any) => ({ hour: `H${x.hour}`, aqi: x.forecast_aqi }));
  }, [forecast]);

  const pollutants = useMemo(() => {
    if (!aqiNow) return [];
    return [
      { key: 'PM25', val: aqiNow.pm25 || 0, unit: 'µg/m³' },
      { key: 'PM10', val: aqiNow.pm10 || 0, unit: 'µg/m³' },
      { key: 'SO2', val: aqiNow.so2 || 0, unit: 'ppb' },
      { key: 'NO2', val: aqiNow.no2 || 0, unit: 'ppb' },
      { key: 'CO', val: aqiNow.co || 0, unit: 'ppm' },
      { key: 'O3', val: aqiNow.o3 || 0, unit: 'ppb' },
    ];
  }, [aqiNow]);

  const advisory = useMemo(() => {
    const aqi = aqiNow?.aqi || 0;
    if (aqi < 50) return 'Air quality is satisfactory. Enjoy outdoor activities.';
    if (aqi <= 100) return 'Unusually sensitive people should reduce prolonged outdoor activity.';
    if (aqi <= 150) return 'Sensitive groups may experience health effects. General public less likely.';
    if (aqi <= 200) return 'Everyone may begin health effects. Sensitive groups may face serious effects.';
    return 'Health warnings of emergency conditions. Avoid outdoor exertion.';
  }, [aqiNow]);

  return (
    <div className="space-y-4">
      <div className="gov-card flex flex-wrap gap-2 items-center">
        <select value={station} onChange={(e) => setStation(e.target.value)} className="app-select" style={{ minWidth: 260 }}>
          {stations.length === 0 && <option value="">Loading stations...</option>}
          {stations.map((s) => (
            <option key={s.station_id} value={s.station_id}>{s.name} ({s.district})</option>
          ))}
        </select>
        <button onClick={fetchDetails} className="bg-indigo-600 hover:bg-indigo-700 rounded px-4 py-2 text-sm">{loading ? 'Loading...' : 'Load Air Details'}</button>
      </div>

      {error && <div className="gov-alert gov-alert-warning">{error}</div>}

      {aqiNow && (
        <div className="gov-card">
          <div className="text-[72px] font-bold leading-none text-cyan-300">{aqiNow.aqi || 0}</div>
          <div className="text-gray-300 mt-1">{aqiEmoji(aqiNow.aqi || 0)} • Updated recently</div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-3">
        {pollutants.map((p: any) => {
          const limit = LIMITS[p.key] || 1;
          const ratio = Math.min(100, Math.round((p.val / limit) * 100));
          const color = ratio > 100 ? '#FF3366' : ratio >= 75 ? '#FFB800' : '#00FF88';
          return (
            <div key={p.key} className="gov-card">
              <div className="text-xs text-gray-400">{p.key}</div>
              <div className="text-lg font-semibold text-white">{p.val} {p.unit}</div>
              <div className="w-full h-2 bg-black/30 rounded mt-2 overflow-hidden">
                <div style={{ width: `${Math.min(100, ratio)}%`, background: color }} className="h-full" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="gov-card">
        <h3 className="text-indigo-300 font-semibold mb-2">24-Hour Trend</h3>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trend24}>
            <XAxis dataKey="hour" stroke="#8B949E" hide />
            <YAxis stroke="#8B949E" />
            <Tooltip />
            <ReferenceLine y={100} stroke="#94A3B8" strokeDasharray="4 4" />
            <Line dataKey="aqi" type="monotone" stroke="#534AB7" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {forecast?.forecast && (
        <div className="grid md:grid-cols-3 gap-3">
          {[
            { label: 'Tonight', idx: 0 },
            { label: 'Tomorrow', idx: 24 },
            { label: 'Day After', idx: 48 },
          ].map((block) => {
            const point = forecast.forecast[block.idx] || forecast.forecast[0];
            return (
              <div key={block.label} className="gov-card">
                <div className="text-xs text-gray-400">{block.label}</div>
                <div className="text-xl font-bold text-cyan-300">{point?.lower_80} - {point?.upper_80}</div>
                <div className="text-sm text-gray-300">{point?.category}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="gov-card">
        <div className="text-sm font-semibold text-indigo-300">Health Advisory</div>
        <p className="text-gray-300 text-sm mt-1">{advisory}</p>
      </div>
    </div>
  );
}
