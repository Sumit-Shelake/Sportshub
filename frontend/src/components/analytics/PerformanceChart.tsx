import React, { useState } from 'react';
import { Trophy, TrendingUp, Calendar, Zap } from 'lucide-react';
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
  const [hoveredPoint, setHoveredPoint] = useState<TrendPoint | null>(null);

  if (trend.length === 0) {
    return (
      <div className="p-8 bg-dark-900 border border-dashed border-dark-800 rounded-3xl text-center text-slate-500 text-sm">
        Not enough session data to plot performance trajectory. Log more workouts to see the curve!
      </div>
    );
  }

  // Chart Dimensions
  const width = 600;
  const height = 220;
  const paddingX = 40;
  const paddingY = 30;

  const values = trend.map((t) => t.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue === 0 ? 1 : maxValue - minValue;

  // Calculate coordinates
  const points = trend.map((t, index) => {
    const x = paddingX + (index / (trend.length - 1 || 1)) * (width - paddingX * 2);
    // If lower is better, higher value goes lower on chart (more inverted visually or standard)
    const normalizedY = (t.value - minValue) / valueRange;
    const y = height - paddingY - normalizedY * (height - paddingY * 2);
    return { ...t, x, y };
  });

  const pathD = points.reduce(
    (acc, curr, idx) => (idx === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`),
    ''
  );

  return (
    <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Progression Curve</span>
          </span>
          <h3 className="text-base font-bold text-white">
            {metricName} Trajectory ({unit})
          </h3>
        </div>

        {hoveredPoint ? (
          <div className="text-right text-xs">
            <span className="font-extrabold text-emerald-400 text-sm">
              {hoveredPoint.value} {unit}
            </span>
            <span className="text-slate-400 block">
              {new Date(hoveredPoint.date).toLocaleDateString()} (RPE {hoveredPoint.rpe})
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-500 italic">Hover over points to inspect logs</span>
        )}
      </div>

      {/* SVG Canvas */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 md:h-56 overflow-visible"
        >
          {/* Subtle Grid Lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke="#1c2438"
            strokeDasharray="4 4"
          />
          <line
            x1={paddingX}
            y1={height / 2}
            x2={width - paddingX}
            y2={height / 2}
            stroke="#1c2438"
            strokeDasharray="4 4"
          />
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="#1c2438"
          />

          {/* Area Fill Gradient under the line */}
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {points.length > 1 && (
            <path
              d={`${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`}
              fill="url(#chartGradient)"
            />
          )}

          {/* Performance Line */}
          <path
            d={pathD}
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {points.map((p) => {
            const isHovered = hoveredPoint?.id === p.id;
            return (
              <g
                key={p.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredPoint(p)}
                onMouseLeave={() => setHoveredPoint(null)}
              >
                {/* Outer Glow on PB */}
                {p.isPb && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 10 : 8}
                    fill="#f59e0b"
                    fillOpacity="0.3"
                    className="animate-ping"
                  />
                )}

                {/* Point Circle */}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={p.isPb ? 6 : isHovered ? 6 : 4}
                  fill={p.isPb ? '#f59e0b' : '#10b981'}
                  stroke="#0a0d14"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-dark-800">
        <span>Earliest Record ({minValue} {unit})</span>
        <span className="flex items-center space-x-1.5 text-amber-400 font-semibold">
          <Trophy className="w-3.5 h-3.5" />
          <span>Gold Stars = Personal Bests (PB)</span>
        </span>
        <span>Latest Record ({maxValue} {unit})</span>
      </div>
    </div>
  );
};