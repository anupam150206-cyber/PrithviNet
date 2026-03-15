// frontend-react/src/components/gov/AshokaChakra.tsx
import React from 'react';

interface Props {
  className?: string;
  size?: number;
}

const spokes = Array.from({ length: 24 }, (_, i) => i * 15);

export default function AshokaChakra({ className = '', size = 36 }: Props) {
  const c = 50;
  const r = 42;
  return (
    <svg
      aria-label="Ashoka Chakra"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.95)" strokeWidth="3" />
      <circle cx={c} cy={c} r="5" fill="rgba(255,255,255,0.9)" />
      {spokes.map((deg) => (
        <line
          key={deg}
          x1={c}
          y1={c}
          x2={c + Math.cos((deg * Math.PI) / 180) * (r - 2)}
          y2={c + Math.sin((deg * Math.PI) / 180) * (r - 2)}
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}
