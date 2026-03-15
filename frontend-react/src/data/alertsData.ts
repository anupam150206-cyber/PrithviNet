// Seed alert data for Chhattisgarh CECB PrithviNet
// Used as fallback when the backend /api/alerts endpoint is unavailable.

const now = new Date();
const hoursAgo = (h: number): string =>
  new Date(now.getTime() - h * 3_600_000).toISOString();

export interface SeedAlert {
  id: string;
  type: 'AQI_BREACH' | 'WATER_BREACH' | 'NOISE_BREACH' | 'SENSOR_OFFLINE' | 'MISSING_REPORT';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'ESCALATED' | 'RESOLVED' | 'FALSE_POSITIVE';
  station_name: string;
  district: string;
  pollutant: string;
  breach_value: number;
  prescribed_limit: number;
  unit: string;
  created_at: string;
  escalation_level: 1 | 2 | 3;
  acknowledged_by?: string;
  acknowledged_at?: string;
  escalated_at?: string;
  notes: string[];
}

export const SEED_ALERTS: SeedAlert[] = [
  {
    id: 'ALT-2026-001',
    type: 'AQI_BREACH',
    severity: 'CRITICAL',
    status: 'ESCALATED',
    station_name: 'Raipur Central Monitoring',
    district: 'Raipur',
    pollutant: 'AQI',
    breach_value: 187,
    prescribed_limit: 150,
    unit: 'AQI',
    created_at: hoursAgo(3.5),
    escalation_level: 2,
    escalated_at: hoursAgo(1.5),
    notes: [
      'Initial alert triggered at 04:32 AM',
      'Escalated to Regional Officer after 2h without acknowledgement',
    ],
  },
  {
    id: 'ALT-2026-002',
    type: 'AQI_BREACH',
    severity: 'CRITICAL',
    status: 'OPEN',
    station_name: 'Korba Industrial Zone',
    district: 'Korba',
    pollutant: 'PM2.5',
    breach_value: 142,
    prescribed_limit: 60,
    unit: 'µg/m³',
    created_at: hoursAgo(0.8),
    escalation_level: 1,
    notes: [],
  },
  {
    id: 'ALT-2026-003',
    type: 'WATER_BREACH',
    severity: 'HIGH',
    status: 'ACKNOWLEDGED',
    station_name: 'Sheonath River — Durg',
    district: 'Durg',
    pollutant: 'BOD',
    breach_value: 6.8,
    prescribed_limit: 3.0,
    unit: 'mg/L',
    created_at: hoursAgo(5),
    escalation_level: 1,
    acknowledged_by: 'Priya Sharma (Regional Officer)',
    acknowledged_at: hoursAgo(3),
    notes: [
      'Likely source: Bhilai Steel Plant effluent discharge.',
      'Site visit scheduled for 10 AM — Durg monitoring team.',
    ],
  },
  {
    id: 'ALT-2026-004',
    type: 'AQI_BREACH',
    severity: 'HIGH',
    status: 'OPEN',
    station_name: 'Bhilai Steel Zone East',
    district: 'Durg',
    pollutant: 'SO2',
    breach_value: 98,
    prescribed_limit: 80,
    unit: 'ppb',
    created_at: hoursAgo(2.2),
    escalation_level: 1,
    notes: [],
  },
  {
    id: 'ALT-2026-005',
    type: 'NOISE_BREACH',
    severity: 'MEDIUM',
    status: 'OPEN',
    station_name: 'Bilaspur Residential Zone 3',
    district: 'Bilaspur',
    pollutant: 'Noise (Lmax)',
    breach_value: 78,
    prescribed_limit: 55,
    unit: 'dB',
    created_at: hoursAgo(1.2),
    escalation_level: 1,
    notes: [],
  },
  {
    id: 'ALT-2026-006',
    type: 'MISSING_REPORT',
    severity: 'MEDIUM',
    status: 'OPEN',
    station_name: 'Ambikapur Air Station',
    district: 'Surguja',
    pollutant: 'AQI',
    breach_value: 0,
    prescribed_limit: 0,
    unit: '',
    created_at: hoursAgo(6),
    escalation_level: 1,
    notes: ['Scheduled 6-hour reading not submitted. Team lead notified at 06:00 AM.'],
  },
  {
    id: 'ALT-2026-007',
    type: 'SENSOR_OFFLINE',
    severity: 'HIGH',
    status: 'ACKNOWLEDGED',
    station_name: 'Raigarh East Industrial',
    district: 'Raigarh',
    pollutant: 'Sensor',
    breach_value: 0,
    prescribed_limit: 0,
    unit: '',
    created_at: hoursAgo(2),
    escalation_level: 1,
    acknowledged_by: 'Monitoring Team B',
    acknowledged_at: hoursAgo(1),
    notes: [
      'Power outage reported at 05:45 AM. Generator backup failed.',
      'Technician dispatched. Estimated repair: 2 hours.',
    ],
  },
  {
    id: 'ALT-2026-008',
    type: 'AQI_BREACH',
    severity: 'CRITICAL',
    status: 'RESOLVED',
    station_name: 'CSEB Hasdeo Thermal',
    district: 'Korba',
    pollutant: 'SO2',
    breach_value: 118,
    prescribed_limit: 80,
    unit: 'ppb',
    created_at: hoursAgo(12),
    escalation_level: 1,
    notes: [
      'Plant reduced output by 30% following breach notification.',
      'SO2 readings returned within limits by 09:00 AM.',
    ],
  },
  {
    id: 'ALT-2026-009',
    type: 'WATER_BREACH',
    severity: 'HIGH',
    status: 'OPEN',
    station_name: 'Mahanadi — Shivrinarayan Ghat',
    district: 'Janjgir-Champa',
    pollutant: 'Dissolved Oxygen',
    breach_value: 3.2,
    prescribed_limit: 6.0,
    unit: 'mg/L',
    created_at: hoursAgo(4),
    escalation_level: 1,
    notes: ['Low DO indicative of organic pollution load. Upstream discharge point under investigation.'],
  },
];
