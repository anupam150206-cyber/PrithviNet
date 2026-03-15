/**
 * PortalMap.jsx — Government-styled interactive map for all CECB portals.
 * Shows all 6 data layers: Air Stations, Water Quality, Noise Monitoring,
 * Industries, Polluted Rivers, and Health Outbreaks (Jaundice).
 */
import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import 'leaflet/dist/leaflet.css';

// Fix broken Leaflet default icons under Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function MapResizer() {
  const map = useMap();
  React.useEffect(() => {
    map.invalidateSize({ animate: false });
    const t = setTimeout(() => map.invalidateSize({ animate: false }), 450);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

// ── Colour helpers ────────────────────────────────────────────────────────────
const aqiColor = (v = 0) => {
  if (v <= 50)  return '#1D9E75';
  if (v <= 100) return '#92C16A';
  if (v <= 150) return '#EF9F27';
  if (v <= 200) return '#E85D24';
  if (v <= 300) return '#C43B3B';
  return '#791F1F';
};
const scoreColor = (score = 100) => {
  if (score >= 80) return '#1D9E75';
  if (score >= 60) return '#EF9F27';
  return '#C43B3B';
};
const waterColor = (status = '') => {
  const s = String(status).toLowerCase();
  if (s.includes('severely')) return '#791F1F';
  if (s.includes('moderately') || (s.includes('polluted') && !s.includes('slightly'))) return '#C43B3B';
  if (s.includes('slightly')) return '#EF9F27';
  return '#1D9E75';
};
const noiseColor = (db = 0, limit = 75) => {
  const d = Number(db); const l = Number(limit) || 75;
  if (d > l + 5)  return '#C43B3B';
  if (d > l)      return '#EF9F27';
  return '#1D9E75';
};
const riverColor = (status = '') => {
  const s = String(status).toLowerCase();
  if (s.includes('severely')) return '#791F1F';
  if (s.includes('polluted')) return '#C43B3B';
  return '#EF9F27';
};

// ── River polyline parser ─────────────────────────────────────────────────────
const inCG = (lat, lon) => lat >= 17.78 && lat <= 24.1 && lon >= 80.25 && lon <= 84.4;

function parseRiverPolyline(river) {
  const raw =
    river?.polyline?.length
      ? river.polyline
      : [[river.start_lat, river.start_lon], [river.end_lat, river.end_lon]];
  return raw
    .map((pt) => {
      if (!Array.isArray(pt) || pt.length < 2) return null;
      const a = Number(pt[0]);
      const b = Number(pt[1]);
      if (isNaN(a) || isNaN(b)) return null;
      if (inCG(a, b)) return [a, b];
      if (inCG(b, a)) return [b, a];
      return null;
    })
    .filter(Boolean);
}

// ── Layer definitions ─────────────────────────────────────────────────────────
const LAYER_DEFS = [
  { key: 'air',      label: '🌫️ Air Stations',     color: '#185FA5' },
  { key: 'water',    label: '💧 Water Quality',     color: '#0F6E56' },
  { key: 'noise',    label: '🔊 Noise Stations',    color: '#534AB7' },
  { key: 'industry', label: '🏭 Industries',        color: '#854F0B' },
  { key: 'rivers',   label: '🏞️ Rivers',            color: '#1565C0' },
  { key: 'jaundice', label: '🏥 Health Outbreaks',  color: '#6A1B9A' },
];

// ── Legend card ───────────────────────────────────────────────────────────────
function LegendCard({ title, items }) {
  return (
    <div style={{ background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 8, padding: '10px 12px' }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5f7492', marginBottom: 8 }}>
        {title}
      </div>
      {items.map((it) => (
        <div key={it.label} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: it.color, flexShrink: 0, display: 'inline-block' }} />
          <span style={{ fontSize: 11, color: '#2d4560' }}>{it.label}</span>
        </div>
      ))}
    </div>
  );
}

// ── Stat pill ─────────────────────────────────────────────────────────────────
function StatPill({ label, value, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#fff', border: `1px solid ${color}30`, borderTop: `3px solid ${color}`, borderRadius: 8, padding: '8px 14px', minWidth: 80 }}>
      <div style={{ fontSize: 20, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 10, fontWeight: 600, color: '#5f7492', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2 }}>{label}</div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function PortalMap({ portalData, role = 'SUPER_ADMIN' }) {
  const [layers, setLayers] = useState({
    air: true, water: true, noise: true, industry: true, rivers: true, jaundice: false,
  });
  const [jaundice, setJaundice] = useState([]);
  const [tileMode, setTileMode] = useState('street');
  const [selectedLayer, setSelectedLayer] = useState(null); // info sidebar

  // Fetch jaundice-locations (not in standard portalData fetch)
  useEffect(() => {
    fetch('/api/jaundice-locations')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.locations) setJaundice(d.locations); })
      .catch(() => {});
  }, []);

  const validCoord = (lat, lon) => {
    const la = Number(lat); const lo = Number(lon);
    return !isNaN(la) && !isNaN(lo) && inCG(la, lo);
  };

  // Derive data slices from portalData (refreshed by PortalAccess every 30 s)
  const aqiStations = useMemo(() =>
    (portalData?.aqiAll?.stations || portalData?.aqi?.stations || [])
      .filter((s) => validCoord(s.lat, s.lon)),
    [portalData]);

  const waterStations = useMemo(() =>
    (portalData?.waterQualityStations?.stations || portalData?.waterStations?.stations || [])
      .filter((s) => validCoord(s.lat, s.lon)),
    [portalData]);

  const noiseStations = useMemo(() =>
    (portalData?.noiseStations?.stations || [])
      .filter((s) => validCoord(s.lat, s.lon)),
    [portalData]);

  const industries = useMemo(() =>
    (portalData?.industries?.industries || [])
      .filter((i) => validCoord(i.lat, i.lon)),
    [portalData]);

  const rivers = useMemo(() =>
    (portalData?.rivers?.rivers || []),
    [portalData]);

  const validJaundice = useMemo(() =>
    jaundice.filter((j) => validCoord(j.lat, j.lon)),
    [jaundice]);

  const totalMarkers =
    (layers.air ? aqiStations.length : 0) +
    (layers.water ? waterStations.length : 0) +
    (layers.noise ? noiseStations.length : 0) +
    (layers.industry ? industries.length : 0) +
    (layers.jaundice ? validJaundice.length : 0);

  const tileUrl = tileMode === 'satellite'
    ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tileAttr = tileMode === 'satellite'
    ? 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  const toggleLayer = (key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }));

  // Critical/non-compliant counts for header summary
  const criticalAir = aqiStations.filter((s) => Number(s.aqi) > 200).length;
  const nonCompliantInd = industries.filter((i) => Number(i.green_score) < 60).length;
  const pollutedWater = waterStations.filter((s) => String(s.status).toLowerCase().includes('polluted')).length;
  const noiseViolations = noiseStations.filter((s) => Number(s.avg_noise_db) > Number(s.exceedance_limit)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── Map header ── */}
      <div style={{ background: '#0D3B7A', color: '#fff', borderRadius: 10, padding: '14px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.65, marginBottom: 3 }}>
              Chhattisgarh Environment Control Board — PrithviNet GIS
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2 }}>Live Environmental Surveillance Map</div>
            <div style={{ fontSize: 12, opacity: 0.72, marginTop: 4 }}>
              {totalMarkers} active markers · All 33 districts of Chhattisgarh · Data refreshed every 30 s
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignSelf: 'center' }}>
            {['street', 'satellite'].map((m) => (
              <button key={m} onClick={() => setTileMode(m)}
                style={{ background: tileMode === m ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', borderRadius: 6, padding: '7px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em' }}>
                {m === 'street' ? '🛣️ Street' : '🛰️ Satellite'}
              </button>
            ))}
          </div>
        </div>

        {/* Summary stats */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <StatPill label="Air Stations" value={aqiStations.length} color="#90CAF9" />
          <StatPill label="Critical AQI" value={criticalAir} color="#FF8A80" />
          <StatPill label="Water Stations" value={waterStations.length} color="#A5D6A7" />
          <StatPill label="Polluted Water" value={pollutedWater} color="#FFD54F" />
          <StatPill label="Noise Stations" value={noiseStations.length} color="#CE93D8" />
          <StatPill label="Noise Violations" value={noiseViolations} color="#FFAB91" />
          <StatPill label="Industries" value={industries.length} color="#FFCC80" />
          <StatPill label="Non-Compliant" value={nonCompliantInd} color="#EF9A9A" />
          <StatPill label="Rivers" value={rivers.length} color="#80DEEA" />
          <StatPill label="Health Sites" value={validJaundice.length} color="#CF94DA" />
        </div>
      </div>

      {/* ── Layer toggles ── */}
      <div style={{ background: '#F4F7FB', border: '1px solid #D3DEEF', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#5f7492', marginRight: 4 }}>Layers:</span>
        {LAYER_DEFS.map((ld) => (
          <button key={ld.key} onClick={() => toggleLayer(ld.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px',
              borderRadius: 6, border: `1px solid ${layers[ld.key] ? ld.color : '#D3DEEF'}`,
              background: layers[ld.key] ? ld.color + '18' : '#fff',
              color: layers[ld.key] ? ld.color : '#8a9bb5',
              fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s',
            }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: layers[ld.key] ? ld.color : '#ccc', display: 'inline-block', flexShrink: 0 }} />
            {ld.label}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#5f7492', fontWeight: 600 }}>
          Click a layer to toggle · Click any marker for details
        </span>
      </div>

      {/* ── Map container ── */}
      <div style={{ height: 540, borderRadius: 10, overflow: 'hidden', border: '1px solid #D3DEEF', boxShadow: '0 2px 12px rgba(13,59,122,0.08)' }}>
        <MapContainer
          center={[21.2514, 81.6296]}
          zoom={7}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <MapResizer />
          <TileLayer url={tileUrl} attribution={tileAttr} />

          {/* ─── Air Quality Stations ─────────────────────────────────── */}
          {layers.air && aqiStations.map((s) => (
            <CircleMarker
              key={s.station_id || s.id || `air-${s.name}`}
              center={[Number(s.lat), Number(s.lon)]}
              radius={Number(s.aqi) > 200 ? 10 : 8}
              fillColor={aqiColor(s.aqi)}
              color={aqiColor(s.aqi)}
              fillOpacity={0.85}
              weight={2}
            >
              <Tooltip sticky>
                <strong>{s.name}</strong><br />AQI: {s.aqi} · {s.district}
              </Tooltip>
              <Popup>
                <div style={{ fontSize: 12, minWidth: 170 }}>
                  <div style={{ fontWeight: 700, color: '#185FA5', marginBottom: 6 }}>🌫️ {s.name}</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr><td style={{ color: '#5f7492', paddingRight: 8 }}>District</td><td><strong>{s.district}</strong></td></tr>
                      <tr><td style={{ color: '#5f7492' }}>AQI</td><td><strong style={{ color: aqiColor(s.aqi) }}>{s.aqi}</strong></td></tr>
                      {s.pm25 !== undefined && <tr><td style={{ color: '#5f7492' }}>PM2.5</td><td>{s.pm25} µg/m³</td></tr>}
                      {s.pm10 !== undefined && <tr><td style={{ color: '#5f7492' }}>PM10</td><td>{s.pm10} µg/m³</td></tr>}
                      {s.no2 !== undefined && <tr><td style={{ color: '#5f7492' }}>NO₂</td><td>{s.no2} µg/m³</td></tr>}
                      {s.so2 !== undefined && <tr><td style={{ color: '#5f7492' }}>SO₂</td><td>{s.so2} µg/m³</td></tr>}
                      {s.status && <tr><td style={{ color: '#5f7492' }}>Status</td><td><strong>{s.status}</strong></td></tr>}
                    </tbody>
                  </table>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* ─── Water Quality Stations ───────────────────────────────── */}
          {layers.water && waterStations.map((s) => (
            <CircleMarker
              key={s.id || s.station_code || `water-${s.station_name}`}
              center={[Number(s.lat), Number(s.lon)]}
              radius={7}
              fillColor={waterColor(s.status)}
              color={waterColor(s.status)}
              fillOpacity={0.8}
              weight={2}
              dashArray="4 3"
            >
              <Tooltip sticky>
                <strong>{s.station_name || s.name}</strong><br />BOD: {s.bod} mg/L · {s.status}
              </Tooltip>
              <Popup>
                <div style={{ fontSize: 12, minWidth: 170 }}>
                  <div style={{ fontWeight: 700, color: '#0F6E56', marginBottom: 6 }}>💧 {s.station_name || s.name}</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr><td style={{ color: '#5f7492', paddingRight: 8 }}>River</td><td><strong>{s.river}</strong></td></tr>
                      <tr><td style={{ color: '#5f7492' }}>District</td><td>{s.district}</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>BOD</td><td><strong>{s.bod}</strong> mg/L (limit: {s.bod_limit})</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>DO</td><td>{s.do} mg/L</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>pH</td><td>{s.ph}</td></tr>
                      {s.tss !== undefined && <tr><td style={{ color: '#5f7492' }}>TSS</td><td>{s.tss} mg/L</td></tr>}
                      <tr><td style={{ color: '#5f7492' }}>Status</td><td><strong style={{ color: waterColor(s.status) }}>{s.status}</strong></td></tr>
                    </tbody>
                  </table>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* ─── Noise Monitoring Stations ────────────────────────────── */}
          {layers.noise && noiseStations.map((s) => (
            <CircleMarker
              key={s.id || `noise-${s.location}`}
              center={[Number(s.lat), Number(s.lon)]}
              radius={6}
              fillColor={noiseColor(s.avg_noise_db, s.exceedance_limit)}
              color={noiseColor(s.avg_noise_db, s.exceedance_limit)}
              fillOpacity={0.75}
              weight={1.5}
            >
              <Tooltip sticky>
                <strong>{s.location}</strong><br />{s.avg_noise_db} dB · {s.status}
              </Tooltip>
              <Popup>
                <div style={{ fontSize: 12, minWidth: 170 }}>
                  <div style={{ fontWeight: 700, color: '#534AB7', marginBottom: 6 }}>🔊 {s.location}</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr><td style={{ color: '#5f7492', paddingRight: 8 }}>Zone Type</td><td>{s.zone} ({s.type})</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>District</td><td>{s.district}</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>Noise Level</td><td><strong>{s.avg_noise_db}</strong> dB</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>Limit</td><td>{s.exceedance_limit} dB</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>Status</td><td><strong style={{ color: noiseColor(s.avg_noise_db, s.exceedance_limit) }}>{s.status}</strong></td></tr>
                      {s.primary_source && <tr><td style={{ color: '#5f7492' }}>Source</td><td style={{ fontSize: 11 }}>{s.primary_source}</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* ─── Industries ───────────────────────────────────────────── */}
          {layers.industry && industries.map((ind) => (
            <CircleMarker
              key={ind.id || `ind-${ind.name}`}
              center={[Number(ind.lat), Number(ind.lon)]}
              radius={Number(ind.violations) > 15 ? 11 : Number(ind.violations) > 5 ? 9 : 7}
              fillColor={scoreColor(ind.green_score)}
              color={scoreColor(ind.green_score)}
              fillOpacity={0.85}
              weight={2}
            >
              <Tooltip sticky>
                <strong>{ind.name}</strong><br />Score: {ind.green_score}/100 · {ind.violations} violations
              </Tooltip>
              <Popup>
                <div style={{ fontSize: 12, minWidth: 185 }}>
                  <div style={{ fontWeight: 700, color: '#854F0B', marginBottom: 6 }}>🏭 {ind.name}</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr><td style={{ color: '#5f7492', paddingRight: 8 }}>Type</td><td>{ind.type}</td></tr>
                      <tr><td style={{ color: '#5f7492' }}>District</td><td>{ind.district}</td></tr>
                      <tr>
                        <td style={{ color: '#5f7492' }}>Green Score</td>
                        <td><strong style={{ color: scoreColor(ind.green_score) }}>{ind.green_score}/100</strong></td>
                      </tr>
                      <tr><td style={{ color: '#5f7492' }}>Violations</td><td><strong>{ind.violations}</strong></td></tr>
                      <tr>
                        <td style={{ color: '#5f7492' }}>Status</td>
                        <td><strong style={{ color: String(ind.status).toLowerCase().includes('non') ? '#C43B3B' : '#1D9E75' }}>{ind.status}</strong></td>
                      </tr>
                      <tr><td style={{ color: '#5f7492' }}>Emissions</td><td>{ind.base_emissions} kg/day</td></tr>
                    </tbody>
                  </table>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* ─── Polluted Rivers ──────────────────────────────────────── */}
          {layers.rivers && rivers.map((river) => {
            const coords = parseRiverPolyline(river);
            if (!coords || coords.length < 2) return null;
            return (
              <Polyline
                key={river.id || `river-${river.river}`}
                positions={coords}
                color={riverColor(river.status)}
                weight={5}
                opacity={0.8}
              >
                <Tooltip sticky>
                  <strong>{river.river}</strong> · {river.stretch}<br />Status: {river.status}
                </Tooltip>
                <Popup>
                  <div style={{ fontSize: 12, minWidth: 180 }}>
                    <div style={{ fontWeight: 700, color: '#1565C0', marginBottom: 6 }}>🏞️ {river.river}</div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr><td style={{ color: '#5f7492', paddingRight: 8 }}>Stretch</td><td>{river.stretch}</td></tr>
                        <tr><td style={{ color: '#5f7492' }}>Length</td><td>{river.length_km} km</td></tr>
                        <tr><td style={{ color: '#5f7492' }}>BOD</td><td><strong>{river.latest_bod}</strong> mg/L</td></tr>
                        <tr><td style={{ color: '#5f7492' }}>DO</td><td>{river.latest_do} mg/L</td></tr>
                        <tr><td style={{ color: '#5f7492' }}>Coliform</td><td>{river.latest_coliform} /100mL</td></tr>
                        <tr><td style={{ color: '#5f7492' }}>Priority</td><td>Class {river.priority_class}</td></tr>
                        <tr>
                          <td style={{ color: '#5f7492' }}>Status</td>
                          <td><strong style={{ color: riverColor(river.status) }}>{river.status}</strong></td>
                        </tr>
                        {river.primary_source && (
                          <tr><td colSpan={2} style={{ color: '#5f7492', fontSize: 11, paddingTop: 4 }}>📌 {river.primary_source}</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Popup>
              </Polyline>
            );
          })}

          {/* ─── Jaundice / Health outbreak sites ────────────────────── */}
          {layers.jaundice && validJaundice.map((j, i) => {
            const cases = Number(j.cases || j.total_cases || 10);
            return (
              <CircleMarker
                key={j.id || `jaundice-${i}`}
                center={[Number(j.lat), Number(j.lon)]}
                radius={Math.min(6 + Math.sqrt(cases) / 2.5, 18)}
                fillColor="#6A1B9A"
                color="#4A148C"
                fillOpacity={0.75}
                weight={1.5}
              >
                <Tooltip sticky>
                  <strong>{j.location || j.district}</strong><br />{cases} cases
                </Tooltip>
                <Popup>
                  <div style={{ fontSize: 12, minWidth: 165 }}>
                    <div style={{ fontWeight: 700, color: '#6A1B9A', marginBottom: 6 }}>🏥 {j.location || j.district}</div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr><td style={{ color: '#5f7492', paddingRight: 8 }}>Cases</td><td><strong>{cases}</strong></td></tr>
                        {j.deaths !== undefined && <tr><td style={{ color: '#5f7492' }}>Deaths</td><td>{j.deaths}</td></tr>}
                        {j.district && <tr><td style={{ color: '#5f7492' }}>District</td><td>{j.district}</td></tr>}
                        {j.water_source && <tr><td style={{ color: '#5f7492' }}>Water Source</td><td>{j.water_source}</td></tr>}
                        {j.river_link && <tr><td style={{ color: '#5f7492' }}>River Link</td><td>{j.river_link}</td></tr>}
                        {j.year && <tr><td style={{ color: '#5f7492' }}>Year</td><td>{j.year}</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

        </MapContainer>
      </div>

      {/* ── Legend grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
        <LegendCard
          title="Air Quality Index"
          items={[
            { color: '#1D9E75', label: 'Good (AQI ≤ 50)' },
            { color: '#92C16A', label: 'Moderate (51–100)' },
            { color: '#EF9F27', label: 'Unhealthy (101–150)' },
            { color: '#E85D24', label: 'Very Unhealthy (151–200)' },
            { color: '#C43B3B', label: 'Severe (201–300)' },
            { color: '#791F1F', label: 'Hazardous (>300)' },
          ]}
        />
        <LegendCard
          title="Industry Green Score"
          items={[
            { color: '#1D9E75', label: 'Compliant (Score ≥ 80)' },
            { color: '#EF9F27', label: 'Marginal (Score 60–79)' },
            { color: '#C43B3B', label: 'Non-Compliant (Score < 60)' },
          ]}
        />
        <LegendCard
          title="Water Quality (BOD)"
          items={[
            { color: '#1D9E75', label: 'Clean (BOD ≤ 3 mg/L)' },
            { color: '#EF9F27', label: 'Slightly Polluted' },
            { color: '#C43B3B', label: 'Moderately Polluted' },
            { color: '#791F1F', label: 'Severely Polluted' },
          ]}
        />
        <LegendCard
          title="Rivers (Priority Class)"
          items={[
            { color: '#EF9F27', label: 'Priority III — Polluted' },
            { color: '#C43B3B', label: 'Priority IV — Severely Polluted' },
            { color: '#791F1F', label: 'Priority V — Critical' },
          ]}
        />
        <LegendCard
          title="Noise Level"
          items={[
            { color: '#1D9E75', label: 'Within Limit' },
            { color: '#EF9F27', label: 'Near Limit (< 5 dB over)' },
            { color: '#C43B3B', label: 'Violation (> 5 dB over)' },
          ]}
        />
        <LegendCard
          title="Marker Size"
          items={[
            { color: '#854F0B', label: 'Industry: larger = more violations' },
            { color: '#6A1B9A', label: 'Health Outbreak: larger = more cases' },
            { color: '#C43B3B', label: 'AQI station: enlarged if critical' },
          ]}
        />
      </div>
    </div>
  );
}
