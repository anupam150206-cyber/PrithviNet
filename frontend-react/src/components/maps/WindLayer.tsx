// frontend-react/src/components/maps/WindLayer.tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { IconLayer } from '@deck.gl/layers';

const API_BASE = import.meta.env.VITE_API_BASE || '';

interface Props {
  onLayerReady: (layer: IconLayer<any>) => void;
}

export default function WindLayer({ onLayerReady }: Props) {
  const q = useQuery<any[]>({
    queryKey: ['met-latest-all'],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/api/met/latest-all`);
      if (!r.ok) throw new Error('met_failed');
      const data = await r.json();
      return data.rows || data;
    },
    refetchInterval: 60000,
  });

  React.useEffect(() => {
    if (!q.data) return;
    const layer = new IconLayer({
      id: 'wind-layer',
      data: q.data,
      getPosition: (d: any) => [d.lon, d.lat],
      getIcon: () => ({ url: '/icons/wind-arrow.png', width: 64, height: 64, anchorY: 32 }),
      getSize: 20,
      getAngle: (d: any) => Number(d.wind_dir_deg || 0),
      getColor: (d: any) => {
        const s = Number(d.wind_speed_kmh || 0);
        if (s < 15) return [39, 104, 184, 210];
        if (s <= 30) return [212, 130, 10, 220];
        return [192, 57, 43, 230];
      },
      pickable: true,
      getTooltip: ({ object }: any) => object && `Wind: ${object.wind_speed_kmh} km/h from ${object.wind_dir_deg}°`,
    });
    onLayerReady(layer);
  }, [q.data, onLayerReady]);

  return null;
}
