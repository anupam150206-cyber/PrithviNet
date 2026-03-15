import React from 'react';

const quickStats = [
  { label: 'Air Quality Stations', value: '150+' },
  { label: 'Industries Monitored', value: '1,200+' },
  { label: 'Polluted River Stretches', value: '38' },
  { label: 'District Coverage', value: '33 Districts' },
];

const notices = [
  {
    title: 'Public Notice: Annual Environmental Compliance Report 2024-25 submitted to MoEFCC',
    date: '14 March 2025',
  },
  {
    title: 'Advisory: High PM2.5 levels observed in Bhilai-Durg corridor — citizens advised to minimize outdoor exposure',
    date: '12 March 2025',
  },
  {
    title: 'Tender: Procurement of continuous ambient air quality monitoring stations — Raipur, Bilaspur',
    date: '08 March 2025',
  },
];

const services = [
  {
    title: 'Live Environmental Dashboard',
    desc: 'District-wise live tracking of AQI, water quality, industry compliance, and anomaly alerts.',
  },
  {
    title: 'AI-Powered Forecast & Copilot',
    desc: 'Short-term AQI forecasting, confidence intervals, what-if scenario simulation, and risk advisories.',
  },
  {
    title: 'Industry Green Score System',
    desc: 'View compliance trends, violations, environmental green score summaries and penalty records.',
  },
  {
    title: 'Integrated Noise & Water Monitoring',
    desc: 'CPCB-standard noise level analysis and river water quality tracking across 38 polluted stretches.',
  },
];

const portalCards = [
  { emoji: '🛡️', name: 'Admin Control', role: 'SYSTEM ADMIN', desc: 'State-level governance controls, escalation workflows, and compliance supervision.', badge: 'Governance', hash: '/admin/dashboard' },
  { emoji: '👮', name: 'Field Officer', role: 'DISTRICT OFFICER', desc: 'District inspection tasks, notices, and closure reporting for active alerts.', badge: 'Enforcement', hash: '/officer/dashboard' },
  { emoji: '🧪', name: 'Monitoring Lab', role: 'LAB MONITORING', desc: 'Station data validation, anomaly review, and quality assurance submissions.', badge: 'Monitoring', hash: '/monitoring/dashboard' },
  { emoji: '🏭', name: 'Industry Portal', role: 'INDUSTRY USER', desc: 'Green score trend, compliance actions, and emissions performance tracking.', badge: 'Compliance', hash: '/industry/dashboard' },
  { emoji: '👤', name: 'Citizen Portal', role: 'PUBLIC USER', desc: 'Anonymous reporting, grievance tracking, and public environmental advisories.', badge: 'Citizen', hash: '/citizen/home' },
  { emoji: '🤖', name: 'Drishti EDSS', role: 'AI DECISION SUPPORT', desc: 'Scenario simulation with AQI delta, confidence, and district-level intervention guidance.', badge: 'AI Ready', hash: '/drishti' },
];

export default function CecbLandingPage({ onEnterDashboard, onOpenPortalLogin }) {
  const navigate = (hash) => { window.location.hash = hash; };

  return (
    <div className="cecb-landing">
      <main id="main" className="cecb-main">

      {/* ── Hero ──────────────────────────────────────────────── */}
      <header className="cecb-hero landing-reveal">
        <div className="cecb-hero-content">
          <p className="cecb-kicker">Government of Chhattisgarh</p>
          <h1>Chhattisgarh Environment<br />Conservation Board</h1>
          <p>
            Integrated environmental intelligence platform for clean air, safe water, and pollution control governance across Chhattisgarh.
          </p>
          <div className="cecb-hero-highlights" aria-label="Key capabilities">
            <span>Real-time AQI</span>
            <span>Water Quality Tracking</span>
            <span>Industrial Compliance</span>
          </div>
          <div className="cecb-cta-row">
            <button type="button" className="gov-btn" onClick={onEnterDashboard}>
              🖥 Enter Unified Dashboard
            </button>
            <button type="button" className="gov-btn-outline" onClick={() => navigate('/citizen/home')}>
              👤 Citizen Services
            </button>
            <button type="button" className="gov-btn-outline" onClick={() => (onOpenPortalLogin ? onOpenPortalLogin() : navigate('/portal-login'))}>
              🔐 Login
            </button>
          </div>
        </div>
        <div className="cecb-hero-emblem" aria-hidden="true">
          <img
            src="/cecb-logo.png?v=20260314"
            alt="Chhattisgarh Environment Conservation Board logo"
            className="cecb-hero-logo"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/cecb-logo.svg?v=20260314';
            }}
          />
        </div>
      </header>

      {/* ── Stats strip ───────────────────────────────────────── */}
      <section className="cecb-strip landing-reveal delay-1">
        {quickStats.map((item) => (
          <article className="cecb-strip-card" key={item.label}>
            <div className="cecb-strip-value">{item.value}</div>
            <div className="cecb-strip-label">{item.label}</div>
          </article>
        ))}
      </section>

      {/* ── Digital Services ──────────────────────────────────── */}
      <section className="cecb-services landing-reveal delay-2">
        <div className="section-head">
          <h2>Digital Public Services</h2>
          <p>Citizen-first monitoring, enforcement, and transparency services.</p>
        </div>
        <div className="cecb-grid">
          {services.map((service) => (
            <article className="cecb-service-card" key={service.title}>
              <h3>{service.title}</h3>
              <p>{service.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Official Notices ──────────────────────────────────── */}
      <section className="cecb-notice landing-reveal delay-3">
        <div className="section-head">
          <h2>Official Notices</h2>
          <p>Latest instructions and advisories for field teams, industries, and citizens.</p>
        </div>
        <ul>
          {notices.map((note) => (
            <li key={note.title}>
              <div className="cecb-notice-title">{note.title}</div>
              <div className="cecb-notice-date">{note.date}</div>
            </li>
          ))}
        </ul>
        <div className="cecb-notice-actions">
          <button type="button" className="gov-btn-outline">View All Notifications</button>
        </div>
      </section>

      {/* ── Portal Access Grid ────────────────────────────────── */}
      <section className="cecb-portals landing-reveal delay-4">
        <div className="section-head">
          <h2>Portal Access</h2>
          <p>Secure entry points for administration, enforcement, industry, and citizen engagement.</p>
        </div>
        <div className="cecb-portal-grid">
          {portalCards.map((card) => (
            <article className="cecb-portal-card" key={card.name}>
              <div className="portal-card-top">
                <span className="portal-emoji" aria-hidden="true">{card.emoji}</span>
                <div>
                  <div className="portal-name">{card.name}</div>
                  <div className="portal-role">{card.role}</div>
                </div>
              </div>
              <p className="portal-desc">{card.desc}</p>
              <div className="portal-card-footer">
                <span className="portal-badge">{card.badge}</span>
                <button
                  type="button"
                  className="portal-access-btn"
                  onClick={() => navigate(card.hash)}
                >
                  Open
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="cecb-footer">
        <span>Chhattisgarh Environment Conservation Board — Government of Chhattisgarh</span>
        <span>Best viewed in 1366x768 resolution or higher</span>
      </footer>
      </main>
    </div>
  );
}
