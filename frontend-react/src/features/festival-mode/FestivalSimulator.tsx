// frontend-react/src/features/festival-mode/FestivalSimulator.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import GovLayout from '../../components/gov/GovLayout';
import { useFestivalSim } from './useFestivalSim';
import AnimatedHeatmap from './AnimatedHeatmap';
import ConfidenceChart from './ConfidenceChart';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function getApiBaseCandidates() {
  const bases: string[] = [];
  if (API_BASE) bases.push(API_BASE);
  bases.push('');
  if (!API_BASE && window.location.hostname === 'localhost') {
    bases.push('http://127.0.0.1:8000');
    bases.push('http://localhost:8000');
  }
  return Array.from(new Set(bases));
}

async function fetchFestivalJson(path: string) {
  for (const base of getApiBaseCandidates()) {
    try {
      const r = await fetch(`${base}${path}`);
      if (!r.ok) continue;
      return await r.json();
    } catch {
      // Try next base candidate
    }
  }
  return null;
}

export default function FestivalSimulator() {
  const [festival, setFestival] = useState('Diwali');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const seededDefaults = useRef(false);
  const autoRan = useRef(false);

  const industries = useQuery<any[]>({
    queryKey: ['festival-industries'],
    queryFn: async () => {
      const data = await fetchFestivalJson('/api/industries');
      if (!data) throw new Error('industries_failed');
      return data.industries || [];
    },
  });
  const aqi = useQuery<any[]>({
    queryKey: ['festival-aqi'],
    queryFn: async () => {
      const data = await fetchFestivalJson('/api/aqi');
      if (!data) throw new Error('aqi_failed');
      return data.stations || [];
    },
  });

  const sim = useFestivalSim();

  useEffect(() => {
    if (seededDefaults.current || !industries.data?.length) return;
    const today = new Date();
    const end = new Date(today);
    end.setDate(today.getDate() + 2);
    setStartDate(today.toISOString().slice(0, 10));
    setEndDate(end.toISOString().slice(0, 10));
    setSelected(
      industries.data
        .slice()
        .sort((left, right) => Number(left?.green_score || 0) - Number(right?.green_score || 0))
        .slice(0, 3)
        .map((industry) => String(industry?.id || industry?.name))
    );
    seededDefaults.current = true;
  }, [industries.data]);

  const canRun = Boolean(startDate && endDate && selected.length > 0 && selected.length <= 10);
  const currentAqi = useMemo(() => {
    const values = (aqi.data || []).map((station: any) => Number(station?.aqi || 0)).filter((value: number) => Number.isFinite(value));
    if (!values.length) return 120;
    return Math.round(values.reduce((sum: number, value: number) => sum + value, 0) / values.length);
  }, [aqi.data]);

  const confRows = useMemo(() => {
    if (!sim.data) return [];
    return Array.from({ length: 7 }, (_, i) => ({
      day: `D${i + 1}`,
      estimate: sim.data.aqi_delta + 110 + i,
      low: sim.data.confidence_low + i,
      high: sim.data.confidence_high + i,
    }));
  }, [sim.data]);

  useEffect(() => {
    if (!canRun || autoRan.current) return;
    autoRan.current = true;
    sim.mutate({ festival_name: festival, start_date: startDate, end_date: endDate, unit_ids: selected });
  }, [canRun, endDate, festival, selected, sim, startDate]);

  return (
    <GovLayout breadcrumbs={[{ label: 'EDSS Copilot', href: '/edss-copilot' }, { label: 'Festival Simulator' }]}>
      <h1 className="gov-page-title">Festival / Event Impact Simulator — Drishti EDSS</h1>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="gov-card">
          <div className="gov-card-header">Simulation Controls</div>
          <div className="gov-card-body space-y-3">
            <div className="rounded-gov border border-gov-border bg-gov-light px-3 py-2 text-sm text-gov-ink">
              Default scenario is preloaded with the most sensitive industries and the latest state AQI baseline of {currentAqi}.
            </div>
            <div><label className="gov-label">Festival Template</label><select aria-label="Festival template" className="gov-input" value={festival} onChange={(e) => setFestival(e.target.value)}><option>Diwali</option><option>Dussehra</option><option>New Year</option><option>Custom</option></select></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="gov-label">Start date</label><input aria-label="Start date" className="gov-input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
              <div><label className="gov-label">End date</label><input aria-label="End date" className="gov-input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
            </div>
            <div>
              <label className="gov-label">Industries (max 10)</label>
              <div className="border border-gov-border rounded-gov p-2 max-h-60 overflow-auto">
                {(industries.data || []).map((i) => {
                  const industryId = String(i?.id ?? i?.name ?? '');
                  const checked = selected.includes(industryId);
                  return (
                    <label key={industryId} className="block text-sm py-1">
                      <input
                        aria-label={`Select ${i.name}`}
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelected((prev) =>
                            checked ? prev.filter((x) => x !== industryId) : prev.length < 10 ? [...prev, industryId] : prev
                          )
                        }
                      />{' '}
                      {i.name}
                    </label>
                  );
                })}
              </div>
            </div>
            {sim.isError && (
              <div className="gov-alert gov-alert-danger">
                Unable to run simulation right now. {sim.error?.message || 'Please verify backend is running.'}
              </div>
            )}
            <button aria-label="Run simulation" disabled={!canRun || sim.isPending} className="gov-btn gov-btn-saffron w-full" onClick={() => sim.mutate({ festival_name: festival, start_date: startDate, end_date: endDate, unit_ids: selected })}>Run Simulation</button>
          </div>
        </div>
        <div className="space-y-4">
          {sim.isPending && <div className="h-24 animate-pulse bg-gov-light border border-gov-border rounded-gov" />}
          {sim.data && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="gov-metric-card"><div className="text-xs text-gov-muted">AQI Delta</div><div className="gov-metric-card-value">{sim.data.aqi_delta}</div></div>
                <div className="gov-metric-card"><div className="text-xs text-gov-muted">Citizens Affected</div><div className="gov-metric-card-value">{sim.data.affected_citizens}</div></div>
                <div className="gov-metric-card"><div className="text-xs text-gov-muted">Confidence %</div><div className="gov-metric-card-value">{Math.round(((sim.data.confidence_high - sim.data.confidence_low) / Math.max(sim.data.confidence_high, 1)) * 100)}</div></div>
              </div>
              <AnimatedHeatmap frames={(sim.data.heatmap_frames as any) || []} />
              <ConfidenceChart rows={confRows} currentAqi={currentAqi} prescribedLimit={100} />
              <button aria-label="Export simulation PDF" className="gov-btn gov-btn-primary">Export as PDF Report</button>
            </>
          )}
        </div>
      </div>
    </GovLayout>
  );
}
