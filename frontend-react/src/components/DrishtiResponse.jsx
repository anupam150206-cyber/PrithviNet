import React from 'react';

function deltaColor(delta) {
  if (delta < 0) return 'var(--compliant)';
  if (delta > 0) return 'var(--violation)';
  return 'var(--text-secondary)';
}

export default function DrishtiResponse({ response }) {
  if (!response) return null;

  const delta = Number(response.aqiDelta ?? 0);
  const baseline = Number(response.baseline ?? 0);
  const scenario = Number(response.scenario ?? 0);
  const confidence = Number(response.confidence ?? 0);

  return (
    <div style={{
      background: 'var(--surface-0)',
      border: '0.5px solid var(--surface-3)',
      borderRadius: 12,
      padding: '16px 20px',
      margin: '8px 0',
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gov-navy)', marginBottom: 8 }}>
        Drishti EDSS
      </div>

      <div style={{
        background: 'var(--surface-1)',
        borderRadius: 8,
        padding: '12px 16px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: 12,
        marginBottom: 12,
      }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>AQI Change</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: deltaColor(delta), lineHeight: 1.05 }}>
            {delta > 0 ? '+' : ''}{delta}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Before to After</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
            {baseline} to {scenario}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Confidence</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--watch)' }}>
            {confidence}%
          </div>
        </div>
      </div>

      <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
        {response.narrative}
      </div>

      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10 }}>
        {response.assumptions}
      </div>
    </div>
  );
}
