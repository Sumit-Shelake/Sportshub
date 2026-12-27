
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowUpRight,
  Award,
  CalendarDays,
  ChevronRight,
  CirclePlus,
  Clock3,
  Dumbbell,
  Flame,
  Gauge,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type {
  Aim,
  WorkoutType,
  DailyReadiness,
  ACWRAnalytics,
  ConsistencyData,
} from '../types';

import { AimModal } from '../components/aims/AimModal';
import { AimCard } from '../components/aims/AimCard';
import { WorkoutTypeModal } from '../components/workouts/WorkoutTypeModal';
import { ReadinessCard } from '../components/analytics/ReadinessCard';
import { AcwrGauge } from '../components/analytics/AcwrGauge';
import { ConsistencyHeatmap } from '../components/analytics/ConsistencyHeatmap';

const panel =
  'rounded-2xl border border-slate-800/90 bg-[#111a28] shadow-[0_12px_35px_rgba(0,0,0,0.12)]';

const sectionTitle =
  'text-lg font-bold tracking-tight text-slate-100';

const muted =
  'text-sm leading-relaxed text-slate-400';

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-400">
            {eyebrow}
          </p>
        )}
        <h2 className={sectionTitle}>{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  accent = 'blue',
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  detail: string;
  accent?: 'blue' | 'green' | 'orange' | 'purple';
}) {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/15',
    green: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15',
    orange: 'bg-orange-500/10 text-orange-400 border-orange-500/15',
    purple: 'bg-violet-500/10 text-violet-400 border-violet-500/15',
  };

  return (
    <div className={`${panel} min-w-0 p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-slate-400">{label}</p>
        <div className={`rounded-xl border p-2.5 ${colors[accent]}`}>
          <Icon size={18} aria-hidden="true" />
        </div>
      </div>
      <p className="mt-5 text-3xl font-extrabold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-1.5 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className={`${panel} animate-pulse p-5`} aria-label="Loading">
      <div className="h-3 w-28 rounded bg-slate-700" />
      <div className="mt-5 h-8 w-20 rounded bg-slate-700" />
      <div className="mt-3 h-3 w-36 rounded bg-slate-800" />
    </div>
  );
}

export const Home: React.FC = () => {
  const { user, activeSport } = useAuth();

  const [isAimModalOpen, setIsAimModalOpen] = useState(false);
  const [selectedAim, setSelectedAim] = useState<Aim | null>(null);

  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [selectedWorkoutType, setSelectedWorkoutType] =
    useState<WorkoutType | null>(null);

  const {
    data: readiness = null,
    isLoading: isReadinessLoading,
  } = useQuery<DailyReadiness | null>({
    queryKey: ['daily-readiness', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get(
        `/analytics/daily-readiness?sportId=${activeSport!.id}`,
      );
      return res.data?.data ?? null;
    },
    enabled: !!activeSport,
  });

  const {
    data: loadData = null,
    isLoading: isLoadLoading,
  } = useQuery<ACWRAnalytics | null>({
    queryKey: ['analytics-load', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get(
        `/analytics/load?sportId=${activeSport!.id}`,
      );
      return res.data?.data ?? null;
    },
    enabled: !!activeSport,
  });

  const {
    data: consistencyData = null,
    isLoading: isConsistencyLoading,
  } = useQuery<ConsistencyData | null>({
    queryKey: ['analytics-consistency', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get(
        `/analytics/consistency?sportId=${activeSport!.id}`,
      );
      return res.data?.data ?? null;
    },
    enabled: !!activeSport,
  });

  const {
    data: aims = [],
    refetch: refetchAims,
    isLoading: isAimsLoading,
  } = useQuery<Aim[]>({
    queryKey: ['aims', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get(
        `/aims?sportId=${activeSport!.id}`,
      );
      return res.data?.data?.aims ?? [];
    },
    enabled: !!activeSport,
  });

  const {
    data: workoutTypes = [],
    refetch: refetchWorkoutTypes,
    isLoading: isWorkoutsLoading,
  } = useQuery<WorkoutType[]>({
    queryKey: ['workout-types', activeSport?.id],
    queryFn: async () => {
      const res = await apiClient.get(
        `/workout-types?sportId=${activeSport!.id}`,
      );
      return res.data?.data?.workoutTypes ?? [];
    },
    enabled: !!activeSport,
  });

  const activeAims = aims.filter((aim) => aim.status === 'ACTIVE');
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Athlete';

  const openNewAim = () => {
    setSelectedAim(null);
    setIsAimModalOpen(true);
  };

  const openNewWorkout = () => {
    setSelectedWorkoutType(null);
    setIsWorkoutModalOpen(true);
  };

  if (!activeSport) {
    return (
      <div className={`${panel} mx-auto max-w-2xl p-8 text-center sm:p-12`}>
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-400">
          <Activity size={30} />
        </div>
        <h2 className="text-xl font-bold text-white">
          Set up your sporting workspace
        </h2>
        <p className={`${muted} mx-auto mt-2 max-w-md`}>
          Add a sport to start creating training templates, setting
          performance targets and tracking your progress.
        </p>
        <Link
          to="/profile"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
        >
          Set up athlete profile
          <ArrowUpRight size={17} />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-9 pb-8">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#172d49] via-[#122238] to-[#111a28] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Athlete workspace
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Welcome back, {firstName}.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">
              Your journey is built one session at a time. Review your
              training, stay focused on your goals and keep moving forward.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/log"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300"
              >
                <CirclePlus size={17} />
                Log a session
              </Link>
              <Link
                to="/analytics"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500/40 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
              >
                View performance
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>

          <div className="relative min-w-[150px] rounded-2xl border border-white/10 bg-black/10 p-5 sm:min-w-[175px]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200/70">
              Active sport
            </p>
            <div className="mt-3 flex items-center gap-2 text-white">
              <Activity size={21} className="text-blue-300" />
              <span className="text-lg font-bold">{activeSport.name}</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Your current training focus
            </p>
          </div>
        </div>
      </section>

      {/* Quick stats */}
      <section aria-label="Training summary">
        <SectionHeading
          eyebrow="Your progress"
          title="Training at a glance"
          description="A snapshot of your current training consistency and targets."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {isConsistencyLoading ? (
            <>
              <LoadingPanel />
              <LoadingPanel />
            </>
          ) : (
            <>
              <MetricCard
                icon={Flame}
                label="Current streak"
                value={`${consistencyData?.currentStreak ?? 0} days`}
                detail="Consecutive training days"
                accent="orange"
              />
              <MetricCard
                icon={CalendarDays}
                label="Active days"
                value={`${consistencyData?.activeDays7d ?? 0} / 7`}
                detail="Training days this week"
                accent="green"
              />
            </>
          )}

          {isAimsLoading ? (
            <LoadingPanel />
          ) : (
            <MetricCard
              icon={Target}
              label="Active goals"
              value={activeAims.length}
              detail="Performance targets in progress"
              accent="purple"
            />
          )}

          {isWorkoutsLoading ? (
            <LoadingPanel />
          ) : (
            <MetricCard
              icon={Dumbbell}
              label="Workout templates"
              value={workoutTypes.length}
              detail="Reusable training templates"
              accent="blue"
            />
          )}
        </div>
      </section>

      {/* Readiness */}
      <section>
        <SectionHeading
          eyebrow="Daily training intelligence"
          title="Today's readiness"
          description="Review your available training guidance before your next session."
        />
        <ReadinessCard
          readiness={readiness}
          isLoading={isReadinessLoading}
        />
      </section>

      {/* Load and consistency */}
      <section>
        <SectionHeading
          eyebrow="Training insights"
          title="Load & consistency"
          description="Understand your training patterns and recent workload."
          action={
            <Link
              to="/analytics"
              className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-blue-400 hover:bg-blue-500/10"
            >
              Full analytics <ChevronRight size={15} />
            </Link>
          }
        />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="min-w-0">
            <AcwrGauge
              data={loadData}
              isLoading={isLoadLoading}
            />
          </div>
          <div className="min-w-0">
            <ConsistencyHeatmap
              data={consistencyData}
              isLoading={isConsistencyLoading}
            />
          </div>
        </div>
      </section>

      {/* Goals */}
      <section>
        <SectionHeading
          eyebrow="Where you're heading"
          title="Performance goals"
          description="Your targets, milestones and personal ambitions."
          action={
            <button
              type="button"
              onClick={openNewAim}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-500/25 bg-blue-500/10 px-3 py-2 text-xs font-bold text-blue-300 transition hover:bg-blue-500/20"
            >
              <CirclePlus size={16} />
              Add goal
            </button>
          }
        />

        {isAimsLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <LoadingPanel />
            <LoadingPanel />
          </div>
        ) : activeAims.length === 0 ? (
          <div className={`${panel} border-dashed p-8 text-center`}>
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-violet-500/10 text-violet-400">
              <Target size={23} />
            </div>
            <h3 className="font-bold text-slate-100">
              Your next milestone starts here
            </h3>
            <p className={`${muted} mx-auto mt-2 max-w-md`}>
              Create a measurable target with a baseline, target value and
              deadline to track your improvement.
            </p>
            <button
              type="button"
              onClick={openNewAim}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500"
            >
              <CirclePlus size={17} />
              Create your first goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {activeAims.map((aim) => (
              <AimCard
                key={aim.id}
                aim={aim}
                onEdit={(item) => {
                  setSelectedAim(item);
                  setIsAimModalOpen(true);
                }}
                onRefresh={refetchAims}
              />
            ))}
          </div>
        )}
      </section>

      {/* Workout templates */}
      <section>
        <SectionHeading
          eyebrow="Your training system"
          title="Workout templates"
          description="Build reusable training structures for your sport."
          action={
            <button
              type="button"
              onClick={openNewWorkout}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-500/25 bg-blue-500/10 px-3 py-2 text-xs font-bold text-blue-300 transition hover:bg-blue-500/20"
            >
              <CirclePlus size={16} />
              New template
            </button>
          }
        />

        {isWorkoutsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <LoadingPanel />
            <LoadingPanel />
          </div>
        ) : workoutTypes.length === 0 ? (
          <div className={`${panel} border-dashed p-8 text-center`}>
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-blue-500/10 text-blue-400">
              <Dumbbell size={23} />
            </div>
            <h3 className="font-bold text-slate-100">
              Create your training system
            </h3>
            <p className={`${muted} mx-auto mt-2 max-w-md`}>
              Create your first workout template with your own performance
              metrics and custom fields.
            </p>
            <button
              type="button"
              onClick={openNewWorkout}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500"
            >
              <CirclePlus size={17} />
              Build a template
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {workoutTypes.map((workout) => (
              <button
                key={workout.id}
                type="button"
                onClick={() => {
                  setSelectedWorkoutType(workout);
                  setIsWorkoutModalOpen(true);
                }}
                className={`${panel} group min-w-0 p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 hover:bg-[#152236] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl border border-blue-500/15 bg-blue-500/10 text-blue-400">
                    <Gauge size={21} />
                  </div>
                  <ArrowUpRight
                    size={17}
                    className="text-slate-500 transition group-hover:text-blue-400"
                  />
                </div>

                <h3 className="mt-5 truncate text-base font-bold text-slate-100">
                  {workout.name}
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {workout.primaryMetricName} · {workout.primaryMetricUnit}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                    {workout.direction === 'HIGHER_IS_BETTER'
                      ? 'Higher is better'
                      : 'Lower is better'}
                  </span>
                  {workout.customFields?.length ? (
                    <span className="rounded-lg border border-blue-500/15 bg-blue-500/5 px-2.5 py-1 text-[10px] font-semibold text-blue-300">
                      {workout.customFields.length} custom fields
                    </span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Quick links */}
      <section>
        <SectionHeading
          eyebrow="Keep moving"
          title="Your next actions"
          description="Quick access to the tools you use most."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/log"
            className={`${panel} flex min-h-24 items-center gap-4 p-4 transition hover:border-blue-500/40`}
          >
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-500/10 text-blue-400">
              <Clock3 size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-100">Log workout</p>
              <p className="mt-1 text-xs text-slate-500">Record a completed session</p>
            </div>
            <ChevronRight size={17} className="text-slate-500" />
          </Link>

          <Link
            to="/analytics"
            className={`${panel} flex min-h-24 items-center gap-4 p-4 transition hover:border-blue-500/40`}
          >
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <TrendingUp size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-100">Performance</p>
              <p className="mt-1 text-xs text-slate-500">Review progress and trends</p>
            </div>
            <ChevronRight size={17} className="text-slate-500" />
          </Link>

          <Link
            to="/profile"
            className={`${panel} flex min-h-24 items-center gap-4 p-4 transition hover:border-blue-500/40`}
          >
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-500/10 text-orange-400">
              <Award size={21} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-100">Athlete profile</p>
              <p className="mt-1 text-xs text-slate-500">Manage your sporting identity</p>
            </div>
            <ChevronRight size={17} className="text-slate-500" />
          </Link>
        </div>
      </section>

      <AimModal
        isOpen={isAimModalOpen}
        onClose={() => setIsAimModalOpen(false)}
        onSuccess={refetchAims}
        initialAim={selectedAim}
      />

      <WorkoutTypeModal
        isOpen={isWorkoutModalOpen}
        onClose={() => setIsWorkoutModalOpen(false)}
        onSuccess={refetchWorkoutTypes}
        aims={aims}
        initialWorkoutType={selectedWorkoutType}
      />
    </div>
  );
};