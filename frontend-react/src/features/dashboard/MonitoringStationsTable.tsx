// frontend-react/src/features/dashboard/MonitoringStationsTable.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface StationRow {
  zone_id: string;
  station_id: string;
  station_name: string;
  aqi: number;
  pm25: number;
  water_ph: number;
  noise_db: number;
  status: string;
}

const API_BASE = import.meta.env.VITE_API_BASE || '';

const aqiClass = (aqi: number): string => {
  if (aqi <= 50) return 'aqi-good';
  if (aqi <= 100) return 'aqi-satisfactory';
  if (aqi <= 200) return 'aqi-moderate';
  if (aqi <= 300) return 'aqi-poor';
  if (aqi <= 400) return 'aqi-very-poor';
  return 'aqi-severe';
};

export default function MonitoringStationsTable() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const query = useQuery<{ rows: StationRow[] }>({
    queryKey: ['stations-latest-per-zone'],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/readings/latest?per_zone=true`);
      if (!r.ok) throw new Error('stations_latest_failed');
      const data = await r.json();
      const rows = Array.isArray(data) ? data : data.rows || data.stations || [];
      return { rows };
    },
    refetchInterval: 30000,
  });

  if (query.isLoading) {
    return <div className="h-64 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  }

  if (query.isError) {
    return <div className="gov-alert gov-alert-danger">{t('common.error')}</div>;
  }

  const rows = [...query.data!.rows].sort((a, b) => b.aqi - a.aqi);

  return (
    <div className="gov-card">
      <div className="gov-card-header">Monitoring Stations</div>
      <div className="gov-card-body p-0">
        <table className="gov-table" aria-label="Monitoring stations table">
          <thead>
            <tr>
              <th>Zone/Station ID</th>
              <th>AQI</th>
              <th>PM2.5</th>
              <th>Water pH</th>
              <th>Noise dB</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.station_id}>
                <td>{row.station_name || row.zone_id} ({row.station_id})</td>
                <td className={aqiClass(row.aqi)}>{row.aqi}</td>
                <td>{row.pm25}</td>
                <td>{row.water_ph}</td>
                <td>{row.noise_db}</td>
                <td>
                  <span className={`gov-badge ${row.status === 'compliant' ? 'gov-badge-green' : 'gov-badge-red'}`}>
                    {row.status}
                  </span>
                </td>
                <td>
                  <button aria-label={`View ${row.zone_id}`} className="gov-btn gov-btn-outline" onClick={() => navigate(`/monitoring/${row.zone_id}`)}>
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
