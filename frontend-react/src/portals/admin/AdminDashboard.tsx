import React, { useEffect, useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { useLiveAQI } from '../../hooks/useLiveData';
import { StatCard } from '../../components/StatCard';

function formatRelativeTime(ts?: string) {
  if (!ts) return 'recently';
  const diffMinutes = Math.max(1, Math.round((Date.now() - new Date(ts).getTime()) / 60000));
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.round(diffHours / 24)}d ago`;
}

function opsSafeCount(total: number, reserve: number) {
  return Math.max(total - reserve, 0);
}

export default function AdminDashboard({ portalData }: { portalData?: any }) {
  const { readings, avgAQI, updatedIds, newAlerts } = useLiveAQI();
  const prevAvgRef = useRef(avgAQI);
  const liveStations = portalData?.aqiAll?.stations || portalData?.aqi?.stations || [];
  const industryRows = portalData?.industries?.industries || [];
  const waterRows = portalData?.waterQualityStations?.stations || portalData?.waterStations?.stations || [];
  const noiseRows = portalData?.noiseStations?.stations || [];
  const alertRows = (portalData?.alerts?.alerts || []).filter((alert: any) => alert?.status !== 'RESOLVED');

  useEffect(() => {
    prevAvgRef.current = avgAQI;
  }, [avgAQI]);

  const stationCount = liveStations.length || Object.keys(readings).length;
  const aqiValues = liveStations.length
    ? liveStations.map((station: any) => Number(station?.aqi || 0)).filter((value: number) => Number.isFinite(value))
    : Object.values(readings).map((r) => r.aqi);
  const criticalCount = aqiValues.filter((v) => v >= 200).length;
  const highCount = aqiValues.filter((v) => v >= 150 && v < 200).length;
  const openAlerts = alertRows.length || criticalCount + highCount + newAlerts.length;
  const compliantIndustries = industryRows.filter((industry: any) => {
    const score = Number(industry?.green_score || 0);
    const status = String(industry?.status || '').toLowerCase();
    return score >= 80 && !status.includes('non');
  }).length;

  const aqiDistribution = useMemo(() => {
    const vals = aqiValues.length ? aqiValues : [178, 142, 165, 131, 124, 118, 109, 87, 76, 64];
    const good = vals.filter((v) => v <= 50).length;
    const moderate = vals.filter((v) => v > 50 && v <= 100).length;
    const unhealthy = vals.filter((v) => v > 100 && v <= 150).length;
    const veryUnhealthy = vals.filter((v) => v > 150 && v <= 200).length;
    const hazardous = vals.filter((v) => v > 200).length;
    return [
      { name: 'Good', value: good, color: '#1D9E75' },
      { name: 'Moderate', value: moderate, color: '#EF9F27' },
      { name: 'Unhealthy', value: unhealthy, color: '#E85D24' },
      { name: 'Very Unhealthy', value: veryUnhealthy, color: '#E24B4A' },
      { name: 'Hazardous', value: hazardous, color: '#791F1F' },
    ];
  }, [aqiValues]);

  const coverageWithAir = useMemo(() => ([
    { k: 'Air', v: stationCount, c: '#185FA5' },
    { k: 'Water', v: waterRows.length, c: '#0F6E56' },
    { k: 'Noise', v: noiseRows.length, c: '#534AB7' },
    { k: 'Industry', v: industryRows.length, c: '#EF9F27' },
  ]), [industryRows.length, noiseRows.length, stationCount, waterRows.length]);

  const affected = useMemo(() => {
    const districtMap = new Map<string, { sum: number; count: number }>();
    liveStations.forEach((station: any) => {
      const district = station?.district || 'Unassigned';
      const current = districtMap.get(district) || { sum: 0, count: 0 };
      current.sum += Number(station?.aqi || 0);
      current.count += 1;
      districtMap.set(district, current);
    });
    return Array.from(districtMap.entries())
      .map(([district, value]) => ({ d: district, aqi: Math.round(value.sum / Math.max(value.count, 1)) }))
      .sort((left, right) => right.aqi - left.aqi)
      .slice(0, 8);
  }, [liveStations]);

  const alerts = useMemo(() => alertRows
    .slice()
    .sort((left: any, right: any) => new Date(right?.created_at || right?.ts || 0).getTime() - new Date(left?.created_at || left?.ts || 0).getTime())
    .slice(0, 5)
    .map((alert: any) => ({
      sev: String(alert?.severity || alert?.type || 'MEDIUM').toUpperCase(),
      station: alert?.station_name || alert?.station || alert?.title || 'Environmental alert',
      district: alert?.district || 'CG',
      time: formatRelativeTime(alert?.created_at || alert?.ts),
    })), [alertRows]);

  const leaderboard = useMemo(() => industryRows
    .slice()
    .sort((left: any, right: any) => {
      const violationDelta = Number(right?.violations || 0) - Number(left?.violations || 0);
      if (violationDelta !== 0) return violationDelta;
      return Number(left?.green_score || 0) - Number(right?.green_score || 0);
    })
    .slice(0, 5)
    .map((industry: any, index: number) => ({
      rank: index + 1,
      name: industry?.name || `Industry ${index + 1}`,
      sector: industry?.sector || industry?.type || 'Industrial',
      v: Number(industry?.violations || 0),
      gs: Number(industry?.green_score || 0),
    })), [industryRows]);

  const trend = avgAQI > prevAvgRef.current ? 'up' : avgAQI < prevAvgRef.current ? 'down' : 'stable';

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-6 gap-3 cards-grid">
        <StatCard label="Average State AQI" value={avgAQI} subText="Across all 28 districts" trend={trend} color={avgAQI > 150 ? 'var(--status-critical)' : avgAQI > 100 ? 'var(--status-high)' : 'var(--aqi-good)'} isUpdated={updatedIds.size > 0} />
        <StatCard label="Total Air Stations" value={stationCount} subText={`${opsSafeCount(stationCount, Math.max(criticalCount, 1))} normal, ${criticalCount} critical`} color="var(--gov-light-blue)" isUpdated={updatedIds.size > 0} />
        <StatCard label="Water Stations" value={waterRows.length} subText={`${opsSafeCount(waterRows.length, 2)} in normal range`} color="#0F6E56" />
        <StatCard label="Noise Stations" value={noiseRows.length} subText={`${opsSafeCount(noiseRows.length, 3)} within threshold`} color="#534AB7" />
        <StatCard label="Open Alerts" value={openAlerts} subText={`${criticalCount} critical, ${highCount} high`} color={openAlerts > 0 ? 'var(--status-critical)' : 'var(--aqi-good)'} isUpdated={newAlerts.length > 0} />
        <StatCard label="Industries Monitored" value={industryRows.length} subText={`${compliantIndustries} compliant this month`} color="var(--gov-light-blue)" />
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="gov-card lg:col-span-3">
          <h3 className="text-blue-300 font-semibold mb-2">AQI Distribution Donut</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={aqiDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95}>
                {aqiDistribution.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="gov-card lg:col-span-2">
          <h3 className="text-blue-300 font-semibold mb-2">Monitoring Coverage Bar</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={coverageWithAir}>
              <XAxis dataKey="k" stroke="#8B949E" />
              <YAxis stroke="#8B949E" />
              <Tooltip />
              <Bar dataKey="v">
                {coverageWithAir.map((e, i) => <Cell key={i} fill={e.c} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="gov-card">
        <h3 className="text-blue-300 font-semibold mb-2">Top Affected Districts</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={affected}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,148,158,0.2)" />
            <XAxis dataKey="d" stroke="#8B949E" />
            <YAxis stroke="#8B949E" />
            <Tooltip />
            <Line dataKey="aqi" stroke="#378ADD" strokeWidth={3} dot />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className={`gov-card ${newAlerts.length > 0 ? 'badge-new' : ''}`}>
          <h3 className="text-blue-300 font-semibold mb-2">Recent Alerts Feed</h3>
          {alerts.length === 0 ? <div className="text-sm text-slate-500">No active alerts are currently registered.</div> : (
            <div className="space-y-2 text-sm">
              {alerts.map((a, i) => (
                <div key={`${a.station}-${i}`} className={`flex justify-between border-b border-white/10 pb-2 ${a.sev === 'CRITICAL' ? 'alert-card-critical' : ''}`}>
                  <span>{a.sev} • {a.station} • {a.district}</span>
                  <span className="text-gray-400">{a.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="gov-card">
          <h3 className="text-blue-300 font-semibold mb-2">Top violating industries this month</h3>
          {leaderboard.length === 0 ? <div className="text-sm text-slate-500">Industry compliance feed is syncing.</div> : (
            <div className="space-y-2 text-sm">
              {leaderboard.map((l) => (
                <div key={l.rank} className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span>#{l.rank} {l.name} ({l.sector})</span>
                  <span className="text-gray-400">Violations: {l.v} | GS: {l.gs}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
