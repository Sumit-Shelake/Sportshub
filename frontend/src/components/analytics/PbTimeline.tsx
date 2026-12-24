import React from 'react';
import { Trophy, Calendar, Clock, Zap, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import type { PbTimelineEntry } from '../../types';

interface PbTimelineProps {
  timeline: PbTimelineEntry[];
  direction: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
}

export const PbTimeline: React.FC<PbTimelineProps> = ({ timeline, direction }) => {
  if (timeline.length === 0) {
    return (
      <div className="p-6 bg-dark-900 border border-dashed border-dark-800 rounded-3xl text-center text-slate-500 text-xs">
        No PB records established yet.
      </div>
    );
  }

  return (
    <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-4">
      <div className="flex items-center space-x-2">
        <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
          <Trophy className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white">Personal Best (PB) Milestones</h3>
          <p className="text-xs text-slate-400">Chronological history of broken records</p>
        </div>
      </div>

      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-dark-800">
        {timeline.map((entry, index) => {
          const isLatest = index === timeline.length - 1;
          return (
            <div key={entry.logId} className="relative group">
              {/* Dot Icon */}
              <div
                className={`absolute -left-6 top-1 w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                  isLatest
                    ? 'bg-amber-500 text-dark-950 font-black border-amber-400 shadow-md shadow-amber-500/30'
                    : 'bg-dark-800 text-slate-400 border-dark-700'
                }`}
              >
                ★
              </div>

              <div className="p-3.5 bg-dark-850 border border-dark-800 rounded-2xl flex items-center justify-between hover:border-dark-700 transition-all">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-extrabold text-white">
                      {entry.value} {entry.unit}
                    </span>
                    {entry.improvementDelta !== 0 && (
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md flex items-center space-x-0.5">
                        {direction === 'LOWER_IS_BETTER' ? (
                          <ArrowDownRight className="w-3 h-3" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3" />
                        )}
                        <span>
                          {entry.improvementDelta > 0 ? `+${entry.improvementDelta}` : entry.improvementDelta}{' '}
                          {entry.unit}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-3 text-xs text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      <span>{new Date(entry.performedAt).toLocaleDateString()}</span>
                    </span>
                    <span>•</span>
                    <span>{entry.durationMinutes}m (RPE {entry.rpe})</span>
                  </div>
                </div>

                {isLatest && (
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full">
                    Current Record
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};