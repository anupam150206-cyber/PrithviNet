import React, { useEffect, useMemo, useState } from 'react';
import AdminDashboard from './portals/admin/AdminDashboard';
import OfficerDashboard from './portals/officer/OfficerDashboard';
import MonitoringDashboard from './portals/monitoring/MonitoringDashboard';
import SubmitReading from './portals/monitoring/SubmitReading';
import IndustryDashboard from './portals/industry/IndustryDashboard';
import GreenScoreDetails from './portals/industry/GreenScoreDetails';
import CitizenHome from './portals/citizen/CitizenHome';
import CitizenAirQuality from './portals/citizen/CitizenAirQuality';
import CitizenReport from './portals/citizen/CitizenReport';
import { GovBanner } from './components/GovBanner';
import { RefreshButton } from './components/RefreshButton';
import { useLiveAQI } from './hooks/useLiveData';
import PortalMap from './PortalMap';
import FestivalSimulator from './features/festival-mode/FestivalSimulator';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function getApiBaseCandidates() {
  const bases = [];
  if (API_BASE) bases.push(API_BASE);
  bases.push('');
  if (!API_BASE && window.location.hostname === 'localhost') {
    bases.push('http://127.0.0.1:8000');
    bases.push('http://localhost:8000');
  }
  return Array.from(new Set(bases));
}

async function fetchPortalJson(path) {
  for (const base of getApiBaseCandidates()) {
    try {
      const r = await fetch(`${base}${path}`);
      if (!r.ok) continue;
      return await r.json();
    } catch {
      // Try next candidate base URL
    }
  }
  return null;
}

// ── Role metadata ─────────────────────────────────────────────────────────────
const ROLE_META = {
  SUPER_ADMIN: {
    label: 'Admin',
    root: 'admin',
    accent: '#0D3B7A',
    pages: ['dashboard', 'map', 'alerts', 'industries', 'stations', 'offices', 'users', 'limits', 'reports', 'settings'],
    defaultPage: 'dashboard',
  },
  REGIONAL_OFFICER: {
    label: 'Regional Officer',
    root: 'officer',
    accent: '#185FA5',
    pages: ['dashboard', 'map', 'alerts', 'industries', 'reports', 'citizen-reports', 'campaigns'],
    defaultPage: 'dashboard',
  },
  MONITORING_TEAM: {
    label: 'Monitoring Team',
    root: 'monitoring',
    accent: '#0F6E56',
    pages: ['dashboard', 'submit', 'stations', 'visits', 'schedule', 'campaign-readings'],
    defaultPage: 'dashboard',
  },
  INDUSTRY_USER: {
    label: 'Industry User',
    root: 'industry',
    accent: '#854F0B',
    pages: ['dashboard', 'submit', 'violations', 'green-score', 'notices', 'profile'],
    defaultPage: 'dashboard',
  },
};

const DEMO_USERS = [
  { email: 'admin@prithvinet.in', password: 'Admin@123', role: 'SUPER_ADMIN' },
  { email: 'officer@prithvinet.in', password: 'Officer@123', role: 'REGIONAL_OFFICER' },
  { email: 'team@prithvinet.in', password: 'Team@123', role: 'MONITORING_TEAM' },
  { email: 'industry@prithvinet.in', password: 'Industry@123', role: 'INDUSTRY_USER' },
];

// ── Human-readable sidebar nav labels ─────────────────────────────────────────
const PAGE_LABELS = {
  SUPER_ADMIN: {
    dashboard: '📊 Overview', map: '🗺️ Live Map', alerts: '🔔 Alerts',
    industries: '🏭 Industries', stations: '📡 Stations', offices: '🏢 Regional Offices',
    users: '👥 User Management', limits: '⚖️ Pollution Limits', reports: '📄 Reports', settings: '⚙️ Settings',
  },
  REGIONAL_OFFICER: {
    dashboard: '📊 Overview', map: '🗺️ District Map', alerts: '🔔 Alerts',
    industries: '🏭 Industries', reports: '📄 Reports',
    'citizen-reports': '📝 Citizen Reports', campaigns: '🎯 Campaigns',
  },
  MONITORING_TEAM: {
    dashboard: '📊 Overview', submit: '📤 Submit Reading', stations: '📡 Stations',
    visits: '🚗 Field Visits', schedule: '📅 Schedule', 'campaign-readings': '📊 Campaign Data',
  },
  INDUSTRY_USER: {
    dashboard: '📊 Overview', submit: '📤 Submit Emission', violations: '⚠️ Violations',
    'green-score': '🌿 Green Score', notices: '📋 Compliance Notices', profile: '🏭 Company Profile',
  },
};

// ── Per-portal login metadata ─────────────────────────────────────────────────
const PORTAL_LOGIN_META = {
  admin: {
    role: 'SUPER_ADMIN', title: 'Admin Portal', subtitle: 'Super Administrator Access',
    desc: 'Full system access for CECB administrators. Manage all stations, users, compliance limits, and statewide environmental oversight.',
    emoji: '🛡️', accent: '#0D3B7A',
    credential: { email: 'admin@prithvinet.in', password: 'Admin@123' },
    features: ['System-wide AQI & pollution oversight', 'Station & sensor management', 'User access & role control', 'Compliance limit enforcement', 'Statewide reports & analytics'],
  },
  officer: {
    role: 'REGIONAL_OFFICER', title: 'Officer Portal', subtitle: 'Regional Field Officer Access',
    desc: 'District-level monitoring and enforcement access for CECB field officers. Manage industries, dispatch alerts, and resolve citizen grievances.',
    emoji: '📋', accent: '#185FA5',
    credential: { email: 'officer@prithvinet.in', password: 'Officer@123' },
    features: ['District AQI & compliance monitoring', 'Industry inspection scheduling', 'Alert dispatch & escalation', 'Citizen grievance resolution', 'Campaign management'],
  },
  monitoring: {
    role: 'MONITORING_TEAM', title: 'Monitoring Portal', subtitle: 'CECB Monitoring Team Access',
    desc: 'Data collection interface for CECB monitoring staff. Submit station readings, manage field visits, and track campaign progress.',
    emoji: '🔬', accent: '#0F6E56',
    credential: { email: 'team@prithvinet.in', password: 'Team@123' },
    features: ['Real-time station reading submission', 'Field visit scheduling & logging', 'Campaign data entry & tracking', 'Station health monitoring', 'Sampling log management'],
  },
  industry: {
    role: 'INDUSTRY_USER', title: 'Industry Portal', subtitle: 'Industry Representative Access',
    desc: 'Self-reporting and compliance portal for consented industries. Submit emissions data, view green scores, and respond to CECB notices.',
    emoji: '🏭', accent: '#854F0B',
    credential: { email: 'industry@prithvinet.in', password: 'Industry@123' },
    features: ['Emission & effluent data submission', 'Consent compliance status', 'Green score ranking & trends', 'Violation & notice management', 'Environment profile management'],
  },
};

// ── Rich page descriptions for placeholder pages ──────────────────────────────
const PAGE_INFO = {
  'admin/map':         { icon: '🗺️', title: 'Live Environmental Map',     desc: 'Interactive GIS view of all 150+ monitoring stations, AQI hotspots, industry locations, river stretch statuses, and real-time alert zones across all 33 districts of Chhattisgarh.',          points: ['Real-time AQI heatmap overlay', 'Industry & station markers', 'Alert zone boundaries', 'River stretch health indicators', 'District-wise filter controls'] },
  'admin/alerts':      { icon: '🔔', title: 'Alert Management',            desc: 'Configure pollution thresholds, auto-escalation rules, assign alerts to field officers, and track resolution timelines across all parameters.',                                               points: ['Threshold config by parameter', 'Auto-escalation to regional officers', 'Alert lifecycle tracking', 'Bulk acknowledge & assign', 'SMS/email dispatch history'] },
  'admin/industries':  { icon: '🏭', title: 'Industry Registry',           desc: 'Complete registry of 1,200+ consented industries. View emission records, green scores, violation history, pending notices, and compliance renewal status.',                                   points: ['Category-wise industry listing', 'Compliance status at a glance', 'Violation trends & penalties', 'Consent renewal tracker', 'Industry-wise emission graph'] },
  'admin/stations':    { icon: '📡', title: 'Station Management',          desc: 'Administer air and water quality monitoring stations. Monitor uptime, calibration schedules, data transmission status, and field maintenance requests.',                                      points: ['Station health dashboard', 'Sensor calibration records', 'Data gap detection & alerts', 'Field maintenance ticketing', 'Station-wise parameter history'] },
  'admin/offices':     { icon: '🏢', title: 'Regional Offices',            desc: 'Manage CECB regional offices and district-level staff assignments. View jurisdiction maps, officer portfolios, and activity reports.',                                                         points: ['Office profile management', 'Officer jurisdiction mapping', 'Monthly activity reports', 'Inter-office data sharing', 'Escalation workflows'] },
  'admin/users':       { icon: '👥', title: 'User Management',             desc: 'Manage all platform users: officers, monitoring staff, and industry accounts. Control role assignments, permissions, and audit access logs.',                                                   points: ['Create / deactivate accounts', 'Role-based permission matrix', 'Login audit trail', 'Password reset & MFA setup', 'Bulk user import'] },
  'admin/limits':      { icon: '⚖️', title: 'Pollution Limits Registry',  desc: 'Maintain CPCB and state-mandated pollution limits for each parameter, industry category, and location type. Changes trigger automatic alert threshold updates.',                             points: ['Per-parameter limit editor', 'Industry-category overrides', 'Historical revision log', 'CPCB notification linkage', 'Auto-threshold sync to alert engine'] },
  'admin/reports':     { icon: '📄', title: 'Reports & Analytics',         desc: 'Generate and schedule official compliance reports, trend analyses, and district summaries for submission to CPCB and State Government.',                                                       points: ['District pollution trend reports', 'Industry compliance summary', 'Monthly & quarterly exports (PDF/Excel)', 'Scheduled report delivery', 'CPCB upload-ready format'] },
  'admin/settings':    { icon: '⚙️', title: 'System Settings',             desc: 'Configure platform-wide settings: data refresh intervals, notification channels, API integrations, branding, and system health monitoring.',                                                  points: ['Data sync interval controls', 'Email / SMS gateway config', 'API key management', 'Audit log retention policy', 'System health dashboard'] },

  'officer/map':            { icon: '🗺️', title: 'District Map View',        desc: 'Interactive map of your assigned district(s) showing live AQI, water quality stations, industry compliance status, and active alert zones.',                                                   points: ['District-scoped AQI heatmap', 'Industry compliance markers', 'Active alert boundaries', 'Field visit locations', 'Community exposure zones'] },
  'officer/alerts':         { icon: '🔔', title: 'Alert Queue',              desc: 'View and manage all environmental alerts assigned to your region. Prioritise, investigate, assign to field teams, and escalate critical incidents.',                                           points: ['Region-filtered alert feed', 'Severity-based prioritisation', 'Assign to monitoring teams', 'Add investigation notes', 'Escalate to CECB HQ'] },
  'officer/industries':     { icon: '🏭', title: 'Industry Compliance',      desc: 'Review consented industries in your jurisdiction. Track compliance status, schedule inspections, issue notices, and record site-visit findings.',                                             points: ['Compliance status tracker', 'Inspection scheduling', 'Notice issuance workflow', 'Site-visit report upload', 'Violation documentation'] },
  'officer/reports':        { icon: '📄', title: 'District Reports',         desc: 'Download and submit district-level pollution reports, monthly summaries, and field activity logs to CECB headquarters.',                                                                       points: ['Monthly district AQI summary', 'Inspection activity report', 'Pending action items export', 'CECB HQ submission format', 'Data gap impact report'] },
  'officer/citizen-reports':{ icon: '📝', title: 'Citizen Grievances',       desc: 'Review and resolve pollution complaints submitted by citizens. Track status, assign inspections, and communicate resolution outcomes.',                                                        points: ['Complaint queue by category', 'Map-pinned complaint locations', 'Assign to field team', 'Status update notifications', 'Resolution & closure workflow'] },
  'officer/campaigns':      { icon: '🎯', title: 'Monitoring Campaigns',     desc: 'Create and manage targeted monitoring campaigns: schedule drives, assign teams, set sampling targets, and review campaign outcomes.',                                                           points: ['Campaign creation wizard', 'Team & station assignment', 'Progress tracking dashboard', 'Data completeness indicators', 'Post-campaign report generation'] },

  'monitoring/stations':         { icon: '📡', title: 'Station Monitoring',     desc: 'View real-time status of all stations in your monitoring portfolio. Track sensor health, last-sync times, and flag data anomalies.',                                                        points: ['Live sensor status grid', 'Last-reading timestamps', 'Data gap detection', 'Calibration due reminders', 'Maintenance request submission'] },
  'monitoring/visits':           { icon: '🚗', title: 'Field Visits Log',       desc: "Record and review your team's field visit log. Add visit reports, attach photos, link to station or campaign, and submit for officer review.",                                              points: ['Visit creation with GPS location', 'Station / campaign linkage', 'Photo & document attachments', 'Officer review workflow', 'Monthly visit summary'] },
  'monitoring/schedule':         { icon: '📅', title: 'Visit Schedule',         desc: 'View your upcoming monitoring schedule assigned by regional officers. Confirm planned visits, raise concerns, and update completion status.',                                               points: ['Calendar view of assignments', 'Station visit checklist', 'Route planning helper', 'Completion confirmation', 'Reschedule request'] },
  'monitoring/campaign-readings':{ icon: '📊', title: 'Campaign Readings',      desc: 'Enter and review readings collected during active monitoring campaigns. Track data completeness and submit finalized campaign datasets.',                                                    points: ['Campaign selector', 'Multi-parameter data entry form', 'Inline validation against limits', 'Draft & submit workflow', 'Completeness progress bar'] },

  'industry/submit':    { icon: '📤', title: 'Submit Emission Data',   desc: 'Submit your monthly / quarterly stack emission test results and effluent discharge data as required under CECB consent conditions.',                                                               points: ['Parameter-wise data entry', 'Consent category auto-detection', 'NABL-accredited lab linkage', 'Period-wise submission history', 'Submission acknowledgement PDF'] },
  'industry/violations':{ icon: '⚠️', title: 'Violation Records',      desc: "View your industry's violation history, pending show-cause notices, and the timeline of corrective actions submitted to CECB.",                                                                   points: ['Violation severity breakdown', 'Notice response submission', 'Corrective action upload', 'Penalty calculation summary', 'Appeal status tracker'] },
  'industry/notices':   { icon: '📋', title: 'Compliance Notices',     desc: 'Receive, review, and respond to all official notices issued by CECB including show-cause notices, directions, and consent renewal reminders.',                                                      points: ['Notice inbox with read receipts', 'Response submission workflow', 'Document attachment support', 'Deadline countdown alerts', 'PDF notice archive'] },
  'industry/profile':   { icon: '🏭', title: 'Company Profile',        desc: "Manage your industry's registered profile: update contact details, consent information, authorised signatory, and environment officer details.",                                                    points: ['Company details editor', 'Consent renewal tracking', 'Authorised signatory management', 'Environment officer registration', 'Correspondence address update'] },
};

function parseHash() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '');
  const [segmentA, segmentB] = raw.split('/');
  return { portal: segmentA || '', page: segmentB || '' };
}

function setRoute(portal, page) {
  window.location.hash = `/${portal}/${page}`;
}

// ── Per-portal branded login page (split layout) ──────────────────────────────
function PortalLoginPage({ portalKey, onLogin }) {
  const pm = PORTAL_LOGIN_META[portalKey];
  const [email, setEmail] = useState(pm.credential.email);
  const [password, setPassword] = useState(pm.credential.password);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const user = DEMO_USERS.find((u) => u.email === email && u.password === password);
    if (!user) { setError('Invalid credentials. Please check your email and password.'); return; }
    if (user.role !== pm.role) {
      setError(`These credentials belong to the ${ROLE_META[user.role]?.label} portal. Use ${pm.credential.email} for this portal.`);
      return;
    }
    onLogin(user);
  };

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(150deg, ${pm.accent}12 0%, #f8fbff 60%, #edf3fc 100%)`, display: 'flex', flexDirection: 'column' }}>
      {/* Gov top strip */}
      <div style={{ background: '#0D3B7A', color: '#fff', fontSize: 11, padding: '6px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 6 }}>
        <span style={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Government of Chhattisgarh — CECB</span>
        <button onClick={() => { window.location.hash = ''; }} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.4)', color: '#fff', borderRadius: 4, padding: '3px 10px', fontSize: 11, cursor: 'pointer' }}>← Back to Home</button>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
        <div style={{ display: 'flex', gap: 24, maxWidth: 880, width: '100%', alignItems: 'stretch', flexWrap: 'wrap' }}>

          {/* Left — portal info panel */}
          <div style={{ flex: 1, background: pm.accent, borderRadius: 14, padding: '32px 28px', color: '#fff', display: 'flex', flexDirection: 'column', gap: 20, minWidth: 280 }}>
            <div>
              <div style={{ fontSize: 40, lineHeight: 1, marginBottom: 10 }}>{pm.emoji}</div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.7, marginBottom: 4 }}>PrithviNet — CECB</div>
              <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.15 }}>{pm.title}</div>
              <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.7, marginTop: 4, letterSpacing: '0.05em' }}>{pm.subtitle}</div>
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.65, opacity: 0.88, margin: 0 }}>{pm.desc}</p>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.6, marginBottom: 10 }}>Portal Features</div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pm.features.map((f) => (
                  <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.6)', flexShrink: 0 }} />
                    <span style={{ opacity: 0.9 }}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* Other portal quick-links */}
            <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.18)', paddingTop: 16 }}>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 8, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Other Portals</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.entries(PORTAL_LOGIN_META).filter(([k]) => k !== portalKey).map(([k, m]) => (
                  <button key={k} onClick={() => setRoute(k, 'login')} style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', borderRadius: 5, padding: '4px 10px', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}>
                    {m.emoji} {m.title}
                  </button>
                ))}
                <button onClick={() => setRoute('citizen', 'home')} style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', borderRadius: 5, padding: '4px 10px', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}>
                  👤 Citizen Portal
                </button>
              </div>
            </div>
          </div>

          {/* Right — login form */}
          <div style={{ width: '100%', maxWidth: 360, flexShrink: 0, background: '#fff', border: '1px solid #D3DEEF', borderRadius: 14, boxShadow: '0 4px 24px rgba(13,59,122,0.09)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ background: `linear-gradient(110deg, ${pm.accent}, ${pm.accent}cc)`, padding: '22px 26px', color: '#fff' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.75 }}>Secure Access</div>
              <div style={{ fontSize: 19, fontWeight: 800, marginTop: 6 }}>Sign In</div>
              <div style={{ fontSize: 12, marginTop: 3, opacity: 0.8 }}>Enter your CECB-issued credentials</div>
            </div>
            <div style={{ padding: '22px 26px', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#5f7492', display: 'block', marginBottom: 5 }}>Email Address</label>
                  <input style={{ width: '100%', background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 6, padding: '9px 12px', fontSize: 14, color: '#12243F', outline: 'none', boxSizing: 'border-box' }} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder={pm.credential.email} />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#5f7492', display: 'block', marginBottom: 5 }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input style={{ width: '100%', background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 6, padding: '9px 40px 9px 12px', fontSize: 14, color: '#12243F', outline: 'none', boxSizing: 'border-box' }} value={password} onChange={(e) => setPassword(e.target.value)} type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="Password" />
                    <button type="button" onClick={() => setShowPw((v) => !v)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#5f7492' }}>
                      {showPw ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>
                {error && <div style={{ fontSize: 12, color: '#C00000', background: '#C0000010', border: '1px solid #C0000025', borderRadius: 5, padding: '7px 10px' }}>{error}</div>}
                <button type="submit" style={{ background: pm.accent, color: '#fff', border: 'none', borderRadius: 6, padding: '10px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer', marginTop: 2 }}>
                  Sign In →
                </button>
              </form>
              {/* Demo hint */}
              <div style={{ background: '#F4F7FB', border: `1px solid ${pm.accent}30`, borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: pm.accent, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                  Demo Credentials
                </div>
                <button type="button" onClick={() => { setEmail(pm.credential.email); setPassword(pm.credential.password); setError(''); }} style={{ textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0, width: '100%' }}>
                  <div style={{ fontSize: 12, color: pm.accent, fontWeight: 600 }}>{pm.credential.email}</div>
                  <div style={{ fontSize: 11, color: '#5f7492', marginTop: 2 }}>Click to auto-fill credentials</div>
                </button>
              </div>
              <button type="button" onClick={() => setRoute('citizen', 'home')} style={{ width: '100%', background: 'transparent', border: '1px solid #138808', color: '#138808', borderRadius: 6, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                👤 Continue as Citizen (No Login)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Generic portal selector (fallback for #/portal-login) ─────────────────────
function GenericLoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Please enter your email address.'); return; }
    if (!password) { setError('Please enter your password.'); return; }
    const user = DEMO_USERS.find((u) => u.email === email.trim().toLowerCase() && u.password === password);
    if (!user) { setError('Invalid email or password. Check the demo credentials below.'); return; }
    onLogin(user);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(150deg,#e8eef8 0%,#f8fbff 50%,#edf3fc 100%)', display: 'flex', flexDirection: 'column' }}>
      {/* Gov top strip */}
      <div style={{ background: '#0D3B7A', color: '#fff', fontSize: 11, padding: '6px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 6 }}>
        <span style={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Government of Chhattisgarh — CECB · PrithviNet</span>
        <button onClick={() => { window.location.hash = ''; }} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.4)', color: '#fff', borderRadius: 4, padding: '3px 10px', fontSize: 11, cursor: 'pointer' }}>← Back to Home</button>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
        <div style={{ display: 'flex', gap: 28, maxWidth: 860, width: '100%', alignItems: 'flex-start', flexWrap: 'wrap' }}>

          {/* ── Left: Login form ──────────────────────────────── */}
          <div style={{ flex: 1, minWidth: 0, background: '#fff', border: '1px solid #D3DEEF', borderRadius: 14, boxShadow: '0 4px 24px rgba(13,59,122,0.09)', overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(110deg,#0D3B7A,#185FA5)', padding: '26px 28px', color: '#fff' }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.75 }}>PrithviNet Integrated Platform</div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>Portal Login</div>
              <div style={{ fontSize: 13, marginTop: 4, opacity: 0.8 }}>Sign in once — automatically routed to your portal.</div>
            </div>

            <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5f7492', display: 'block', marginBottom: 5 }}>Email Address</label>
                  <input
                    style={{ width: '100%', background: '#F4F7FB', border: `1px solid ${error ? '#C00000' : '#D3DEEF'}`, borderRadius: 6, padding: '10px 12px', fontSize: 14, color: '#12243F', outline: 'none', boxSizing: 'border-box' }}
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                    type="email"
                    autoComplete="email"
                    placeholder="your@cecb.gov.in"
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5f7492', display: 'block', marginBottom: 5 }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      style={{ width: '100%', background: '#F4F7FB', border: `1px solid ${error ? '#C00000' : '#D3DEEF'}`, borderRadius: 6, padding: '10px 40px 10px 12px', fontSize: 14, color: '#12243F', outline: 'none', boxSizing: 'border-box' }}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(''); }}
                      type={showPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Password"
                    />
                    <button type="button" onClick={() => setShowPw((v) => !v)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, color: '#5f7492', padding: 0 }}>
                      {showPw ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>
                {error && (
                  <div style={{ fontSize: 12, color: '#C00000', background: '#C0000010', border: '1px solid #C0000025', borderRadius: 5, padding: '8px 12px', display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span>⚠️</span> {error}
                  </div>
                )}
                <button
                  type="submit"
                  style={{ background: '#0D3B7A', color: '#fff', border: 'none', borderRadius: 6, padding: '11px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
                >
                  Sign In to Portal →
                </button>
              </form>

              {/* Demo credentials quick-fill */}
              <div style={{ background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#5f7492', marginBottom: 10 }}>
                  Demo Accounts — click to auto-fill
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {DEMO_USERS.map((u) => {
                    const meta = ROLE_META[u.role];
                    const pMeta = Object.values(PORTAL_LOGIN_META).find((m) => m.role === u.role);
                    return (
                      <button
                        key={u.email}
                        type="button"
                        onClick={() => { setEmail(u.email); setPassword(u.password); setError(''); }}
                        style={{ textAlign: 'left', background: email === u.email ? `${meta?.accent}0f` : 'transparent', border: `1px solid ${email === u.email ? meta?.accent + '40' : 'transparent'}`, borderRadius: 6, cursor: 'pointer', padding: '6px 8px', display: 'flex', alignItems: 'center', gap: 10 }}
                      >
                        <span style={{ fontSize: 18 }}>{pMeta?.emoji}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: meta?.accent ?? '#185FA5' }}>{meta?.label}</div>
                          <div style={{ fontSize: 11, color: '#5f7492', marginTop: 1 }}>{u.email}</div>
                        </div>
                        <span style={{ fontSize: 10, color: '#5f7492', fontStyle: 'italic' }}>{u.password}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRoute('citizen', 'home')}
                style={{ width: '100%', background: 'transparent', border: '1px solid #138808', color: '#138808', borderRadius: 6, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                👤 Continue as Citizen (No Login Required)
              </button>
            </div>
          </div>

          {/* ── Right: Portal info cards ───────────────────────── */}
          <div style={{ width: '100%', maxWidth: 300, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#5f7492', marginBottom: 4 }}>Available Portals</div>
            {Object.entries(PORTAL_LOGIN_META).map(([k, m]) => (
              <button
                key={k}
                onClick={() => setRoute(k, 'login')}
                style={{ background: '#fff', border: '1px solid #D3DEEF', borderLeft: `4px solid ${m.accent}`, borderRadius: 8, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
              >
                <span style={{ fontSize: 22, flexShrink: 0 }}>{m.emoji}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: m.accent }}>{m.title}</div>
                  <div style={{ fontSize: 11, color: '#4a6080', marginTop: 2 }}>{m.subtitle}</div>
                </div>
                <span style={{ color: m.accent, fontSize: 14, fontWeight: 700 }}>→</span>
              </button>
            ))}
            <button
              onClick={() => setRoute('citizen', 'home')}
              style={{ background: '#fff', border: '1px solid #D3DEEF', borderLeft: '4px solid #138808', borderRadius: 8, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
            >
              <span style={{ fontSize: 22 }}>👤</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#138808' }}>Citizen Portal</div>
                <div style={{ fontSize: 11, color: '#4a6080', marginTop: 2 }}>Public Access · No Login</div>
              </div>
              <span style={{ color: '#138808', fontSize: 14, fontWeight: 700 }}>→</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

function DataCard({ label, value, accent }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, padding: '12px 14px', borderLeft: `4px solid ${accent}` }}>
      <div style={{ fontSize: 11, color: '#5f7492', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#12345b', marginTop: 3 }}>{value}</div>
    </div>
  );
}

function PortalDataPage({ role, page, portalData }) {
  const key = `${ROLE_META[role]?.root}/${page}`;
  const info = PAGE_INFO[key] || { icon: '📄', title: page, desc: 'Feature module coming soon.', points: [] };
  const accent = ROLE_META[role]?.accent ?? '#185FA5';
  const aqiStations = portalData?.aqi?.stations || [];
  const boundsStations = portalData?.aqiAll?.stations || [];
  const alerts = portalData?.alerts?.alerts || [];
  const industries = portalData?.industries?.industries || [];
  const rivers = portalData?.rivers?.rivers || [];
  const waterStations = portalData?.waterStations?.stations || [];
  const noiseStations = portalData?.noiseStations?.stations || [];
  const limits = portalData?.limits || [];

  let rows = [];
  let columns = [];

  if (page === 'map') {
    columns = ['Station', 'District', 'AQI', 'Source'];
    rows = (boundsStations.length ? boundsStations : aqiStations).slice(0, 10).map((s) => [s.name, s.district, s.aqi, s.source || 'live']);
  } else if (page === 'alerts') {
    columns = ['Alert ID', 'District', 'Severity', 'Status'];
    rows = alerts.slice(0, 10).map((a) => [a.id, a.district, a.severity, a.status]);
  } else if (page === 'industries' || page === 'violations') {
    columns = ['Industry', 'District', 'Green Score', 'Violations'];
    rows = [...industries]
      .sort((a, b) => Number(b.violations || 0) - Number(a.violations || 0))
      .slice(0, 10)
      .map((i) => [i.name, i.district, Number(i.green_score || 0), Number(i.violations || 0)]);
  } else if (page === 'stations') {
    columns = ['Type', 'Name', 'District', 'Status'];
    rows = [
      ...aqiStations.slice(0, 5).map((s) => ['Air', s.name, s.district, s.category || 'Active']),
      ...waterStations.slice(0, 5).map((s) => ['Water', s.station_name || s.name, s.district, s.status || 'Active']),
      ...noiseStations.slice(0, 5).map((s) => ['Noise', s.location || s.name, s.district, s.status || 'Active']),
    ];
  } else if (page === 'offices') {
    const districtSet = new Set(aqiStations.map((s) => s.district).filter(Boolean));
    columns = ['Regional Office', 'District', 'Stations Covered', 'Open Alerts'];
    rows = Array.from(districtSet).slice(0, 12).map((d) => {
      const covered = aqiStations.filter((s) => s.district === d).length;
      const open = alerts.filter((a) => a.district === d && a.status !== 'RESOLVED').length;
      return [`CECB ${d} Office`, d, covered, open];
    });
  } else if (page === 'users') {
    columns = ['Name', 'Email', 'Role', 'Access'];
    rows = DEMO_USERS.map((u) => [u.email.split('@')[0], u.email, ROLE_META[u.role]?.label || u.role, 'Active']);
  } else if (page === 'limits') {
    columns = ['Parameter', 'Limit', 'Unit', 'Category'];
    rows = limits.slice(0, 12).map((l) => [l.parameter || l.name || 'N/A', l.limit || l.daily || l.annual || 'N/A', l.unit || 'N/A', l.category || 'General']);
  } else if (page === 'reports' || page === 'campaigns' || page === 'campaign-readings') {
    columns = ['Module', 'Records', 'Latest Sync', 'State'];
    rows = [
      ['Air Monitoring', aqiStations.length, portalData?.aqi?.last_refreshed || 'Live', 'Ready'],
      ['Industry Compliance', industries.length, new Date().toLocaleTimeString(), 'Ready'],
      ['River Health', rivers.length, new Date().toLocaleTimeString(), 'Ready'],
      ['Water Stations', waterStations.length, new Date().toLocaleTimeString(), 'Ready'],
      ['Noise Stations', noiseStations.length, new Date().toLocaleTimeString(), 'Ready'],
    ];
  } else if (page === 'citizen-reports') {
    columns = ['Alert ID', 'Type', 'District', 'Action State'];
    rows = alerts.slice(0, 10).map((a) => [a.id, a.type, a.district, a.status]);
  } else if (page === 'visits' || page === 'schedule') {
    columns = ['District', 'Station', 'Priority', 'Suggested Action'];
    rows = aqiStations
      .filter((s) => Number(s.aqi || 0) >= 120)
      .slice(0, 10)
      .map((s) => [s.district, s.name, Number(s.aqi || 0) >= 200 ? 'Critical' : 'High', 'Field inspection']);
  } else if (page === 'submit' || page === 'notices' || page === 'profile' || page === 'settings') {
    columns = ['Context', 'Value'];
    const industry = industries[0] || {};
    rows = [
      ['Current Context', PAGE_LABELS[role]?.[page] || page],
      ['Primary Facility', industry.name || 'Siltara Chemical Complex'],
      ['District', industry.district || 'Raipur'],
      ['Green Score', industry.green_score ?? 44],
      ['Violations', industry.violations ?? 3],
    ];
  }

  return (
    <div style={{ maxWidth: 980 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
        <div style={{ fontSize: 42, lineHeight: 1 }}>{info.icon}</div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0D3B7A' }}>{info.title}</div>
          <div style={{ fontSize: 13, color: '#5f7492', marginTop: 2 }}>{ROLE_META[role]?.label} · {PAGE_LABELS[role]?.[page] ?? page}</div>
        </div>
      </div>
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderLeft: `4px solid ${accent}`, borderRadius: 10, padding: '18px 22px', marginBottom: 14 }}>
        <p style={{ margin: 0, fontSize: 14, color: '#2d4560', lineHeight: 1.7 }}>{info.desc}</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10, marginBottom: 14 }}>
        <DataCard label="Air Stations" value={aqiStations.length} accent={accent} />
        <DataCard label="Live Map Stations" value={boundsStations.length || aqiStations.length} accent={accent} />
        <DataCard label="Open Alerts" value={alerts.filter((a) => a.status !== 'RESOLVED').length} accent={accent} />
        <DataCard label="Industries" value={industries.length} accent={accent} />
      </div>
      {info.points.length > 0 && (
        <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, padding: '16px 22px', marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#5f7492', marginBottom: 12 }}>Included Features</div>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 9 }}>
            {info.points.map((pt) => (
              <li key={pt} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: accent, flexShrink: 0 }} />
                <span style={{ fontSize: 13.5, color: '#2d4560' }}>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, padding: '12px 14px' }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#5f7492', marginBottom: 10 }}>Live Data Table</div>
        {rows.length === 0 ? (
          <div style={{ fontSize: 12, color: '#5f7492' }}>No records available yet. Click refresh to pull live data.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c} style={{ textAlign: 'left', color: '#5f7492', fontWeight: 700, borderBottom: '1px solid #E4EAF4', padding: '8px 6px' }}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={`${idx}-${r[0]}`}>
                    {r.map((v, j) => (
                      <td key={`${idx}-${j}`} style={{ borderBottom: '1px solid #F0F3F9', padding: '8px 6px', color: '#213b5b' }}>{String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function renderPortalPage(role, page, portalData) {
  if (role === 'SUPER_ADMIN') {
    if (page === 'dashboard') return <AdminDashboard portalData={portalData} />;
    if (page === 'map') return <PortalMap portalData={portalData} role={role} />;
    return <PortalDataPage role={role} page={page} portalData={portalData} />;
  }
  if (role === 'REGIONAL_OFFICER') {
    if (page === 'dashboard') return <OfficerDashboard portalData={portalData} />;
    if (page === 'map') return <PortalMap portalData={portalData} role={role} />;
    return <PortalDataPage role={role} page={page} portalData={portalData} />;
  }
  if (role === 'MONITORING_TEAM') {
    if (page === 'dashboard') return <MonitoringDashboard portalData={portalData} />;
    if (page === 'submit') return <SubmitReading />;
    if (page === 'stations') return <PortalMap portalData={portalData} role={role} />;
    return <PortalDataPage role={role} page={page} portalData={portalData} />;
  }
  if (role === 'INDUSTRY_USER') {
    if (page === 'dashboard') return <IndustryDashboard portalData={portalData} />;
    if (page === 'green-score') return <GreenScoreDetails portalData={portalData} />;
    return <PortalDataPage role={role} page={page} portalData={portalData} />;
  }
  return null;
}

function CitizenTrackPage() {
  const [token, setToken] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const track = async () => {
    const normalized = token.trim().toUpperCase();
    if (!normalized) {
      setError('Enter complaint token to track status.');
      return;
    }
    setError('');
    setLoading(true);
    const data = await fetchPortalJson(`/api/whistleblower/track/${normalized}`);
    setResult(data || { status: 'not_found' });
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, padding: '18px 20px' }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: '#0D3B7A', marginBottom: 8 }}>Track Pollution Report</div>
        <div style={{ fontSize: 13, color: '#5f7492', marginBottom: 10 }}>Enter your complaint token to view latest status and routing details.</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Enter complaint token" style={{ flex: 1, border: '1px solid #D3DEEF', borderRadius: 6, padding: '8px 10px' }} />
          <button onClick={track} disabled={loading} style={{ background: '#138808', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', cursor: 'pointer' }}>{loading ? 'Checking...' : 'Track'}</button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: '#B42318' }}>{error}</div>}
        {result && (
          <div style={{ marginTop: 12, border: '1px solid #E4EAF4', background: '#F8FBFF', borderRadius: 8, padding: '10px 12px', fontSize: 12 }}>
            <div><strong>Status:</strong> {result.status || 'not_found'}</div>
            {result.token && <div><strong>Token:</strong> {result.token}</div>}
            {result.routed_to && <div><strong>Routed To:</strong> {result.routed_to}</div>}
            {result.description && <div><strong>Description:</strong> {result.description}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

function CitizenMapPage({ portalData }) {
  const stations = (portalData?.aqiAll?.stations || portalData?.aqi?.stations || []).slice(0, 12);
  return (
    <div style={{ maxWidth: 860 }}>
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, padding: '16px 18px', marginBottom: 12 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: '#0D3B7A' }}>Citizen Live Map Data</div>
        <div style={{ fontSize: 13, color: '#5f7492', marginTop: 4 }}>Showing nearest live station feed available for public view.</div>
      </div>
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, padding: '12px 14px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', color: '#5f7492', borderBottom: '1px solid #E4EAF4', padding: '8px 6px' }}>Station</th>
                <th style={{ textAlign: 'left', color: '#5f7492', borderBottom: '1px solid #E4EAF4', padding: '8px 6px' }}>District</th>
                <th style={{ textAlign: 'left', color: '#5f7492', borderBottom: '1px solid #E4EAF4', padding: '8px 6px' }}>AQI</th>
                <th style={{ textAlign: 'left', color: '#5f7492', borderBottom: '1px solid #E4EAF4', padding: '8px 6px' }}>PM2.5</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((s) => (
                <tr key={s.station_id}>
                  <td style={{ borderBottom: '1px solid #F0F3F9', padding: '8px 6px' }}>{s.name}</td>
                  <td style={{ borderBottom: '1px solid #F0F3F9', padding: '8px 6px' }}>{s.district}</td>
                  <td style={{ borderBottom: '1px solid #F0F3F9', padding: '8px 6px' }}>{s.aqi}</td>
                  <td style={{ borderBottom: '1px solid #F0F3F9', padding: '8px 6px' }}>{s.pm25}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CitizenStoryPage({ portalData }) {
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const water = (portalData?.waterStations?.stations || [])[0] || null;
  const noise = (portalData?.noiseStations?.stations || [])[0] || null;
  const alerts = (portalData?.alerts?.alerts || []).filter((a) => a.status !== 'RESOLVED').slice(0, 3);

  const loadStory = () => {
    setError('');
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const data = await fetchPortalJson(`/api/citizen/air-story?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
      if (data?.detail || typeof data?.aqi !== 'number') {
        setStory(null);
        setError(data?.detail || 'Air story data is unavailable right now.');
      } else {
        setStory(data);
      }
      setLoading(false);
    }, async () => {
      const data = await fetchPortalJson('/api/citizen/air-story?lat=21.2514&lon=81.6296');
      if (data?.detail || typeof data?.aqi !== 'number') {
        setStory(null);
        setError(data?.detail || 'Unable to load default air story at the moment.');
      } else {
        setStory(data);
        setError('Using Raipur default location. Allow GPS for location-specific story.');
      }
      setLoading(false);
    });
  };

  useEffect(() => {
    loadStory();
  }, []);

  return (
    <div style={{ maxWidth: 960, display: 'grid', gap: 14 }}>
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ background: '#0D3B7A', color: '#fff', padding: '10px 14px', fontWeight: 700 }}>Citizen Air Story</div>
        <div style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: 13, color: '#5f7492', marginBottom: 12 }}>Get a location-based public health explanation using your nearest live environmental station.</div>
          {error && <div style={{ marginBottom: 10, fontSize: 12, color: '#B42318' }}>{error}</div>}
          <button onClick={loadStory} style={{ background: '#138808', color: '#fff', border: 'none', borderRadius: 6, padding: '9px 16px', fontWeight: 700, cursor: 'pointer' }}>
            {loading ? 'Fetching Story...' : 'Get My Air Story'}
          </button>
          {story && (
            <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
              <div style={{ background: '#F8FBFF', border: '1px solid #D3DEEF', borderRadius: 8, padding: 14 }}>
                <div style={{ fontSize: 11, color: '#5f7492', textTransform: 'uppercase', fontWeight: 700 }}>Nearest Zone</div>
                <div style={{ fontSize: 20, color: '#0D3B7A', fontWeight: 800, marginTop: 4 }}>{story.zone_name}</div>
              </div>
              <div style={{ background: '#F8FBFF', border: '1px solid #D3DEEF', borderRadius: 8, padding: 14 }}>
                <div style={{ fontSize: 11, color: '#5f7492', textTransform: 'uppercase', fontWeight: 700 }}>Current AQI</div>
                <div style={{ fontSize: 28, color: '#0D3B7A', fontWeight: 800, marginTop: 4 }}>{story.aqi}</div>
                <div style={{ fontSize: 12, color: '#996200', marginTop: 4 }}>{story.category}</div>
              </div>
              <div style={{ background: '#F8FBFF', border: '1px solid #D3DEEF', borderRadius: 8, padding: 14 }}>
                <div style={{ fontSize: 11, color: '#5f7492', textTransform: 'uppercase', fontWeight: 700 }}>Daily Exposure</div>
                <div style={{ fontSize: 20, color: '#0D3B7A', fontWeight: 800, marginTop: 4 }}>{story.cigarette_equivalent}</div>
                <div style={{ fontSize: 12, color: '#5f7492', marginTop: 4 }}>passive cigarette equivalent</div>
              </div>
            </div>
          )}
          {story?.health_advice && (
            <div style={{ marginTop: 12, background: '#EBF1F7', border: '1px solid #C6D3E4', borderLeft: '4px solid #0D3B7A', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#2d4560' }}>
              <strong>Health advice:</strong> {story.health_advice}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14 }}>
        <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ background: '#0F6E56', color: '#fff', padding: '10px 14px', fontWeight: 700 }}>Nearest Water Quality Snapshot</div>
          <div style={{ padding: '14px 16px', fontSize: 13, color: '#2d4560' }}>
            <div><strong>Station:</strong> {water?.station_name || water?.name || 'Not available'}</div>
            <div><strong>BOD:</strong> {water?.bod ?? '-'} mg/L</div>
            <div><strong>DO:</strong> {water?.do ?? water?.dissolved_oxygen ?? '-'} mg/L</div>
            <div><strong>pH:</strong> {water?.ph ?? '-'}</div>
          </div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ background: '#854F0B', color: '#fff', padding: '10px 14px', fontWeight: 700 }}>Nearest Noise Snapshot</div>
          <div style={{ padding: '14px 16px', fontSize: 13, color: '#2d4560' }}>
            <div><strong>Location:</strong> {noise?.location || noise?.name || 'Not available'}</div>
            <div><strong>Measured:</strong> {noise?.avg_noise_db ?? noise?.current_db ?? '-'} dB</div>
            <div><strong>Limit:</strong> {noise?.exceedance_limit ?? noise?.limit_db ?? '-'} dB</div>
            <div><strong>Status:</strong> {noise?.status || 'Unknown'}</div>
          </div>
        </div>
      </div>

      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ background: '#185FA5', color: '#fff', padding: '10px 14px', fontWeight: 700 }}>Public Alerts Near You</div>
        <div style={{ padding: '14px 16px' }}>
          {alerts.length === 0 ? (
            <div style={{ fontSize: 13, color: '#5f7492' }}>No active public alerts at the moment.</div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {alerts.map((alert) => (
                <div key={alert.id} style={{ border: '1px solid #E4EAF4', borderLeft: '4px solid #C00000', borderRadius: 8, padding: '10px 12px' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0D3B7A' }}>{alert.station_name}</div>
                  <div style={{ fontSize: 12, color: '#5f7492', marginTop: 3 }}>{alert.type} · {alert.district} · {alert.severity}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function renderCitizenPage(page, portalData) {
  if (page === 'home') return <CitizenHome />;
  if (page === 'air') return <CitizenAirQuality />;
  if (page === 'report') return <CitizenReport />;
  if (page === 'story') return <CitizenStoryPage portalData={portalData} />;
  if (page === 'track') return <CitizenTrackPage />;
  if (page === 'map') return <PortalMap portalData={portalData} role="citizen" />;
  return (
    <div style={{ maxWidth: 480 }}>
      <div style={{ background: '#fff', border: '1px solid #D3DEEF', borderLeft: '4px solid #138808', borderRadius: 10, padding: '20px 24px' }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#0D3B7A', marginBottom: 6 }}>Citizen / {page}</div>
        <p style={{ margin: 0, color: '#5f7492', fontSize: 13 }}>This citizen feature is coming soon. Use the sidebar to navigate to available services.</p>
      </div>
    </div>
  );
}
// ── Main PortalAccess component ───────────────────────────────────────────────
export default function PortalAccess() {
  const [route, setRouteState] = useState(parseHash());
  const [nowTs, setNowTs] = useState(Date.now());
  const { lastUpdated, newAlerts } = useLiveAQI();
  const [portalData, setPortalData] = useState({
    aqi: { stations: [] },
    aqiAll: { stations: [] },
    alerts: { alerts: [] },
    industries: { industries: [] },
    rivers: { rivers: [] },
    waterStations: { stations: [] },
    waterQualityStations: { stations: [] },
    noiseStations: { stations: [] },
    limits: [],
  });
  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem('prithvinet.portal.session');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onHash = () => setRouteState(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let disposed = false;

    const loadPortalData = async () => {
      const [aqi, aqiAll, alerts, industries, rivers, waterStations, waterQualityStations, noiseStations, limits] = await Promise.all([
        fetchPortalJson('/api/aqi'),
        fetchPortalJson('/api/aqi/all'),
        fetchPortalJson('/api/alerts'),
        fetchPortalJson('/api/industries'),
        fetchPortalJson('/api/rivers'),
        fetchPortalJson('/api/water-stations'),
        fetchPortalJson('/api/water-quality-stations'),
        fetchPortalJson('/api/noise-stations'),
        fetchPortalJson('/api/limits'),
      ]);

      if (disposed) return;
      setPortalData((prev) => ({
        aqi: aqi || prev.aqi,
        aqiAll: aqiAll || prev.aqiAll,
        alerts: alerts || prev.alerts,
        industries: industries || prev.industries,
        rivers: rivers || prev.rivers,
        waterStations: waterStations || prev.waterStations,
        waterQualityStations: waterQualityStations || prev.waterQualityStations,
        noiseStations: noiseStations || prev.noiseStations,
        limits: limits || prev.limits,
      }));
    };

    void loadPortalData();
    const id = setInterval(() => {
      void loadPortalData();
    }, 30000);

    return () => {
      disposed = true;
      clearInterval(id);
    };
  }, []);

  const effective = useMemo(() => {
    const { portal, page } = route;

    if (portal === 'citizen') return { kind: 'citizen', page: page || 'home' };
    if (portal === 'drishti') return { kind: 'drishti' };

    // Per-portal branded login: #/admin/login, #/officer/login, etc.
    if (page === 'login' && PORTAL_LOGIN_META[portal]) {
      // Already logged in with matching role → go straight to dashboard
      if (session?.role && ROLE_META[session.role]?.root === portal) {
        const meta = ROLE_META[session.role];
        setRoute(meta.root, meta.defaultPage);
        return { kind: 'loading' };
      }
      return { kind: 'portal-login', portalKey: portal };
    }

    // Generic portal selector: #/portal-login
    if (portal === 'portal-login' || !portal) return { kind: 'generic-login' };

    // No session — show per-portal login if portal key is known, else generic
    if (!session?.role || !ROLE_META[session.role]) {
      if (PORTAL_LOGIN_META[portal]) return { kind: 'portal-login', portalKey: portal };
      return { kind: 'generic-login' };
    }

    const meta = ROLE_META[session.role];
    if (portal !== meta.root) {
      // Request is for a different portal than the current session — show login for the requested portal
      if (PORTAL_LOGIN_META[portal]) return { kind: 'portal-login', portalKey: portal };
      return { kind: 'generic-login' };
    }
    if (!meta.pages.includes(page)) {
      setRoute(meta.root, meta.defaultPage);
      return { kind: 'loading' };
    }

    return { kind: 'portal', role: session.role, meta, page };
  }, [route, session]);

  const onLogin = (user) => {
    const newSession = { role: user.role, email: user.email };
    setSession(newSession);
    localStorage.setItem('prithvinet.portal.session', JSON.stringify(newSession));
    const meta = ROLE_META[user.role];
    setRoute(meta.root, meta.defaultPage);
  };

  const onLogout = () => {
    localStorage.removeItem('prithvinet.portal.session');
    setSession(null);
    setRoute('portal-login', '');
  };

  if (effective.kind === 'loading') {
    return <div style={{ minHeight: '100vh', background: '#F4F7FB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5f7492', fontSize: 14 }}>Redirecting…</div>;
  }

  if (effective.kind === 'drishti') {
    return (
      <div style={{ minHeight: '100vh', background: '#F4F7FB' }}>
        <GovBanner />
        <div className="gov-topbar" style={{ background: '#12243F' }}>
          <div className="portal-title" style={{ color: '#00D9FF', fontWeight: 800 }}>🤖 Drishti EDSS — AI Decision Support System</div>
          <div style={{ flex: 1 }} />
          <button onClick={() => { window.location.hash = ''; }} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 6, padding: '5px 14px', fontSize: 12, cursor: 'pointer' }}>← Home</button>
          <button onClick={() => setRoute('portal-login', '')} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 6, padding: '5px 14px', fontSize: 12, cursor: 'pointer' }}>Portal Login</button>
        </div>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
          <div style={{ background: '#12243F', borderRadius: 12, padding: '18px 24px', marginBottom: 20, color: '#fff', display: 'flex', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#00D9FF', marginBottom: 4 }}>CECB · Chhattisgarh · PrithviNet</div>
              <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>Drishti Environmental Decision Support System</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 6, lineHeight: 1.65 }}>
                AI-powered scenario simulation platform for environmental governance. Model AQI impact of industrial events,
                festivals, and policy interventions across all 33 districts of Chhattisgarh.
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'center' }}>
              {[
                ['AQI Impact Simulation', '🌫️'],
                ['Confidence-weighted Forecasting', '📊'],
                ['District Policy Modelling', '🗺️'],
                ['Festival & Event Analysis', '🎆'],
              ].map(([feat, icon]) => (
                <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
                  <span>{icon}</span><span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
          <FestivalSimulator />
        </div>
      </div>
    );
  }

  if (effective.kind === 'portal-login') {
    return <PortalLoginPage portalKey={effective.portalKey} onLogin={onLogin} />;
  }

  if (effective.kind === 'generic-login') {
    return <GenericLoginPage onLogin={onLogin} />;
  }

  if (effective.kind === 'citizen') {
    return (
      <div className="min-h-screen bg-primary text-textPrimary portal-theme-citizen">
        <GovBanner />
        <div className="gov-topbar">
          <div className="portal-title">👤 Citizen Portal</div>
          <div style={{ flex: 1 }} />
          <button onClick={() => { window.location.hash = ''; }} className="text-xs px-2 py-1 border border-white/15 rounded">← Home</button>
          <button onClick={() => setRoute('portal-login', '')} className="text-xs px-2 py-1 border border-white/15 rounded">Portal Login</button>
        </div>
        <div style={{ display: 'flex', minHeight: 'calc(100vh - 95px)' }}>
          <aside className="gov-sidebar">
            <div className="sidebar-header">
              <div className="gov-header-text">Public Access</div>
              <div style={{ color: '#fff', fontWeight: 700, marginTop: 4 }}>Citizen Services</div>
            </div>
            {[['home','🏠 Home'],['story','🫁 My Air Story'],['air','🌫️ Air Quality'],['report','📝 Report Pollution'],['track','📍 Track Report'],['map','🗺️ Live Map']].map(([p, label]) => (
              <button
                key={p}
                onClick={() => setRoute('citizen', p)}
                className={`nav-item ${effective.page === p ? 'active' : ''}`}
                style={{ width: '100%', textAlign: 'left', background: 'transparent', borderTop: 'none', borderRight: 'none', borderBottom: 'none' }}
              >
                {label}
              </button>
            ))}
          </aside>
          <main style={{ flex: 1, padding: '16px 24px', overflowY: 'auto' }}>
            <div className="page-enter">{renderCitizenPage(effective.page, portalData)}</div>
          </main>
        </div>
      </div>
    );
  }

  // Role-based portal
  const { meta, role, page } = effective;
  const secondsAgo = Math.floor((nowTs - new Date(lastUpdated).getTime()) / 1000);
  const showRefresh = role === 'SUPER_ADMIN' || role === 'REGIONAL_OFFICER' || role === 'MONITORING_TEAM';
  const roleThemeClass =
    role === 'SUPER_ADMIN' ? 'portal-theme-admin' :
    role === 'REGIONAL_OFFICER' ? 'portal-theme-officer' :
    role === 'MONITORING_TEAM' ? 'portal-theme-monitoring' :
    role === 'INDUSTRY_USER' ? 'portal-theme-industry' :
    'portal-theme-admin';

  return (
    <div className={`min-h-screen bg-primary text-textPrimary ${roleThemeClass}`}>
      <GovBanner />
      <div className="gov-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>{PORTAL_LOGIN_META[meta.root]?.emoji}</span>
          <div className="portal-title">{meta.label} Portal</div>
        </div>
        <div style={{ flex: 1 }} />
        <div className="live-badge">
          <span className="live-dot" />
          <span>LIVE</span>
          <span className="last-updated">· Updated {Math.max(secondsAgo, 0)}s ago</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { window.location.hash = ''; }} className="text-xs px-2 py-1 border border-white/15 rounded">← Home</button>
          {showRefresh && <RefreshButton variant="with-label" size="sm" />}
          <button onClick={() => setRoute('citizen', 'home')} className="text-xs px-2 py-1 border border-white/15 rounded">Citizen</button>
          <button onClick={onLogout} className="text-xs px-2 py-1 border border-red-400/30 text-red-300 rounded">Logout</button>
        </div>
      </div>

      <div style={{ display: 'flex', minHeight: 'calc(100vh - 95px)' }}>
        <aside className="gov-sidebar">
          <div className="sidebar-header">
            <div className="gov-header-text">Portal Navigation</div>
            <div style={{ color: '#fff', fontWeight: 700, marginTop: 4 }}>{meta.label}</div>
          </div>
          {meta.pages.map((p) => {
            const isActive = page === p;
            const showBadge = (role === 'SUPER_ADMIN' || role === 'REGIONAL_OFFICER') && p === 'alerts' && newAlerts.length > 0;
            const label = PAGE_LABELS[role]?.[p] ?? p;
            return (
              <button
                key={p}
                onClick={() => setRoute(meta.root, p)}
                className={`nav-item ${isActive ? 'active' : ''}`}
                style={{ width: '100%', textAlign: 'left', background: 'transparent', borderTop: 'none', borderRight: 'none', borderBottom: 'none' }}
              >
                {label}
                {showBadge && <span className="nav-badge badge-new">{newAlerts.length}</span>}
              </button>
            );
          })}
        </aside>

        <main style={{ flex: 1, padding: '16px 24px', overflowY: 'auto' }}>
          <div className="page-enter">{renderPortalPage(role, page, portalData)}</div>
        </main>
      </div>
    </div>
  );
}

