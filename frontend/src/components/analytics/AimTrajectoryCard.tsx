import React from 'react';
import { Target, Clock, TrendingUp, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AimProgressReport } from '../../types';

interface AimTrajectoryCardProps {
  aimReport: AimProgressReport;
}

export const AimTrajectoryCard: React.FC<AimTrajectoryCardProps> = ({ aimReport }) => {
  const isUrgent = aimReport.daysRemaining !== null && aimReport.daysRemaining <= 14 && !aimReport.isAchieved;

  return (
    <div className="p-5 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-4">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-md uppercase">
              {aimReport.metricName}
            </span>
            {aimReport.isAchieved && (
              <span className="text-xs font-bold text-sports-purple bg-sports-purple/10 border border-sports-purple/30 px-2 py-0.5 rounded-md flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Achieved</span>
              </span>
            )}
          </div>
          <h4 className="text-base font-bold text-white">{aimReport.title}</h4>
        </div>

        <div className="text-right">
          <span className="text-lg font-black text-white">{aimReport.progressPercent}%</span>
          <span className="text-[10px] text-slate-400 block uppercase">Completed</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-dark-800 rounded-full h-2.5 overflow-hidden border border-dark-700">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            aimReport.isAchieved ? 'bg-sports-purple' : 'bg-emerald-500'
          }`}
          style={{ width: `${Math.min(aimReport.progressPercent, 100)}%` }}
        />
      </div>

      {/* Rate of Improvement & Deadline Trajectory */}
      <div className="grid grid-cols-2 gap-3 text-xs pt-1">
        <div className="p-2.5 bg-dark-800/60 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Required Weekly Rate</span>
          <span className="font-extrabold text-white">
            {aimReport.requiredRatePerWeek !== null
              ? `~${aimReport.requiredRatePerWeek} ${aimReport.unit} / wk`
              : 'Flexible pace'}
          </span>
        </div>

        <div className="p-2.5 bg-dark-800/60 rounded-xl">
          <span className="text-slate-400 block mb-0.5">Time Remaining</span>
          <span className={`font-extrabold ${isUrgent ? 'text-red-400' : 'text-white'}`}>
            {aimReport.daysRemaining !== null
              ? `${aimReport.daysRemaining} Days`
              : 'No deadline set'}
          </span>
        </div>
      </div>
    </div>
  );
};