/* PrithviNet – Main Application JS */
'use strict';

const API = (location.protocol === 'file:' || !location.origin || location.origin === 'null')
  ? 'http://127.0.0.1:8000'
  : location.origin;

const WS_API = API.replace(/^http/, 'ws');

// ── Utility ─────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const aqi2color = aqi => {
  if (aqi <= 50)  return '#00e400';
  if (aqi <= 100) return '#ffff00';
  if (aqi <= 200) return '#ff7e00';
  if (aqi <= 300) return '#ff0000';
  if (aqi <= 400) return '#8f3f97';
  return '#7e0023';
};
const aqi2cat = aqi => {
  if (aqi <= 50)  return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
};

async function api(path, opts = {}) {
  try {
    const r = await fetch(API + path, opts);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// ── Chart defaults ───────────────────────────────────────────────────────────
Chart.defaults.color = '#9cb3c9';
Chart.defaults.font.family = 'Inter';
Chart.defaults.font.size = 11;
const GRIDCOLOR = 'rgba(255,255,255,0.06)';
const chartOpts = (extra = {}) => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false }, ...extra.plugins },
  scales: {
    x: { grid: { color: GRIDCOLOR }, ticks: { maxTicksLimit: 8 } },
    y: { grid: { color: GRIDCOLOR } },
    ...extra.scales
  },
  ...extra
});

// ── App Router ────────────────────────────────────────────────────────────────
window.App = {
  currentPage: 'dashboard',
  role: 'admin',
  alertsOpen: false,
  allAlerts: [],

  _pollTimer: null,
  _pollCount: 0,
  _circularTasks: [],

  async _safeRun(label, fn) {
    try {
      await fn();
    } catch (e) {
      console.error(`[PrithviNet] ${label} failed`, e);
    }
  },

  init() {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.addEventListener('click', () => this.navigate(el.dataset.page));
    });
    this._circularTasks = [
      () => this.loadGlobalTotals(),
      () => this.loadAlerts(),
      () => DashboardView.load(),
      () => ForecastView.load(),
      () => ComplianceView.load(),
      () => WaterView.load(),
      () => NoiseView.load(),
      () => CitizenView.load(),
      async () => { if (window.MapView.initialized) await window.MapView.refreshAir(); }
    ];
    this._safeRun('initial totals', () => this.loadGlobalTotals());
    this.loadWeather();
    setInterval(() => this.loadWeather(), 60000);
    this.navigate('dashboard');
    setTimeout(() => this._safeRun('initial alerts', () => this.loadAlerts()), 1500);
    this.updateSync();
    // ── CIRCULAR LIVE POLLING ──
    this.startPolling();
  },

  startPolling() {
    // 30-second circular refresh loop — rotates through modules so all data stays live
    this._pollTimer = setInterval(async () => {
      this._pollCount++;
      this.updateSync();

      const task = this._circularTasks[this._pollCount % this._circularTasks.length];
      if (task) await this._safeRun('circular task', task);

      // Also refresh current page immediately for perceived responsiveness
      const refreshers = {
        dashboard:  () => DashboardView.load(),
        map:        async () => { if (window.MapView.initialized) await window.MapView.refreshAir(); },
        forecast:   () => ForecastView.load(),
        compliance: () => ComplianceView.load(),
        water:      () => WaterView.load(),
        noise:      () => NoiseView.load(),
        citizen:    () => CitizenView.load(),
      };
      const fn = refreshers[this.currentPage];
      if (fn) await this._safeRun(`refresh:${this.currentPage}`, fn);
    }, 30000);
  },

  navigate(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    $(`page-${page}`)?.classList.add('active');
    document.querySelector(`[data-page="${page}"]`)?.classList.add('active');
    this.currentPage = page;
    const titles = {
      dashboard: ['Dashboard', 'Overview'],
      map: ['Live Map', 'Chhattisgarh'],
      forecast: ['AI Forecast', '72h Prediction'],
      compliance: ['Compliance', 'Industry Registry'],
      water: ['Water Quality', 'River Monitoring'],
      noise: ['Noise Monitor', 'CPCB Standards'],
      copilot: ['Drishti Copilot', 'AI What-If Simulator'],
      citizen: ['Citizen Portal', 'Your Air Story']
    };
    const [t, s] = titles[page] || [page, ''];
    $('pageTitle').innerHTML = `${t} <span>${s}</span>`;
    // lazy-load each view
    const loaders = {
      dashboard: () => DashboardView.load(),
      map: () => MapView.init(),
      forecast: () => ForecastView.load(),
      compliance: () => ComplianceView.load(),
      water: () => WaterView.load(),
      noise: () => NoiseView.load(),
      copilot: () => {},
      citizen: () => CitizenView.load(),
    };
    const loader = loaders[page];
    if (loader) this._safeRun(`navigate:${page}`, loader);
  },

  setRole(role) {
    this.role = role;
    if (this.currentPage === 'dashboard') DashboardView.load();
  },

  async loadWeather() {
    const d = await api('/api/weather');
    if (!d) return;
    const el = $('headerWeather');
    if (el) el.textContent = `${d.description} ${d.temp_c}°C 💨 ${d.wind_speed_ms}m/s`;
  },

  async loadGlobalTotals() {
    const [aqiData, indData, riverData, noiseData, jaundiceData, waterData] = await Promise.all([
      api('/api/aqi'),
      api('/api/industries'),
      api('/api/rivers'),
      api('/api/noise'),
      api('/api/jaundice'),
      api('/api/water-stations'),
    ]);
    const set = (id, val) => { const el = $(id); if (el) el.textContent = String(val); };
    set('totalAirStations', aqiData?.count ?? (aqiData?.stations || []).length ?? 0);
    set('totalIndustries', indData?.count ?? (indData?.industries || []).length ?? 0);
    set('totalRivers', riverData?.count ?? (riverData?.rivers || []).length ?? 0);
    set('totalNoiseSites', (noiseData?.locations || []).length);
    set('totalWaterStations', waterData?.count ?? (waterData?.stations || []).length ?? 0);
    set('totalJaundiceCases', jaundiceData?.total_cases ?? 0);
  },

  async loadAlerts() {
    const d = await api('/api/anomaly/all');
    if (!d) return;
    this.allAlerts = [];
    (d.anomalies || []).forEach(a => {
      if (a.is_anomaly) {
        this.allAlerts.push({ type: 'critical', text: `Anomaly at ${a.station_id.toUpperCase()} – AQI ${a.current_aqi} (z=${a.z_score})`, sub: a.probable_cause });
      }
    });
    // Add noise violations
    const nr = await api('/api/noise');
    (nr?.locations || []).forEach(n => {
      if (n.violated) this.allAlerts.push({ type: 'warning', text: `Noise violation: ${n.name}`, sub: `${n.current_dba} dB > limit ${n.limit_dba} dB` });
    });
    const alertEl = $('alertCount');
    if (alertEl) alertEl.textContent = this.allAlerts.length;
    const anomEl = $('statAnomalies');
    if (anomEl) anomEl.textContent = d.flagged_count || 0;
    const list = $('alertsList');
    if (!list) return;
    list.innerHTML = this.allAlerts.map(a =>
      `<div class="alert-item ${a.type}">
        <strong>${a.text}</strong>
        <div class="alert-time">${a.sub}</div>
      </div>`
    ).join('') || '<div style="color:var(--gray-400);text-align:center;padding:20px">No active alerts 🎉</div>';
  },

  toggleAlerts() {
    this.alertsOpen = !this.alertsOpen;
    const panel = $('alertsPanel');
    if (panel) panel.classList.toggle('open', this.alertsOpen);
  },

  updateSync() {
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const el = $('syncTime');
    if (!el) return;
    el.innerHTML = `<span class="live-dot"></span> Live · ${now}`;
  }
};

// ── Dashboard View ────────────────────────────────────────────────────────────
window.DashboardView = {
  loaded: false, charts: {},
  async load() {
    const [aqiData, indData, anomData, fcData] = await Promise.all([
      api('/api/aqi'), api('/api/industries'), api('/api/anomaly/all'), api('/api/forecast?station_id=raipur&horizon=24')
    ]);
    if (!aqiData) return;
    const stations = aqiData.stations || [];
    const avgAqi = stations.length ? Math.round(stations.reduce((s, x) => s + x.aqi, 0) / stations.length) : 0;
    $('statAqi').textContent = avgAqi;
    $('statAqi').style.color = aqi2color(avgAqi);
    $('statAqiCat').textContent = aqi2cat(avgAqi);
    const avgPm = stations.length ? Math.round(stations.reduce((s, x) => s + (x.pm25 || 0), 0) / stations.length) : 0;
    $('statPm25').textContent = avgPm;
    $('statPm25').style.color = avgPm > 60 ? '#e53e3e' : '#10c44c';
    if (indData) {
      const inds = indData.industries || [];
      const violators = inds.filter(i => i.status === 'Non-Compliant').length;
      $('statViolators').textContent = violators;
      $('statViolatorsSub').textContent = `of ${inds.length} total`;
      $('statViolators').style.color = '#f5a623';
      const total = inds.reduce((s, i) => s + (i.violations || 0), 0);
      $('cmpTotalViol').textContent = total;
      const avg = inds.length ? Math.round(inds.reduce((s, i) => s + (i.green_score || 0), 0) / inds.length) : 0;
      $('cmpAvgScore').textContent = avg;
    }
    this._drawDistrictChart(stations);
    this._drawTrendChart(fcData);
    this._drawPollutantChart(stations);
    this._drawComplianceChart(indData);
    this._drawAnomalies(anomData);
  },

  _drawDistrictChart(stations) {
    const ctx = $('chartDistrict');
    if (!ctx) return;
    this.charts.district?.destroy();
    this.charts.district = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: stations.map(s => s.name),
        datasets: [{
          data: stations.map(s => s.aqi),
          backgroundColor: stations.map(s => aqi2color(s.aqi) + 'cc'),
          borderColor: stations.map(s => aqi2color(s.aqi)),
          borderWidth: 1, borderRadius: 4,
        }]
      },
      options: chartOpts({ scales: { y: { grid: { color: GRIDCOLOR }, min: 0, max: 300 } } })
    });
  },

  _drawTrendChart(fcData) {
    const ctx = $('chartTrend');
    if (!ctx) return;
    this.charts.trend?.destroy();
    const points = fcData?.forecast?.slice(0, 24) || [];
    const hrs = points.length
      ? points.map((p, i) => i % 2 === 0 ? new Date(p.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '')
      : Array.from({ length: 24 }, (_, i) => {
          const d = new Date(); d.setHours(d.getHours() - (23 - i));
          return d.getHours() + ':00';
        });
    const vals = points.length ? points.map(p => Math.round((p.forecast_aqi || 0) * 0.55)) : hrs.map(() => 0);
    this.charts.trend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: hrs,
        datasets: [{
          data: vals, fill: true,
          backgroundColor: 'rgba(41,128,212,0.15)',
          borderColor: '#2980d4', borderWidth: 2, tension: 0.4, pointRadius: 0
        }]
      },
      options: chartOpts()
    });
  },

  _drawPollutantChart(stations) {
    const ctx = $('chartPollutant');
    if (!ctx) return;
    this.charts.pollutant?.destroy();
    const raipur = stations.find(s => s.station_id === 'raipur') || stations[0];
    if (!raipur) return;
    this.charts.pollutant = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['PM2.5', 'PM10', 'NO₂', 'SO₂', 'O₃', 'CO×10'],
        datasets: [
          { label: 'Reading', data: [raipur.pm25, raipur.pm10, raipur.no2, raipur.so2, raipur.o3, raipur.co * 10], backgroundColor: '#2980d4cc', borderRadius: 4 },
          { label: 'Limit', data: [60, 100, 80, 80, 100, 20], backgroundColor: '#e53e3e44', borderColor: '#e53e3e', borderWidth: 1, borderRadius: 4 }
        ]
      },
      options: chartOpts({ plugins: { legend: { display: true, position: 'top' } } })
    });
  },

  _drawComplianceChart(indData) {
    const ctx = $('chartCompliance');
    if (!ctx) return;
    this.charts.compliance?.destroy();
    const inds = indData?.industries || [];
    const compliant = inds.filter(i => i.status === 'Compliant').length;
    const nonCompliant = inds.length - compliant;
    this.charts.compliance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Compliant', 'Non-Compliant'],
        datasets: [{ data: [compliant, nonCompliant], backgroundColor: ['#10c44c', '#e53e3e'], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: true, position: 'bottom' } } }
    });
  },

  _drawAnomalies(d) {
    const el = $('anomalyList');
    if (!el || !d) return;
    const flagged = (d.anomalies || []).filter(a => a.is_anomaly);
    if (!flagged.length) { el.innerHTML = '<div style="color:var(--gray-400);font-size:12px">No anomalies detected ✅</div>'; return; }
    el.innerHTML = flagged.map(a => `
      <div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--glass-border)">
        <div style="width:8px;height:8px;border-radius:50%;background:#e53e3e;flex-shrink:0"></div>
        <div style="flex:1">
          <strong>${a.station_id.toUpperCase()}</strong> – AQI ${a.current_aqi} (z=${a.z_score})
          <div style="font-size:11px;color:var(--gray-400)">${a.probable_cause}</div>
        </div>
        <div style="font-size:11px;color:#e53e3e">${a.severity}</div>
      </div>
    `).join('');
  }
};

// ── Map View ──────────────────────────────────────────────────────────────────
window.MapView = {
  map: null, layers: {}, heatLayer: null, stationData: [], initialized: false,

  async init() {
    if (this.initialized) return;
    this.initialized = true;
    this.map = L.map('map', { center: [21.2514, 81.6296], zoom: 7, zoomControl: true });
    // Google-maps-style tile with OSM
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap | PrithviNet CECB',
      maxZoom: 18
    }).addTo(this.map);
    await Promise.all([this.loadAir(), this.loadIndustries(), this.loadNoise(), this.loadRivers()]);
    await this.loadHeatmap();
    this.loadWeatherPanel();
  },

  async loadAir() {
    // Use merged endpoint: configured WAQI stations + all bounds-discovered CG stations
    const d = await api('/api/aqi');
    if (!d) return;
    this.stationData = d.stations || [];
    const markerGroup = L.layerGroup();
    this.stationData.forEach(s => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:${s.source?.includes('bounds') ? 32 : 36}px;height:${s.source?.includes('bounds') ? 32 : 36}px;border-radius:50%;background:${aqi2color(s.aqi)};
               display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;
               color:#000;border:${s.source?.includes('live') ? '2px solid #fff' : '2px dashed rgba(255,255,255,0.7)'};
               box-shadow:0 2px 8px rgba(0,0,0,0.6)">${s.aqi}</div>`,
        iconSize: [36, 36], iconAnchor: [18, 18]
      });
      const m = L.marker([s.lat, s.lon], { icon }).addTo(markerGroup);
      m.bindPopup(this._airPopup(s));
    });
    if (this.layers.air) this.map.removeLayer(this.layers.air);
    this.layers.air = markerGroup.addTo(this.map);
    this._populateStationList(this.stationData);
  },

  async refreshAir() {
    // Circular poll: refresh AQI markers without full map re-init
    const d = await api('/api/aqi');
    if (!d?.stations) return;
    this.stationData = d.stations;
    if (this.layers.air) this.map.removeLayer(this.layers.air);
    const markerGroup = L.layerGroup();
    this.stationData.forEach(s => {
      const isLive = s.source?.includes('live');
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:36px;height:36px;border-radius:50%;background:${aqi2color(s.aqi)};
               display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;
               color:#000;border:${isLive ? '2.5px solid white' : '2px dashed rgba(255,255,255,0.6)'};
               box-shadow:0 2px 10px rgba(0,0,0,0.7);transition:all 0.3s">${s.aqi}</div>`,
        iconSize: [36, 36], iconAnchor: [18, 18]
      });
      L.marker([s.lat, s.lon], { icon }).addTo(markerGroup).bindPopup(this._airPopup(s));
    });
    this.layers.air = markerGroup.addTo(this.map);
    this._populateStationList(this.stationData);
  },


  _airPopup(s) {
    return `<div style="min-width:200px">
      <strong style="font-size:14px">${s.name}</strong><br>
      <div style="font-size:11px;color:#9cb3c9">${s.station_id.toUpperCase()} · ${s.source}</div>
      <div class="popup-aqi" style="color:${aqi2color(s.aqi)};margin:8px 0">${s.aqi}</div>
      <div style="font-size:12px">${aqi2cat(s.aqi)}</div>
      <div class="popup-row">
        <span>PM2.5: <b>${s.pm25}</b></span>
        <span>PM10: <b>${s.pm10}</b></span>
      </div>
      <div class="popup-row">
        <span>NO₂: <b>${s.no2}</b></span>
        <span>SO₂: <b>${s.so2}</b></span>
      </div>
      <div class="popup-row">
        <span>🚬 ${s.cigarettes} cig/day equiv.</span>
      </div>
    </div>`;
  },

  async loadIndustries() {
    const d = await api('/api/industries');
    if (!d) return;
    const g = L.layerGroup();
    (d.industries || []).forEach(ind => {
      const color = ind.green_score >= 80 ? '#10c44c' : ind.green_score >= 60 ? '#f5a623' : '#e53e3e';
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:${color};width:22px;height:22px;border-radius:4px;
               border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:12px">🏭</div>`,
        iconSize: [22, 22], iconAnchor: [11, 11]
      });
      L.marker([ind.lat, ind.lon], { icon }).addTo(g)
        .bindPopup(`<strong>${ind.name}</strong><br><small>${ind.type} · ${ind.district}</small><br>
          Green Score: <b style="color:${color}">${ind.green_score}</b><br>
          Violations: <b>${ind.violations}</b> · Status: <b>${ind.status}</b>`);
    });
    this.layers.industry = g.addTo(this.map);
  },

  async loadNoise() {
    const d = await api('/api/noise');
    if (!d) return;
    const g = L.layerGroup();
    (d.locations || []).forEach(n => {
      const color = n.violated ? '#e53e3e' : '#10c44c';
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:${color};width:20px;height:20px;border-radius:50%;
               border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:10px">🔊</div>`,
        iconSize: [20, 20], iconAnchor: [10, 10]
      });
      L.marker([n.lat, n.lon], { icon }).addTo(g)
        .bindPopup(`<strong>${n.name}</strong><br>${n.zone} Zone<br>
          <b style="color:${color}">${n.current_dba} dB</b> (limit ${n.limit_dba} dB)<br>
          ${n.violated ? '⚠ VIOLATED' : '✅ OK'}`);
    });
    this.layers.noise = g.addTo(this.map);
  },

  async loadRivers() {
    const d = await api('/api/rivers');
    if (!d) return;
    const g = L.layerGroup();
    const statusColor = {
      'Critical': '#e53e3e',
      'Severely Polluted': '#ff6b00',
      'Highly Polluted': '#f5a623',
      'Polluted': '#ffff00'
    };
    (d.rivers || []).forEach(r => {
      const color = statusColor[r.status] || '#9cb3c9';
      // Use precise GPS polyline if available, fallback to start/end
      const coords = (r.polyline && r.polyline.length > 1)
        ? r.polyline
        : [[r.start_lat, r.start_lon], [r.end_lat, r.end_lon]];
      L.polyline(coords, { color, weight: 5, opacity: 0.85 }).addTo(g)
        .bindPopup(`
          <div style="min-width:220px">
            <strong style="font-size:13px">${r.river} River</strong><br>
            <small style="color:#9cb3c9">${r.stretch}</small><br>
            <div style="margin:6px 0;padding:6px 8px;background:${color}22;border-radius:6px;border-left:3px solid ${color}">
              <b style="color:${color}">${r.status}</b> · Priority Class ${r.priority_class}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11px;margin-bottom:6px">
              <span>BOD: <b style="color:${r.latest_bod>5?'#e53e3e':'#10c44c'}">${r.latest_bod} mg/L</b></span>
              <span>DO: <b style="color:${r.latest_do<4?'#e53e3e':'#10c44c'}">${r.latest_do} mg/L</b></span>
              <span>pH: <b>${r.latest_ph}</b></span>
              <span>Length: <b>${r.length_km || '?'} km</b></span>
            </div>
            <div style="font-size:10px;color:#9cb3c9;border-top:1px solid rgba(255,255,255,0.12);padding-top:5px">
              ${r.primary_source}<br>
              🔴 ${r.jaundice_link || ''}
            </div>
          </div>`);
      // Add monitoring station markers on river
      (r.monitoring_stations || []).forEach(ms => {
        L.circleMarker([ms.lat, ms.lon], {
          radius: 6, fillColor: color, color: '#fff',
          weight: 2, fillOpacity: 0.9
        }).addTo(g).bindPopup(`<b>${ms.name}</b><br><small>${ms.type}</small>`);
      });
    });
    this.layers.rivers = g;
  },


  async loadHeatmap() {
    const d = await api('/api/heatmap');
    if (!d?.heatmap_points) return;
    this.heatLayer = L.heatLayer(d.heatmap_points, {
      radius: 35, blur: 25, maxZoom: 12,
      gradient: { 0.2: '#00e400', 0.5: '#ffff00', 0.7: '#ff7e00', 0.9: '#ff0000', 1.0: '#7e0023' }
    }).addTo(this.map);
    this.layers.heatmap = this.heatLayer;
  },

  toggleLayer(name, btn) {
    btn.classList.toggle('active');
    const layer = this.layers[name];
    if (!layer) return;
    if (this.map.hasLayer(layer)) this.map.removeLayer(layer);
    else layer.addTo(this.map);
  },

  setTimeSlice(val) {
    const hrs = parseInt(val);
    const d = new Date(); d.setHours(d.getHours() - (23 - hrs));
    $('sliderLabel').textContent = hrs === 23 ? 'Current' : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  },

  _populateStationList(stations) {
    const el = $('stationList');
    if (!el) return;
    el.innerHTML = stations.map(s => `
      <div class="station-row" onclick="window.MapView.map.flyTo([${s.lat},${s.lon}],12)">
        <div class="aqi-dot" style="background:${aqi2color(s.aqi)}"></div>
        <div class="station-info">
          <div class="station-name">${s.name}</div>
          <div class="station-dist">${s.station_id.toUpperCase()}</div>
        </div>
        <div class="aqi-val" style="color:${aqi2color(s.aqi)}">${s.aqi}</div>
      </div>`).join('');
  },

  async loadWeatherPanel() {
    const d = await api('/api/weather');
    const el = $('weatherCard');
    if (!el || !d) return;
    el.innerHTML = `🌡 Temp: <b>${d.temp_c}°C</b><br>
      💧 Humidity: <b>${d.humidity_pct}%</b><br>
      💨 Wind: <b>${d.wind_speed_ms} m/s @ ${d.wind_dir_deg}°</b><br>
      👁 Visibility: <b>${(d.visibility_m/1000).toFixed(1)} km</b>`;
  }
};

// ── Forecast View ─────────────────────────────────────────────────────────────
window.ForecastView = {
  chart: null, citizenChart: null,
  async load() {
    const sid = $('fcStation')?.value || 'raipur';
    const d = await api(`/api/forecast?station_id=${sid}&horizon=72`);
    if (!d?.forecast) return;

    const labels = d.forecast.map((p, i) => i % 6 === 0 ? new Date(p.timestamp).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit' }) : '');
    const vals   = d.forecast.map(p => p.forecast_aqi);
    const lo     = d.forecast.map(p => p.lower_80);
    const hi     = d.forecast.map(p => p.upper_80);

    const ctx = $('chartForecast');
    this.chart?.destroy();
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'AQI Forecast', data: vals, borderColor: '#2980d4', borderWidth: 2, fill: false, tension: 0.4, pointRadius: 0 },
          { label: '80% Upper', data: hi, borderColor: 'transparent', fill: '+1', backgroundColor: 'rgba(41,128,212,0.12)', tension: 0.4, pointRadius: 0 },
          { label: '80% Lower', data: lo, borderColor: 'transparent', fill: false, tension: 0.4, pointRadius: 0 }
        ]
      },
      options: chartOpts({ plugins: { legend: { display: true, position: 'top' } } })
    });

    $('fcHealthAdvisory').textContent = '🩺 ' + d.health_advisory;
    this._drawDaySummary(d.forecast);
  },

  _drawDaySummary(forecast) {
    const days = {};
    forecast.forEach(p => {
      const dt = new Date(p.timestamp);
      const key = dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
      if (!days[key]) days[key] = [];
      days[key].push(p.forecast_aqi);
    });
    $('daySummary').innerHTML = Object.entries(days).slice(0, 7).map(([day, vals]) => {
      const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      const mn  = Math.round(Math.min(...vals));
      const mx  = Math.round(Math.max(...vals));
      const col = aqi2color(avg);
      return `<div class="day-card">
        <div><div class="day-name">${day}</div><div class="day-range">↓${mn} – ↑${mx}</div></div>
        <div class="day-aqi" style="color:${col}">${avg}</div>
        <div class="day-badge" style="background:${col}22;color:${col}">${aqi2cat(avg)}</div>
      </div>`;
    }).join('');
  }
};

// ── Compliance View ───────────────────────────────────────────────────────────
window.ComplianceView = {
  data: [],
  async load() {
    const d = await api('/api/industries');
    if (!d) return;
    this.data = d.industries || [];
    const rows = this.data.sort((a, b) => a.green_score - b.green_score);
    $('complianceTable').innerHTML = rows.map((ind, i) => {
      const color = ind.green_score >= 80 ? '#10c44c' : ind.green_score >= 60 ? '#f5a623' : '#e53e3e';
      const badge = ind.status === 'Compliant'
        ? '<span class="lb-badge badge-green">Compliant</span>'
        : '<span class="lb-badge badge-red">Non-Compliant</span>';
      return `<tr>
        <td>${i + 1}</td>
        <td><b>${ind.name}</b></td>
        <td>${ind.type}</td>
        <td>${ind.district}</td>
        <td><div style="display:flex;align-items:center;gap:6px">
          <div style="width:80px;height:6px;background:rgba(255,255,255,0.1);border-radius:3px">
            <div style="width:${ind.green_score}%;height:100%;background:${color};border-radius:3px"></div>
          </div>
          <b style="color:${color}">${ind.green_score}</b>
        </div></td>
        <td><b style="color:${ind.violations > 10 ? '#e53e3e' : '#f5a623'}">${ind.violations}</b></td>
        <td>${badge}</td>
        <td><button class="btn btn-sm btn-primary" onclick="alert('Notice sent to ${ind.name.replace(/'/g, '')}')">Send Notice</button></td>
      </tr>`;
    }).join('');
    const violators = this.data.filter(i => i.status === 'Non-Compliant').length;
    $('cmpNonCompliant').textContent = violators;
    $('cmpCompliant').textContent = this.data.length - violators;
  },

  exportCSV() {
    const rows = [['Name', 'Type', 'District', 'Green Score', 'Violations', 'Status']];
    this.data.forEach(i => rows.push([i.name, i.type, i.district, i.green_score, i.violations, i.status]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv,' + encodeURIComponent(csv);
    a.download = 'prithvinet_compliance.csv';
    a.click();
  }
};

// ── Water View ────────────────────────────────────────────────────────────────
window.WaterView = {
  async load() {
    const [rd, jd] = await Promise.all([api('/api/rivers'), api('/api/jaundice')]);
    const statusColor = { 'Critical': '#e53e3e', 'Severely Polluted': '#ff6b00', 'Highly Polluted': '#f5a623', 'Polluted': '#ffff00' };
    // Build jaundice lookup by district
    const jaundiceByDistrict = {};
    (jd?.outbreaks || []).forEach(o => { jaundiceByDistrict[o.district] = o; });
    $('riverCards').innerHTML = (rd?.rivers || []).map(r => {
      const col = statusColor[r.status] || '#9cb3c9';
      const jLink = r.jaundice_link || '';
      const stations_html = (r.monitoring_stations || []).map(ms =>
        `<span style="font-size:10px;background:rgba(41,128,212,0.2);padding:2px 7px;border-radius:10px;margin-right:4px">${ms.name}</span>`
      ).join('');
      return `<div class="card" style="border-left:3px solid ${col}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong style="font-size:14px">🌊 ${r.river} River</strong>
            <div style="font-size:11px;color:var(--gray-400)">${r.stretch} · ${r.length_km||'?'} km</div></div>
          <span class="lb-badge" style="background:${col}22;color:${col}">${r.status}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;font-size:12px">
          <div style="text-align:center;background:rgba(255,255,255,0.05);padding:6px;border-radius:6px"><div style="font-size:18px;font-weight:800;color:${r.latest_bod>5?'#e53e3e':'#10c44c'}">${r.latest_bod}</div><div style="font-size:10px;color:var(--gray-400)">BOD mg/L</div></div>
          <div style="text-align:center;background:rgba(255,255,255,0.05);padding:6px;border-radius:6px"><div style="font-size:18px;font-weight:800;color:${r.latest_do<4?'#e53e3e':'#2980d4'}">${r.latest_do}</div><div style="font-size:10px;color:var(--gray-400)">DO mg/L</div></div>
          <div style="text-align:center;background:rgba(255,255,255,0.05);padding:6px;border-radius:6px"><div style="font-size:18px;font-weight:800">${r.latest_ph}</div><div style="font-size:10px;color:var(--gray-400)">pH</div></div>
          <div style="text-align:center;background:rgba(255,255,255,0.05);padding:6px;border-radius:6px"><div style="font-size:18px;font-weight:800">${r.priority_class}</div><div style="font-size:10px;color:var(--gray-400)">Class</div></div>
        </div>
        <div style="margin-top:8px">${stations_html}</div>
        <div style="font-size:11px;color:var(--gray-400);margin-top:6px">📍 ${r.primary_source}</div>
        ${jLink?`<div style="margin-top:6px;font-size:11px;padding:6px 8px;border-radius:6px;background:rgba(229,62,62,0.12);border:1px solid rgba(229,62,62,0.25);color:#e53e3e">🦠 Health Link: ${jLink}</div>`:''}
      </div>`;
    }).join('');
    // Jaundice summary card
    if (jd) {
      const summaryHtml = `<div class="card" style="border-left:3px solid #e53e3e;margin-top:0">
        <div class="card-title">🦠 Jaundice Outbreak Summary (2024) — Linked to Water Contamination</div>
        <div style="display:flex;gap:20px;margin-bottom:10px;font-size:12px">
          <div>Total Cases: <b style="color:#e53e3e;font-size:18px">${jd.total_cases}</b></div>
          <div>Deaths: <b style="color:#e53e3e">${jd.total_deaths}</b></div>
          <div>Districts Affected: <b>${jd.outbreaks.length}</b></div>
        </div>
        ${jd.outbreaks.slice(0,5).map(o => `
          <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11px">
            <span><b>${o.district}</b> – ${o.suspected_source}</span>
            <span style="color:#e53e3e;font-weight:700">${o.total_cases} cases</span>
          </div>`).join('')}
      </div>`;
      $('riverCards').insertAdjacentHTML('afterbegin', summaryHtml);
    }
  }
};

// ── Noise View ────────────────────────────────────────────────────────────────
window.NoiseView = {
  chart: null,
  async load() {
    const d = await api('/api/noise');
    if (!d) return;
    const locs = d.locations || [];
    const grouped = {};
    locs.forEach(n => {
      if (!grouped[n.zone]) grouped[n.zone] = { values: [], limit: n.limit_dba };
      grouped[n.zone].values.push(n.current_dba);
      grouped[n.zone].limit = n.limit_dba;
    });
    const zones = Object.keys(grouped);
    const zoneAvg = zones.map(z => {
      const vals = grouped[z].values;
      return vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 0;
    });
    const zoneLimit = zones.map(z => grouped[z].limit);
    const ctx = $('chartNoise');
    this.chart?.destroy();
    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: zones,
        datasets: [
          {
            label: 'Current Avg dB',
            data: zoneAvg,
            backgroundColor: ['#2980d4cc', '#ff6b00cc', '#10c44ccc', '#8f3f97cc'],
            borderColor: ['#2980d4', '#ff6b00', '#10c44c', '#8f3f97'],
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'CPCB Limit dB',
            data: zoneLimit,
            backgroundColor: 'rgba(229,62,62,0.2)',
            borderColor: '#e53e3e',
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: chartOpts({ plugins: { legend: { display: true, position: 'top' } } })
    });
    $('noiseCards').innerHTML = locs.map(n => {
      const color = n.violated ? '#e53e3e' : '#10c44c';
      const pct = Math.min(100, (n.current_dba / n.limit_dba) * 100);
      const sourceTag = n.source === 'cpcb_noise_csv' ? '📋 CPCB CSV' : '📡 Live';
      return `<div class="card" style="padding:10px;border-left:3px solid ${color}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <div><strong>${n.name}</strong> <span style="font-size:10px;color:var(--gray-400)">${n.zone} · ${sourceTag}</span></div>
          <div style="font-size:20px;font-weight:800;color:${color}">${n.current_dba} dB</div>
        </div>
        <div class="score-bar-wrap">
          <div class="score-bar"><div class="score-fill" style="width:${pct}%;background:${color}"></div></div>
          <span style="font-size:10px;color:var(--gray-400)">limit ${n.limit_dba} dB (${n.period})</span>
        </div>
        ${n.violated ? `<div style="font-size:11px;color:#e53e3e;margin-top:4px;font-weight:600">⚠ Exceeded by +${n.excess_dba} dB</div>` : '<div style="font-size:11px;color:#10c44c;margin-top:4px">✅ Within limit</div>'}
      </div>`;
    }).join('');
  }
};

// ── Copilot View ──────────────────────────────────────────────────────────────
window.CopilotView = {
  chart: null,
  suggest(el) { $('copilotInput').value = el.textContent; },
  async run() {
    const q = $('copilotInput').value.trim();
    if (!q) return;
    const aqi = window.MapView.stationData.length
      ? Math.round(window.MapView.stationData.reduce((s, x) => s + x.aqi, 0) / window.MapView.stationData.length)
      : 120;
    const r = await api('/api/copilot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q, current_aqi: aqi })
    });
    if (!r) return;
    $('copilotResult').classList.add('visible');
    $('copilotInterpret').textContent = r.interpretation;
    $('cpCurrentAqi').textContent  = r.current_aqi;
    $('cpProjectedAqi').textContent = r.projected_aqi;
    $('cpDeltaAqi').textContent    = '−' + r.delta_aqi;
    $('cpPm25').textContent        = '−' + r.pm25_reduction_ugm3;
    $('cpSo2').textContent         = '−' + r.so2_reduction_ugm3;
    $('cpConf').textContent        = r.confidence_pct + '%';
    $('cpRecommendation').textContent = '💡 ' + r.recommendation;
    const ctx = $('chartCopilot');
    this.chart?.destroy();
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: r.trajectory.map(t => t.date),
        datasets: [
          { label: 'AQI', data: r.trajectory.map(t => t.aqi), borderColor: '#2980d4', borderWidth: 2, tension: 0.4, fill: false },
          { label: 'Upper', data: r.trajectory.map(t => t.upper), borderColor: 'transparent', fill: '+1', backgroundColor: 'rgba(41,128,212,0.15)', borderWidth: 0, tension: 0.4 },
          { label: 'Lower', data: r.trajectory.map(t => t.lower), borderColor: 'transparent', fill: false, tension: 0.4 }
        ]
      },
      options: chartOpts({ plugins: { legend: { display: false } } })
    });
  }
};

// ── Citizen View ──────────────────────────────────────────────────────────────
window.CitizenView = {
  chart: null,
  async load() {
    const d = await api('/api/health-story');
    if (!d) return;
    // Update gauge
    const aqi = d.current_aqi;
    const color = aqi2color(aqi);
    const CIRCUM = 251;
    const fill = Math.min(CIRCUM, (aqi / 500) * CIRCUM);
    const gaugeEl = $('gaugeFill');
    if (gaugeEl) { gaugeEl.style.stroke = color; gaugeEl.style.strokeDasharray = `${fill} ${CIRCUM}`; }
    $('gaugeAqiText').textContent = aqi;
    $('gaugeAqiText').style.fill = color;
    $('gaugeCatText').textContent = d.category;
    $('airStoryText').textContent = d.story;
    $('cigCount').textContent = d.cigarette_equivalent + ' cigarettes';
    $('healthAdvice').textContent = d.advice;
    this._drawCitizenForecast(d.forecast_24h || []);
    this._drawLeaderboard();
  },

  _drawCitizenForecast(fc) {
    const ctx = $('chartCitizenFc');
    if (!ctx || !fc.length) return;
    this.chart?.destroy();
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: fc.map((_, i) => i % 4 === 0 ? `+${i}h` : ''),
        datasets: [{
          data: fc.map(p => p.forecast_aqi),
          fill: true, backgroundColor: 'rgba(41,128,212,0.2)',
          borderColor: '#2980d4', borderWidth: 2, tension: 0.4, pointRadius: 0
        }]
      },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false } }, y: { grid: { color: GRIDCOLOR } } }
      }
    });
  },

  async _drawLeaderboard() {
    const d = await api('/api/industries/leaderboard');
    const el = $('leaderboard');
    if (!el || !d) return;
    el.innerHTML = (d.leaderboard || []).map((ind, i) => {
      const color = ind.green_score >= 80 ? '#10c44c' : ind.green_score >= 60 ? '#f5a623' : '#e53e3e';
      const badgeCls = ind.green_score >= 80 ? 'badge-green' : ind.green_score >= 60 ? 'badge-yellow' : 'badge-red';
      const crown = i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
      return `<div class="lb-row">
        <div class="lb-rank">${crown}</div>
        <div class="lb-info">
          <div class="lb-name">${ind.name}</div>
          <div class="lb-type">${ind.type} · ${ind.district}</div>
          <div class="score-bar-wrap">
            <div class="score-bar"><div class="score-fill" style="width:${ind.green_score}%;background:${color}"></div></div>
          </div>
        </div>
        <div class="lb-score" style="color:${color}">${ind.green_score}</div>
        <span class="lb-badge ${badgeCls}">${ind.green_score >= 90 ? '⭐ Cert' : ind.status === 'Compliant' ? 'OK' : 'Violating'}</span>
      </div>`;
    }).join('');
  },

  getGPS() {
    navigator.geolocation?.getCurrentPosition(pos => {
      $('wbLat').value = pos.coords.latitude.toFixed(6);
      $('wbLon').value = pos.coords.longitude.toFixed(6);
    }, () => {
      // default to Raipur
      $('wbLat').value = '21.2514'; $('wbLon').value = '81.6296';
    });
  },

  async submitComplaint() {
    const desc = $('wbDesc').value.trim();
    const lat  = parseFloat($('wbLat').value);
    const lon  = parseFloat($('wbLon').value);
    if (!desc || isNaN(lat) || isNaN(lon)) {
      alert('Please fill in description and location first.');
      return;
    }
    const r = await api('/api/whistleblower', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: desc, lat, lon })
    });
    if (!r) return;
    const el = $('wbResult');
    el.style.display = 'block';
    el.innerHTML = r.status === 'submitted'
      ? `<div style="padding:12px;border-radius:8px;background:rgba(16,196,76,0.15);border:1px solid rgba(16,196,76,0.4)">
          ✅ <strong>Complaint Submitted Anonymously</strong><br>
          Token: <code style="background:rgba(255,255,255,0.1);padding:2px 8px;border-radius:4px;font-size:13px">#${r.token}</code><br>
          <small>Routed to: ${r.message}</small>
        </div>`
      : `<div style="padding:12px;border-radius:8px;background:rgba(229,62,62,0.15);border:1px solid rgba(229,62,62,0.4)">
          ❌ ${r.reason}
        </div>`;
  }
};

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  window.App.init();
  // Pre-connect WebSocket for live updates
  try {
    const ws = new WebSocket(`${WS_API}/ws/live`);
    ws.onmessage = e => {
      const d = JSON.parse(e.data);
      if (d.type === 'aqi_update' && window.App.currentPage === 'map') {
        window.MapView.stationData = d.stations;
        window.MapView._populateStationList(d.stations);
      }
    };
  } catch {}
});
