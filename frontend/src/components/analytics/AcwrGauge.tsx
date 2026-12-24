import React from 'react';
import { AlertOctagon, ShieldCheck, Flame, Info, TrendingUp } from 'lucide-react';
import type { ACWRAnalytics } from '../../types';

interface AcwrGaugeProps {
  data: ACWRAnalytics | null;
  isLoading: boolean;
}

export const AcwrGauge: React.FC<AcwrGaugeProps> = ({ data, isLoading }) => {
  if (isLoading || !data) {
    return (
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl animate-pulse space-y-4">
        <div className="h-6 w-40 bg-dark-800 rounded-md" />
        <div className="h-20 w-full bg-dark-800 rounded-2xl" />
      </div>
    );
  }

  const acwr = data.acwr;
  // Position percentage on gauge between 0.0 and 2.0 ACWR
  const gaugePercent = Math.min(Math.max((acwr / 2.0) * 100, 0), 100);

  return (
    <div className="p-6 md:p-8 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
              <span>Tim Gabbett's ACWR Engine</span>
            </span>
            <span
              className="text-xs font-extrabold px-2.5 py-0.5 rounded-full border uppercase"
              style={{
                color: data.zoneColor,
                borderColor: `${data.zoneColor}40`,
                backgroundColor: `${data.zoneColor}15`,
              }}
            >
              {data.zone.replace('_', ' ')}
            </span>
          </div>
          <h3 className="text-lg font-bold text-white">Acute:Chronic Workload Ratio</h3>
        </div>

        <div className="text-right">
          <span className="text-2xl md:text-3xl font-black text-white">{acwr}</span>
          <span className="text-xs text-slate-400 block font-semibold">Ratio</span>
        </div>
      </div>

      {/* Danger Spike Alert Notification */}
      {data.isSpikeAlert && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start space-x-3 text-red-400 text-xs">
          <AlertOctagon className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
          <div className="space-y-1">
            <strong className="font-bold text-sm block">⚠️ OVERTRAINING SPIKE DETECTED (ACWR &gt; 1.5)</strong>
            <span>Your 7-day acute volume is dangerously outpacing your 28-day chronic capacity. High soft-tissue injury risk. Prioritize deload or active recovery.</span>
          </div>
        </div>
      )}

      {/* Visual Workload Ratio Gauge Bar */}
      <div className="space-y-2">
        <div className="relative h-4 bg-dark-800 rounded-full overflow-hidden flex border border-dark-700">
          {/* Undertraining Zone (0.0 to 0.8) -> 40% width */}
          <div className="w-[40%] bg-blue-500/30 border-r border-dark-900" title="Undertraining (<0.8)" />
          {/* Optimal Sweet Spot (0.8 to 1.3) -> 25% width */}
          <div className="w-[25%] bg-emerald-500/50 border-r border-dark-900" title="Optimal Sweet Spot (0.8-1.3)" />
          {/* Caution Zone (1.3 to 1.5) -> 10% width */}
          <div className="w-[10%] bg-amber-500/50 border-r border-dark-900" title="Caution Zone (1.3-1.5)" />
          {/* Danger Spike Zone (>1.5) -> 25% width */}
          <div className="w-[25%] bg-red-500/50" title="Danger Zone (>1.5)" />

          {/* Current Needle Indicator */}
          <div
            className="absolute top-0 bottom-0 w-2.5 bg-white rounded-full shadow-lg shadow-white/50 border border-dark-950 -translate-x-1/2 transition-all duration-700"
            style={{ left: `${gaugePercent}%` }}
          />
        </div>

        <div className="flex justify-between text-[11px] font-bold text-slate-500 px-1">
          <span>0.0 (Under)</span>
          <span className="text-emerald-400">0.8 - 1.3 (Optimal)</span>
          <span className="text-amber-400">1.3 - 1.5</span>
          <span className="text-red-400">&gt; 1.5 (Spike)</span>
        </div>
      </div>

      {/* Load & Sports Science Breakdown Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2 border-t border-dark-800">
        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Acute Load (7-Day)</span>
          <span className="font-extrabold text-white text-sm">{data.acuteLoad} AU</span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Chronic Load (28-Day Avg)</span>
          <span className="font-extrabold text-white text-sm">{data.chronicLoad} AU</span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Training Monotony</span>
          <span className="font-extrabold text-white text-sm">{data.monotony}</span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Training Strain</span>
          <span className="font-extrabold text-white text-sm">{data.strain} AU</span>
        </div>
      </div>

      {/* Recommendation Guideline */}
      <p className="text-xs text-slate-400 italic bg-dark-800/30 p-3 rounded-xl border border-dark-800">
        💡 <strong>Sports Science Note:</strong> {data.recommendation}
      </p>
    </div>
  );
};