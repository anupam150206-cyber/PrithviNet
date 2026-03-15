import React, { useEffect, useRef, useState } from 'react';

interface StatCardProps {
  label: string;
  value: number;
  subText?: string;
  color?: string;
  unit?: string;
  trend?: 'up' | 'down' | 'stable';
  isUpdated?: boolean;
  onClick?: () => void;
}

function useCountUp(target: number, duration: number = 800) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef<number | null>(null);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    startRef.current = null;

    function step(ts: number) {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (progress < 1) requestAnimationFrame(step);
      else prevRef.current = target;
    }

    requestAnimationFrame(step);
  }, [target, duration]);

  return display;
}

const TrendArrow = ({ trend }: { trend: 'up' | 'down' | 'stable' }) => {
  if (trend === 'up') return <span style={{ color: 'var(--status-critical)', fontSize: 12 }}>▲</span>;
  if (trend === 'down') return <span style={{ color: 'var(--aqi-good)', fontSize: 12 }}>▼</span>;
  return <span style={{ color: 'var(--gov-muted)', fontSize: 12 }}>—</span>;
};

export function StatCard({ label, value, subText, color, unit, trend, isUpdated, onClick }: StatCardProps) {
  const displayValue = useCountUp(value);

  return (
    <div
      className={`stat-card ${isUpdated ? 'data-updated' : ''} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color: color || 'var(--gov-text)' }}>
        {displayValue.toLocaleString()}
        {unit && <span style={{ fontSize: 18, fontWeight: 400, color: 'var(--gov-muted)', marginLeft: 4 }}>{unit}</span>}
      </div>
      {(subText || trend) && (
        <div className="stat-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {trend && <TrendArrow trend={trend} />}
          {subText}
        </div>
      )}
    </div>
  );
}
