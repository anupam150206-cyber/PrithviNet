// frontend-react/src/features/dashboard/PM25TrendChart.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface Props { zoneId: string }
const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function PM25TrendChart({ zoneId }: Props) {
  const q = useQuery<{ ts: string; pm25: number }[]>({
    queryKey: ['pm25-24h', zoneId],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/readings/${zoneId}/history?hours=24`);
      if (!r.ok) throw new Error('pm25_history_failed');
      const data = await r.json();
      const rows = Array.isArray(data) ? data : data.rows || [];
      return rows.map((x: any) => ({ ts: String(x.time || x.ts).slice(11, 16), pm25: Number(x.pm25 ?? x.value ?? 0) }));
    },
    refetchInterval: 60000,
  });

  if (q.isLoading) return <div className="h-56 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load PM2.5 trend</div>;

  return (
    <div className="gov-card">
      <div className="gov-card-header">PM2.5 (24h)</div>
      <div className="gov-card-body">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={q.data}>
              <defs>
                <linearGradient id="pm25Grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CC0033" stopOpacity={0.65} />
                  <stop offset="100%" stopColor="#009966" stopOpacity={0.2} />
                </linearGradient>
              </defs>
              <XAxis dataKey="ts" interval={1} />
              <YAxis />
              <Tooltip />
              <ReferenceLine y={60} stroke="#C0392B" strokeDasharray="3 3" label="Limit" />
              <Area type="monotone" dataKey="pm25" stroke="#002147" fill="url(#pm25Grad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
