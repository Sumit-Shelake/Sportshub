
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  CalendarDays,
  ChartNoAxesCombined,
  Edit3,
  FileBadge,
  Plus,
  Ruler,
  ShieldCheck,
  Trophy,
  Weight,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { Achievement, DigitalResumeData, VerifiedPb } from '../types';

import { ProfileEditModal } from '../components/profile/ProfileEditModal';
import { AchievementModal } from '../components/profile/AchievementModal';
import { AchievementCard } from '../components/profile/AchievementCard';
import { ResumePdfButton } from '../components/profile/ResumePdfButton';
import { PrivacySettings } from '../components/profile/PrivacySettings';

const StatCard = ({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  detail?: string;
}) => (
  <div className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-4">
    <div className="mb-3 flex items-center justify-between">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      <Icon size={17} className="text-emerald-400" />
    </div>
    <div className="text-xl font-extrabold text-white">{value}</div>
    {detail && <div className="mt-1 text-[11px] text-slate-500">{detail}</div>}
  </div>
);

const SectionHeader = ({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) => (
  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-400">
        <Icon size={19} />
      </div>
      <div>
        <h2 className="text-base font-bold text-white">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
    {action}
  </div>
);

export const Profile: React.FC = () => {
  const { user, activeSport, refreshProfile } = useAuth();

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);

  const {
    data: resumeData = null,
    refetch: refetchResume,
  } = useQuery<DigitalResumeData>({
    queryKey: ['digital-resume', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get('/resume');
      return res.data?.data || res.data || null;
    },
  });

  const {
    data: achievements = [],
    refetch: refetchAchievements,
  } = useQuery<Achievement[]>({
    queryKey: ['achievements', activeSport?.id],
    queryFn: async () => {
      const query = activeSport ? `?sportId=${activeSport.id}` : '';
      const res = await apiClient.get(`/achievements${query}`);
      return res.data?.data?.achievements ?? [];
    },
  });

  const { data: personalBests = [] } = useQuery<VerifiedPb[]>({
    queryKey: ['personal-bests', activeSport?.id],
    queryFn: async () => {
      const query = activeSport ? `?sportId=${activeSport.id}` : '';
      const res = await apiClient.get(`/workout-logs/personal-bests${query}`);
      const rows = res.data?.data?.personalBests ?? [];

      const seen = new Set<string>();

      return rows
        .filter((record: any) => {
          if (seen.has(record.workoutTypeId)) return false;
          seen.add(record.workoutTypeId);
          return true;
        })
        .map((record: any) => ({
          workoutTypeId: record.workoutTypeId,
          workoutName: record.workoutType?.name ?? 'Workout',
          primaryMetricName: record.workoutType?.primaryMetricName ?? '',
          primaryMetricUnit: record.workoutType?.primaryMetricUnit ?? '',
          direction: record.workoutType?.direction,
          bestValue: record.primaryValue,
          performedAt: record.performedAt,
        }));
    },
  });

  const refetchAll = () => {
    void refetchResume();
    void refetchAchievements();
  };

  const height = user?.heightCm;
  const weight = user?.weightKg;
  const bmi =
    height && weight
      ? (weight / Math.pow(height / 100, 2)).toFixed(1)
      : null;

  const initials =
    user?.name
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'A';

  const age = user?.dateOfBirth
    ? Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(user.dateOfBirth).getTime()) /
            (365.2425 * 24 * 60 * 60 * 1000),
        ),
      )
    : null;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#172b32] via-[#111d2a] to-[#101722] p-6 md:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-400/[0.07] blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex min-w-0 items-center gap-4">
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl border border-emerald-300/25 bg-emerald-400/10 text-2xl font-black text-emerald-300">
              {initials}
            </div>

            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Athlete profile
                </span>
                {activeSport?.name && (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                    {activeSport.name}
                  </span>
                )}
              </div>

              <h1 className="truncate text-2xl font-black tracking-tight text-white md:text-3xl">
                {user?.name || 'Athlete'}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {user?.email || 'Athlete account'}
              </p>
              {age !== null && (
                <p className="mt-1 text-xs text-slate-500">{age} years old</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              onClick={() => setIsEditProfileOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <Edit3 size={15} />
              Edit profile
            </button>
            <ResumePdfButton />
          </div>
        </div>

        <div className="relative mt-7 border-t border-white/[0.08] pt-5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.5px] text-slate-500">
            About the athlete
          </p>
          <p className="max-w-3xl text-sm leading-7 text-slate-300">
            {user?.bio || 'Add your athlete bio, sporting journey and performance ambitions to complete your profile.'}
          </p>
        </div>
      </section>

      <section>
        <SectionHeader
          icon={ChartNoAxesCombined}
          title="Athlete measurements"
          description="Your current profile and body metrics"
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={Ruler}
            label="Height"
            value={height ? `${height} cm` : 'Not set'}
          />
          <StatCard
            icon={Weight}
            label="Weight"
            value={weight ? `${weight} kg` : 'Not set'}
          />
          <StatCard
            icon={CalendarDays}
            label="Date of birth"
            value={user?.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString() : 'Not set'}
          />
          <StatCard
            icon={ChartNoAxesCombined}
            label="BMI"
            value={bmi || '—'}
            detail="Screening metric only; not a performance verdict"
          />
        </div>
      </section>

      <section>
        <SectionHeader
          icon={Trophy}
          title="Personal best records"
          description={`Best recorded performances${activeSport?.name ? ` in ${activeSport.name}` : ''}`}
        />

        {personalBests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] px-5 py-10 text-center">
            <Trophy size={27} className="mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No personal bests yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Log your training sessions to build your performance record.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {personalBests.map((pb) => (
              <div
                key={pb.workoutTypeId}
                className="rounded-2xl border border-amber-400/15 bg-gradient-to-br from-[#211e18] to-[#121a25] p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Personal best
                  </span>
                  <Trophy size={17} className="text-amber-400" />
                </div>
                <h3 className="text-sm font-bold text-white">{pb.workoutName}</h3>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-emerald-300">
                    {pb.bestValue}
                  </span>
                  <span className="text-xs text-slate-400">{pb.primaryMetricUnit}</span>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">
                  Recorded {new Date(pb.performedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeader
          icon={Award}
          title="Achievements & certificates"
          description="Your competition results, medals and credentials"
          action={
            <button
              onClick={() => setIsAchievementModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3.5 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/15"
            >
              <Plus size={15} />
              Add achievement
            </button>
          }
        />

        {achievements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] px-5 py-10 text-center">
            <FileBadge size={28} className="mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">Your achievement vault is empty</p>
            <p className="mt-1 text-xs text-slate-500">
              Add a competition result or upload a certificate to your athlete portfolio.
            </p>
            <button
              onClick={() => setIsAchievementModalOpen(true)}
              className="mt-4 text-xs font-bold text-emerald-300 hover:text-emerald-200"
            >
              + Add your first achievement
            </button>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {achievements.map((achievement) => (
              <AchievementCard
                key={achievement.id}
                achievement={achievement}
                onRefresh={refetchAll}
              />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-[#101722] p-5 md:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-700/30 text-slate-300">
            <ShieldCheck size={19} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Privacy & data controls</h2>
            <p className="mt-1 text-xs text-slate-500">
              Manage your athlete data and profile privacy
            </p>
          </div>
        </div>
        <PrivacySettings />
      </section>

      <ProfileEditModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        user={user}
        onSuccess={() => {
          void refreshProfile();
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
