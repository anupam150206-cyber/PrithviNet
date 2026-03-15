// frontend-react/src/features/dashboard/AQIGauge.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';

const API_BASE = import.meta.env.VITE_API_BASE || '';

interface Props { zoneId: string }

const category = (aqi: number): string => {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
};

export default function AQIGauge({ zoneId }: Props) {
  const q = useQuery<{ aqi: number; pm25: number; updated_at?: string }>({
    queryKey: ['aqi-gauge', zoneId],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/readings/latest?zone_id=${zoneId}&type=air`);
      if (!r.ok) throw new Error('aqi_gauge_failed');
      const data = await r.json();
      return {
        aqi: Number(data.aqi ?? data.value ?? 0),
        pm25: Number(data.pm25 ?? data.value_pm25 ?? 0),
        updated_at: data.updated_at,
      };
    },
    refetchInterval: 30000,
  });

  if (q.isLoading) return <div className="h-44 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load AQI gauge</div>;

  const aqi = q.data!.aqi;
  const pm25 = q.data!.pm25;
  const cigarettes = Math.round((pm25 / 22.0) * 10) / 10;
  const left = Math.min(100, Math.max(0, (aqi / 500) * 100));

  return (
    <div className="gov-card">
      <div className="gov-card-header">AQI Gauge</div>
      <div className="gov-card-body">
        <div className="relative h-3 border border-gov-border rounded-gov overflow-hidden" style={{ background: 'linear-gradient(90deg,#009966,#66BB33,#FFDE33,#FF9933,#CC0033,#7E0023)' }}>
          <div className="absolute -top-2" style={{ left: `${left}%`, transform: 'translateX(-50%)' }}>▼</div>
        </div>
        <div className="mt-4 text-center">
          <div className="gov-metric-card-value">{aqi}</div>
          <span className="gov-badge gov-badge-blue">{category(aqi)}</span>
          <div className="mt-2 text-sm text-gov-danger">Cigarette Equivalent: {cigarettes}</div>
        </div>
      </div>
    </div>
  );
}
