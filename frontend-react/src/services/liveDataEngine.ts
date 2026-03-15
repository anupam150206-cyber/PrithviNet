export interface LiveReading {
  station_id: string;
  aqi: number;
  pm25: number;
  timestamp: Date;
  delta: number;
  trend: 'up' | 'down' | 'stable';
}

export interface LiveAlert {
  id: string;
  type: string;
  station_id: string;
  value: number;
  timestamp: Date;
  isNew: boolean;
}

const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';

const BASE_STATION_DATA: Record<string, { aqi: number; district: string }> = {
  'RJP-001': { aqi: 178, district: 'Raipur' },
  'RJP-002': { aqi: 142, district: 'Raipur' },
  'BLP-001': { aqi: 165, district: 'Bilaspur' },
  'DRG-001': { aqi: 131, district: 'Durg' },
  'KRB-001': { aqi: 124, district: 'Korba' },
  'RGR-001': { aqi: 118, district: 'Raigarh' },
  'JNJ-001': { aqi: 109, district: 'Janjgir' },
  'SRG-001': { aqi: 87, district: 'Surguja' },
  'BRR-001': { aqi: 76, district: 'Bastar' },
  'DNT-001': { aqi: 64, district: 'Dantewada' },
};

const TICK_INTERVAL_MS = 30_000;
const MAX_DELTA_HAZARDOUS = 12;
const MAX_DELTA_UNHEALTHY = 8;
const MAX_DELTA_MODERATE = 4;
const MAX_DELTA_GOOD = 2;
const ALERT_BREACH_CHANCE = 0.05;

const currentValues: Record<string, number> = {};
Object.entries(BASE_STATION_DATA).forEach(([id, d]) => {
  currentValues[id] = d.aqi;
});

type Listener = (readings: LiveReading[]) => void;
type AlertListener = (alert: LiveAlert) => void;

const readingListeners: Listener[] = [];
const alertListeners: AlertListener[] = [];

function fluctuate(current: number): number {
  const maxDelta =
    current > 200 ? MAX_DELTA_HAZARDOUS :
    current > 100 ? MAX_DELTA_UNHEALTHY :
    current > 50 ? MAX_DELTA_MODERATE : MAX_DELTA_GOOD;

  const delta = (Math.random() - 0.48) * maxDelta;
  const next = Math.round(current + delta);
  return Math.max(20, Math.min(500, next));
}

function tick() {
  const readings: LiveReading[] = [];

  Object.keys(BASE_STATION_DATA).forEach((id) => {
    const prev = currentValues[id];
    const next = fluctuate(prev);
    currentValues[id] = next;

    const delta = next - prev;
    readings.push({
      station_id: id,
      aqi: next,
      pm25: Math.round(next * 0.42),
      timestamp: new Date(),
      delta,
      trend: Math.abs(delta) < 2 ? 'stable' : delta > 0 ? 'up' : 'down',
    });

    const breachFromBelow = prev < 150 && next >= 150;
    const randomBreach = prev >= 140 && next < 150 && Math.random() < ALERT_BREACH_CHANCE;
    if (breachFromBelow || randomBreach) {
      const alert: LiveAlert = {
        id: `alert-${Date.now()}-${id}`,
        type: 'AQI_BREACH',
        station_id: id,
        value: next,
        timestamp: new Date(),
        isNew: true,
      };
      alertListeners.forEach((fn) => fn(alert));
    }
  });

  readingListeners.forEach((fn) => fn(readings));
}

async function fetchBackendReadings(): Promise<LiveReading[] | null> {
  try {
    const r = await fetch(`${API_BASE}/api/aqi`);
    if (!r.ok) return null;
    const data = await r.json();
    const stations = Array.isArray(data?.stations) ? data.stations : [];
    if (!stations.length) return null;

    const mapped: LiveReading[] = stations
      .filter((s: any) => s && typeof s.station_id === 'string')
      .map((s: any) => {
        const nextAqi = Number(s.aqi ?? 0);
        const prevAqi = Number(currentValues[s.station_id] ?? nextAqi);
        currentValues[s.station_id] = nextAqi;
        const delta = nextAqi - prevAqi;
        return {
          station_id: s.station_id,
          aqi: Math.round(nextAqi),
          pm25: Number.isFinite(Number(s.pm25)) ? Number(s.pm25) : Math.round(nextAqi * 0.42),
          timestamp: new Date(),
          delta,
          trend: Math.abs(delta) < 2 ? 'stable' : delta > 0 ? 'up' : 'down',
        };
      });

    return mapped.length ? mapped : null;
  } catch {
    return null;
  }
}

async function fetchBackendAlerts(): Promise<LiveAlert[]> {
  try {
    const r = await fetch(`${API_BASE}/api/alerts?status=OPEN`);
    if (!r.ok) return [];
    const data = await r.json();
    const alerts = Array.isArray(data?.alerts) ? data.alerts : [];
    return alerts.slice(0, 10).map((a: any) => ({
      id: String(a.id ?? `alert-${Date.now()}`),
      type: String(a.type ?? 'AQI_BREACH'),
      station_id: String(a.station_id ?? a.station_name ?? 'unknown'),
      value: Number(a.breach_value ?? a.value ?? 0),
      timestamp: a.created_at ? new Date(a.created_at) : new Date(),
      isNew: true,
    }));
  } catch {
    return [];
  }
}

async function tickFromBackend() {
  const readings = await fetchBackendReadings();
  if (readings && readings.length) {
    readingListeners.forEach((fn) => fn(readings));
  } else {
    tick();
    return;
  }

  const alerts = await fetchBackendAlerts();
  alerts.forEach((a) => alertListeners.forEach((fn) => fn(a)));
}

let intervalId: ReturnType<typeof setInterval> | null = null;

export const LiveDataEngine = {
  start() {
    if (intervalId) return;
    void tickFromBackend();
    intervalId = setInterval(() => {
      void tickFromBackend();
    }, TICK_INTERVAL_MS);
  },

  stop() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  },

  forceRefresh() {
    void tickFromBackend();
  },

  onReadings(fn: Listener) {
    readingListeners.push(fn);
    return () => {
      const i = readingListeners.indexOf(fn);
      if (i > -1) readingListeners.splice(i, 1);
    };
  },

  onAlert(fn: AlertListener) {
    alertListeners.push(fn);
    return () => {
      const i = alertListeners.indexOf(fn);
      if (i > -1) alertListeners.splice(i, 1);
    };
  },

  getCurrentValues() {
    return { ...currentValues };
  },

  getAverageAQI() {
    const vals = Object.values(currentValues);
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  },
};
