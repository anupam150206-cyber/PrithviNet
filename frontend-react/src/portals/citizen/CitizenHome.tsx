import React, { useState } from 'react';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';

function getApiBaseCandidates() {
  const bases: string[] = [];
  if (API_BASE) bases.push(API_BASE);
  bases.push('');
  if (!API_BASE && window.location.hostname === 'localhost') {
    bases.push('http://127.0.0.1:8000');
    bases.push('http://localhost:8000');
  }
  return Array.from(new Set(bases));
}

async function fetchCitizenJson(path: string, init?: RequestInit) {
  for (const base of getApiBaseCandidates()) {
    try {
      const r = await fetch(`${base}${path}`, init);
      const data = await r.json().catch(() => null);
      if (r.ok) return data;
      if (data) return { ...data, __httpOk: false };
    } catch {
      // Try next base URL candidate
    }
  }
  return null;
}

function getDirectionLabel(deg: number): string {
  const labels = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(deg / 22.5) % 16;
  return labels[idx];
}

function WindDirectionLine({ degrees }: { degrees: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
      <div style={{ width: 70, height: 70, borderRadius: '50%', border: '1px solid #BFD3ED', background: '#F7FAFD', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 4, left: '50%', transform: 'translateX(-50%)', fontSize: 10, fontWeight: 700, color: '#5f7492' }}>N</div>
        <div style={{ position: 'absolute', top: '50%', left: '50%', width: 2, height: 24, background: '#185FA5', transformOrigin: '50% 100%', transform: `translate(-50%, -100%) rotate(${degrees}deg)` }} />
        <div style={{ position: 'absolute', top: '50%', left: '50%', width: 8, height: 8, borderRadius: '50%', background: '#0D3B7A', transform: 'translate(-50%, -50%)' }} />
      </div>
      <div style={{ fontSize: 12, color: '#2d4560' }}>
        <div style={{ fontWeight: 700, color: '#0D3B7A' }}>{Math.round(degrees)}° - {getDirectionLabel(degrees)}</div>
        <div style={{ color: '#5f7492', marginTop: 2 }}>Wind direction helps officers estimate likely pollution movement.</div>
      </div>
    </div>
  );
}

export default function CitizenHome() {
  const CG_CENTER = { lat: 21.2514, lon: 81.6296 };
  const [aqiData, setAqiData] = useState<any>(null);
  const [loadingAqi, setLoadingAqi] = useState(false);
  const [trackToken, setTrackToken] = useState('');
  const [trackResult, setTrackResult] = useState<any>(null);
  const [reportType, setReportType] = useState('Air');
  const [description, setDescription] = useState('');
  const [windDir, setWindDir] = useState(180);
  const [submittedToken, setSubmittedToken] = useState('');
  const [notice, setNotice] = useState('');
  const [smsPhone, setSmsPhone] = useState('');
  const [smsNotice, setSmsNotice] = useState('');
  const [smsLoading, setSmsLoading] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLon, setManualLon] = useState('');

  const parseManualCoords = () => {
    const lat = Number(manualLat);
    const lon = Number(manualLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return { lat, lon };
  };

  const getCoords = async (allowFallback = true): Promise<{ lat: number; lon: number } | null> => {
    const manual = parseManualCoords();
    if (manual) return manual;
    if (!navigator?.geolocation) {
      if (allowFallback) {
        setNotice('Geolocation unavailable. Using Raipur center. You can enter manual coordinates for better accuracy.');
        return CG_CENTER;
      }
      return null;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => {
          if (allowFallback) {
            setNotice('Unable to fetch GPS location. Using Raipur center. You can enter manual coordinates for better accuracy.');
            resolve(CG_CENTER);
          } else {
            resolve(null);
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    });
  };

  const getAirStory = async () => {
    setLoadingAqi(true);
    setNotice('');
    try {
      const coords = await getCoords(true);
      if (!coords) {
        setNotice('Unable to determine location for air story.');
        return;
      }
      const data = await fetchCitizenJson(`/api/citizen/air-story?lat=${coords.lat}&lon=${coords.lon}`);
      if (!data) {
        setNotice('Unable to fetch air story right now. Please try again.');
        return;
      }
      if (data?.detail || data?.__httpOk === false || typeof data?.aqi !== 'number') {
        setNotice(data?.detail || 'Air story data is temporarily unavailable. Please try again in a minute.');
        setAqiData(null);
        return;
      }
      setAqiData(data);
    } catch {
      setNotice('Unable to fetch air story right now. Please try again.');
    } finally {
      setLoadingAqi(false);
    }
  };

  const trackComplaint = async () => {
    if (!trackToken || trackToken.trim().length < 8) {
      setNotice('Enter a valid report token to track complaint status.');
      return;
    }
    const data = await fetchCitizenJson(`/api/whistleblower/track/${trackToken.trim().toUpperCase()}`) || { status: 'not_found' };
    setTrackResult(data);
    setNotice('');
  };

  const submitAnonymous = async () => {
    if (!description.trim() || description.trim().length < 15) {
      setNotice('Please provide at least 15 characters in the report description.');
      return;
    }
    const coords = await getCoords(false);
    if (!coords) {
      setNotice('Unable to fetch GPS location. Enter manual coordinates to submit report.');
      return;
    }
    try {
      const body = {
        lat: coords.lat,
        lon: coords.lon,
        description: `[${reportType}] ${description.trim()}`,
        wind_dir_input: windDir,
      };
      const data = await fetchCitizenJson('/api/whistleblower', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      setSubmittedToken(data?.token || '');
      setNotice(data?.token ? 'Report submitted successfully.' : (data?.reason || 'Submission failed. Please try again.'));
    } catch {
      setNotice('Unable to submit report right now. Please try again.');
    }
  };

  const subscribeSms = async () => {
    if (!smsPhone.trim()) {
      setSmsNotice('Enter a mobile number to enable SMS alerts.');
      return;
    }
    setSmsLoading(true);
    try {
      const sanitized = smsPhone.replace(/\s+/g, '');
      const data = await fetchCitizenJson('/api/citizen/subscribe-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: sanitized, district: aqiData?.zone_name || 'Chhattisgarh', language: 'en' }),
      });
      if (!data) {
        setSmsNotice('Unable to enable SMS alerts right now.');
        return;
      }
      if (data?.detail) {
        setSmsNotice(data.detail);
        return;
      }
      setSmsNotice(`SMS alerts enabled for ${data?.subscription?.phone || sanitized}. Delivery: ${data?.delivery?.status || 'queued'}.`);
    } catch {
      setSmsNotice('Network error while enabling SMS alerts. Please try again.');
    } finally {
      setSmsLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 980 }}>
      <div className="gov-card" style={{ overflow: 'hidden' }}>
        <div className="gov-card-header">Citizen Services Overview</div>
        <div className="gov-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
          <div className="gov-metric-card"><div className="text-xs text-gov-muted">Public Access</div><div className="gov-metric-card-value">24x7</div></div>
          <div className="gov-metric-card"><div className="text-xs text-gov-muted">Complaint Routing</div><div className="gov-metric-card-value">Anonymous</div></div>
          <div className="gov-metric-card"><div className="text-xs text-gov-muted">Alert Channel</div><div className="gov-metric-card-value">SMS</div></div>
        </div>
      </div>

      <div className="gov-card" style={{ overflow: 'hidden' }}>
        <div className="gov-card-header">Location Input (Optional)</div>
        <div className="gov-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 6 }}>Latitude</label>
            <input value={manualLat} onChange={(e) => setManualLat(e.target.value)} placeholder="e.g. 21.2514" className="app-select" style={{ width: '100%', minWidth: 0 }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 6 }}>Longitude</label>
            <input value={manualLon} onChange={(e) => setManualLon(e.target.value)} placeholder="e.g. 81.6296" className="app-select" style={{ width: '100%', minWidth: 0 }} />
          </div>
        </div>
      </div>

      {notice && <div className="gov-alert gov-alert-warning">{notice}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
        <div className="gov-card" style={{ overflow: 'hidden' }}>
          <div className="gov-card-header">Your Air Story</div>
          <div className="gov-card-body">
            <div style={{ fontSize: 13, color: '#5f7492', marginBottom: 12 }}>Use your current location to fetch the nearest public AQI story and health advice.</div>
            <button onClick={getAirStory} className="gov-btn gov-btn-primary" style={{ width: '100%' }}>
              {loadingAqi ? 'Fetching story...' : 'Know Your Air Quality'}
            </button>
            {aqiData && (
              <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: '#0D3B7A' }}>AQI {aqiData.aqi ?? '--'}</div>
                <div style={{ fontSize: 13, color: '#2d4560' }}><strong>Category:</strong> {aqiData.category || 'Unknown'}</div>
                <div style={{ fontSize: 13, color: '#2d4560' }}><strong>Nearest zone:</strong> {aqiData.zone_name || 'N/A'}</div>
                <div className="gov-alert gov-alert-info">{aqiData.health_advice || 'No advisory available.'}</div>
              </div>
            )}

            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #E4EAF4' }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 6 }}>Track Complaint</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={trackToken} onChange={(e) => setTrackToken(e.target.value)} placeholder="Enter report token" className="app-select" style={{ flex: 1, minWidth: 0 }} />
                <button onClick={trackComplaint} className="gov-btn gov-btn-outline">Track</button>
              </div>
              {trackResult && <div style={{ marginTop: 10, fontSize: 12, color: '#0D3B7A' }}><strong>Status:</strong> {trackResult.status || 'unknown'}</div>}
            </div>
          </div>
        </div>

        <div className="gov-card" style={{ overflow: 'hidden' }}>
          <div className="gov-card-header">Report Pollution</div>
          <div className="gov-card-body" style={{ display: 'grid', gap: 12 }}>
            <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="app-select" style={{ width: '100%' }}>
              <option>Air</option>
              <option>Water</option>
              <option>Noise</option>
              <option>Solid Waste</option>
              <option>Chemical</option>
            </select>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 6 }}>Wind Direction: {windDir}°</label>
              <input type="range" min="0" max="360" value={windDir} onChange={(e) => setWindDir(Number(e.target.value))} style={{ width: '100%', accentColor: '#185FA5' }} />
              <WindDirectionLine degrees={windDir} />
            </div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} placeholder="Describe the incident, exact place, and visible effects..." style={{ width: '100%', minHeight: 120, background: '#fff', border: '1px solid #D3DEEF', borderRadius: 8, padding: '10px 12px', color: '#12243F', outline: 'none' }} />
            <div style={{ fontSize: 11, color: '#5f7492', textAlign: 'right' }}>{description.length}/500</div>
            <button onClick={submitAnonymous} className="gov-btn gov-btn-saffron" style={{ width: '100%' }}>Submit Anonymously</button>
            {submittedToken && (
              <div style={{ background: '#F7FAFD', border: '1px solid #D3DEEF', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: '#5f7492', textTransform: 'uppercase', fontWeight: 700 }}>Tracking Token</div>
                <div style={{ fontFamily: 'monospace', color: '#0D3B7A', fontSize: 14, marginTop: 4 }}>{submittedToken}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="gov-card" style={{ overflow: 'hidden' }}>
        <div className="gov-card-header">SMS Alert Subscription</div>
        <div className="gov-card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <div style={{ flex: '1 1 260px' }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#5f7492', marginBottom: 6 }}>Mobile Number</label>
            <input value={smsPhone} onChange={(e) => setSmsPhone(e.target.value)} placeholder="e.g. +91 9876543210" className="app-select" style={{ width: '100%', minWidth: 0 }} />
          </div>
          <button onClick={subscribeSms} className="gov-btn gov-btn-primary" disabled={smsLoading}>{smsLoading ? 'Subscribing...' : 'Enable SMS Alerts'}</button>
          {smsNotice && <div style={{ width: '100%', fontSize: 12, color: smsNotice.toLowerCase().includes('enabled') ? '#0F6E56' : '#B42318' }}>{smsNotice}</div>}
        </div>
      </div>
    </div>
  );
}
