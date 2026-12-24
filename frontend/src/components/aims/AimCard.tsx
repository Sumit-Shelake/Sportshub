import React from 'react';
import { Target, Trophy, Clock, Trash2, Edit2, CheckCircle2 } from 'lucide-react';
import type { Aim } from '../../types';
import { apiClient } from '../../api/client';

interface AimCardProps {
  aim: Aim;
  onEdit: (aim: Aim) => void;
  onRefresh: () => void;
}

export const AimCard: React.FC<AimCardProps> = ({ aim, onEdit, onRefresh }) => {
  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete aim "${aim.title}"?`)) return;
    try {
      await apiClient.delete(`/aims/${aim.id}`);
      onRefresh();
    } catch (err) {
      console.error('Failed to delete aim', err);
    }
  };

  const daysRemaining = aim.deadline
    ? Math.ceil((new Date(aim.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const progress = Math.min(Math.max(Math.round(aim.progressPercent || 0), 0), 100);

  return (
    <div className="p-5 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl hover:border-dark-700 transition-all space-y-4">
      {/* Top Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-md uppercase tracking-wider">
              {aim.metricName} ({aim.unit})
            </span>
            {aim.isAchieved && (
              <span className="text-xs font-bold text-sports-purple bg-sports-purple/10 border border-sports-purple/30 px-2 py-0.5 rounded-md flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Achieved</span>
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-white">{aim.title}</h3>
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => onEdit(aim)}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-dark-800 rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metrics Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-slate-400">
            Baseline: <span className="text-white">{aim.baselineValue} {aim.unit}</span>
          </span>
          <span className="text-emerald-400 font-bold">
            Target: {aim.targetValue} {aim.unit}
          </span>
        </div>

        <div className="w-full bg-dark-800 rounded-full h-3 overflow-hidden p-0.5 border border-dark-700">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              aim.isAchieved ? 'bg-sports-purple' : 'bg-emerald-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400 flex items-center space-x-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Current Best: <strong className="text-white">{aim.currentBestValue} {aim.unit}</strong></span>
          </span>
          <span className="font-extrabold text-white">{progress}% Achieved</span>
        </div>
      </div>

      {/* Deadline Info */}
      {aim.deadline && (
        <div className="pt-2 border-t border-dark-800/80 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Deadline: {new Date(aim.deadline).toLocaleDateString()}</span>
          </div>
          {daysRemaining !== null && (
            <span
              className={`font-semibold ${
                daysRemaining <= 7 ? 'text-red-400' : daysRemaining <= 30 ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              {daysRemaining > 0 ? `${daysRemaining} days remaining` : 'Deadline passed'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};