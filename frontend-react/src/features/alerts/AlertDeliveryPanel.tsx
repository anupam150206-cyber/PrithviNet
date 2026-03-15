// frontend-react/src/features/alerts/AlertDeliveryPanel.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function AlertDeliveryPanel() {
  const q = useQuery<any[]>({
    queryKey: ['alert-deliveries'],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/alerts/deliveries`);
      if (!r.ok) throw new Error('delivery_failed');
      const data = await r.json();
      return data.rows || data.deliveries || [];
    },
    refetchInterval: 30000,
  });

  if (q.isLoading) return <div className="h-44 animate-pulse bg-gov-light border border-gov-border rounded-gov" />;
  if (q.isError) return <div className="gov-alert gov-alert-danger">Unable to load alert deliveries</div>;

  return (
    <div className="gov-card">
      <div className="gov-card-header">Alert Delivery Panel</div>
      <div className="gov-card-body p-0">
        <table className="gov-table" aria-label="Alert delivery status">
          <thead><tr><th>Recipient</th><th>Channel</th><th>Status</th><th>Message</th><th>Timestamp</th></tr></thead>
          <tbody>
            {(q.data ?? []).map((d, i) => (
              <tr key={d.id || i}>
                <td>{d.recipient || d.phone}</td>
                <td><span className="gov-badge gov-badge-blue">{d.channel}</span></td>
                <td><span className={`gov-badge ${d.status === 'delivered' ? 'gov-badge-green' : d.status === 'failed' ? 'gov-badge-red' : 'gov-badge-amber'}`}>{d.status}</span></td>
                <td>{String(d.message_body || d.message || '').slice(0, 70)}</td>
                <td>{new Date(d.sent_at || d.created_at || Date.now()).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
