
import React, { useMemo, useState } from 'react';
import { CalendarDays, TrendingDown, TrendingUp } from 'lucide-react';
import type { TrendPoint } from '../../types';

interface PerformanceChartProps {
  trend: TrendPoint[];
  metricName: string;
  unit: string;
  direction: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({
  trend,
  metricName,
  unit,
  direction,
}) => {
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  const points = useMemo(() => {
    const sorted = [...trend].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    if (sorted.length === 0) return [];

    const width = 700;
    const height = 260;
    const left = 45;
    const right = 20;
    const top = 25;
    const bottom = 35;

    const values = sorted.map((item) => item.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    return sorted.map((item, index) => {
      const x =
        sorted.length === 1
          ? width / 2
          : left + (index / (sorted.length - 1)) * (width - left - right);

      const y =
        height -
        bottom -
        ((item.value - min) / range) * (height - top - bottom);

      return { ...item, x, y };
    });
  }, [trend]);

  const selectedPoint = points.find((point) => point.id === selectedPointId);
  const latest = points[points.length - 1];
  const first = points[0];

  const improved =
    first && latest
      ? direction === 'HIGHER_IS_BETTER'
        ? latest.value >= first.value
        : latest.value <= first.value
      : null;

  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-10 text-center">
        <TrendingUp size={28} className="mx-auto mb-3 text-slate-600" />
        <h3 className="text-sm font-bold text-slate-300">Not enough performance data</h3>
        <p className="mt-1 text-xs text-slate-500">
          Log more sessions to see your {metricName.toLowerCase()} progression.
        </p>
      </div>
    );
  }

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x} 225 L ${points[0].x} 225 Z`;

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <TrendingUp size={14} /> Performance trend
          </div>
          <h3 className="text-lg font-bold text-white">
            {metricName} progression
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {points.length} recorded sessions · {unit}
          </p>
        </div>

        {improved !== null && (
          <span className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${
            improved
              ? 'bg-emerald-400/10 text-emerald-300'
              : 'bg-amber-400/10 text-amber-300'
          }`}>
            {improved ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {improved ? 'Improved vs first session' : 'Review your trend'}
          </span>
        )}
      </div>

      {selectedPoint ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-3">
          <div>
            <p className="text-[10px] text-slate-400">Selected session</p>
            <p className="mt-1 text-lg font-black text-emerald-300">
              {selectedPoint.value} {unit}
            </p>
          </div>
          <div className="text-right text-xs text-slate-400">
            <p>{new Date(selectedPoint.date).toLocaleDateString()}</p>
            <p className="mt-1">RPE {selectedPoint.rpe} · {selectedPoint.duration} min</p>
          </div>
        </div>
      ) : (
        <p className="mb-3 text-[11px] text-slate-500">
          Select any chart point to inspect its session details.
        </p>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 700 260"
          role="img"
          aria-label={`${metricName} performance progression chart`}
          className="h-auto min-w-[480px] w-full"
        >
          <defs>
            <linearGradient id="performance-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#42d6a0" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#42d6a0" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[25, 90, 155, 225].map((y) => (
            <line
              key={y}
              x1="45"
              y1={y}
              x2="680"
              y2={y}
              stroke="#263344"
              strokeDasharray="4 6"
            />
          ))}

          <path d={areaPath} fill="url(#performance-area)" />
          <path
            d={linePath}
            fill="none"
            stroke="#42d6a0"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((point, index) => (
            <g key={point.id}>
              <circle
                cx={point.x}
                cy={point.y}
                r={selectedPointId === point.id ? 9 : 6}
                fill={point.isPb ? '#fbbf24' : '#42d6a0'}
                stroke="#111b28"
                strokeWidth="3"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r="15"
                fill="transparent"
                className="cursor-pointer"
                onClick={() => setSelectedPointId(point.id)}
              />
              {point.isPb && (
                <text
                  x={point.x}
                  y={point.y - 13}
                  fill="#fbbf24"
                  fontSize="10"
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  PB
                </text>
              )}
              {(index === 0 || index === points.length - 1) && (
                <text
                  x={point.x}
                  y="250"
                  fill="#8492a5"
                  fontSize="10"
                  textAnchor="middle"
                >
                  {new Date(point.date).toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                  })}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Session
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Personal best
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={12} /> Chronological order
        </span>
      </div>
    </section>
  );
};
