
import React from 'react';
import {
  AlertOctagon,
  TrendingUp,
} from 'lucide-react';
import type { ACWRAnalytics } from '../../types';

type AcwrGaugeData = Partial<ACWRAnalytics> & {
  acwrZone?: string;
  spikeAlert?: boolean;
  spikeMessage?: string;
};

interface AcwrGaugeProps {
  data: AcwrGaugeData | null;
  isLoading: boolean;
}

export const AcwrGauge: React.FC<AcwrGaugeProps> = ({
  data,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl animate-pulse space-y-4">
        <div className="h-6 w-40 bg-dark-800 rounded-md" />
        <div className="h-20 w-full bg-dark-800 rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl">
        <h3 className="text-lg font-bold text-white">
          Acute:Chronic Workload Ratio
        </h3>
        <p className="text-sm text-slate-400 mt-3">
          No workload analytics available yet. Start logging your workouts
          to see your performance data.
        </p>
      </div>
    );
  }

  // Support both frontend and backend response field names.
  const rawAcwr = Number(data.acwr);
  const acwr = Number.isFinite(rawAcwr) ? rawAcwr : 0;

  const rawZone = String(
    data.zone ?? data.acwrZone ?? 'UNDERTRAINING'
  ).toUpperCase();

  const zone = rawZone.replace(/_/g, ' ');

  const zoneColor =
    data.zoneColor ??
    (
      rawZone === 'DANGER' || rawZone === 'DANGER_SPIKE'
        ? '#ef4444'
        : rawZone === 'CAUTION'
          ? '#f59e0b'
          : rawZone === 'OPTIMAL'
            ? '#10b981'
            : '#3b82f6'
    );

  const isSpikeAlert = Boolean(
    data.isSpikeAlert ?? data.spikeAlert
  );

  const recommendation =
    data.recommendation ??
    data.spikeMessage ??
    'Maintain a consistent training routine and monitor your workload.';

  const acuteLoad = Number(data.acuteLoad) || 0;
  const chronicLoad = Number(data.chronicLoad) || 0;
  const monotony = Number(data.monotony) || 0;
  const strain = Number(data.strain) || 0;

  const gaugePercent = Math.min(
    Math.max((acwr / 2) * 100, 0),
    100
  );

  return (
    <div className="p-6 md:p-8 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
              Tim Gabbett's ACWR Engine
            </span>

            <span
              className="text-xs font-extrabold px-2.5 py-0.5 rounded-full border uppercase"
              style={{
                color: zoneColor,
                borderColor: `${zoneColor}40`,
                backgroundColor: `${zoneColor}15`,
              }}
            >
              {zone}
            </span>
          </div>

          <h3 className="text-lg font-bold text-white">
            Acute:Chronic Workload Ratio
          </h3>
        </div>

        <div className="text-right">
          <span className="text-2xl md:text-3xl font-black text-white">
            {acwr.toFixed(2)}
          </span>
          <span className="text-xs text-slate-400 block font-semibold">
            Ratio
          </span>
        </div>
      </div>

      {/* Spike Alert */}
      {isSpikeAlert && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3 text-red-400 text-xs">
          <AlertOctagon className="w-5 h-5 flex-shrink-0 mt-0.5" />

          <div className="space-y-1">
            <strong className="font-bold text-sm block">
              OVERTRAINING SPIKE DETECTED
            </strong>

            <span>{recommendation}</span>
          </div>
        </div>
      )}

      {/* Gauge */}
      <div className="space-y-2">
        <div className="relative h-4 bg-dark-800 rounded-full overflow-hidden flex border border-dark-700">

          <div className="w-[40%] bg-blue-500/30 border-r border-dark-900" />

          <div className="w-[25%] bg-emerald-500/50 border-r border-dark-900" />

          <div className="w-[10%] bg-amber-500/50 border-r border-dark-900" />

          <div className="w-[25%] bg-red-500/50" />

          <div
            className="absolute top-0 bottom-0 w-2.5 bg-white rounded-full shadow-lg border border-dark-950 -translate-x-1/2 transition-all duration-700"
            style={{ left: `${gaugePercent}%` }}
          />
        </div>

        <div className="flex justify-between flex-wrap gap-2 text-[11px] font-bold text-slate-500 px-1">
          <span>0.0 (Under)</span>
          <span className="text-emerald-400">0.8 - 1.3 (Optimal)</span>
          <span className="text-amber-400">1.3 - 1.5</span>
          <span className="text-red-400">&gt; 1.5 (Spike)</span>
        </div>
      </div>

      {/* Analytics Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2 border-t border-dark-800">

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">
            Acute Load (7-Day)
          </span>
          <span className="font-extrabold text-white text-sm">
            {acuteLoad.toFixed(1)} AU
          </span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">
            Chronic Load (28-Day Avg)
          </span>
          <span className="font-extrabold text-white text-sm">
            {chronicLoad.toFixed(1)} AU
          </span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">
            Training Monotony
          </span>
          <span className="font-extrabold text-white text-sm">
            {monotony.toFixed(1)}
          </span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">
            Training Strain
          </span>
          <span className="font-extrabold text-white text-sm">
            {strain.toFixed(1)} AU
          </span>
        </div>

      </div>

      {/* Recommendation */}
      <p className="text-xs text-slate-400 italic bg-dark-800/30 p-3 rounded-xl border border-dark-800">
        💡 <strong>Sports Science Note:</strong> {recommendation}
      </p>

    </div>
  );
};
