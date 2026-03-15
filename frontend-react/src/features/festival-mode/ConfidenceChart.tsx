// frontend-react/src/features/festival-mode/ConfidenceChart.tsx
import React from 'react';
import { ComposedChart, Line, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';

interface Row { day: string; estimate: number; low: number; high: number }
interface Props { rows: Row[]; currentAqi: number; prescribedLimit: number }

export default function ConfidenceChart({ rows, currentAqi, prescribedLimit }: Props) {
  return (
    <div className="gov-card">
      <div className="gov-card-header">Confidence Band</div>
      <div className="gov-card-body h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows}>
            <XAxis dataKey="day" />
            <YAxis />
            <Tooltip />
            <ReferenceLine y={currentAqi} stroke="#002147" label="Current" />
            <ReferenceLine y={prescribedLimit} stroke="#C0392B" strokeDasharray="3 3" label="Limit" />
            <Area dataKey="high" fill="#FF9933" fillOpacity={0.18} stroke="none" />
            <Area dataKey="low" fill="#ffffff" fillOpacity={1} stroke="none" />
            <Line dataKey="estimate" stroke="#002147" strokeWidth={2.5} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
