import React, { useEffect, useMemo, useState } from 'react';

const CPCB_SAFE_LIMIT = 60;
const CIGARETTE_DIVISOR = 22;

function getBannerStyle(pm25) {
  if (pm25 <= 30) return { bg: '#dcfce7', text: '#166534', accent: '#16a34a', category: 'Good' };
  if (pm25 <= 60) return { bg: '#fef9c3', text: '#854d0e', accent: '#ca8a04', category: 'Satisfactory' };
  if (pm25 <= 90) return { bg: '#ffedd5', text: '#9a3412', accent: '#ea580c', category: 'Moderate' };
  if (pm25 <= 120) return { bg: '#fee2e2', text: '#991b1b', accent: '#dc2626', category: 'Poor' };
  return { bg: '#fae8ff', text: '#6b21a8', accent: '#9333ea', category: 'Very Poor' };
}

function toSafeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function CitizenBreathBanner({ currentPM25, cityName = 'Bhilai', aqiCategory, lastUpdated }) {
  const pm25 = toSafeNumber(currentPM25);
  const style = getBannerStyle(pm25);
  const isClean = pm25 <= 30;
  const isWarning = pm25 > 120;
  const cigarettes = isClean ? '0.0' : (pm25 / CIGARETTE_DIVISOR).toFixed(1);
  const xFactor = (pm25 / CPCB_SAFE_LIMIT).toFixed(1);
  const resolvedCategory = aqiCategory || style.category;

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const headline = useMemo(() => {
    if (isClean) {
      return `Air is clean in ${cityName} today. Great day to be outside.`;
    }
    const warningPrefix = isWarning ? '⚠️ ' : '';
    return `${warningPrefix}You are breathing ${cigarettes} passive cigarettes today in ${cityName}.`;
  }, [isClean, isWarning, cigarettes, cityName]);

  const subline = isClean
    ? `PM2.5 is ${pm25.toFixed(1)} µg/m³ — within the CPCB safe limit of 60 µg/m³`
    : `PM2.5 is ${pm25.toFixed(1)} µg/m³ — ${xFactor}× the CPCB safe limit of 60 µg/m³`;

  const updatedText = lastUpdated || new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <div
      style={{
        width: '100%',
        background: style.bg,
        borderBottom: `2px solid ${style.accent}`,
        padding: isMobile ? '12px 14px' : '14px 28px',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        gap: isMobile ? 8 : 24,
        minHeight: 80,
        boxSizing: 'border-box',
      }}
      role="status"
      aria-live="polite"
    >
      {/* LEFT — big number */}
      {!isMobile && (
        <div style={{ minWidth: 140, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center' }}>
          {isClean ? (
            <div style={{ fontSize: 44, lineHeight: 1, color: style.accent }} aria-label="Clean air">
              🍃
            </div>
          ) : (
            <div style={{ fontSize: 48, lineHeight: 1, fontWeight: 800, color: style.accent }}>{cigarettes}</div>
          )}
          <div style={{ marginTop: 4, fontSize: 12, color: style.text, opacity: 0.75 }}>
            {isClean ? 'clean air today' : 'passive cigarettes today'}
          </div>
        </div>
      )}

      {/* CENTRE — headline */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: style.text, lineHeight: 1.35 }}>{headline}</div>
        <div style={{ marginTop: 4, fontSize: 12, color: style.text, opacity: 0.78, lineHeight: 1.35 }}>{subline}</div>
      </div>

      {/* RIGHT — badge + timestamp */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMobile ? 'flex-start' : 'flex-end', justifyContent: 'center', gap: 4 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '5px 12px',
            borderRadius: 999,
            background: style.accent,
            color: '#ffffff',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 0.2,
            whiteSpace: 'nowrap',
          }}
        >
          {resolvedCategory}
        </span>
        <div style={{ fontSize: 11, color: style.text, opacity: 0.7 }}>Last updated: {updatedText}</div>
      </div>
    </div>
  );
}
