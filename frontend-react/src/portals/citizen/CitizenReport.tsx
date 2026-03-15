import React, { useMemo, useState } from 'react';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';
const CG_BOUNDS = {
  minLat: 17.78,
  maxLat: 24.1,
  minLon: 80.25,
  maxLon: 84.4,
};

function isWithinCg(lat: number, lon: number): boolean {
  return lat >= CG_BOUNDS.minLat && lat <= CG_BOUNDS.maxLat && lon >= CG_BOUNDS.minLon && lon <= CG_BOUNDS.maxLon;
}

function getDirectionLabel(deg: number): string {
  const labels = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(deg / 22.5) % 16;
  return labels[idx];
}

function WindDirectionLine({ degrees }: { degrees: number }) {
  return (
    <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: '50%',
          border: '1px solid #BFD3ED',
          background: '#F4F7FB',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        <div style={{ position: 'absolute', top: 4, left: '50%', transform: 'translateX(-50%)', fontSize: 10, color: '#5f7492', fontWeight: 700 }}>N</div>
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 2,
            height: 26,
            background: '#185FA5',
            transformOrigin: '50% 100%',
            transform: `translate(-50%, -100%) rotate(${degrees}deg)`,
            borderRadius: 3,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#0D3B7A',
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>
      <div style={{ fontSize: 12, color: '#2d4560' }}>
        <div style={{ fontWeight: 700, color: '#0D3B7A' }}>{Math.round(degrees)}° - {getDirectionLabel(degrees)}</div>
        <div style={{ color: '#5f7492', marginTop: 2 }}>Blue line indicates wind flow direction</div>
      </div>
    </div>
  );
}

function getStatusBadge(statusRaw: string) {
  const status = (statusRaw || '').toUpperCase();
  if (status === 'RECEIVED' || status === 'OPEN') {
    return { bg: '#185FA518', border: '#185FA540', color: '#185FA5', label: statusRaw || 'Received' };
  }
  if (status === 'ACKNOWLEDGED') {
    return { bg: '#D4A01718', border: '#D4A01740', color: '#996200', label: statusRaw };
  }
  if (status === 'RESOLVED' || status === 'CLOSED') {
    return { bg: '#1D9E7518', border: '#1D9E7540', color: '#1D9E75', label: statusRaw };
  }
  if (status === 'ESCALATED') {
    return { bg: '#C0000014', border: '#C0000030', color: '#C00000', label: statusRaw };
  }
  return { bg: '#5f749218', border: '#5f749240', color: '#5f7492', label: statusRaw || 'Unknown' };
}

export default function CitizenReport() {
  const [step, setStep] = useState(1);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [pollutionType, setPollutionType] = useState('Air');
  const [description, setDescription] = useState('');
  const [windDirection, setWindDirection] = useState(180);
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [usingGps, setUsingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [trackToken, setTrackToken] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackResult, setTrackResult] = useState<any>(null);
  const [trackError, setTrackError] = useState('');

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  const locationValid = useMemo(() => {
    if (!lat || !lng || Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) return false;
    return isWithinCg(parsedLat, parsedLng);
  }, [lat, lng, parsedLat, parsedLng]);

  const detailsValid = useMemo(() => description.trim().length >= 15, [description]);

  const useGps = () => {
    setError('');
    setMessage('');
    if (!navigator?.geolocation) {
      setError('Geolocation is not supported in this browser. Please enter coordinates manually.');
      return;
    }

    setUsingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(String(pos.coords.latitude.toFixed(4)));
        setLng(String(pos.coords.longitude.toFixed(4)));
        setUsingGps(false);
      },
      () => {
        setUsingGps(false);
        setError('Unable to fetch GPS location. Please allow location access or enter coordinates manually.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const goNextFromLocation = () => {
    if (!locationValid) {
      setError('Please provide a valid location within Chhattisgarh before proceeding.');
      return;
    }
    setError('');
    setStep(2);
  };

  const goNextFromDetails = () => {
    if (!detailsValid) {
      setError('Please provide at least 15 characters describing the incident.');
      return;
    }
    setError('');
    setStep(3);
  };

  const submit = async () => {
    setError('');
    setMessage('');

    if (!locationValid) {
      setError('Location is invalid or outside Chhattisgarh.');
      setStep(1);
      return;
    }
    if (!detailsValid) {
      setError('Incident description is too short.');
      setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      const body = {
        description: `[${pollutionType}] ${description.trim()}`,
        lat: parsedLat,
        lon: parsedLng,
        wind_dir_input: windDirection,
      };

      const r = await fetch(`${API_BASE}/api/whistleblower`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setError('Submission failed. Please try again in a moment.');
        return;
      }
      if (data?.status === 'rejected') {
        setError(data?.reason || 'Report was rejected due to invalid location.');
        setStep(1);
        return;
      }

      setToken(data?.token || '');
      setTrackToken(data?.token || '');
      setTrackResult(null);
      setTrackError('');
      setMessage(data?.message || 'Report submitted successfully.');
    } catch {
      setError('Unable to connect to server. Please check backend and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyToken = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setMessage('Token copied to clipboard.');
    } catch {
      setMessage('Could not copy automatically. Please copy token manually.');
    }
  };

  const trackComplaint = async () => {
    const normalized = trackToken.trim().toUpperCase();
    setTrackError('');
    setTrackResult(null);
    if (!normalized || normalized.length < 8) {
      setTrackError('Enter a valid report token to track complaint status.');
      return;
    }

    setTrackLoading(true);
    try {
      const r = await fetch(`${API_BASE}/api/whistleblower/track/${normalized}`);
      const data = await r.json().catch(() => ({ status: 'not_found' }));
      setTrackResult(data);
      if (!r.ok || data?.status === 'not_found') {
        setTrackError('No complaint found for this token. Please verify and try again.');
      }
    } catch {
      setTrackError('Unable to fetch complaint status right now. Please try again.');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="space-y-4" style={{ maxWidth: 900 }}>
      <div className="gov-card" style={{ borderTop: '3px solid #185FA5', padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#0D3B7A' }}>Citizen Pollution Report</div>
          <div style={{ fontSize: 12, color: '#5f7492' }}>Step {step} of 3</div>
        </div>
        <div style={{ width: '100%', height: 8, marginTop: 10, background: '#E6EEF9', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: 'linear-gradient(90deg,#0D3B7A,#378ADD)', width: `${(step / 3) * 100}%`, transition: 'width 0.2s ease' }} />
        </div>
      </div>

      {error && (
        <div className="gov-card" style={{ borderTop: '3px solid #C00000', padding: 14, color: '#8C0000', fontSize: 13 }}>
          {error}
        </div>
      )}

      {message && (
        <div className="gov-card" style={{ borderTop: '3px solid #1D9E75', padding: 14, color: '#1D9E75', fontSize: 13 }}>
          {message}
        </div>
      )}

      {step === 1 && (
        <div className="gov-card" style={{ padding: 18 }}>
          <h3 style={{ margin: 0, marginBottom: 12, fontSize: 16, color: '#0D3B7A', fontWeight: 700 }}>Step 1 - Incident Location</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <button onClick={useGps} disabled={usingGps} className="gov-btn">
              {usingGps ? 'Fetching GPS...' : 'Use My GPS'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 4 }}>Latitude</label>
              <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="e.g. 21.2514" className="app-select" style={{ width: '100%', minWidth: 0 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 4 }}>Longitude</label>
              <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="e.g. 81.6296" className="app-select" style={{ width: '100%', minWidth: 0 }} />
            </div>
          </div>

          <div style={{ marginTop: 10, fontSize: 12, color: locationValid ? '#1D9E75' : '#5f7492' }}>
            CG range: lat {CG_BOUNDS.minLat}-{CG_BOUNDS.maxLat}, lng {CG_BOUNDS.minLon}-{CG_BOUNDS.maxLon}
          </div>

          <div style={{ marginTop: 14 }}>
            <button onClick={goNextFromLocation} className="gov-btn">Next</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="gov-card" style={{ padding: 18 }}>
          <h3 style={{ margin: 0, marginBottom: 12, fontSize: 16, color: '#0D3B7A', fontWeight: 700 }}>Step 2 - Incident Details</h3>

          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 4 }}>Pollution Type</label>
          <select value={pollutionType} onChange={(e) => setPollutionType(e.target.value)} className="app-select" style={{ width: '100%', marginBottom: 12 }}>
            <option>Air</option>
            <option>Water</option>
            <option>Noise</option>
            <option>Solid Waste</option>
            <option>Chemical</option>
          </select>

          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 4 }}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            style={{ width: '100%', minHeight: 120, background: '#fff', border: '1px solid #D3DEEF', borderRadius: 8, padding: '10px 12px', color: '#12243F', outline: 'none' }}
            placeholder="Describe what happened, where exactly, and when."
          />
          <div style={{ fontSize: 11, color: '#5f7492', textAlign: 'right', marginTop: 4 }}>{description.length}/500 (minimum 15)</div>

          <div style={{ marginTop: 12 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 6 }}>
              Wind Direction {windDirection}° ({getDirectionLabel(windDirection)})
            </label>
            <input type="range" min="0" max="360" value={windDirection} onChange={(e) => setWindDirection(Number(e.target.value))} style={{ width: '100%', accentColor: '#185FA5' }} />
            <WindDirectionLine degrees={windDirection} />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button onClick={() => setStep(1)} className="gov-btn-outline">Back</button>
            <button onClick={goNextFromDetails} className="gov-btn">Next</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="gov-card" style={{ padding: 18 }}>
          <h3 style={{ margin: 0, marginBottom: 12, fontSize: 16, color: '#0D3B7A', fontWeight: 700 }}>Step 3 - Privacy and Submit</h3>
          <div style={{ fontSize: 13, color: '#2d4560', background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 8, padding: 12, lineHeight: 1.65 }}>
            ✓ Cryptographic tokenization<br />
            ✓ Identity protected (anonymous workflow)<br />
            ✓ Track status using secure token
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button onClick={() => setStep(2)} className="gov-btn-outline">Back</button>
            <button onClick={submit} disabled={submitting} className="gov-btn">
              {submitting ? 'Submitting...' : 'Submit Anonymous Report'}
            </button>
          </div>

          {token && (
            <div style={{ marginTop: 14, background: '#E8F7F2', border: '1px solid #1D9E7540', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 11, color: '#5f7492' }}>Your report token</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#138808', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', letterSpacing: '0.03em', marginTop: 2 }}>
                {token}
              </div>
              <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button onClick={copyToken} className="gov-btn">Copy Token</button>
                <button
                  onClick={() => {
                    setStep(1);
                    setDescription('');
                    setToken('');
                    setMessage('Ready for a new report.');
                  }}
                  className="gov-btn-outline"
                >
                  New Report
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="gov-card" style={{ padding: 18, borderTop: '3px solid #185FA5' }}>
        <h3 style={{ margin: 0, marginBottom: 10, fontSize: 16, color: '#0D3B7A', fontWeight: 700 }}>Track Existing Report</h3>
        <div style={{ fontSize: 12, color: '#5f7492', marginBottom: 10 }}>Enter your report token (12 chars) to check complaint status.</div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            value={trackToken}
            onChange={(e) => setTrackToken(e.target.value.toUpperCase())}
            placeholder="Enter report token"
            className="app-select"
            style={{ flex: 1, minWidth: 240, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
          />
          <button onClick={trackComplaint} disabled={trackLoading} className="gov-btn">
            {trackLoading ? 'Checking...' : 'Track Status'}
          </button>
        </div>

        {trackError && (
          <div style={{ marginTop: 10, fontSize: 12, color: '#8C0000', background: '#FFF1F1', border: '1px solid #F2C2C2', borderRadius: 6, padding: '8px 10px' }}>
            {trackError}
          </div>
        )}

        {trackResult && trackResult.status !== 'not_found' && (
          <div style={{ marginTop: 12, background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 11, color: '#5f7492' }}>Status</div>
            <div style={{ marginTop: 6 }}>
              {(() => {
                const badge = getStatusBadge(trackResult.status);
                return (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color, borderRadius: 999, padding: '4px 10px' }}>
                    ● {badge.label}
                  </span>
                );
              })()}
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: '#2d4560', lineHeight: 1.55 }}>
              <div><strong>Token:</strong> {trackResult.token || trackToken}</div>
              {trackResult.routed_to && <div><strong>Routed To:</strong> {trackResult.routed_to}</div>}
              {(trackResult.lat != null && trackResult.lon != null) && <div><strong>Location:</strong> {Number(trackResult.lat).toFixed(4)}, {Number(trackResult.lon).toFixed(4)}</div>}
              {trackResult.description && <div><strong>Description:</strong> {trackResult.description}</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
