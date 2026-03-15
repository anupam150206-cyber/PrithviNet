import React, { useMemo } from 'react';
import { useLiveAQI } from '../../hooks/useLiveData';
import { StatCard } from '../../components/StatCard';

function dot(status: string) {
  if (status === 'green') return 'bg-green-500';
  if (status === 'amber') return 'bg-amber-500';
  return 'bg-red-500';
}

function formatTime(ts?: string) {
  if (!ts) return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MonitoringDashboard({ portalData }: { portalData?: any }) {
  const { readings, updatedIds } = useLiveAQI();
  const liveStations = portalData?.aqi?.stations || portalData?.aqiAll?.stations || [];
  const waterRows = portalData?.waterQualityStations?.stations || portalData?.waterStations?.stations || [];
  const noiseRows = portalData?.noiseStations?.stations || [];
  const stationCards = useMemo(() => {
    const topAir = liveStations
      .slice()
      .sort((left: any, right: any) => Number(right?.aqi || 0) - Number(left?.aqi || 0))[0];
    const topWater = waterRows
      .slice()
      .sort((left: any, right: any) => (Number(right?.bod || 0) - Number(left?.bod || 0)) || (Number(left?.do || left?.dissolved_oxygen || 0) - Number(right?.do || right?.dissolved_oxygen || 0)))[0];
    const topNoise = noiseRows
      .slice()
      .sort((left: any, right: any) => (Number(right?.avg_noise_db || right?.current_db || 0) - Number(left?.avg_noise_db || left?.current_db || 0)))[0];
    return [
      topAir && {
        name: topAir?.station_name || topAir?.name || 'Air station',
        type: 'Air',
        reading: `AQI ${Math.round(Number(topAir?.aqi || 0))}`,
        ts: formatTime(topAir?.last_updated || topAir?.timestamp),
        status: Number(topAir?.aqi || 0) > 180 ? 'red' : Number(topAir?.aqi || 0) > 120 ? 'amber' : 'green',
      },
      topWater && {
        name: topWater?.station_name || topWater?.name || 'Water node',
        type: 'Water',
        reading: `BOD ${Number(topWater?.bod || 0).toFixed(1)}`,
        ts: formatTime(topWater?.last_updated || topWater?.timestamp),
        status: Number(topWater?.bod || 0) > Number(topWater?.bod_limit || 3) ? 'red' : 'green',
      },
      topNoise && {
        name: topNoise?.location || topNoise?.station_name || topNoise?.name || 'Noise post',
        type: 'Noise',
        reading: `Leq ${Number(topNoise?.avg_noise_db || topNoise?.current_db || 0).toFixed(0)}`,
        ts: formatTime(topNoise?.last_updated || topNoise?.timestamp),
        status: Number(topNoise?.avg_noise_db || topNoise?.current_db || 0) > Number(topNoise?.limit_db || topNoise?.exceedance_limit || 70) ? 'amber' : 'green',
      },
    ].filter(Boolean) as Array<{ name: string; type: string; reading: string; ts: string; status: string }>;
  }, [liveStations, noiseRows, waterRows]);
  const stationCount = liveStations.length + waterRows.length + noiseRows.length || Math.max(3, Object.keys(readings).length);
  const overdue = useMemo(() => {
    const airOverdue = Object.values(readings).filter((r) => r.aqi > 170).length;
    const waterOverdue = waterRows.filter((row: any) => Number(row?.bod || 0) > Number(row?.bod_limit || 3)).length;
    const noiseOverdue = noiseRows.filter((row: any) => Number(row?.avg_noise_db || row?.current_db || 0) > Number(row?.limit_db || row?.exceedance_limit || 70)).length;
    return airOverdue + waterOverdue + noiseOverdue;
  }, [noiseRows, readings, waterRows]);
  const submitted = Math.max(1, stationCount - overdue);
  const nextVisitDays = Math.min(Math.max(overdue, 1), 4);
  const nextVisitSite = stationCards[0]?.name || 'Field route pending';

  return (
    <div className="space-y-4">
      <div className="gov-card flex justify-between items-center" style={{ '--portal-accent': '#0F6E56' }}>
        <div className="text-lg font-semibold text-teal-300">Team: Raipur North Unit</div>
        <div className="text-xs text-gray-400">{new Date().toLocaleDateString()}</div>
      </div>

      <div className="grid md:grid-cols-4 gap-3 cards-grid">
        <StatCard label="Readings Due Today" value={stationCount + 1} color="var(--status-medium)" />
        <StatCard label="Submitted Today" value={submitted} subText={`${submitted}/${stationCount + 1}`} color="#0F6E56" isUpdated={updatedIds.size > 0} />
        <StatCard label="Overdue Readings" value={overdue} color="var(--status-critical)" isUpdated={updatedIds.size > 0} />
        <StatCard label="Next Scheduled Visit" value={nextVisitDays} unit="d" subText={nextVisitSite} color="var(--gov-light-blue)" />
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        {stationCards.map((s) => (
          <div key={s.name} className="gov-card" style={{ '--portal-accent': '#0F6E56' }}>
            <div className="flex items-center justify-between">
              <div className="font-semibold text-white">{s.name}</div>
              <span className={`w-2.5 h-2.5 rounded-full ${dot(s.status)}`} />
            </div>
            <div className="text-xs text-gray-400 mt-1">{s.type} • Last reading {s.ts}</div>
            <div className="text-lg text-teal-300 font-bold mt-2">{s.reading}</div>
            <button className="mt-3 px-3 py-1.5 rounded bg-teal-600 hover:bg-teal-700 text-xs">Submit Reading</button>
          </div>
        ))}
      </div>
    </div>
  );
}
