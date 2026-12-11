import { useState } from 'react';
import type { PricePoint } from '../types/trading';

interface ProbabilityChartProps {
  points: PricePoint[];
  currentYesPrice: number;
}

export function ProbabilityChart({ points, currentYesPrice }: ProbabilityChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const safePoints = points.length >= 2 ? points : [
    { time: 'Open', yesPrice: currentYesPrice },
    { time: 'Now', yesPrice: currentYesPrice },
  ];

  const width = 420;
  const height = 104;
  const padX = 12;
  const padY = 12;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = safePoints.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, safePoints.length - 1)) * innerW;
    const normalizedY = (pt.yesPrice - 0.5) / 9.0; // 0.5..9.5
    const y = padY + (1 - normalizedY) * innerH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    height - padY
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];
  const fiftyPercentY = padY + (1 - (5.0 - 0.5) / 9.0) * innerH;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Yes implied probability trend</span>
        <span className="font-mono tabular-nums font-medium text-slate-900">
          {activePoint.pt.time} · ₹{activePoint.pt.yesPrice.toFixed(1)} ({Math.round(activePoint.pt.yesPrice * 10)}%)
        </span>
      </div>
      <div className="relative w-full bg-slate-50/80 border border-slate-200/80 rounded-xl p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-24 overflow-visible"
          role="img"
          aria-label={`Probability history chart, current Yes price ₹${currentYesPrice.toFixed(1)}`}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="proboAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* 50% midpoint guide */}
          <line
            x1={padX}
            y1={fiftyPercentY}
            x2={width - padX}
            y2={fiftyPercentY}
            stroke="#CBD5E1"
            strokeDasharray="3 4"
            strokeWidth="1"
          />

          <path d={areaPath} fill="url(#proboAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#0284C7"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active marker */}
          <circle
            cx={activePoint.x}
            cy={activePoint.y}
            r="4.5"
            fill="#0284C7"
            stroke="#FFFFFF"
            strokeWidth="2"
          />

          {/* Interactive hit targets */}
          {coords.map((c, idx) => (
            <rect
              key={`${c.pt.time}-${idx}`}
              x={c.x - innerW / (coords.length * 2)}
              y={0}
              width={innerW / coords.length}
              height={height}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          ))}
        </svg>
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 px-1 pt-0.5">
          <span>{safePoints[0].time}</span>
          <span>50% line</span>
          <span>{safePoints[safePoints.length - 1].time}</span>
        </div>
      </div>
    </div>
  );
}
