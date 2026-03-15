import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, Marker, useMap, useMapEvents } from 'react-leaflet';
import { AlertCircle, Eye, EyeOff, Crosshair } from 'lucide-react';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix default Leaflet marker icons broken by Vite asset bundling
delete L.Icon.Default.prototype._getIconUrl;

// Invalidates map tile cache after the container is rendered / resized
function MapInvalidator() {
  const map = useMap();
  React.useEffect(() => {
    // Fire immediately and after a short delay (covers flex/tab layout paint)
    map.invalidateSize({ animate: false });
    const t = setTimeout(() => {
      map.invalidateSize({ animate: false });
      window.dispatchEvent(new Event('resize'));
    }, 400);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export default function EnhancedMap({
  aqi,
  aqiAll,
  industries,
  rivers,
  noise,
  noiseStations,
  waterStations,
  waterQualityStations,
  jaundiceLocations,
  mapLayersOn,
  toggleLayer,
  timeSlice,
  setTimeSlice,
  streetMode,
  setStreetMode,
  selectedDistrict,
  setSelectedDistrict,
  selectedIndustry,
  setSelectedIndustry,
  selectedLocation,
  onLocationSelect,
  anomalies = [],
}) {
  const MAP_CENTER = [21.2514, 81.6296];
  const [zoom, setZoom] = useState(7);
  const [markerLocation, setMarkerLocation] = useState(null);
  const mapMode = streetMode === 'street' || streetMode === 'satellite' || streetMode === 'dark'
    ? streetMode
    : (streetMode ? 'satellite' : 'dark');

  const aqiColor = (aqi = 0) => {
    if (aqi <= 50) return '#00FF88';
    if (aqi <= 100) return '#FFEB3B';
    if (aqi <= 200) return '#FF9800';
    if (aqi <= 300) return '#FF5722';
    if (aqi <= 400) return '#C71585';
    return '#8B0000';
  };

  const noiseStatus = (db, limit) => {
    if (db <= limit) return { color: '#00FF88', label: 'Compliant' };
    if (db <= limit + 5) return { color: '#FFEB3B', label: 'Warning' };
    return { color: '#FF3366', label: 'Violation' };
  };

  const waterStatus = (bod) => {
    if (bod <= 3) return '#00FF88';
    if (bod <= 6) return '#FFEB3B';
    if (bod <= 9) return '#FF9800';
    return '#FF3366';
  };

  const isCgCoord = (lat, lon) => lat >= 17.78 && lat <= 24.1 && lon >= 80.25 && lon <= 84.4;

  const normalizeRiverCoords = (river) => {
    const raw = river?.polyline?.length
      ? river.polyline
      : [[river.start_lat, river.start_lon], [river.end_lat, river.end_lon]];

    return raw
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length < 2) return null;
        const a = Number(pt[0]);
        const b = Number(pt[1]);
        if (Number.isNaN(a) || Number.isNaN(b)) return null;

        // Prefer [lat, lon]. If swapped [lon, lat] is detected, auto-correct.
        if (isCgCoord(a, b)) return [a, b];
        if (isCgCoord(b, a)) return [b, a];
        return null;
      })
      .filter(Boolean);
  };

  function MapClickHandler() {
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        setMarkerLocation({ lat, lng });
        if (onLocationSelect) {
          onLocationSelect(lat, lng);
        }
      },
    });
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Controls Header */}
      <div className="glass p-4 rounded-xl border border-cyan-400/20 bg-gradient-to-r from-cyan-500/5 to-blue-500/5">
        <div className="grid md:grid-cols-4 gap-4 mb-4">
          {/* Zoom Display */}
          <div className="flex items-center gap-2 text-sm">
            <div className="text-cyan-400">📍</div>
            <div>
              <div className="text-gray-400 text-xs">Zoom Level</div>
              <div className="text-cyan-300 font-semibold">{zoom}</div>
            </div>
          </div>

          {/* Time Slice Control */}
          <div className="flex flex-col gap-2">
            <div className="text-xs text-gray-400">24h Timeline</div>
            <input
              type="range"
              min="0"
              max="23"
              value={timeSlice}
              onChange={(e) => setTimeSlice(Number(e.target.value))}
              className="w-full h-2 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-lg appearance-none cursor-pointer"
            />
            <div className="text-xs text-cyan-400 font-mono">{String(timeSlice).padStart(2, '0')}:00</div>
          </div>

          {/* Map Mode Toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setStreetMode('dark')}
              className={`px-3 py-2 rounded-lg border transition font-medium text-xs ${
                mapMode === 'dark'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border-cyan-400/40 text-cyan-300'
                  : 'bg-black/30 border-gray-400/30 text-gray-400 hover:border-cyan-400/40'
              }`}
            >
              🌑 Dark
            </button>
            <button
              onClick={() => setStreetMode('street')}
              className={`px-3 py-2 rounded-lg border transition font-medium text-xs ${
                mapMode === 'street'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border-cyan-400/40 text-cyan-300'
                  : 'bg-black/30 border-gray-400/30 text-gray-400 hover:border-cyan-400/40'
              }`}
            >
              🛣️ OpenStreet
            </button>
            <button
              onClick={() => setStreetMode('satellite')}
              className={`px-3 py-2 rounded-lg border transition font-medium text-xs ${
                mapMode === 'satellite'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border-cyan-400/40 text-cyan-300'
                  : 'bg-black/30 border-gray-400/30 text-gray-400 hover:border-cyan-400/40'
              }`}
            >
              🛰️ Satellite
            </button>
          </div>

          {/* Location Picker */}
          {onLocationSelect && (
            <div className="text-xs text-center">
              <div className="text-gray-400">📌 Click map to select location</div>
              {markerLocation && (
                <div className="text-cyan-400 font-mono text-[10px] mt-1">
                  {markerLocation.lat.toFixed(4)}, {markerLocation.lng.toFixed(4)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Layer Toggle Controls */}
        <div className="flex flex-wrap gap-2">
          {[
            { k: 'air', label: '🌫️ Air', color: 'from-blue-500/30 to-cyan-500/30 border-blue-400/50' },
            { k: 'bounds', label: '📡 WAQI Live', color: 'from-sky-500/30 to-blue-500/30 border-sky-400/50' },
            { k: 'water', label: '💧 Water', color: 'from-cyan-500/30 to-teal-500/30 border-cyan-400/50' },
            { k: 'noise', label: '🔊 Noise', color: 'from-amber-500/30 to-orange-500/30 border-amber-400/50' },
            { k: 'industry', label: '🏭 Industry', color: 'from-purple-500/30 to-pink-500/30 border-purple-400/50' },
            { k: 'rivers', label: '🏞️ Rivers', color: 'from-blue-600/30 to-cyan-600/30 border-blue-500/50' },
            { k: 'boundaries', label: '📍 Districts', color: 'from-green-500/30 to-emerald-500/30 border-green-400/50' },
            { k: 'heatmap', label: '🔥 Heatmap', color: 'from-red-500/30 to-orange-500/30 border-red-400/50' },
            { k: 'jaundice', label: '⚠️ Disease', color: 'from-red-600/30 to-pink-600/30 border-red-500/50' },
          ].map((layer) => (
            <button
              key={layer.k}
              onClick={() => toggleLayer(layer.k)}
              className={`px-3 py-1.5 rounded-lg border transition text-xs font-medium ${
                mapLayersOn[layer.k]
                  ? `bg-gradient-to-r ${layer.color} text-white`
                  : 'bg-black/40 border-gray-500/30 text-gray-400 hover:border-gray-400/50'
              }`}
            >
              {mapLayersOn[layer.k] ? <Eye className="inline mr-1" size={12} /> : <EyeOff className="inline mr-1" size={12} />}
              {layer.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map Container */}
      <div className="rounded-xl overflow-hidden border-2 border-cyan-400/30 shadow-2xl shadow-cyan-500/10">
        <MapContainer center={MAP_CENTER} zoom={7} className="h-[70vh] w-full map-container" scrollWheelZoom>
          {mapMode === 'satellite' ? (
            <TileLayer
              key="satellite"
              attribution='Tiles &copy; Esri &mdash; Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
              url='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
              maxZoom={19}
            />
          ) : mapMode === 'street' ? (
            <TileLayer
              key="street"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
              maxZoom={19}
            />
          ) : (
            <TileLayer
              key="dark"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url='https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
              subdomains='abcd'
              maxZoom={19}
            />
          )}

          {/* Location Selector Marker */}
          {markerLocation && (
            <CircleMarker
              center={[markerLocation.lat, markerLocation.lng]}
              radius={15}
              pathOptions={{
                color: '#00D9FF',
                weight: 3,
                fillColor: '#00D9FF',
                fillOpacity: 0.3,
              }}
            >
              <Popup>
                <div className="text-xs">
                  <div className="font-bold text-cyan-400">Selected Location</div>
                  <div className="text-gray-300">{markerLocation.lat.toFixed(4)}</div>
                  <div className="text-gray-300">{markerLocation.lng.toFixed(4)}</div>
                </div>
              </Popup>
            </CircleMarker>
          )}

          <MapClickHandler />
          <MapInvalidator />

          {/* Air Quality Layer */}
          {mapLayersOn.air &&
            aqi.map((s) => (
              <CircleMarker
                key={`air-${s.station_id}`}
                center={[s.lat, s.lon]}
                radius={Math.max(6, Math.min(14, (s.aqi || 0) / 20))}
                pathOptions={{
                  color: '#ffffff',
                  weight: 1.5,
                  fillColor: aqiColor(s.aqi),
                  fillOpacity: 0.85,
                }}
              >
                <Popup>
                  <div className="min-w-[240px] text-xs">
                    <div className="font-bold text-cyan-300">{s.name}</div>
                    <div className="text-gray-400 mt-1">{s.station_id} • {s.district}</div>
                    <div className="mt-2 space-y-1 border-t border-gray-600 pt-2">
                      <div className="flex justify-between">
                        <span className="text-gray-400">AQI:</span>
                        <span className={`font-bold ${aqiColor(s.aqi) === '#00FF88' ? 'text-green-400' : 'text-orange-400'}`}>
                          {s.aqi}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">PM2.5:</span>
                        <span className="text-cyan-300 font-semibold">{s.pm25} µg/m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">PM10:</span>
                        <span className="text-cyan-300 font-semibold">{s.pm10} µg/m³</span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* WAQI Live Bounds Layer (real-time discovered stations) */}
          {mapLayersOn.bounds &&
            aqiAll.map((s) => (
              <CircleMarker
                key={`bounds-${s.station_id}`}
                center={[s.lat, s.lon]}
                radius={5}
                pathOptions={{
                  color: '#00D9FF',
                  weight: 1,
                  fillColor: aqiColor(s.aqi),
                  fillOpacity: 0.7,
                }}
              >
                <Popup>
                  <div className="min-w-[220px] text-xs">
                    <div className="font-bold text-cyan-300">{s.name}</div>
                    <div className="text-gray-400 mt-1">WAQI Live • {s.district}</div>
                    <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-400">AQI:</span>
                        <span className="font-bold text-orange-400">{s.aqi}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">PM2.5:</span>
                        <span className="text-cyan-300">{s.pm25} µg/m³</span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Industry Layer */}
          {mapLayersOn.industry &&
            industries.map((ind) => {
              const isSelected = selectedIndustry && selectedIndustry.id === ind.id;
              const scoreColor =
                ind.green_score >= 80 ? '#00FF88' : ind.green_score >= 60 ? '#FFEB3B' : '#FF3366';

              return (
                <CircleMarker
                  key={`ind-${ind.id}`}
                  center={[ind.lat, ind.lon]}
                  radius={isSelected ? 14 : 9}
                  pathOptions={{
                    color: isSelected ? '#00D9FF' : '#ffffff',
                    weight: isSelected ? 3 : 1.5,
                    fillColor: scoreColor,
                    fillOpacity: isSelected ? 1 : 0.8,
                  }}
                  eventHandlers={{
                    click: () => setSelectedIndustry(ind),
                  }}
                >
                  <Popup>
                    <div className="min-w-[280px] text-xs">
                      <div className="font-bold text-cyan-300">{ind.name}</div>
                      <div className="text-gray-400 mt-1">{ind.type}</div>
                      <div className="text-gray-400">{ind.district}</div>
                      <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Green Score:</span>
                          <span
                            className={`font-bold ${
                              ind.green_score >= 80 ? 'text-green-400' : 'text-orange-400'
                            }`}
                          >
                            {ind.green_score}/100
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Status:</span>
                          <span className="text-cyan-300">{ind.status}</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Noise Layer */}
          {mapLayersOn.noise &&
            noiseStations.map((ns) => {
              const status = noiseStatus(ns.avg_noise_db, ns.exceedance_limit);
              return (
                <CircleMarker
                  key={`noise-${ns.id}`}
                  center={[ns.lat, ns.lon]}
                  radius={7}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 1.5,
                    fillColor: status.color,
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup>
                    <div className="min-w-[260px] text-xs">
                      <div className="font-bold text-cyan-300">{ns.location}</div>
                      <div className="text-gray-400 mt-1">{ns.zone} • {ns.district}</div>
                      <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Noise Level:</span>
                          <span className={`font-bold ${status.color === '#00FF88' ? 'text-green-400' : 'text-orange-400'}`}>
                            {ns.avg_noise_db} dB
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Limit:</span>
                          <span className="text-cyan-300">{ns.exceedance_limit} dB</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Status:</span>
                          <span className="text-cyan-300 font-semibold">{status.label}</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Water Quality Layer */}
          {mapLayersOn.water &&
            waterQualityStations.map((wq) => {
              const status = wq.status === 'Compliant' ? '#00FF88' : wq.status === 'Moderately Polluted' ? '#FFEB3B' : '#FF3366';
              return (
                <CircleMarker
                  key={`water-${wq.id}`}
                  center={[wq.lat, wq.lon]}
                  radius={6}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 1.5,
                    fillColor: status,
                    fillOpacity: 0.85,
                  }}
                >
                  <Popup>
                    <div className="min-w-[260px] text-xs">
                      <div className="font-bold text-cyan-300">{wq.station_name}</div>
                      <div className="text-gray-400 mt-1">{wq.river}</div>
                      <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-400">BOD:</span>
                          <span className="text-cyan-300">{wq.bod} mg/L</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">DO:</span>
                          <span className="text-cyan-300">{wq.do} mg/L</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Status:</span>
                          <span className={`font-semibold ${status === '#00FF88' ? 'text-green-400' : 'text-orange-400'}`}>
                            {wq.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Rivers Layer */}
          {mapLayersOn.rivers &&
            rivers.map((r) => {
              const coords = normalizeRiverCoords(r);
              if (coords.length < 2) return null;
              return (
                <React.Fragment key={`river-${r.id}`}>
                  <Polyline
                    positions={coords}
                    pathOptions={{
                      color: '#00D9FF',
                      weight: 4,
                      opacity: 0.85,
                    }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <div className="font-bold text-cyan-300">{r.river}</div>
                        <div className="text-gray-400 mt-1">{r.stretch}</div>
                        <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                          <div className="flex justify-between">
                            <span className="text-gray-400">BOD:</span>
                            <span className="text-cyan-300">{r.latest_bod} mg/L</span>
                          </div>
                          {r.priority && (
                            <div className="flex justify-between">
                              <span className="text-gray-400">Priority:</span>
                              <span className="text-amber-300">{r.priority}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Popup>
                  </Polyline>

                  {(r.monitoring_stations || []).map((ms, idx) => {
                    const lat = Number(ms.lat);
                    const lon = Number(ms.lon);
                    if (!isCgCoord(lat, lon)) return null;
                    return (
                      <CircleMarker
                        key={`river-ms-${r.id}-${idx}`}
                        center={[lat, lon]}
                        radius={5}
                        pathOptions={{
                          color: '#ffffff',
                          weight: 1,
                          fillColor: '#00D9FF',
                          fillOpacity: 0.95,
                        }}
                      >
                        <Popup>
                          <div className="text-xs min-w-[220px]">
                            <div className="font-bold text-cyan-300">{ms.name || 'Monitoring Station'}</div>
                            <div className="text-gray-400 mt-1">{r.river} • {r.stretch}</div>
                            <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Type:</span>
                                <span className="text-cyan-300">{ms.type || 'WQM'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Coords:</span>
                                <span className="text-cyan-300">{lat.toFixed(4)}, {lon.toFixed(4)}</span>
                              </div>
                            </div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    );
                  })}
                </React.Fragment>
              );
            })}

          {/* Disease/Jaundice Outbreak Layer */}
          {mapLayersOn.jaundice &&
            jaundiceLocations.map((jl) => {
              const severityColor =
                jl.severity === 'Critical'
                  ? '#FF3366'
                  : jl.severity === 'High'
                  ? '#FF6699'
                  : jl.severity === 'Medium'
                  ? '#FFEB3B'
                  : '#00FF88';

              return (
                <CircleMarker
                  key={`jaundice-${jl.id}`}
                  center={[jl.lat, jl.lon]}
                  radius={9}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 2,
                    fillColor: severityColor,
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup>
                    <div className="min-w-[300px] text-xs">
                      <div className="font-bold text-cyan-300 flex items-center gap-1">
                        <AlertCircle size={14} /> {jl.area}
                      </div>
                      <div className="text-gray-400 mt-1">{jl.district} • {jl.outbreak_id}</div>
                      <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Cases:</span>
                          <span className="text-orange-400 font-bold">{jl.total_cases}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Severity:</span>
                          <span className="text-red-400 font-semibold">{jl.severity}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Pathogen:</span>
                          <span className="text-cyan-300">{jl.pathogen}</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          {/* Anomaly Alert Overlays — blinking badges on flagged stations */}
          {mapLayersOn.air && anomalies.map((a) => {
            const station = aqi.find((s) => s.station_id === a.station_id);
            if (!station) return null;
            const sevColor = a.severity === 'Critical' ? '#FF3366' : a.severity === 'High' ? '#FF6B35' : '#FFEB3B';
            const icon = L.divIcon({
              html: `<div class="anomaly-badge-pulse" style="background:${sevColor};border-color:#fff"></div>`,
              className: '',
              iconSize: [14, 14],
              iconAnchor: [7, 7],
            });
            return (
              <Marker key={`anomaly-${a.station_id}`} position={[station.lat, station.lon]} icon={icon}>
                <Popup>
                  <div className="min-w-[260px] text-xs">
                    <div className="font-bold text-red-400 flex items-center gap-1">⚠ Anomaly Detected — {station.name}</div>
                    <div className="text-gray-400 mt-1">{a.probable_cause}</div>
                    <div className="mt-2 border-t border-gray-600 pt-2 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Current AQI:</span>
                        <span className="font-bold text-red-400">{a.current_aqi}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Mean AQI:</span>
                        <span className="text-cyan-300">{a.mean_aqi?.toFixed(1)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Z-Score:</span>
                        <span className="text-orange-400 font-semibold">{a.z_score?.toFixed(2)}σ</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Severity:</span>
                        <span style={{ color: sevColor }} className="font-semibold">{a.severity}</span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Map Info Footer */}
      <div className="grid md:grid-cols-3 gap-3 text-xs">
        <div className="glass p-3 rounded-lg border border-cyan-400/20 bg-gradient-to-r from-cyan-500/5 to-blue-500/5">
          <div className="text-gray-400">📡 Active Monitoring</div>
          <div className="text-cyan-300 font-bold mt-1">
            {aqi.length} Air • {noiseStations.length} Noise • {waterQualityStations.length} Water
          </div>
        </div>
        <div className="glass p-3 rounded-lg border border-purple-400/20 bg-gradient-to-r from-purple-500/5 to-pink-500/5">
          <div className="text-gray-400">🏭 Industries Tracked</div>
          <div className="text-purple-300 font-bold mt-1">{industries.length} Units</div>
        </div>
        <div className="glass p-3 rounded-lg border border-red-400/20 bg-gradient-to-r from-red-500/5 to-orange-500/5">
          <div className="text-gray-400">⚠️ Disease Outbreaks</div>
          <div className="text-red-300 font-bold mt-1">{jaundiceLocations.length} Zones</div>
        </div>
      </div>
    </div>
  );
}
