// frontend-react/src/features/dashboard/WaterQualityPanel.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

interface Props { zoneId: string }
const API_BASE = import.meta.env.VITE_API_BASE || '';

const status = {
  ph: (v: number) => (v >= 6.5 && v <= 8.5 ? 'green' : 'red'),
  bod: (v: number) => (v < 30 ? 'green' : 'red'),
  do: (v: number) => (v > 4 ? 'green' : 'red'),
  tds: (v: number) => (v < 500 ? 'green' : 'red'),
};

export default function WaterQualityPanel({ zoneId }: Props) {
  const q = useQuery<any[]>({
    queryKey: ['water-latest', zoneId],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/readings/latest?type=water&zone_id=${zoneId}`);
      if (!r.ok) throw new Error('water_latest_failed');
      const data = await r.json();
      return Array.isArray(data) ? data : data.rows || [];
    },
  });

  if (q.isLoading) return <div className="h-52 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load water quality panel</div>;

  const row = q.data?.[0] || { ph: 7.2, bod: 22, do: 5.3, tds: 320, trend: Array.from({ length: 24 }, (_, i) => ({ x: i, y: 300 + i })) };
  const mini = (key: string, val: number, unit: string, color: string) => (
    <div className="gov-card p-2" key={key}>
      <div className="text-xs text-gov-muted uppercase">{key}</div>
      <div className="text-lg font-serif font-bold">{val} {unit}</div>
      <span className={`gov-badge ${color === 'green' ? 'gov-badge-green' : 'gov-badge-red'}`}>{color === 'green' ? 'normal' : 'alert'}</span>
      <div className="h-16 mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={row.trend || []}><Line dataKey="y" dot={false} stroke="#002147" strokeWidth={1.5} /></LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return <div className="grid md:grid-cols-4 gap-2">{[
    mini('pH', Number(row.ph), '', status.ph(Number(row.ph))),
    mini('BOD', Number(row.bod), 'mg/L', status.bod(Number(row.bod))),
    mini('DO', Number(row.do), 'mg/L', status.do(Number(row.do))),
    mini('TDS', Number(row.tds), 'mg/L', status.tds(Number(row.tds))),
  ]}</div>;
}
