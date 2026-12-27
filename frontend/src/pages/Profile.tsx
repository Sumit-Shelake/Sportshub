
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Award,
  CalendarDays,
  Cake,
  CheckCircle2,
  ChevronRight,
  FileBadge,
  Medal,
  PencilLine,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Weight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type {
  Achievement,
  DigitalResumeData,
  VerifiedPb,
} from '../types';
import { ProfileEditModal } from '../components/profile/ProfileEditModal';
import { AchievementModal } from '../components/profile/AchievementModal';
import { AchievementCard } from '../components/profile/AchievementCard';
import { ResumePdfButton } from '../components/profile/ResumePdfButton';
import { PrivacySettings } from '../components/profile/PrivacySettings';

const getAge = (dateOfBirth?: string | null) => {
  if (!dateOfBirth) return null;
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const birthdayPending =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate());

  if (birthdayPending) age -= 1;
  return age >= 0 ? age : null;
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Not added';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not added'
    : date.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
};

const MetricCard = ({
  icon: Icon,
  label,
  value,
  helper,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  helper?: string;
}) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
    <div className="mb-3 flex items-center gap-2 text-slate-400">
      <Icon className="h-4 w-4 text-emerald-400" />
      <span className="text-xs font-medium">{label}</span>
    </div>
    <p className="text-xl font-bold text-white">{value}</p>
    {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
  </div>
);

export const Profile: React.FC = () => {
  const { user, activeSport, refreshProfile } = useAuth();
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAchievementModalOpen, setIsAchievementModalOpen] = useState(false);

  const resumeQuery = useQuery<DigitalResumeData | null>({
    queryKey: ['digital-resume', activeSport?.id],
    queryFn: async () => {
      const response = await apiClient.get('/resume');
      return response.data?.data ?? response.data ?? null;
    },
  });

  const achievementsQuery = useQuery<Achievement[]>({
    queryKey: ['achievements', activeSport?.id],
    queryFn: async () => {
      const query = activeSport ? `?sportId=${activeSport.id}` : '';
      const response = await apiClient.get(`/achievements${query}`);
      return response.data?.data?.achievements ?? [];
    },
  });

  const personalBestsQuery = useQuery<VerifiedPb[]>({
    queryKey: ['personal-bests', activeSport?.id],
    queryFn: async () => {
      const query = activeSport ? `?sportId=${activeSport.id}` : '';
      const response = await apiClient.get(
        `/workout-logs/personal-bests${query}`,
      );
      const rows: any[] = response.data?.data?.personalBests ?? [];
      const seen = new Set<string>();

      return rows.reduce<VerifiedPb[]>((result, row) => {
        if (!row.workoutTypeId || seen.has(row.workoutTypeId)) return result;
        seen.add(row.workoutTypeId);
        result.push({
          workoutTypeId: row.workoutTypeId,
          workoutName: row.workoutType?.name ?? 'Workout',
          primaryMetricName: row.workoutType?.primaryMetricName ?? 'Best',
          primaryMetricUnit: row.workoutType?.primaryMetricUnit ?? '',
          direction: row.workoutType?.direction,
          bestValue: row.primaryValue,
          performedAt: row.performedAt,
        });
        return result;
      }, []);
    },
  });

  const achievements = achievementsQuery.data ?? [];
  const personalBests = personalBestsQuery.data ?? [];
  const resumeData = resumeQuery.data;
  const age = getAge(user?.dateOfBirth);
  const bmi = useMemo(() => {
    if (!user?.heightCm || !user?.weightKg) return null;
    const heightInMetres = user.heightCm / 100;
    return (user.weightKg / (heightInMetres * heightInMetres)).toFixed(1);
  }, [user?.heightCm, user?.weightKg]);

  const refreshPortfolio = async () => {
    await Promise.all([
      resumeQuery.refetch(),
      achievementsQuery.refetch(),
      personalBestsQuery.refetch(),
      refreshProfile(),
    ]);
  };

  const initials = (user?.name ?? 'Athlete')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const profileCompletion = [
    Boolean(user?.name),
    Boolean(user?.bio),
    Boolean(user?.dateOfBirth),
    Boolean(user?.heightCm),
    Boolean(user?.weightKg),
    Boolean(activeSport?.name),
  ].filter(Boolean).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 pb-10">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
            Athlete identity
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Athlete Profile
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Your sporting journey, records and achievements in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ResumePdfButton />
          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-emerald-500/50 hover:bg-slate-700"
          >
            <PencilLine className="h-4 w-4" />
            Edit profile
          </button>
        </div>
      </header>

      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 md:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4 md:gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-emerald-400/30 bg-emerald-500/10 text-2xl font-black text-emerald-300 md:h-24 md:w-24 md:text-3xl">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={`${user.name}'s profile`}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials || 'A'
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-2xl font-bold text-white md:text-3xl">
                  {user?.name || 'Athlete'}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Athlete account
                </span>
              </div>
              <p className="mt-1 truncate text-sm text-slate-400">
                {user?.email || 'Email not available'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {activeSport && (
                  <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200">
                    {activeSport.name}
                  </span>
                )}
                {activeSport?.category && (
                  <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-400">
                    {activeSport.category}
                  </span>
                )}
                {age !== null && (
                  <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-400">
                    {age} years
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="w-full max-w-xs rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Profile essentials
              </span>
              <span className="text-sm font-bold text-emerald-300">
                {Math.round((profileCompletion / 6) * 100)}%
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${(profileCompletion / 6) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Add your basic details to complete your athlete identity.
            </p>
          </div>
        </div>

        <div className="relative mt-7 border-t border-slate-800 pt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            About the athlete
          </p>
          <p className="max-w-3xl whitespace-pre-wrap text-sm leading-7 text-slate-300">
            {user?.bio ||
              'Your athlete story has not been added yet. Share your sporting background, strengths and what you are working towards.'}
          </p>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Athlete at a glance</h2>
            <p className="mt-1 text-xs text-slate-500">
              Personal and physical profile details.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Update details
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            icon={Cake}
            label="Date of birth"
            value={age !== null ? `${age} years` : 'Not set'}
            helper={formatDate(user?.dateOfBirth)}
          />
          <MetricCard
            icon={Ruler}
            label="Height"
            value={user?.heightCm ? `${user.heightCm} cm` : 'Not set'}
          />
          <MetricCard
            icon={Weight}
            label="Weight"
            value={user?.weightKg ? `${user.weightKg} kg` : 'Not set'}
          />
          <MetricCard
            icon={Activity}
            label="BMI estimate"
            value={bmi ? `${bmi} kg/m²` : 'Not available'}
            helper="Informational only"
          />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">
                Personal best records
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Best performances recorded in your training logs.
            </p>
          </div>
          <span className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300">
            {personalBests.length} records
          </span>
        </div>

        {personalBestsQuery.isLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading your records...
          </p>
        ) : personalBestsQuery.isError ? (
          <p className="py-8 text-center text-sm text-rose-400">
            Could not load personal bests. Please try again.
          </p>
        ) : personalBests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-7 text-center">
            <Medal className="mx-auto h-8 w-8 text-slate-600" />
            <p className="mt-3 text-sm font-semibold text-slate-300">
              Your record board is waiting
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Log a workout and mark a personal best to see it here.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {personalBests.map((record) => (
              <article
                key={record.workoutTypeId}
                className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Personal best
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                </div>
                <h3 className="mt-3 font-semibold text-white">
                  {record.workoutName}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {record.primaryMetricName}
                </p>
                <p className="mt-3 text-2xl font-black text-emerald-300">
                  {record.bestValue}{' '}
                  <span className="text-sm font-medium text-slate-400">
                    {record.primaryMetricUnit}
                  </span>
                </p>
                <p className="mt-2 text-[11px] text-slate-500">
                  Recorded {formatDate(record.performedAt)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-purple-400" />
              <h2 className="text-lg font-bold text-white">
                Achievements & certificates
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Your competition history, medals and supporting documents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAchievementModalOpen(true)}
            disabled={!activeSport}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-500/10 px-4 py-2.5 text-sm font-semibold text-purple-300 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add achievement
          </button>
        </div>

        {!activeSport && (
          <p className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
            Add or select a sport before uploading an achievement.
          </p>
        )}

        {achievementsQuery.isLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading achievements...
          </p>
        ) : achievementsQuery.isError ? (
          <p className="py-8 text-center text-sm text-rose-400">
            Could not load achievements. Please try again.
          </p>
        ) : achievements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center">
            <FileBadge className="mx-auto h-9 w-9 text-slate-600" />
            <p className="mt-3 text-sm font-semibold text-slate-300">
              Build your sporting story
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
              Add competition results, medals and certificates. They will be
              stored in your athlete portfolio.
            </p>
            <button
              type="button"
              onClick={() => setIsAchievementModalOpen(true)}
              disabled={!activeSport}
              className="mt-4 text-xs font-bold text-purple-300 hover:text-purple-200 disabled:opacity-40"
            >
              Add your first achievement <ChevronRight className="inline h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="grid gap-3">
            {achievements.map((achievement) => (
              <AchievementCard
                key={achievement.id}
                achievement={achievement}
                onRefresh={refreshPortfolio}
              />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-sky-400" />
            <h3 className="font-semibold text-white">Training consistency</h3>
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {resumeData?.consistency?.activeDaysLast28 ?? 0}
            <span className="ml-1 text-sm font-medium text-slate-500">
              / 28 days
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Active training days in the last 28 days.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <h3 className="font-semibold text-white">Portfolio snapshot</h3>
          </div>
          <div className="mt-3 flex flex-wrap gap-5">
            <div>
              <p className="text-2xl font-bold text-white">
                {achievements.length}
              </p>
              <p className="text-xs text-slate-500">Achievements</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">
                {personalBests.length}
              </p>
              <p className="text-xs text-slate-500">Personal bests</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">
                {resumeData?.aims?.length ?? 0}
              </p>
              <p className="text-xs text-slate-500">Training aims</p>
            </div>
          </div>
        </div>
      </section>

      <PrivacySettings />

      <ProfileEditModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        user={user}
        onSuccess={refreshPortfolio}
      />

      <AchievementModal
        isOpen={isAchievementModalOpen}
        onClose={() => setIsAchievementModalOpen(false)}
        onSuccess={refreshPortfolio}
      />
    </div>
  );
};
