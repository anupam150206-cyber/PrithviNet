import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, BarChart, Bar } from 'recharts';
import { useLiveAQI } from '../../hooks/useLiveData';
import { StatCard } from '../../components/StatCard';

function severityRank(level?: string) {
  const normalized = String(level || '').toUpperCase();
  if (normalized.includes('CRIT')) return 3;
  if (normalized.includes('HIGH')) return 2;
  if (normalized.includes('MED')) return 1;
  return 0;
}

export default function OfficerDashboard({ portalData }: { portalData?: any }) {
  const { avgAQI, readings, newAlerts, updatedIds } = useLiveAQI();
  const liveStations = portalData?.aqiAll?.stations || portalData?.aqi?.stations || [];
  const industryRows = portalData?.industries?.industries || [];
  const alertRows = (portalData?.alerts?.alerts || []).filter((alert: any) => alert?.status !== 'RESOLVED');
  const districtAverages = useMemo(() => {
    const districtMap = new Map<string, { total: number; count: number }>();
    liveStations.forEach((station: any) => {
      const district = station?.district || 'Raipur';
      const entry = districtMap.get(district) || { total: 0, count: 0 };
      entry.total += Number(station?.aqi || 0);
      entry.count += 1;
      districtMap.set(district, entry);
    });
    return Array.from(districtMap.entries())
      .map(([district, value]) => ({ district, aqi: Math.round(value.total / Math.max(value.count, 1)) }))
      .sort((left, right) => right.aqi - left.aqi);
  }, [liveStations]);
  const leadDistrict = districtAverages[0]?.district || 'Raipur';
  const districtAqi = districtAverages[0]?.aqi || avgAQI;
  const openAlerts = alertRows.length || (newAlerts.length + Object.values(readings).filter((r) => r.aqi >= 150).length);
  const trend = useMemo(() => (districtAqi >= 130 ? 'up' : 'down'), [districtAqi]);
  const districtTrend = useMemo(() => {
    const labels = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'D-1', 'Today'];
    return labels.map((label, index) => {
      const drift = index - 6;
      const modifier = ((index + 1) * 5 + openAlerts + Math.round(districtAqi)) % 9;
      return { d: label, aqi: Math.max(70, Math.round(districtAqi + drift * 3 + modifier - 4)) };
    });
  }, [districtAqi, openAlerts]);
  const topViolators = useMemo(() => industryRows
    .slice()
    .sort((left: any, right: any) => Number(left?.green_score || 0) - Number(right?.green_score || 0))
    .slice(0, 5)
    .map((industry: any) => ({
      name: industry?.name || 'Industrial unit',
      score: Number(industry?.green_score || 0),
    })), [industryRows]);
  const escalated = useMemo(() => alertRows
    .slice()
    .sort((left: any, right: any) => severityRank(right?.severity) - severityRank(left?.severity))
    .slice(0, 4)
    .map((alert: any, index: number) => ({
      id: alert?.id || `ALT-${index + 1}`,
      title: alert?.title || alert?.station_name || `${alert?.type || 'Pollution'} - ${alert?.district || 'District alert'}`,
      severity: String(alert?.severity || alert?.type || 'HIGH').toUpperCase(),
    })), [alertRows]);
  const dueInspections = industryRows.filter((industry: any) => Number(industry?.green_score || 0) < 65).length;

  return (
    <div className="space-y-4">
      <div className="gov-card flex flex-wrap justify-between gap-3">
        <div>
          <div className="text-xl font-bold text-blue-300">Good morning, Priya Sharma</div>
          <div className="text-sm text-gray-300">District badge: {leadDistrict} District</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-400">Today's District AQI</div>
          <div className="text-3xl font-bold text-orange-300">{districtAqi} {trend === 'up' ? '↗' : '↘'}</div>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-3 cards-grid">
        <StatCard label="District Avg AQI" value={districtAqi} trend={trend} color="var(--gov-light-blue)" isUpdated={updatedIds.size > 0} />
        <StatCard label="Open Alerts" value={openAlerts} color="var(--status-critical)" subText="OPEN + ESCALATED" isUpdated={newAlerts.length > 0} />
        <StatCard label="Industries Due Inspection" value={dueInspections} color="var(--status-high)" />
        <StatCard label="Citizen Reports Pending" value={Math.max(escalated.length, 1)} color="#534AB7" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="gov-card">
          <h3 className="text-blue-300 font-semibold mb-2">7-Day District AQI Trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={districtTrend}>
              <XAxis dataKey="d" stroke="#8B949E" />
              <YAxis stroke="#8B949E" />
              <Tooltip />
              <ReferenceLine y={100} stroke="#94A3B8" strokeDasharray="4 4" />
              <Line dataKey="aqi" stroke="#185FA5" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="gov-card">
          <h3 className="text-blue-300 font-semibold mb-2">Top 5 Industry Violators</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topViolators} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" stroke="#8B949E" domain={[0, 100]} />
              <YAxis type="category" dataKey="name" width={130} stroke="#8B949E" tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="score" fill="#185FA5" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="gov-card">
        <h3 className="text-red-300 font-semibold mb-2">Alerts requiring your action</h3>
        {escalated.length === 0 ? (
          <div className="text-green-300 text-sm">No escalated alerts. District is clear.</div>
        ) : (
          <div className="space-y-2">
            {escalated.map((a) => (
              <div key={a.id} className="bg-black/25 border border-white/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm text-white font-semibold">{a.title}</div>
                  <div className="text-xs text-gray-400">{a.id} • {a.severity}</div>
                </div>
                <div className="flex gap-2 text-xs">
                  <button className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700">Acknowledge</button>
                  <button className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700">Request Site Visit</button>
                  <button className="px-2 py-1 rounded bg-green-600 hover:bg-green-700">Mark Resolved</button>
                  <button className="px-2 py-1 rounded bg-red-600 hover:bg-red-700">Escalate to Admin</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
