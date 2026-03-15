// frontend-react/src/features/festival-mode/useFestivalSim.ts
import { useMutation } from '@tanstack/react-query';

const API_BASE = import.meta.env.VITE_API_BASE || '';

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

export interface FestivalInput {
  festival_name: string;
  start_date: string;
  end_date: string;
  unit_ids: string[];
}

export interface FestivalResult {
  aqi_delta: number;
  confidence_low: number;
  confidence_high: number;
  affected_citizens: number;
  heatmap_frames: Array<Record<string, unknown>>;
  zone_improvements: Array<Record<string, unknown>>;
}

export function useFestivalSim() {
  return useMutation<FestivalResult, Error, FestivalInput>({
    mutationFn: async (payload) => {
      let lastError = 'festival_sim_failed';
      for (const base of getApiBaseCandidates()) {
        try {
          const r = await fetch(`${base}/api/simulation/festival`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await r.json().catch(() => null);
          if (r.ok && data) return data;
          lastError = data?.detail || data?.message || `festival_sim_failed_${r.status}`;
        } catch {
          lastError = 'festival_sim_network_error';
        }
      }
      throw new Error(lastError);
    },
  });
}
