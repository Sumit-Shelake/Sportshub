
import React from 'react';
import {
  CalendarDays, Clock3, Flame, Trophy, Trash2, Activity, FileText,
} from 'lucide-react';
import type { WorkoutLog } from '../../types';
import { apiClient } from '../../api/client';
import { queryClient } from '../../queryClient';

interface Props {
  logs: WorkoutLog[];
  onRefresh: () => void;
}

export const RecentLogsList: React.FC<Props> = ({ logs, onRefresh }) => {
  const handleDelete = async (logId: string) => {
    if (!window.confirm('Delete this training session? This will affect your training history and load calculations.')) return;

    try {
      await apiClient.delete(`/workout-logs/${logId}`);
      await queryClient.invalidateQueries({ queryKey: ['analytics-load'] });
      await queryClient.invalidateQueries({ queryKey: ['daily-readiness'] });
      await queryClient.invalidateQueries({ queryKey: ['master-sheet'] });
      onRefresh();
    } catch (error) {
      console.error('Failed to delete workout log:', error);
      window.alert('Could not delete this session. Please try again.');
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-emerald-400" />
            <h2 className="text-base font-bold text-white">Training history</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">Your recorded sessions for the selected sport.</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-400">
          {logs.length} sessions
        </span>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] px-5 py-12 text-center">
          <CalendarDays size={28} className="mx-auto mb-3 text-slate-600" />
          <p className="text-sm font-semibold text-slate-300">No sessions recorded yet</p>
          <p className="mt-1 text-xs text-slate-500">Your completed workouts will appear here.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => {
            const workout = log.workoutType;
            const customValues = log.customValues || {};

            return (
              <article key={log.id} className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-4 transition hover:border-white/15 md:p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-white">
                        {workout?.name || 'Workout session'}
                      </h3>
                      {log.isPersonalBest && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[9px] font-extrabold uppercase text-amber-300">
                          <Trophy size={11} /> Personal best
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} />
                        {new Date(log.performedAt).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={13} />
                        {log.durationMinutes} min
                      </span>
                      <span>RPE {log.rpe}/10</span>
                      <span className="inline-flex items-center gap-1.5 text-emerald-300">
                        <Flame size={13} />
                        {log.trainingLoad} AU
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-2xl font-black text-white">{log.primaryValue}</p>
                      <p className="text-[10px] text-slate-500">{workout?.primaryMetricUnit || 'result'}</p>
                    </div>
                    <button
                      onClick={() => handleDelete(log.id)}
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-red-400/10 hover:text-red-400"
                      aria-label="Delete training session"
                      title="Delete session"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {Object.keys(customValues).length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">
                    {Object.entries(customValues).map(([key, value]) => (
                      <span key={key} className="rounded-lg bg-black/15 px-2.5 py-1.5 text-[10px] text-slate-400">
                        <strong className="text-slate-300">{key}:</strong> {String(value)}
                      </span>
                    ))}
                  </div>
                )}

                {log.notes && (
                  <div className="mt-3 flex items-start gap-2 border-t border-white/[0.06] pt-3 text-xs leading-5 text-slate-400">
                    <FileText size={14} className="mt-0.5 shrink-0 text-slate-500" />
                    {log.notes}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
