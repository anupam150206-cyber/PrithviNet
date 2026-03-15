// frontend-react/src/features/compliance/CPCBSyncPanel.tsx
import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function SyncStatusBadge({ status, error }: { status: string; error?: string }) {
  const map: Record<string, string> = {
    not_submitted: 'gov-badge-navy',
    pending: 'gov-badge-amber',
    submitted: 'gov-badge-blue',
    acknowledged: 'gov-badge-green',
    rejected: 'gov-badge-red',
  };
  return <span title={error || ''} className={`gov-badge ${map[status] || 'gov-badge-navy'}`}>{status}</span>;
}

export default function CPCBSyncPanel() {
  const qc = useQueryClient();
  const q = useQuery<any[]>({
    queryKey: ['cpcb-sync-reports'],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/reports?verified=true`);
      if (!r.ok) throw new Error('reports_failed');
      const d = await r.json();
      return d.rows || d.reports || [];
    },
  });

  const submit = useMutation({
    mutationFn: async (report_id: string) => {
      const r = await fetch(`${API_BASE}/api/cpcb/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report_id }),
      });
      if (!r.ok) throw new Error('cpcb_submit_failed');
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cpcb-sync-reports'] }),
  });

  if (q.isLoading) return <div className="h-64 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load CPCB sync table</div>;

  return (
    <div className="gov-card">
      <div className="gov-card-header">CPCB Sync Panel</div>
      <div className="gov-card-body p-0">
        <table className="gov-table" aria-label="CPCB sync table">
          <thead><tr><th>Report ID</th><th>Period</th><th>Zone</th><th>Verified At</th><th>CPCB Status</th><th>Action</th></tr></thead>
          <tbody>
            {(q.data ?? []).map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td><td>{r.period_start} - {r.period_end}</td><td>{r.zone_name || r.zone_id}</td><td>{r.verified_at || '-'}</td>
                <td><SyncStatusBadge status={r.cpcb_status || 'not_submitted'} error={r.cpcb_error_code} /></td>
                <td>{r.cpcb_status === 'not_submitted' ? <button aria-label={`Submit report ${r.id} to CPCB`} className="gov-btn gov-btn-primary" onClick={() => submit.mutate(r.id)}>Submit to CPCB</button> : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
