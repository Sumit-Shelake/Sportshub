import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { User, Award, Trophy, Ruler, Weight, Calendar, Edit3, Plus, ShieldCheck, Dumbbell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { Achievement, DigitalResumeData, VerifiedPb } from '../types';
import { ProfileEditModal } from '../components/profile/ProfileEditModal';
import { AchievementModal } from '../components/profile/AchievementModal';
import { AchievementCard } from '../components/profile/AchievementCard';
import { ResumePdfButton } from '../components/profile/ResumePdfButton';
import { PrivacySettings } from '../components/profile/PrivacySettings';

export const Profile: React.FC = () => {
  const { user, activeSport, refreshProfile } = useAuth();
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);

  // Fetch Full Digital Sports Resume Data
  const { data: resumeData = null, refetch: refetchResume } = useQuery<DigitalResumeData>({
    queryKey: ['digital-resume', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get('/resume');
      return res.data.data || res.data || null;
    },
  });

  // Achievements (full objects with ids, used by AchievementCard)
  const { data: achievements = [], refetch: refetchAchievements } = useQuery<Achievement[]>({
    queryKey: ['achievements', activeSport?.id],
    queryFn: async () => {
      const q = activeSport ? `?sportId=${activeSport.id}` : '';
      const res = await apiClient.get(`/achievements${q}`);
      return res.data?.data?.achievements ?? [];
    },
  });

  // Personal bests: backend returns every PB log, keep the latest one per workout type
  const { data: personalBests = [] } = useQuery<VerifiedPb[]>({
    queryKey: ['personal-bests', activeSport?.id],
    queryFn: async () => {
      const q = activeSport ? `?sportId=${activeSport.id}` : '';
      const res = await apiClient.get(`/workout-logs/personal-bests${q}`);
      const rows: any[] = res.data?.data?.personalBests ?? [];
      const seen = new Set<string>();
      const result: VerifiedPb[] = [];
      for (const r of rows) {
        if (seen.has(r.workoutTypeId)) continue;
        seen.add(r.workoutTypeId);
        result.push({
          workoutTypeId: r.workoutTypeId,
          workoutName: r.workoutType?.name ?? 'Workout',
          primaryMetricName: r.workoutType?.primaryMetricName ?? '',
          primaryMetricUnit: r.workoutType?.primaryMetricUnit ?? '',
          direction: r.workoutType?.direction,
          bestValue: r.primaryValue,
          performedAt: r.performedAt,
        });
      }
      return result;
    },
  });

  const refetchAll = () => {
    refetchResume();
    refetchAchievements();
  };

  // Calculate BMI if height and weight present
  let bmi: string | null = null;
  if (user?.heightCm && user?.weightKg) {
    const heightInMeters = user.heightCm / 100;
    bmi = (user.weightKg / (heightInMeters * heightInMeters)).toFixed(1);
  }

  return (
    <div className="space-y-8">
      {/* Athlete Sports Resume Header */}
      <div className="p-6 md:p-8 bg-dark-900 border border-dark-800 rounded-3xl shadow-2xl relative overflow-hidden space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-extrabold text-2xl md:text-3xl">
              {user?.name?.charAt(0).toUpperCase() || 'A'}
            </div>

            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-black text-white">{user?.name}</h1>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  ⚡ {activeSport?.name}
                </span>
              </div>
              <p className="text-xs text-slate-400">{user?.email}</p>
              {user?.bio && (
                <p className="text-xs text-slate-300 max-w-lg italic mt-1">"{user.bio}"</p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsEditProfileOpen(true)}
              className="p-3 bg-dark-800 hover:bg-dark-700 text-slate-300 hover:text-white rounded-2xl border border-dark-700 transition-colors"
              title="Edit Profile"
            >
              <Edit3 className="w-4 h-4" />
            </button>

            <ResumePdfButton />
          </div>
        </div>

        {/* Body Metrics KPI Strip */}
        <div className="pt-4 border-t border-dark-800 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-dark-800/40 rounded-xl">
            <span className="text-slate-400 block mb-0.5">Height</span>
            <span className="font-extrabold text-white text-sm">
              {user?.heightCm ? `${user.heightCm} cm` : 'Not set'}
            </span>
          </div>

          <div className="p-3 bg-dark-800/40 rounded-xl">
            <span className="text-slate-400 block mb-0.5">Weight</span>
            <span className="font-extrabold text-white text-sm">
              {user?.weightKg ? `${user.weightKg} kg` : 'Not set'}
            </span>
          </div>

          <div className="p-3 bg-dark-800/40 rounded-xl">
            <span className="text-slate-400 block mb-0.5">Calculated BMI</span>
            <span className="font-extrabold text-emerald-400 text-sm">
              {bmi ? `${bmi} kg/m²` : 'N/A'}
            </span>
          </div>

          <div className="p-3 bg-dark-800/40 rounded-xl">
            <span className="text-slate-400 block mb-0.5">28-Day Adherence</span>
            <span className="font-extrabold text-white text-sm">
              {resumeData?.consistency?.activeDaysLast28 ?? 0} / 28 Days
            </span>
          </div>
        </div>
      </div>

      {/* Verified Personal Bests (PBs) Summary */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Verified Career Personal Bests</h2>
            <p className="text-xs text-slate-400">Live verified benchmark records in {activeSport?.name}</p>
          </div>
        </div>

        {personalBests.length === 0 ? (
          <div className="p-6 bg-dark-900 border border-dashed border-dark-800 rounded-3xl text-center text-slate-500 text-xs">
            No Personal Bests logged yet. Record workouts to lock verified records!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {personalBests.map((pb) => (
              <div
                key={pb.workoutTypeId}
                className="p-5 bg-dark-900 border border-dark-800 rounded-2xl space-y-2 hover:border-dark-700 transition-all"
              >
                <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider block">
                  ★ Verified PB
                </span>
                <h3 className="text-sm font-bold text-white">{pb.workoutName}</h3>
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-2xl font-black text-emerald-400">{pb.bestValue}</span>
                  <span className="text-xs text-slate-400">{pb.primaryMetricUnit}</span>
                </div>
                <span className="text-[11px] text-slate-500 block">
                  Locked on {new Date(pb.performedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Achievements & Certificate Vault */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Achievements & Certificate Vault</h2>
              <p className="text-xs text-slate-400">Cloudinary-backed official credentials & competition medals</p>
            </div>
          </div>

          <button
            onClick={() => setIsAchievementModalOpen(true)}
            className="bg-dark-800 hover:bg-dark-700 text-purple-400 border border-dark-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Certificate</span>
          </button>
        </div>

        {achievements.length === 0 ? (
          <div className="p-8 bg-dark-900 border border-dashed border-dark-800 rounded-3xl text-center space-y-3">
            <Award className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-xs text-slate-400">No competition achievements uploaded yet.</p>
            <button
              onClick={() => setIsAchievementModalOpen(true)}
              className="text-xs font-bold text-purple-400 hover:underline"
            >
              + Upload your first medal/certificate
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {achievements.map((ach) => (
              <AchievementCard
                key={ach.id}
                achievement={ach}
                onRefresh={refetchAll}
              />
            ))}
          </div>
        )}
      </div>

      {/* GDPR Data Portability & Privacy Vault */}
      <PrivacySettings />

      {/* Modals */}
      <ProfileEditModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        user={user}
        onSuccess={() => {
          refreshProfile();
          refetchAll();
        }}
      />

      <AchievementModal
        isOpen={isAchievementModalOpen}
        onClose={() => setIsAchievementModalOpen(false)}
        onSuccess={refetchAll}
      />
    </div>
  );
};