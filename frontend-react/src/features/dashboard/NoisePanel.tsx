// frontend-react/src/features/dashboard/NoisePanel.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, ResponsiveContainer, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';

interface Props { zoneId: string }
const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function NoisePanel({ zoneId }: Props) {
  const q = useQuery<any[]>({
    queryKey: ['noise-latest', zoneId],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/readings/latest?type=noise&zone_id=${zoneId}`);
      if (!r.ok) throw new Error('noise_failed');
      const data = await r.json();
      return Array.isArray(data) ? data : data.rows || [];
    },
  });

  if (q.isLoading) return <div className="h-64 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load noise panel</div>;

  const nowHour = new Date().getHours();
  const isDay = nowHour >= 6 && nowHour < 22;
  const dayLimit = 75;
  const nightLimit = 70;
  const rows = q.data || [];
  const current = Number(rows[0]?.laeq ?? rows[0]?.value ?? 72);

  const color = current < (isDay ? dayLimit : nightLimit) ? 'aqi-good' : current < (isDay ? dayLimit + 5 : nightLimit + 5) ? 'aqi-poor' : 'aqi-severe';

  return (
    <div className="gov-card">
      <div className="gov-card-header">Noise Panel</div>
      <div className="gov-card-body">
        <div className="text-sm text-gov-muted">Current period: {isDay ? 'Day' : 'Night'}</div>
        <div className={`text-4xl font-serif font-bold ${color}`}>{current} dB</div>
        <div className="h-56 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows.map((r, i) => ({ t: String(r.time || i), v: Number(r.laeq ?? r.value ?? 0) }))}>
              <XAxis dataKey="t" hide />
              <YAxis />
              <Tooltip />
              <ReferenceLine y={dayLimit} stroke="#D4820A" strokeDasharray="3 3" label="Day limit" />
              <ReferenceLine y={nightLimit} stroke="#C0392B" strokeDasharray="3 3" label="Night limit" />
              <Line dataKey="v" stroke="#002147" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
