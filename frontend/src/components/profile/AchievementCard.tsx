import React from 'react';
import { Award, Calendar, Trash2, ExternalLink, ShieldCheck } from 'lucide-react';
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
    if (!confirm(`Are you sure you want to delete "${achievement.title}"?`)) return;

    try {
      await apiClient.delete(`/achievements/${achievement.id}`);
      onRefresh();
    } catch (err) {
      console.error('Failed to delete achievement:', err);
    }
  };

  return (
    <div className="p-5 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-dark-700 transition-all">
      <div className="space-y-1.5">
        <div className="flex items-center space-x-2">
          <span className="text-[10px] font-extrabold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
            {achievement.level}
          </span>
          {achievement.positionOrMedal && (
            <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              🏅 {achievement.positionOrMedal}
            </span>
          )}
        </div>

        <h4 className="text-base font-bold text-white">{achievement.title}</h4>

        <div className="flex items-center space-x-3 text-xs text-slate-400">
          <span className="font-semibold text-slate-300">{achievement.competitionName}</span>
          <span>•</span>
          <span className="flex items-center space-x-1">
            <Calendar className="w-3 h-3 text-slate-500" />
            <span>{new Date(achievement.eventDate).toLocaleDateString()}</span>
          </span>
          {achievement.officialRecordValue && (
            <>
              <span>•</span>
              <span className="text-emerald-400 font-extrabold">
                Mark: {achievement.officialRecordValue}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Cloudinary Certificate View & Delete Controls */}
      <div className="flex items-center space-x-2 self-start md:self-auto">
        {achievement.certificateUrl && (
          <a
            href={achievement.certificateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 bg-dark-800 hover:bg-dark-700 text-xs text-slate-300 hover:text-white rounded-xl border border-dark-700 flex items-center space-x-1.5 transition-colors"
          >
            <span>View Certificate</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </a>
        )}

        <button
          onClick={handleDelete}
          title="Delete Achievement"
          className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};