// frontend-react/src/features/dashboard/LiveDashboard.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import GovLayout from '../../components/gov/GovLayout';
import MonitoringStationsTable from './MonitoringStationsTable';
import AQIGauge from './AQIGauge';
import PM25TrendChart from './PM25TrendChart';
import IndustryGreenScoreTable from './IndustryGreenScoreTable';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function LiveDashboard() {
  const { t } = useTranslation();
  const kpi = useQuery<any>({
    queryKey: ['dashboard-kpi'],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/ml/summary`);
      if (!r.ok) throw new Error('kpi_failed');
      return r.json();
    },
    refetchInterval: 30000,
  });

  return (
    <GovLayout breadcrumbs={[{ label: t('nav.dashboard') }]}>
      <h1 className="gov-page-title">{t('dashboard.title')}</h1>
      {kpi.isLoading ? (
        <div className="grid md:grid-cols-4 gap-3 mb-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse bg-gov-light border border-gov-border rounded-gov" />)}</div>
      ) : (
        <div className="grid md:grid-cols-4 gap-3 mb-4">
          <div className="gov-metric-card"><div className="text-sm text-gov-muted">{t('dashboard.bhilaiAqi')}</div><div className="gov-metric-card-value">{kpi.data?.avg_aqi ?? 0}</div></div>
          <div className="gov-metric-card"><div className="text-sm text-gov-muted">{t('dashboard.activeAlerts')}</div><div className="gov-metric-card-value">{kpi.data?.noise_violations ?? 0}</div></div>
          <div className="gov-metric-card"><div className="text-sm text-gov-muted">{t('dashboard.nonCompliant')}</div><div className="gov-metric-card-value">{kpi.data?.critical_rivers ?? 0}</div></div>
          <div className="gov-metric-card"><div className="text-sm text-gov-muted">{t('dashboard.zonesMonitored')}</div><div className="gov-metric-card-value">{kpi.data?.aqi_stations ?? 0}</div></div>
        </div>
      )}

      <div className="gov-alert gov-alert-warning mb-4">⚠ Multiple stations have elevated readings. Last updated: {new Date().toLocaleTimeString()}</div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2"><MonitoringStationsTable /></div>
        <div className="space-y-4">
          <AQIGauge zoneId="bhilai-industrial" />
          <PM25TrendChart zoneId="bhilai-industrial" />
          <div className="gov-card"><div className="gov-card-header">Quick Actions</div><div className="gov-card-body space-x-2"><button className="gov-btn gov-btn-primary" aria-label="Open compliance">Compliance</button><button className="gov-btn gov-btn-saffron" aria-label="Open simulator">Simulator</button></div></div>
        </div>
      </div>

      <div className="mt-4"><IndustryGreenScoreTable /></div>
    </GovLayout>
  );
}
