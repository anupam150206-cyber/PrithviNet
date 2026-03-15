// frontend-react/src/features/health/HealthImpactCard.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

const API_BASE = import.meta.env.VITE_API_BASE || '';

interface Props {
  zoneId: string;
  period: 'month' | 'quarter' | 'year';
}

export default function HealthImpactCard({ zoneId, period }: Props) {
  const q = useQuery<any>({
    queryKey: ['health-impact', zoneId, period],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/health/impact?zone_id=${zoneId}&period=${period}`);
      if (!r.ok) throw new Error('health_impact_failed');
      return r.json();
    },
    refetchInterval: 60000,
  });

  if (q.isLoading) return <div className="h-64 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load health impact</div>;

  const d = q.data;
  const val = Number(d.daly_per_1000 || 0);
  const color = val < 2 ? '#138808' : val <= 5 ? '#D4820A' : '#C0392B';

  return (
    <div className="gov-card">
      <div className="gov-card-header">Health Impact (DALY)</div>
      <div className="gov-card-body">
        <div style={{ fontFamily: 'Noto Serif, serif', fontSize: 36, fontWeight: 700, color }}>{val.toFixed(1)} days</div>
        <div className="text-sm text-gov-muted">of healthy life lost per 1,000 residents this {period} in {d.zone_name || zoneId}</div>
        <div className="mt-2">Dominant pollutant: <span className="gov-badge gov-badge-amber">{d.dominant_pollutant}</span></div>
        <div className="h-48 mt-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={d.history || []}>
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="daly" fill={color} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
