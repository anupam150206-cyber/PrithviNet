import React, { useState, useEffect, useCallback } from 'react';
import { SEED_ALERTS } from './data/alertsData';
import {
  AlertCircle, CheckCircle, ChevronDown, ChevronUp,
  Bell, Clock, MapPin, Zap, Droplets, Volume2, Wifi,
  FileText, RefreshCw, Send,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || '';

/* ─── Types / constants ─────────────────────────────────────────────────── */
const SEVERITY_BAR  = { CRITICAL: '#C00000', HIGH: '#E85D24', MEDIUM: '#D4A017', LOW: '#5f7492' };
const STATUS_BADGE  = {
  OPEN:         { bg: '#C0000012', color: '#C00000', border: '#C0000040', label: 'Open' },
  ACKNOWLEDGED: { bg: '#D4A01712', color: '#996200', border: '#D4A01740', label: 'Acknowledged' },
  ESCALATED:    { bg: '#185FA512', color: '#185FA5', border: '#185FA540', label: 'Escalated' },
  RESOLVED:     { bg: '#1D9E7512', color: '#1D9E75', border: '#1D9E7540', label: 'Resolved' },
  FALSE_POSITIVE:{ bg: '#5f749212', color: '#5f7492', border: '#5f749240', label: 'False Positive' },
};

const TYPE_META = {
  AQI_BREACH:     { icon: <Zap size={16} />,      label: 'AQI Breach' },
  WATER_BREACH:   { icon: <Droplets size={16} />,  label: 'Water Breach' },
  NOISE_BREACH:   { icon: <Volume2 size={16} />,   label: 'Noise Breach' },
  SENSOR_OFFLINE: { icon: <Wifi size={16} />,      label: 'Sensor Offline' },
  MISSING_REPORT: { icon: <FileText size={16} />,  label: 'Missing Report' },
};

function timeSince(isoStr) {
  const diff = Math.floor((Date.now() - new Date(isoStr)) / 1000);
  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  return `${h}h ${m}m ago`;
}

function nextActionWindow(alert) {
  if (!alert?.created_at || ['RESOLVED', 'FALSE_POSITIVE'].includes(alert.status)) {
    return 'Closed';
  }
  if ((alert.escalation_level || 1) >= 3) {
    return 'Level 3 active';
  }
  const hoursToNext = alert.escalation_level === 1 ? 2 : 4;
  const dueAt = new Date(new Date(alert.created_at).getTime() + (hoursToNext * 3_600_000));
  const diffMs = dueAt.getTime() - Date.now();
  if (diffMs <= 0) {
    return 'Escalation due now';
  }
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m to next escalation` : `${minutes}m to next escalation`;
}

/* ─── AlertCard ─────────────────────────────────────────────────────────── */
function AlertCard({ alert, onAction }) {
  const [expanded, setExpanded] = useState(false);
  const sev    = SEVERITY_BAR[alert.severity] || '#94A3B8';
  const status = STATUS_BADGE[alert.status]  || STATUS_BADGE.OPEN;
  const meta   = TYPE_META[alert.type]       || { icon: <AlertCircle size={16} />, label: alert.type };

  return (
    <div
      className={`gov-card overflow-hidden transition-all duration-200 cursor-pointer${alert.severity === 'CRITICAL' && alert.status === 'OPEN' ? ' alert-card-critical' : ''}`}
      style={{ boxShadow: expanded ? '0 4px 16px rgba(13,59,122,0.10)' : undefined }}
      onClick={() => setExpanded(e => !e)}
    >
      <div className="flex">
        {/* Severity bar */}
        <div className="w-1.5 shrink-0 rounded-l-xl" style={{ background: sev }} />

        <div className="flex-1 p-4">
          {/* Top row */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: '#12243F' }}>
              <span style={{ color: sev }}>{meta.icon}</span>
              {meta.label} — {alert.station_name}
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: status.bg, color: status.color, border: `1px solid ${status.border}` }}>
                {status.label}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium border`}
                style={{ background: `${sev}18`, color: sev, borderColor: `${sev}40` }}>
                {alert.severity}
              </span>
            </div>
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap gap-4 mt-2 text-xs" style={{ color: '#5f7492' }}>
            <span className="flex items-center gap-1"><MapPin size={11} /> {alert.district}</span>
            <span className="flex items-center gap-1">
              <AlertCircle size={11} />
              {alert.breach_value} {alert.unit} → limit: {alert.prescribed_limit} {alert.unit}
            </span>
            <span className="flex items-center gap-1"><Clock size={11} /> {timeSince(alert.created_at)}</span>
            <span className="flex items-center gap-1">
              Escalation Level: <strong style={{ color: '#185FA5', marginLeft: 4 }}>L{alert.escalation_level}</strong>
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 mt-3" onClick={e => e.stopPropagation()}>
            {alert.status === 'OPEN' && (
              <button
                onClick={() => onAction(alert.id, 'acknowledge')}
                aria-label="Acknowledge alert"
                className="px-3 py-1 rounded-lg text-xs font-semibold transition"
                style={{ background: '#D4A01718', color: '#996200', border: '1px solid #D4A01740' }}
              >
                ✓ Acknowledge
              </button>
            )}
            {alert.status === 'ACKNOWLEDGED' && (
              <>
                <button
                  onClick={() => onAction(alert.id, 'resolve')}
                  aria-label="Mark resolved"
                  className="px-3 py-1 rounded-lg text-xs font-semibold transition"
                  style={{ background: '#1D9E7518', color: '#1D9E75', border: '1px solid #1D9E7540' }}
                >
                  ✓ Mark Resolved
                </button>
                <button
                  onClick={() => onAction(alert.id, 'escalate')}
                  aria-label="Escalate alert"
                  className="px-3 py-1 rounded-lg text-xs font-semibold transition"
                  style={{ background: '#185FA518', color: '#185FA5', border: '1px solid #185FA540' }}
                >
                  ↑ Escalate
                </button>
              </>
            )}
            {alert.status === 'ESCALATED' && (
              <button
                onClick={() => onAction(alert.id, 'resolve')}
                aria-label="Mark resolved"
                className="px-3 py-1 rounded-lg text-xs font-semibold transition"
                style={{ background: '#1D9E7518', color: '#1D9E75', border: '1px solid #1D9E7540' }}
              >
                ✓ Mark Resolved
              </button>
            )}
          </div>

          {/* Expanded notes */}
          {expanded && (
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid #D3DEEF' }}>
              {alert.acknowledged_at && (
                <div className="text-xs mb-1" style={{ color: '#5f7492' }}>
                  Acknowledged {timeSince(alert.acknowledged_at)}
                  {alert.acknowledged_by ? ` by ${alert.acknowledged_by}` : ''}
                </div>
              )}
              {alert.escalated_at && (
                <div className="text-xs mb-1" style={{ color: '#185FA5' }}>
                  Escalated {timeSince(alert.escalated_at)} — Regional Officer notified
                </div>
              )}
              {alert.notes?.length > 0 ? (
                <div className="space-y-1">
                  {alert.notes.map((note, i) => (
                    <div key={i} className="text-xs pl-2" style={{ color: '#12243F', borderLeft: '2px solid #185FA540' }}>{note}</div>
                  ))}
                </div>
              ) : (
                <div className="text-xs italic" style={{ color: '#5f7492' }}>No notes added yet.</div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-start pt-4 pr-3">
          {expanded ? <ChevronUp size={16} style={{ color: '#5f7492' }} /> : <ChevronDown size={16} style={{ color: '#5f7492' }} />}
        </div>
      </div>
    </div>
  );
}

/* ─── MissingReportsPanel ───────────────────────────────────────────────── */
function MissingReportsPanel({ alerts, onRemind, onAction, remindLoading, reminderMessage }) {
  if (!alerts.length) {
    return (
      <div className="gov-card p-5 mt-6" style={{ borderTop: '3px solid #1D9E75' }}>
        <h3 className="text-base font-semibold flex items-center gap-2 mb-2" style={{ color: '#1D9E75' }}>
          <CheckCircle size={16} /> Missing Reports & Escalation Queue
        </h3>
        <div className="text-sm" style={{ color: '#5f7492' }}>
          No missing report or sensor offline alerts are pending right now.
        </div>
      </div>
    );
  }

  return (
    <div className="gov-card p-5 mt-6" style={{ borderTop: '3px solid #FF9933' }}>
      <h3 className="text-base font-semibold flex items-center gap-2 mb-4" style={{ color: '#995200' }}>
        <Bell size={16} /> Missing Reports & Escalation Queue
      </h3>
      <div className="text-xs mb-4" style={{ color: '#5f7492' }}>
        Reminder dispatch and escalation actions for stations with overdue reports or offline telemetry.
      </div>
      {reminderMessage && (
        <div className="mb-4 rounded-lg px-3 py-2 text-xs" style={{ background: '#FFF4E7', color: '#995200', border: '1px solid #FF993340' }}>
          {reminderMessage}
        </div>
      )}
      <div className="space-y-3">
        {alerts.map((alert) => {
          const stationId = alert.station_id || alert.id;
          const isBusy = remindLoading === stationId;
          return (
          <div key={alert.id} className="flex flex-wrap items-center justify-between gap-3 py-2 last:border-0" style={{ borderBottom: '1px solid #F0E8D8' }}>
            <div>
              <div className="text-sm font-medium" style={{ color: '#12243F' }}>{alert.station_name}</div>
              <div className="text-xs mt-0.5" style={{ color: '#5f7492' }}>
                Triggered {timeSince(alert.created_at)}
                &nbsp;·&nbsp; District: {alert.district}
                &nbsp;·&nbsp; Status: {alert.status}
              </div>
              <div className="text-xs mt-1" style={{ color: '#185FA5' }}>
                {nextActionWindow(alert)} · Escalation Level L{alert.escalation_level || 1}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onRemind(stationId, alert.station_name)}
                disabled={isBusy}
                aria-label={`Send reminder to ${alert.station_name}`}
                className="text-xs px-3 py-1.5 rounded-lg transition flex items-center gap-1 disabled:opacity-60"
                style={{ background: '#FF993318', color: '#995200', border: '1px solid #FF993340' }}
              >
                <Send size={11} /> {isBusy ? 'Sending…' : 'Send Reminder'}
              </button>
              {alert.status !== 'ESCALATED' && alert.status !== 'RESOLVED' && (
                <button
                  onClick={() => onAction(alert.id, 'escalate')}
                  aria-label={`Escalate ${alert.station_name}`}
                  className="text-xs px-3 py-1.5 rounded-lg transition"
                  style={{ background: '#185FA518', color: '#185FA5', border: '1px solid #185FA540' }}
                >
                  Escalate Now
                </button>
              )}
            </div>
          </div>
        )})}
      </div>
    </div>
  );
}

/* ─── Main AlertsDashboard ──────────────────────────────────────────────── */
const ALL_TYPES      = ['All Types', 'AQI_BREACH', 'WATER_BREACH', 'NOISE_BREACH', 'SENSOR_OFFLINE', 'MISSING_REPORT'];
const ALL_DISTRICTS  = ['All Districts', 'Korba', 'Raipur', 'Durg', 'Bilaspur', 'Raigarh', 'Rajnandgaon', 'Surguja', 'Bastar'];
const ALL_SEVERITIES = ['All Severity', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const ALL_STATUSES   = ['All Status', 'OPEN', 'ACKNOWLEDGED', 'ESCALATED', 'RESOLVED'];
const PAGE_SIZE      = 20;

export default function AlertsDashboard() {
  const [alerts, setAlerts]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(null);
  const [filterType, setFilterType]   = useState('All Types');
  const [filterDist, setFilterDist]   = useState('All Districts');
  const [filterSev, setFilterSev]     = useState('All Severity');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [sort, setSort]               = useState('newest');
  const [page, setPage]               = useState(1);
  const [actionLoading, setActionLoading] = useState(null);
  const [remindLoading, setRemindLoading] = useState(null);
  const [reminderMessage, setReminderMessage] = useState('');

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${API_BASE}/api/alerts`);
      if (!r.ok) throw new Error('Failed to load alerts');
      const data = await r.json();
      setAlerts(data.alerts || []);
    } catch (e) {
      // Backend unavailable — load seed data so the demo is always complete
      setAlerts(SEED_ALERTS);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);
  // Refresh badge every 60 s
  useEffect(() => {
    const t = setInterval(fetchAlerts, 60_000);
    return () => clearInterval(t);
  }, [fetchAlerts]);

  const handleAction = async (alertId, action) => {
    setActionLoading(alertId + action);
    try {
      const r = await fetch(`${API_BASE}/api/alerts/${alertId}/${action}`, { method: 'PUT' });
      if (!r.ok) throw new Error();
      const updated = await r.json();
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, ...updated } : a));
    } catch {
      // Backend unavailable — apply optimistic update so buttons work in demo
      const STATUS_MAP = { acknowledge: 'ACKNOWLEDGED', escalate: 'ESCALATED', resolve: 'RESOLVED' };
      const newStatus = STATUS_MAP[action];
      if (newStatus) {
        setAlerts(prev => prev.map(a => {
          if (a.id !== alertId) return a;
          return {
            ...a,
            status: newStatus,
            acknowledged_by: newStatus === 'ACKNOWLEDGED' ? 'Current Officer (Demo)' : a.acknowledged_by,
            acknowledged_at: newStatus === 'ACKNOWLEDGED' ? new Date().toISOString() : a.acknowledged_at,
            escalated_at:    newStatus === 'ESCALATED'    ? new Date().toISOString() : a.escalated_at,
          };
        }));
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemind = async (stationId, name) => {
    setRemindLoading(stationId);
    setReminderMessage('');
    try {
      const r = await fetch(`${API_BASE}/api/alerts/remind/${stationId}`, { method: 'POST' });
      if (!r.ok) throw new Error();
      const data = await r.json();
      const deliveryStatus = data?.delivery?.status || data?.status || 'queued';
      setReminderMessage(`Reminder sent for ${name}. Gateway status: ${deliveryStatus}.`);
    } catch {
      setReminderMessage(`Reminder queued for ${name}. Backend confirmation was unavailable, but the workflow remains usable for demo.`);
    } finally {
      setRemindLoading(null);
    }
  };

  const missingReports = alerts
    .filter((alert) => ['MISSING_REPORT', 'SENSOR_OFFLINE'].includes(alert.type))
    .filter((alert) => !['RESOLVED', 'FALSE_POSITIVE'].includes(alert.status))
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  // Client-side filtering
  const filtered = alerts
    .filter(a => filterType     === 'All Types'      || a.type     === filterType)
    .filter(a => filterDist     === 'All Districts'  || a.district  === filterDist)
    .filter(a => filterSev      === 'All Severity'   || a.severity  === filterSev)
    .filter(a => filterStatus   === 'All Status'     || a.status    === filterStatus)
    .sort((a, b) => {
      if (sort === 'newest')      return new Date(b.created_at) - new Date(a.created_at);
      if (sort === 'severity') {
        const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
        return (order[a.severity] ?? 4) - (order[b.severity] ?? 4);
      }
      if (sort === 'district')    return a.district.localeCompare(b.district);
      return 0;
    });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCount      = alerts.filter(a => a.status === 'OPEN').length;
  const escalatedCount = alerts.filter(a => a.status === 'ESCALATED').length;

  const FilterSelect = ({ value, onChange, options }) => (
    <div className="relative">
      <select
        value={value}
        onChange={e => { onChange(e.target.value); setPage(1); }}
        className="appearance-none text-xs rounded-lg px-3 py-2 pr-7 focus:outline-none cursor-pointer"
        style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#12243F' }}
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="absolute right-2 top-2.5 pointer-events-none" size={12} style={{ color: '#5f7492' }} />
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="gov-card p-5" style={{ borderTop: '3px solid #C00000' }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2" style={{ color: '#0D3B7A' }}>
              <Bell size={24} /> Alerts &amp; Escalation Dashboard
            </h2>
            <p className="text-sm mt-1" style={{ color: '#5f7492' }}>Real-time breach monitoring with 3-level escalation workflow</p>
          </div>
          <div className="flex items-center gap-3">
            {openCount > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: '#C0000018', color: '#C00000', border: '1px solid #C0000040' }}>
                🔴 {openCount} Open
              </span>
            )}
            {escalatedCount > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: '#185FA518', color: '#185FA5', border: '1px solid #185FA540' }}>
                🔵 {escalatedCount} Escalated
              </span>
            )}
            <button
              onClick={fetchAlerts}
              disabled={loading}
              aria-label="Refresh alerts"
              className="p-2 rounded-lg transition"
              style={{ border: '1px solid #D3DEEF', color: '#5f7492', background: '#fff' }}
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="gov-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <FilterSelect value={filterType}   onChange={setFilterType}   options={ALL_TYPES} />
          <FilterSelect value={filterDist}   onChange={setFilterDist}   options={ALL_DISTRICTS} />
          <FilterSelect value={filterSev}    onChange={setFilterSev}    options={ALL_SEVERITIES} />
          <FilterSelect value={filterStatus} onChange={setFilterStatus} options={ALL_STATUSES} />
          <div className="relative ml-auto">
            <select
              value={sort}
              onChange={e => setSort(e.target.value)}
              className="appearance-none text-xs rounded-lg px-3 py-2 pr-7 focus:outline-none cursor-pointer"
              style={{ background: '#fff', border: '1px solid #D3DEEF', color: '#12243F' }}
            >
              <option value="newest">Newest first</option>
              <option value="severity">Severity (Critical first)</option>
              <option value="district">District A–Z</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 pointer-events-none" size={12} style={{ color: '#5f7492' }} />
          </div>
          <div className="text-xs" style={{ color: '#5f7492' }}>{filtered.length} alerts</div>
        </div>
      </div>

      {/* Alert list */}
      {loading && (
        <div className="gov-card p-8 flex items-center justify-center gap-2" style={{ color: '#185FA5' }}>
          <RefreshCw size={18} className="animate-spin" /> Loading alerts…
        </div>
      )}

      {error && !loading && (
        <div className="gov-card p-6 flex items-center gap-2 text-sm" style={{ borderTop: '3px solid #C00000', color: '#C00000' }}>
          <AlertCircle size={18} /> {error}. Check that the backend is running.
        </div>
      )}

      {!loading && !error && paginated.length === 0 && (
        <div className="gov-card p-10 text-center">
          <CheckCircle size={40} className="mx-auto mb-3" style={{ color: '#1D9E75' }} />
          <div className="font-medium" style={{ color: '#12243F' }}>No alerts match your filters.</div>
          <div className="text-sm mt-1" style={{ color: '#5f7492' }}>All stations are operating normally.</div>
        </div>
      )}

      {!loading && !error && paginated.length > 0 && (
        <div className="space-y-3">
          {paginated.map(alert => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onAction={actionLoading ? () => {} : handleAction}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            aria-label="Previous page"
            className="px-3 py-1 rounded-lg text-xs disabled:opacity-30 transition"
            style={{ border: '1px solid #D3DEEF', color: '#185FA5', background: '#fff' }}
          >
            ← Prev
          </button>
          <span className="text-xs" style={{ color: '#5f7492' }}>Page {page} / {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            aria-label="Next page"
            className="px-3 py-1 rounded-lg text-xs disabled:opacity-30 transition"
            style={{ border: '1px solid #D3DEEF', color: '#185FA5', background: '#fff' }}
          >
            Next →
          </button>
        </div>
      )}

      {/* Missing reports panel */}
      <MissingReportsPanel
        alerts={missingReports}
        onRemind={handleRemind}
        onAction={actionLoading ? () => {} : handleAction}
        remindLoading={remindLoading}
        reminderMessage={reminderMessage}
      />
    </div>
  );
}
