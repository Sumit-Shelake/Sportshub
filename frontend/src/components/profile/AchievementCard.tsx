
import React, { useState } from 'react';
import {
  Award,
  CalendarDays,
  ExternalLink,
  FileBadge,
  LoaderCircle,
  Medal,
  Trash2,
} from 'lucide-react';
import type { Achievement } from '../../types';
import { apiClient, getApiError } from '../../api/client';

interface AchievementCardProps {
  achievement: Achievement;
  onRefresh: () => void | Promise<void>;
}

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const levelLabel: Record<string, string> = {
  CLUB: 'Club / District',
  COLLEGE: 'University / College',
  STATE: 'State',
  NATIONAL: 'National',
  INTERNATIONAL: 'International',
};

export const AchievementCard: React.FC<AchievementCardProps> = ({
  achievement,
  onRefresh,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${achievement.title}" from your athlete portfolio? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError(null);
    setIsDeleting(true);

    try {
      await apiClient.delete(`/achievements/${achievement.id}`);
      await onRefresh();
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not delete this achievement.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-slate-700 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-purple-300">
              {levelLabel[achievement.level] ?? achievement.level}
            </span>
            {achievement.positionOrMedal && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                <Medal className="h-3 w-3" />
                {achievement.positionOrMedal}
              </span>
            )}
          </div>

          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-xl bg-slate-800 p-2.5 text-amber-300">
              <Award className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="break-words text-base font-bold text-white">
                {achievement.title}
              </h3>
              <p className="mt-1 break-words text-sm text-slate-400">
                {achievement.competitionName}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(achievement.eventDate)}
            </span>
            {achievement.officialRecordValue && (
              <span className="font-semibold text-emerald-300">
                Result: {achievement.officialRecordValue}
              </span>
            )}
          </div>

          {achievement.notes && (
            <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-400">
              {achievement.notes}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {achievement.certificateUrl ? (
            <a
              href={achievement.certificateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <FileBadge className="h-4 w-4" />
              View certificate
              <ExternalLink className="h-3 w-3 text-slate-500" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-xl border border-slate-800 px-3 py-2 text-xs text-slate-500">
              <FileBadge className="h-4 w-4" />
              No document
            </span>
          )}

          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            title="Delete achievement"
            aria-label={`Delete ${achievement.title}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-800 p-2 text-slate-500 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}
    </article>
  );
};
