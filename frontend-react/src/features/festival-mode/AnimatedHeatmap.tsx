// frontend-react/src/features/festival-mode/AnimatedHeatmap.tsx
import React, { useEffect, useMemo, useState } from 'react';
import DeckGL from '@deck.gl/react';
import { ColumnLayer } from '@deck.gl/layers';
import Map from 'react-map-gl/maplibre';
import maplibregl from 'maplibre-gl';

interface Props {
  frames: Array<Array<{ position: [number, number]; value: number }>>;
}

export default function AnimatedHeatmap({ frames }: Props) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = window.setInterval(() => setFrame((v) => (v + 1) % frames.length), 800);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  const data = frames[frame] || [];

  const layer = useMemo(
    () => new ColumnLayer({
      id: 'festival-columns',
      data,
      getPosition: (d: any) => d.position,
      getElevation: (d: any) => Math.max(10, d.value * 100),
      radius: 600,
      getFillColor: (d: any) => (d.value > 0 ? [19, 136, 8, 190] : [120, 120, 120, 160]),
      pickable: true,
    }),
    [data]
  );

  return (
    <div className="gov-card">
      <div className="gov-card-header flex items-center justify-between"><span>Animated Heatmap</span><button aria-label="Play pause heatmap" className="gov-btn gov-btn-outline" onClick={() => setPlaying((v) => !v)}>{playing ? 'Pause' : 'Play'}</button></div>
      <div className="gov-card-body">
        <div className="text-sm mb-2">AQI improves by dynamic closure impact</div>
        <div className="h-80">
          <DeckGL initialViewState={{ longitude: 81.63, latitude: 21.25, zoom: 7 }} controller layers={[layer]}>
            <Map
              mapLib={maplibregl}
              mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
            />
          </DeckGL>
        </div>
      </div>
    </div>
  );
}
