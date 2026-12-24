import React from 'react';
import { Trophy, Trash2, Calendar, Zap, Clock } from 'lucide-react';
import type { WorkoutLog } from '../../types';
import { apiClient } from '../../api/client';

interface RecentLogsListProps {
  logs: WorkoutLog[];
  onRefresh: () => void;
}

export const RecentLogsList: React.FC<RecentLogsListProps> = ({ logs, onRefresh }) => {
  const handleDeleteLog = async (logId: string) => {
    if (!confirm('Are you sure you want to delete this workout log? PBs and ACWR load will be automatically rolled back.')) return;

    try {
      await apiClient.delete(`/workout-logs/${logId}`);
      onRefresh();
    } catch (err) {
      console.error('Failed to delete workout log:', err);
    }
  };

  if (logs.length === 0) {
    return (
      <div className="p-8 bg-dark-900 border border-dashed border-dark-800 rounded-3xl text-center text-slate-500 text-sm">
        No training sessions recorded for this sport yet. Log your first workout above!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-base font-bold text-white flex items-center space-x-2">
        <Zap className="w-4 h-4 text-emerald-400" />
        <span>Recent Training Logs</span>
      </h3>

      <div className="space-y-2.5">
        {logs.map((log) => {
          const workoutName = log.workoutType?.name || 'Workout Session';
          const unit = log.workoutType?.primaryMetricUnit || '';

          return (
            <div
              key={log.id}
              className="p-4 bg-dark-900 border border-dark-800 rounded-2xl flex items-center justify-between hover:border-dark-700 transition-all"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-sm text-white">{workoutName}</span>
                  {log.isPersonalBest && (
                    <span className="text-[10px] font-extrabold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full flex items-center space-x-1">
                      <Trophy className="w-2.5 h-2.5" />
                      <span>PB</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-3 text-xs text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    <span>{new Date(log.performedAt).toLocaleDateString()}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{log.durationMinutes}m (RPE {log.rpe})</span>
                  </span>
                  <span className="text-emerald-400 font-semibold">
                    {log.trainingLoad} AU
                  </span>
                </div>

                {log.notes && (
                  <p className="text-xs text-slate-500 italic mt-1">"{log.notes}"</p>
                )}
              </div>

              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <span className="text-base font-extrabold text-white">
                    {log.primaryValue}
                  </span>
                  <span className="text-xs text-slate-400 ml-1">{unit}</span>
                </div>

                <button
                  onClick={() => handleDeleteLog(log.id)}
                  title="Delete log (reactive rollback)"
                  className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};