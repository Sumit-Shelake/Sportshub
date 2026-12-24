import React from 'react';
import { Calendar, Flame } from 'lucide-react';
import type { ConsistencyData } from '../../types';

interface ConsistencyHeatmapProps {
  data: ConsistencyData | null;
  isLoading: boolean;
}

export const ConsistencyHeatmap: React.FC<ConsistencyHeatmapProps> = ({ data, isLoading }) => {
  if (isLoading || !data) {
    return (
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl animate-pulse space-y-4">
        <div className="h-6 w-40 bg-dark-800 rounded-md" />
        <div className="h-24 w-full bg-dark-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Consistency & Adherence</span>
          </span>
          <h3 className="text-lg font-bold text-white">28-Day Training Heatmap</h3>
        </div>

        {/* Current Active Streak Badge */}
        <div className="flex items-center space-x-2 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-2xl text-amber-400">
          <Flame className="w-4 h-4" />
          <span className="text-sm font-extrabold">{data.currentStreak} Day Streak</span>
        </div>
      </div>

      {/* 28-Day Day Box Grid (4 Weeks x 7 Days) */}
      <div className="space-y-2">
        <div className="grid grid-cols-7 gap-2">
          {data.heatmapData.map((day) => {
            const hasActivity = day.sessionCount > 0;
            const hasPb = day.hasPb;

            let cellColor = 'bg-dark-800/80 border-dark-700/60 text-slate-500';
            if (hasPb) {
              cellColor = 'bg-sports-purple/30 border-purple-500/50 text-purple-300 font-bold shadow-sm shadow-purple-500/20';
            } else if (day.totalLoad > 500) {
              cellColor = 'bg-emerald-500 border-emerald-400 text-dark-950 font-bold';
            } else if (hasActivity) {
              cellColor = 'bg-emerald-500/40 border-emerald-500/60 text-emerald-200 font-semibold';
            }

            const dayNumber = new Date(day.date).getDate();

            return (
              <div
                key={day.date}
                title={`${new Date(day.date).toDateString()} — ${day.sessionCount} sessions (${day.totalLoad} AU load)${hasPb ? ' [PB HIT]' : ''}`}
                className={`h-11 rounded-xl border flex flex-col items-center justify-center text-xs transition-all hover:scale-105 cursor-pointer ${cellColor}`}
              >
                <span>{dayNumber}</span>
                {hasActivity && (
                  <span className="text-[9px] opacity-80 leading-none">
                    {hasPb ? '⚡PB' : `${day.totalLoad}u`}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
          <span>28 Days Ago</span>
          <div className="flex items-center space-x-2">
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-dark-800 border border-dark-700 inline-block" />
              <span>Rest</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 inline-block" />
              <span>Active</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-sports-purple/50 inline-block" />
              <span>PB Hit</span>
            </span>
          </div>
          <span>Today</span>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-dark-800 text-xs text-center">
        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">7-Day Active Days</span>
          <span className="font-extrabold text-white text-sm">{data.activeDays7d} / 7 Days</span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">28-Day Active Days</span>
          <span className="font-extrabold text-white text-sm">{data.activeDays28d} / 28 Days</span>
        </div>

        <div className="p-3 bg-dark-800/40 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Weekly Frequency</span>
          <span className="font-extrabold text-emerald-400 text-sm">~{data.weeklyFrequency}x / wk</span>
        </div>
      </div>
    </div>
  );
};