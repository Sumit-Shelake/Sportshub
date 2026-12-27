
import React from 'react';
import {
  Award,
  CalendarDays,
  ExternalLink,
  Medal,
  Trash2,
  Trophy,
} from 'lucide-react';

import type { Achievement } from '../../types';
import { apiClient } from '../../api/client';

interface AchievementCardProps {
  achievement: Achievement;
  onRefresh: () => void;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({
  achievement,
  onRefresh,
}) => {
  const handleDelete = async () => {
    if (!window.confirm(`Delete achievement "${achievement.title}"?`)) return;

    try {
      await apiClient.delete(`/achievements/${achievement.id}`);
      onRefresh();
    } catch (error) {
      console.error('Failed to delete achievement:', error);
      window.alert('Could not delete this achievement. Please try again.');
    }
  };

  return (
    <article className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#171e2c] to-[#101722] p-5 transition hover:border-amber-400/20">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <Award size={12} />
            {achievement.level}
          </span>

          {achievement.positionOrMedal && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/15 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
              <Medal size={12} />
              {achievement.positionOrMedal}
            </span>
          )}
        </div>

        <h3 className="text-base font-bold leading-snug text-white">
          {achievement.title}
        </h3>

        <p className="mt-2 text-xs font-medium text-slate-300">
          {achievement.competitionName}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={13} />
            {new Date(achievement.eventDate).toLocaleDateString()}
          </span>

          {achievement.officialRecordValue && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <Trophy size={13} />
              {achievement.officialRecordValue}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
        {achievement.certificateUrl ? (
          <a
            href={achievement.certificateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-400/20 hover:text-emerald-300"
          >
            View certificate
            <ExternalLink size={13} />
          </a>
        ) : (
          <span className="text-[11px] text-slate-600">No certificate attached</span>
        )}

        <button
          onClick={handleDelete}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-red-400/10 hover:text-red-400"
          aria-label={`Delete ${achievement.title}`}
          title="Delete achievement"
        >
          <Trash2 size={14} />
          Delete
        </button>
      </div>
    </article>
  );
};
