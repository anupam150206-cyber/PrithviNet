import React, { useEffect, useMemo, useState } from 'react';
import FAQs from './FAQs';
import IndustryView from './IndustryView';
import EnhancedCopilotChat from './EnhancedCopilotChat';
import EnhancedMap from './EnhancedMap';
import EnhancedCitizenReports from './EnhancedCitizenReports';
import HomeOverview from './HomeOverview';
import ForecastDashboard from './ForecastDashboard';
import AlertsDashboard from './AlertsDashboard';
import DataInsights from './DataInsights';
import PortalAccess from './PortalAccess';
import { GovBanner } from './components/GovBanner';
import CecbLandingPage from './components/CecbLandingPage';
import CitizenBreathBanner from './components/CitizenBreathBanner';
import FestivalSimulator from './features/festival-mode/FestivalSimulator';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function getWsLiveUrl() {
  // Build an absolute ws/wss URL to avoid browser rejection of relative WebSocket URLs.
  if (API_BASE) {
    const apiUrl = new URL(API_BASE, window.location.origin);
    const proto = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${apiUrl.host}/ws/live`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/live`;
}

const NAV = [
  { key: 'home', label: 'Home' },
  { key: 'map', label: 'Prithvi Live 3D' },
  { key: 'copilot', label: 'AI Copilot' },
  { key: 'industry', label: 'Industry Green Score' },
  { key: 'citizen', label: 'Citizen Reports' },
  { key: 'forecast', label: 'Forecast Dashboard' },
  { key: 'alerts', label: 'Alerts' },
  { key: 'insights', label: 'Data Insights' },
  { key: 'govops', label: 'Gov Ops' },
  { key: 'festival', label: 'Festival Simulator' },
  { key: 'faqs', label: 'FAQs' },
];

const isWithinCG = (lat, lon) => lat >= 17.8 && lat <= 23.5 && lon >= 80.1 && lon <= 84.5;

function getAqiCategory(value) {
  if (value <= 50) return 'Good';
  if (value <= 100) return 'Satisfactory';
  if (value <= 200) return 'Moderate';
  if (value <= 300) return 'Poor';
  if (value <= 400) return 'Very Poor';
  return 'Severe';
}

async function api(path, opts = {}) {
  const controller = new AbortController();
  const timeoutMs = opts.timeoutMs ?? 4500;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(API_BASE + path, { ...opts, signal: controller.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export default function App() {
  const [hashPath, setHashPath] = useState(window.location.hash || '');
  const [showLanding, setShowLanding] = useState(true);
  const [isInitialLoaded, setIsInitialLoaded] = useState(false);

  useEffect(() => {
    const onHash = () => setHashPath(window.location.hash || '');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const isPortalRoute = /^#\/(portal-login|admin|officer|monitoring|industry|citizen|drishti)/.test(hashPath);

  const [active, setActive] = useState('home');
  const [lastSync, setLastSync] = useState(new Date().toLocaleTimeString());
  const [aqi, setAqi] = useState([]);
  const [aqiAll, setAqiAll] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [rivers, setRivers] = useState([]);
  const [noise, setNoise] = useState([]);
  const [noiseStations, setNoiseStations] = useState([]);
  const [waterStations, setWaterStations] = useState([]);
  const [waterQualityStations, setWaterQualityStations] = useState([]);
  const [jaundiceLocations, setJaundiceLocations] = useState([]);
  const [healthStory, setHealthStory] = useState(null);
  const [selectedIndustry, setSelectedIndustry] = useState(null);
  const [selectedMapLocation, setSelectedMapLocation] = useState(null);
  const [wsStatus, setWsStatus] = useState('connecting');
  const [streetMode, setStreetMode] = useState('dark');
  const [timeSlice, setTimeSlice] = useState(23);
  const [selectedDistrict, setSelectedDistrict] = useState('All Districts');
  const [anomalies, setAnomalies] = useState([]);
  const [openAlertCount, setOpenAlertCount] = useState(0);
  const [fetchPerf, setFetchPerf] = useState({
    fastMs: null,
    slowMs: null,
    fastFails: 0,
    slowFails: 0,
    fastAt: null,
    slowAt: null,
  });
  const [mapLayersOn, setMapLayersOn] = useState({
    air: true,
    bounds: true,
    industry: true,
    noise: true,
    rivers: true,
    heatmap: true,
    water: true,
    weather: true,
    jaundice: true,
    boundaries: true,
  });

  const totals = useMemo(
    () => ({
      air: aqi.length,
      bounds: aqiAll.length,
      industries: industries.length,
      rivers: rivers.length,
      noise: noise.length,
      noiseStations: noiseStations.length,
      water: waterStations.length,
      waterQuality: waterQualityStations.length,
      jaundice: jaundiceLocations.length,
    }),
    [aqi, aqiAll, industries, rivers, noise, noiseStations, waterStations, waterQualityStations, jaundiceLocations]
  );

  const districtOptions = useMemo(() => {
    const districts = new Set();
    [aqi, industries, noiseStations, waterQualityStations, jaundiceLocations].forEach((arr) => {
      arr.forEach((item) => {
        if (item?.district) districts.add(item.district);
      });
    });
    return ['All Districts', ...Array.from(districts).sort((a, b) => a.localeCompare(b))];
  }, [aqi, industries, noiseStations, waterQualityStations, jaundiceLocations]);

  const filterByDistrict = (arr = []) => {
    if (!selectedDistrict || selectedDistrict === 'All Districts') return arr;
    return arr.filter((item) => item?.district === selectedDistrict);
  };

  const filteredAqi = useMemo(() => filterByDistrict(aqi), [aqi, selectedDistrict]);
  const filteredIndustries = useMemo(() => filterByDistrict(industries), [industries, selectedDistrict]);
  const filteredNoiseStations = useMemo(() => filterByDistrict(noiseStations), [noiseStations, selectedDistrict]);
  const filteredWaterQualityStations = useMemo(() => filterByDistrict(waterQualityStations), [waterQualityStations, selectedDistrict]);
  const selectedPm25 = useMemo(() => {
    const values = filteredAqi
      .map((s) => Number(s?.pm25))
      .filter((n) => Number.isFinite(n));
    if (!values.length) return 0;
    return values.reduce((sum, n) => sum + n, 0) / values.length;
  }, [filteredAqi]);
  const selectedAqiValue = useMemo(() => {
    const values = filteredAqi
      .map((s) => Number(s?.aqi))
      .filter((n) => Number.isFinite(n));
    if (!values.length) return 0;
    return values.reduce((sum, n) => sum + n, 0) / values.length;
  }, [filteredAqi]);
  const selectedAqiCategory = useMemo(() => getAqiCategory(selectedAqiValue), [selectedAqiValue]);
  const selectedCityName = selectedDistrict === 'All Districts' ? 'Bhilai' : selectedDistrict;
  const filteredAnomalies = useMemo(() => {
    if (!selectedDistrict || selectedDistrict === 'All Districts') return anomalies;
    const districtStationIds = new Set(filteredAqi.map((s) => s.station_id));
    return anomalies.filter((a) => districtStationIds.has(a.station_id));
  }, [anomalies, filteredAqi, selectedDistrict]);

  const opsTopAqiStations = useMemo(
    () => [...filteredAqi]
      .sort((a, b) => Number(b?.aqi || 0) - Number(a?.aqi || 0))
      .slice(0, 8),
    [filteredAqi]
  );

  const opsIndustryWatchlist = useMemo(
    () => [...filteredIndustries]
      .sort((a, b) => Number(a?.green_score || 0) - Number(b?.green_score || 0))
      .slice(0, 8),
    [filteredIndustries]
  );

  const opsWaterWatchlist = useMemo(
    () => [...filteredWaterQualityStations]
      .map((s) => {
        const bod = Number(s?.bod || 0);
        const bodLimit = Number(s?.bod_limit || 3);
        const doValue = Number(s?.do || s?.dissolved_oxygen || 0);
        const doLimit = Number(s?.do_limit || 5);
        const ph = Number(s?.ph || 0);
        const exceeds = bod > bodLimit || doValue < doLimit || ph < 6.5 || ph > 8.5;
        return {
          ...s,
          bod,
          bodLimit,
          doValue,
          doLimit,
          ph,
          exceeds,
        };
      })
      .sort((a, b) => {
        const aRisk = (a.bod - a.bodLimit) + (a.doLimit - a.doValue);
        const bRisk = (b.bod - b.bodLimit) + (b.doLimit - b.doValue);
        return bRisk - aRisk;
      })
      .slice(0, 8),
    [filteredWaterQualityStations]
  );

  const opsNoiseWatchlist = useMemo(
    () => [...filteredNoiseStations]
      .map((s) => {
        const level = Number(s?.avg_noise_db || s?.current_db || s?.level || 0);
        const limit = Number(s?.exceedance_limit || s?.limit_db || s?.limit || 70);
        return {
          ...s,
          level,
          limit,
          exceedance: level - limit,
        };
      })
      .sort((a, b) => b.exceedance - a.exceedance)
      .slice(0, 8),
    [filteredNoiseStations]
  );

  const opsSummary = useMemo(() => {
    const criticalAqi = filteredAqi.filter((s) => Number(s?.aqi || 0) >= 200).length;
    const nonCompliantIndustries = filteredIndustries.filter((i) => {
      const score = Number(i?.green_score || 0);
      const status = String(i?.status || '').toLowerCase();
      return score < 60 || status.includes('non');
    }).length;
    const waterViolations = opsWaterWatchlist.filter((w) => w.exceeds).length;
    const noiseViolations = opsNoiseWatchlist.filter((n) => n.exceedance > 0).length;
    return {
      criticalAqi,
      nonCompliantIndustries,
      waterViolations,
      noiseViolations,
    };
  }, [filteredAqi, filteredIndustries, opsNoiseWatchlist, opsWaterWatchlist]);

  const loadFast = async () => {
    const startedAt = performance.now();
    const [aqiD, noiD, noiseStaD, wqsD, anomalyD, alertsD] = await Promise.all([
      api('/api/aqi', { timeoutMs: 3500 }),
      api('/api/noise', { timeoutMs: 3500 }),
      api('/api/noise-stations', { timeoutMs: 3500 }),
      api('/api/water-quality-stations', { timeoutMs: 3500 }),
      api('/api/anomaly/all', { timeoutMs: 3500 }),
      api('/api/alerts?status=OPEN', { timeoutMs: 3000 }),
    ]);

    if (aqiD) setAqi((aqiD?.stations || []).filter((a) => isWithinCG(a.lat, a.lon)));
    if (noiD) setNoise((noiD?.locations || []).filter((n) => isWithinCG(n.lat, n.lon)));
    if (noiseStaD) setNoiseStations((noiseStaD?.stations || []).filter((n) => isWithinCG(n.lat, n.lon)));
    if (wqsD) setWaterQualityStations((wqsD?.stations || []).filter((wq) => isWithinCG(wq.lat, wq.lon)));
    if (anomalyD) setAnomalies((anomalyD?.anomalies || []).filter((a) => a.is_anomaly));
    if (alertsD) setOpenAlertCount((alertsD?.alerts || []).filter((a) => a.status === 'OPEN').length);
    const failCount = [aqiD, noiD, noiseStaD, wqsD, anomalyD, alertsD].filter((x) => !x).length;
    setFetchPerf((prev) => ({
      ...prev,
      fastMs: Math.round(performance.now() - startedAt),
      fastFails: failCount,
      fastAt: new Date().toLocaleTimeString(),
    }));
    setLastSync(new Date().toLocaleTimeString());
  };

  const loadSlow = async () => {
    const startedAt = performance.now();
    const [aqiAllD, indD, rivD, wsD, jdLocD, hsD] = await Promise.all([
      api('/api/aqi/all', { timeoutMs: 5000 }),
      api('/api/industries', { timeoutMs: 5000 }),
      api('/api/rivers', { timeoutMs: 5000 }),
      api('/api/water-stations', { timeoutMs: 5000 }),
      api('/api/jaundice-locations', { timeoutMs: 5000 }),
      api('/api/health-story', { timeoutMs: 5000 }),
    ]);

    if (aqiAllD) setAqiAll((aqiAllD?.stations || []).filter((a) => isWithinCG(a.lat, a.lon)));
    if (indD) setIndustries((indD?.industries || []).filter((i) => isWithinCG(i.lat, i.lon)));
    if (rivD) setRivers((rivD?.rivers || []).filter((r) => isWithinCG(r.start_lat, r.start_lon)));
    if (wsD) setWaterStations((wsD?.stations || []).filter((w) => isWithinCG(w.lat, w.lon)));
    if (jdLocD) setJaundiceLocations((jdLocD?.locations || []).filter((j) => isWithinCG(j.lat, j.lon)));
    if (hsD) setHealthStory(hsD);
    const failCount = [aqiAllD, indD, rivD, wsD, jdLocD, hsD].filter((x) => !x).length;
    setFetchPerf((prev) => ({
      ...prev,
      slowMs: Math.round(performance.now() - startedAt),
      slowFails: failCount,
      slowAt: new Date().toLocaleTimeString(),
    }));
  };

  const loadInitialData = async () => {
    const [aqiD, aqiAllD, indD, rivD, noiD, noiseStaD, wsD, wqsD, jdLocD, hsD, anomalyD, alertsD] = await Promise.all([
      api('/api/aqi', { timeoutMs: 7000 }),
      api('/api/aqi/all', { timeoutMs: 7000 }),
      api('/api/industries', { timeoutMs: 7000 }),
      api('/api/rivers', { timeoutMs: 7000 }),
      api('/api/noise', { timeoutMs: 7000 }),
      api('/api/noise-stations', { timeoutMs: 7000 }),
      api('/api/water-stations', { timeoutMs: 7000 }),
      api('/api/water-quality-stations', { timeoutMs: 7000 }),
      api('/api/jaundice-locations', { timeoutMs: 7000 }),
      api('/api/health-story', { timeoutMs: 7000 }),
      api('/api/anomaly/all', { timeoutMs: 7000 }),
      api('/api/alerts?status=OPEN', { timeoutMs: 7000 }),
    ]);

    if (aqiD) setAqi((aqiD?.stations || []).filter((a) => isWithinCG(a.lat, a.lon)));
    if (aqiAllD) setAqiAll((aqiAllD?.stations || []).filter((a) => isWithinCG(a.lat, a.lon)));
    if (indD) setIndustries((indD?.industries || []).filter((i) => isWithinCG(i.lat, i.lon)));
    if (rivD) setRivers((rivD?.rivers || []).filter((r) => isWithinCG(r.start_lat, r.start_lon)));
    if (noiD) setNoise((noiD?.locations || []).filter((n) => isWithinCG(n.lat, n.lon)));
    if (noiseStaD) setNoiseStations((noiseStaD?.stations || []).filter((n) => isWithinCG(n.lat, n.lon)));
    if (wsD) setWaterStations((wsD?.stations || []).filter((w) => isWithinCG(w.lat, w.lon)));
    if (wqsD) setWaterQualityStations((wqsD?.stations || []).filter((wq) => isWithinCG(wq.lat, wq.lon)));
    if (jdLocD) setJaundiceLocations((jdLocD?.locations || []).filter((j) => isWithinCG(j.lat, j.lon)));
    if (hsD) setHealthStory(hsD);
    if (anomalyD) setAnomalies((anomalyD?.anomalies || []).filter((a) => a.is_anomaly));
    if (alertsD) setOpenAlertCount((alertsD?.alerts || []).filter((a) => a.status === 'OPEN').length);

    setLastSync(new Date().toLocaleTimeString());
    setIsInitialLoaded(true);
  };

  useEffect(() => {
    let stopped = false;
    let fastT = null;
    let slowT = null;

    const start = async () => {
      await loadInitialData();
      if (stopped) return;
      fastT = setInterval(loadFast, 10000);
      slowT = setInterval(loadSlow, 120000);
    };

    start();

    return () => {
      stopped = true;
      if (fastT) clearInterval(fastT);
      if (slowT) clearInterval(slowT);
    };
  }, []);

  useEffect(() => {
    if (!isInitialLoaded) return undefined;

    let ws = null;
    let reconnectTimer = null;
    let closedByCleanup = false;

    const connect = () => {
      try {
        ws = new WebSocket(getWsLiveUrl());
        ws.onopen = () => setWsStatus('live');
        ws.onclose = () => {
          if (closedByCleanup) return;
          setWsStatus('disconnected');
          reconnectTimer = setTimeout(connect, 2500);
        };
        ws.onerror = () => setWsStatus('error');
        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (Array.isArray(msg?.stations)) {
              setAqi(msg.stations.filter((a) => isWithinCG(a.lat, a.lon)));
            }
            if (Array.isArray(msg?.noise)) {
              setNoise(msg.noise.filter((n) => isWithinCG(n.lat, n.lon)));
            }
            if (msg?.ts) {
              setLastSync(new Date().toLocaleTimeString());
            }
          } catch {
            // Ignore malformed frame
          }
        };
      } catch {
        setWsStatus('error');
        reconnectTimer = setTimeout(connect, 3000);
      }
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [isInitialLoaded]);

  const toggleLayer = (k) => setMapLayersOn((prev) => ({ ...prev, [k]: !prev[k] }));

  if (isPortalRoute) {
    return <PortalAccess />;
  }

  if (showLanding) {
    return (
      <CecbLandingPage
        onEnterDashboard={() => setShowLanding(false)}
        onOpenPortalLogin={() => {
          const nextHash = '#/portal-login';
          setHashPath(nextHash);
          setShowLanding(false);
          if (window.location.hash !== nextHash) {
            window.location.hash = '/portal-login';
          }
        }}
      />
    );
  }

  return (
    <div className="gov-app-shell">
      <GovBanner />
      <div className="gov-app-body">
      <main className="gov-main-area scroll-slim">
        <div className="app-unified-nav-wrap">
          <div className="app-unified-nav scroll-slim">
            <button
              onClick={() => {
                window.location.hash = '/portal-login';
              }}
              className="app-portals-btn"
            >
              Open User Portals
            </button>
            {NAV.map((n) => (
              <button
                key={n.key}
                onClick={() => setActive(n.key)}
                className={`app-unified-nav-item ${active === n.key ? 'active' : ''}`}
              >
                <span>{n.label}</span>
                {n.key === 'alerts' && openAlertCount > 0 && (
                  <span className="app-nav-alert-badge">{openAlertCount}</span>
                )}
              </button>
            ))}
            <div className="app-unified-nav-status">
              <span className={wsStatus === 'live' ? 'live-dot' : 'inline-block w-2 h-2 rounded-full bg-gray-500'} />
              <span>{!isInitialLoaded ? 'initializing' : wsStatus === 'live' ? 'LIVE' : wsStatus}</span>
              <span className="app-unified-nav-last">Last: {lastSync}</span>
            </div>
          </div>
        </div>

        <CitizenBreathBanner
          currentPM25={selectedPm25}
          cityName={selectedCityName}
          aqiCategory={selectedAqiCategory}
          lastUpdated={lastSync}
        />

        <section className="gov-card app-command-strip">
          <div className="app-command-heading">
            <div className="app-command-kicker">Chhattisgarh Command Summary</div>
            <div className="app-command-title">State Environmental Surveillance Grid</div>
            <div className="app-command-copy">
              {selectedDistrict === 'All Districts'
                ? 'Unified statewide monitoring view for CECB operations, district officers, and field monitoring teams.'
                : `Focused operational picture for ${selectedDistrict} district across air, water, noise, and industrial compliance.`}
            </div>
          </div>

          <div className="app-command-controls">
            <div className="app-scope-bar">
              <span className="data-label">District Scope</span>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="app-select"
              >
                {districtOptions.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="app-command-status">
              <span className={`app-status-pill ${wsStatus === 'live' ? 'is-live' : ''}`}>
                {wsStatus === 'live' && <span className="live-dot" />}
                {wsStatus === 'live' ? 'Live telemetry connected' : `Telemetry ${wsStatus}`}
              </span>
              <span className="app-status-pill">Last sync {lastSync}</span>
            </div>
          </div>

          <div className="app-command-metrics">
            <div className="app-command-metric">
              <div className="app-command-label">Current Air Status</div>
              <div className="app-command-value">{Math.round(selectedAqiValue)} AQI</div>
              <div className="app-command-note">{selectedAqiCategory} category</div>
            </div>
            <div className="app-command-metric">
              <div className="app-command-label">Open Enforcement Load</div>
              <div className="app-command-value">{openAlertCount}</div>
              <div className="app-command-note">Active alert cases statewide</div>
            </div>
            <div className="app-command-metric">
              <div className="app-command-label">Critical Observation Points</div>
              <div className="app-command-value">{opsSummary.criticalAqi + opsSummary.waterViolations + opsSummary.noiseViolations}</div>
              <div className="app-command-note">Air, water and noise watchlist entries</div>
            </div>
            <div className="app-command-metric">
              <div className="app-command-label">Field Assets Online</div>
              <div className="app-command-value">{totals.air + totals.waterQuality + totals.noiseStations}</div>
              <div className="app-command-note">Air, water-quality and noise stations</div>
            </div>
          </div>
        </section>

        <div className="gov-card app-registry-strip">
          <span className="app-chip">Air Stations: {totals.air}</span>
          <span className="app-chip">Bound AQI Grid: {totals.bounds}</span>
          <span className="app-chip">Industries: {totals.industries}</span>
          <span className="app-chip">Rivers: {totals.rivers}</span>
          <span className="app-chip">Noise Sensors: {totals.noiseStations}</span>
          <span className="app-chip">Water Quality Sites: {totals.waterQuality}</span>
          <span className="app-chip">Disease Sentinels: {totals.jaundice}</span>
          <span className="app-chip">Fast API: {fetchPerf.fastMs !== null ? `${fetchPerf.fastMs}ms` : '...'}</span>
          <span className="app-chip">Slow API: {fetchPerf.slowMs !== null ? `${fetchPerf.slowMs}ms` : '...'}</span>
          {wsStatus === 'live' && (
            <span className="app-chip chip-live">
              <span className="live-dot" /> Live feed
            </span>
          )}
        </div>

        {active === 'home' && (
          <HomeOverview
            aqi={filteredAqi}
            waterStations={filteredWaterQualityStations}
            noiseStations={filteredNoiseStations}
            industries={filteredIndustries}
            lastSync={lastSync}
          />
        )}

        {active === 'map' && (
          <EnhancedMap
            aqi={aqi}
            aqiAll={aqiAll}
            industries={industries}
            rivers={rivers}
            noise={noise}
            noiseStations={noiseStations}
            waterStations={waterStations}
            waterQualityStations={waterQualityStations}
            jaundiceLocations={jaundiceLocations}
            mapLayersOn={mapLayersOn}
            toggleLayer={toggleLayer}
            timeSlice={timeSlice}
            setTimeSlice={setTimeSlice}
            streetMode={streetMode}
            setStreetMode={setStreetMode}
            selectedDistrict={selectedDistrict}
            setSelectedDistrict={setSelectedDistrict}
            selectedIndustry={selectedIndustry}
            setSelectedIndustry={setSelectedIndustry}
            selectedLocation={selectedMapLocation}
            onLocationSelect={(lat, lon) => setSelectedMapLocation({ lat, lon })}
            anomalies={anomalies}
          />
        )}

        {active === 'copilot' && (
          <EnhancedCopilotChat
            healthStory={healthStory}
            industries={industries}
            stations={aqi}
            lastSync={lastSync}
          />
        )}

        {active === 'industry' && (
          <IndustryView
            industryData={industries.map((i) => ({
              id: i.id,
              name: i.name,
              sector: i.type,
              location: i.location || i.name,
              district: i.district,
              latitude: i.lat,
              longitude: i.lon,
              green_score: i.green_score,
              emissions_level: i.emissions_level || 'Moderate',
              violations: i.violations || 0,
              water_pollution_risk: i.water_pollution_risk || 'Low',
              noise_violations: i.noise_violations || 0,
              disease_risk_score: i.disease_risk_score || 'Low',
              status: i.status,
            }))}
            onViewOnMap={(industry) => {
              setSelectedIndustry(industry);
              setActive('map');
            }}
            selectedIndustry={selectedIndustry}
          />
        )}

        {active === 'citizen' && (
          <EnhancedCitizenReports
            mapLocation={selectedMapLocation}
            onLocationSet={() => setActive('map')}
          />
        )}

        {active === 'faqs' && <FAQs />}

        {active === 'forecast' && <ForecastDashboard aqi={aqi} />}

        {active === 'alerts' && <AlertsDashboard />}

        {active === 'insights' && (
          <DataInsights
            aqi={filteredAqi}
            industries={filteredIndustries}
            waterQualityStations={filteredWaterQualityStations}
            noiseStations={filteredNoiseStations}
            anomalies={filteredAnomalies}
            selectedDistrict={selectedDistrict}
          />
        )}

        {active === 'govops' && (
          <div className="space-y-4">
            <div className="gov-card">
              <div className="gov-card-header">Government Operations Console</div>
              <div className="gov-card-body">
                <div className="text-sm text-gov-muted">District: {selectedDistrict} | Last update: {lastSync}</div>
                <div className="mt-3 grid md:grid-cols-4 gap-3">
                  <div className="gov-metric-card">
                    <div className="text-xs text-gov-muted">Critical AQI Stations</div>
                    <div className="gov-metric-card-value">{opsSummary.criticalAqi}</div>
                  </div>
                  <div className="gov-metric-card">
                    <div className="text-xs text-gov-muted">Industry Non-Compliant</div>
                    <div className="gov-metric-card-value">{opsSummary.nonCompliantIndustries}</div>
                  </div>
                  <div className="gov-metric-card">
                    <div className="text-xs text-gov-muted">Water Violations</div>
                    <div className="gov-metric-card-value">{opsSummary.waterViolations}</div>
                  </div>
                  <div className="gov-metric-card">
                    <div className="text-xs text-gov-muted">Noise Exceedances</div>
                    <div className="gov-metric-card-value">{opsSummary.noiseViolations}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="gov-card">
                <div className="gov-card-header">Top AQI Risk Stations</div>
                <div className="gov-card-body p-0">
                  <table className="gov-table">
                    <thead>
                      <tr>
                        <th>Station</th>
                        <th>District</th>
                        <th>AQI</th>
                        <th>PM2.5</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsTopAqiStations.map((s) => {
                        const aqiValue = Number(s?.aqi || 0);
                        return (
                          <tr key={s.station_id || s.id || s.name}>
                            <td>{s.station_name || s.name || s.station_id}</td>
                            <td>{s.district || '-'}</td>
                            <td className={aqiValue >= 200 ? 'aqi-severe' : aqiValue >= 120 ? 'aqi-poor' : 'aqi-good'}>{aqiValue}</td>
                            <td>{Number(s?.pm25 || 0).toFixed(1)}</td>
                            <td>
                              <span className={`gov-badge ${aqiValue >= 200 ? 'gov-badge-red' : aqiValue >= 120 ? 'gov-badge-amber' : 'gov-badge-green'}`}>
                                {aqiValue >= 200 ? 'Critical' : aqiValue >= 120 ? 'Watch' : 'Normal'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="gov-card">
                <div className="gov-card-header">Industry Compliance Watchlist</div>
                <div className="gov-card-body p-0">
                  <table className="gov-table">
                    <thead>
                      <tr>
                        <th>Industry</th>
                        <th>District</th>
                        <th>Green Score</th>
                        <th>Violations</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsIndustryWatchlist.map((i) => {
                        const score = Number(i?.green_score || 0);
                        return (
                          <tr key={i.id || i.name}>
                            <td>{i.name}</td>
                            <td>{i.district || '-'}</td>
                            <td>{score}</td>
                            <td>{Number(i?.violations || 0)}</td>
                            <td>
                              <span className={`gov-badge ${score < 60 ? 'gov-badge-red' : score < 80 ? 'gov-badge-amber' : 'gov-badge-green'}`}>
                                {score < 60 ? 'Non-Compliant' : score < 80 ? 'Watch' : 'Compliant'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="gov-card">
                <div className="gov-card-header">Water Quality Watchlist</div>
                <div className="gov-card-body p-0">
                  <table className="gov-table">
                    <thead>
                      <tr>
                        <th>Station</th>
                        <th>BOD</th>
                        <th>DO</th>
                        <th>pH</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsWaterWatchlist.map((w) => (
                        <tr key={w.id || w.station_id || w.station_name}>
                          <td>{w.station_name || w.name || w.id}</td>
                          <td>{w.bod.toFixed(1)} / {w.bodLimit.toFixed(1)}</td>
                          <td>{w.doValue.toFixed(1)} / {w.doLimit.toFixed(1)}</td>
                          <td>{w.ph.toFixed(1)}</td>
                          <td>
                            <span className={`gov-badge ${w.exceeds ? 'gov-badge-red' : 'gov-badge-green'}`}>
                              {w.exceeds ? 'Violation' : 'Compliant'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="gov-card">
                <div className="gov-card-header">Noise Exceedance Watchlist</div>
                <div className="gov-card-body p-0">
                  <table className="gov-table">
                    <thead>
                      <tr>
                        <th>Location</th>
                        <th>Zone</th>
                        <th>dB</th>
                        <th>Limit</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opsNoiseWatchlist.map((n) => (
                        <tr key={n.id || n.station_id || n.location}>
                          <td>{n.location || n.station_name || n.name}</td>
                          <td>{n.zone || n.type || '-'}</td>
                          <td>{n.level.toFixed(1)}</td>
                          <td>{n.limit.toFixed(1)}</td>
                          <td>
                            <span className={`gov-badge ${n.exceedance > 0 ? 'gov-badge-red' : 'gov-badge-green'}`}>
                              {n.exceedance > 0 ? `+${n.exceedance.toFixed(1)} dB` : 'Within Limit'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {healthStory && (
              <div className="gov-alert gov-alert-info">
                <strong>Health Advisory:</strong> {healthStory?.summary || healthStory?.health_impact || 'Live health narrative available from backend.'}
              </div>
            )}
          </div>
        )}
        {active === 'festival' && <FestivalSimulator />}

      </main>
      </div>
    </div>
  );
}
