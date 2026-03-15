// frontend-react/src/features/citizen/CitizenAirStory.tsx
import React from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import GovLayout from '../../components/gov/GovLayout';
import WaterQualityPanel from '../dashboard/WaterQualityPanel';
import NoisePanel from '../dashboard/NoisePanel';
import HealthImpactCard from '../health/HealthImpactCard';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function CitizenAirStory() {
  const [zoneId, setZoneId] = React.useState('bhilai-industrial');
  const [desc, setDesc] = React.useState('');
  const [photo, setPhoto] = React.useState<File | null>(null);
  const [coords, setCoords] = React.useState<{ lat: number; lon: number } | null>(null);

  React.useEffect(() => {
    navigator.geolocation.getCurrentPosition((p) => setCoords({ lat: p.coords.latitude, lon: p.coords.longitude }));
  }, []);

  const story = useQuery<any>({
    queryKey: ['citizen-story', coords?.lat, coords?.lon],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/citizen/air-story?lat=${coords?.lat}&lon=${coords?.lon}`);
      if (!r.ok) throw new Error('air_story_failed');
      return r.json();
    },
    enabled: Boolean(coords),
  });

  const report = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      if (photo) fd.append('photo', photo);
      fd.append('gps_lat', String(coords?.lat || 0));
      fd.append('gps_lon', String(coords?.lon || 0));
      fd.append('description', desc);
      fd.append('category', 'air');
      const r = await fetch(`${API_BASE}/api/citizen/reports`, { method: 'POST', body: fd });
      if (!r.ok) throw new Error('report_submit_failed');
      return r.json();
    },
  });

  return (
    <GovLayout breadcrumbs={[{ label: 'Citizen Portal' }, { label: 'Air Story' }]}>
      <h1 className="gov-page-title">Citizen Air Story</h1>
      {story.isLoading ? <div className="h-24 animate-pulse bg-gov-light border border-gov-border rounded-gov" /> : story.data && (
        <div className="gov-alert gov-alert-info mb-3 gov-hi">आज {story.data.zone_name || 'आपके क्षेत्र'} में आप {story.data.cigarette_equivalent || 0} निष्क्रिय सिगरेट पी रहे हैं</div>
      )}
      {story.data && (
        <div className="grid md:grid-cols-2 gap-3 mb-4">
          <div className="gov-card"><div className="gov-card-header">AQI</div><div className="gov-card-body"><div className="text-4xl font-serif">{story.data.aqi}</div><div>{story.data.category}</div></div></div>
          <div className="gov-card"><div className="gov-card-header">Health Advice</div><div className="gov-card-body">{story.data.health_advice}</div></div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <WaterQualityPanel zoneId={zoneId} />
        <NoisePanel zoneId={zoneId} />
      </div>
      <div className="mb-4"><HealthImpactCard zoneId={zoneId} period="month" /></div>

      <div className="gov-card">
        <div className="gov-card-header">Report Pollution</div>
        <div className="gov-card-body grid md:grid-cols-3 gap-3">
          <div><label className="gov-label">Photo upload</label><input aria-label="Upload pollution photo" type="file" className="gov-input" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></div>
          <div><label className="gov-label">GPS</label><input aria-label="Detected GPS" className="gov-input" value={coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : 'Detecting...'} readOnly /></div>
          <div><label className="gov-label">Description</label><input aria-label="Pollution description" className="gov-input" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        </div>
        <div className="gov-card-body"><button aria-label="Submit whistleblower report" className="gov-btn gov-btn-saffron" onClick={() => report.mutate()} disabled={report.isPending}>{report.isPending ? 'Submitting...' : 'Report Pollution'}</button></div>
      </div>
    </GovLayout>
  );
}
