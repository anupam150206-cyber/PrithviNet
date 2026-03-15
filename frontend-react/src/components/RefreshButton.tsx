import React from 'react';
import { useRefresh } from '../hooks/useLiveData';

const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

interface RefreshButtonProps {
  variant?: 'icon-only' | 'with-label';
  size?: 'sm' | 'md';
}

export function RefreshButton({ variant = 'with-label', size = 'md' }: RefreshButtonProps) {
  const { isRefreshing, refresh } = useRefresh();

  return (
    <button
      onClick={refresh}
      className={`refresh-btn ${isRefreshing ? 'refresh-spinning' : ''}`}
      disabled={isRefreshing}
      title="Refresh data"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        background: 'transparent',
        border: '1px solid var(--gov-border)',
        borderRadius: '5px',
        color: isRefreshing ? 'var(--gov-muted)' : 'var(--gov-text)',
        cursor: isRefreshing ? 'not-allowed' : 'pointer',
        padding: size === 'sm' ? '5px 10px' : '7px 14px',
        fontSize: size === 'sm' ? '12px' : '13px',
        fontWeight: 600,
        transition: 'border-color 0.15s, color 0.15s',
      }}
    >
      <RefreshIcon />
      {variant === 'with-label' && (
        <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
      )}
    </button>
  );
}
