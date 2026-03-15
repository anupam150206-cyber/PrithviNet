// frontend-react/src/features/dashboard/IndustryGreenScoreTable.tsx
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

const API_BASE = import.meta.env.VITE_API_BASE || '';

interface IndustryRow {
  id: string;
  name: string;
  category: string;
  score: number;
  trend_3m: number;
  cpcb_status: string;
}

export default function IndustryGreenScoreTable() {
  const [asc, setAsc] = useState(false);
  const q = useQuery<IndustryRow[]>({
    queryKey: ['green-scores'],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/industries/green-scores`);
      if (!r.ok) throw new Error('green_score_failed');
      const data = await r.json();
      return Array.isArray(data) ? data : data.rows || data.industries || [];
    },
    refetchInterval: 60000,
  });

  const rows = useMemo(() => {
    if (!q.data) return [];
    return [...q.data].sort((a, b) => (asc ? a.score - b.score : b.score - a.score));
  }, [q.data, asc]);

  if (q.isLoading) return <div className="h-64 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load green score table</div>;

  return (
    <div className="gov-card">
      <div className="gov-card-header flex justify-between items-center">
        <span>Industry Green Score</span>
        <button aria-label="Sort green scores" className="gov-btn gov-btn-outline" onClick={() => setAsc((v) => !v)}>Sort</button>
      </div>
      <div className="gov-card-body p-0">
        <table className="gov-table" aria-label="Industry green scores">
          <thead>
            <tr><th>Rank</th><th>Industry Name</th><th>Category</th><th>Score</th><th>3-Month Trend</th><th>CPCB Status</th><th>Certificate</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id || `${r.name}-${i}`}>
                <td>{i + 1}</td>
                <td>{r.name}</td>
                <td>{r.category}</td>
                <td className={r.score >= 90 ? 'aqi-good' : r.score >= 60 ? 'aqi-poor' : 'aqi-severe'}>{r.score}</td>
                <td>{r.trend_3m >= 0 ? '↑' : '↓'} {Math.abs(r.trend_3m)}</td>
                <td><span className={`gov-badge ${r.cpcb_status === 'compliant' ? 'gov-badge-green' : 'gov-badge-red'}`}>{r.cpcb_status}</span></td>
                <td>{r.score >= 90 ? <span className="gov-badge gov-badge-blue">Eligible</span> : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
