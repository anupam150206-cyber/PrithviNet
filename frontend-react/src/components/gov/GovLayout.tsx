// frontend-react/src/components/gov/GovLayout.tsx
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AshokaChakra from './AshokaChakra';
import LanguageSwitcher from './LanguageSwitcher';
import { useAuthStore } from '../../stores/authStore';

interface Crumb {
  label: string;
  href?: string;
}

interface Props {
  breadcrumbs?: Crumb[];
  children: React.ReactNode;
}

const NAV = [
  { key: 'dashboard', to: '/dashboard', roles: ['super_admin', 'regional_officer', 'monitoring_team', 'industry_user'] },
  { key: 'monitoring', to: '/monitoring', roles: ['super_admin', 'regional_officer', 'monitoring_team'] },
  { key: 'compliance', to: '/compliance', roles: ['super_admin', 'regional_officer'] },
  { key: 'industries', to: '/industries', roles: ['super_admin', 'regional_officer'] },
  { key: 'alerts', to: '/alerts', roles: ['super_admin', 'regional_officer', 'monitoring_team'] },
  { key: 'reports', to: '/reports', roles: ['super_admin', 'regional_officer'] },
  { key: 'edss', to: '/edss-copilot', roles: ['super_admin', 'regional_officer'] },
  { key: 'citizen', to: '/citizen', roles: ['citizen'] },
  { key: 'admin', to: '/admin', roles: ['super_admin'] },
] as const;

export default function GovLayout({ breadcrumbs = [], children }: Props) {
  const { t } = useTranslation();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const role = user?.role ?? 'citizen';

  const links = NAV.filter((n) => (n.roles as readonly string[]).includes(role));

  return (
    <div>
      <a href="#main-content" className="sr-only focus:not-sr-only">Skip to main content</a>
      <div className="gov-tribar" />
      <header className="gov-header">
        <div className="gov-header-inner">
          <div className="gov-header-emblem">
            <AshokaChakra size={40} />
            <div>
              <p className="gov-header-name">Government of Chhattisgarh · CECB</p>
              <p className="gov-header-org">PrithviNet</p>
              <p className="gov-header-name-hi gov-hi">पृथ्वीनेट</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <div className="text-xs text-white/90">
              <div>{user?.name ?? 'Citizen User'}</div>
              <div className="uppercase tracking-wide">{role}</div>
            </div>
            <button aria-label="Logout" onClick={logout} className="gov-btn gov-btn-outline" style={{ color: '#fff', borderColor: '#ffffff66', background: 'transparent' }}>
              Logout
            </button>
          </div>
        </div>
      </header>
      <nav className="gov-navbar" aria-label="Primary navigation">
        <div className="gov-navbar-inner">
          {links.map((item) => {
            const active = location.pathname.startsWith(item.to);
            return (
              <Link key={item.key} to={item.to} className={`gov-nav-link ${active ? 'active' : ''}`} aria-label={t(`nav.${item.key}`)}>
                {t(`nav.${item.key}`)}
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="gov-breadcrumb">
        <div className="gov-breadcrumb-inner">
          {t('common.home')}
          {breadcrumbs.map((c) => (
            <span key={`${c.label}-${c.href || ''}`}>
              {' > '}
              {c.href ? <Link to={c.href}>{c.label}</Link> : c.label}
            </span>
          ))}
        </div>
      </div>
      <main id="main-content" className="gov-page">{children}</main>
      <footer className="gov-footer">
        <div className="gov-footer-inner">
          <span>{t('footer.nic')}</span>
          <span>{t('footer.accessibility')} | {t('footer.privacy')} | {t('footer.disclaimer')} | {t('footer.sitemap')} | {t('footer.contact')}</span>
        </div>
      </footer>
    </div>
  );
}
