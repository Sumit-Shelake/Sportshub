import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Target,
  Plus,
  Search,
  Calendar,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock3,
  Flag,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { Aim } from '../types';
import { AimModal } from '../components/aims/AimModal';
import { AimCard } from '../components/aims/AimCard';

type AimFilter = 'ALL' | 'ACTIVE' | 'ACHIEVED' | 'PAUSED';

export const Goals: React.FC = () => {
  const { activeSport } = useAuth();
  const [filter, setFilter] = useState<AimFilter>('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAim, setSelectedAim] = useState<Aim | null>(null);

  const {
    data: aims = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<Aim[]>({
    queryKey: ['aims', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const response = await apiClient.get(
        `/aims?sportId=${activeSport.id}`,
      );
      const payload = response.data?.data ?? response.data;
      return Array.isArray(payload)
        ? payload
        : payload?.aims ?? [];
    },
    enabled: !!activeSport,
  });

  const filteredAims = useMemo(() => {
    return aims.filter((aim) => {
      const matchesFilter =
        filter === 'ALL' || aim.status === filter;

      const searchText =
        `${aim.title} ${aim.metricName}`.toLowerCase();

      return matchesFilter && searchText.includes(search.toLowerCase());
    });
  }, [aims, filter, search]);

  const activeCount = aims.filter((aim) => aim.status === 'ACTIVE').length;
  const achievedCount = aims.filter((aim) => aim.status === 'ACHIEVED').length;
  const pausedCount = aims.filter((aim) => aim.status === 'PAUSED').length;

  const openCreateModal = () => {
    setSelectedAim(null);
    setModalOpen(true);
  };

  const openEditModal = (aim: Aim) => {
    setSelectedAim(aim);
    setModalOpen(true);
  };

  if (!activeSport) {
    return (
      <div className="rounded-2xl border border-dark-800 bg-dark-900 p-8 text-center">
        <Target className="mx-auto mb-3 h-10 w-10 text-slate-500" />
        <h2 className="text-lg font-bold text-white">Select a sport first</h2>
        <p className="mt-2 text-sm text-slate-400">
          Goals are organised separately for each sport profile.
        </p>
        <Link
          to="/sports"
          className="mt-5 inline-flex rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-dark-950"
        >
          Manage sports
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-emerald-400">{activeSport.name}</p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Goals & Targets
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Set measurable targets and track your progress.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-dark-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Create new goal
        </button>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Active goals</span>
            <Target className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{activeCount}</p>
        </div>

        <div className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Achieved</span>
            <CheckCircle2 className="h-5 w-5 text-blue-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{achievedCount}</p>
        </div>

        <div className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Paused</span>
            <Clock3 className="h-5 w-5 text-amber-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{pausedCount}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-dark-800 bg-dark-900 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search goals or metrics..."
              className="w-full rounded-xl border border-dark-700 bg-dark-800 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value as AimFilter)}
            className="rounded-xl border border-dark-700 bg-dark-800 px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
          >
            <option value="ALL">All goals</option>
            <option value="ACTIVE">Active</option>
            <option value="ACHIEVED">Achieved</option>
            <option value="PAUSED">Paused</option>
          </select>
        </div>
      </section>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-slate-400">
          Loading your goals...
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <p className="text-sm text-red-400">
            Could not load goals. Please try again.
          </p>
          <button
            onClick={() => void refetch()}
            className="mt-3 text-sm font-semibold text-white underline"
          >
            Retry
          </button>
        </div>
      ) : filteredAims.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-dark-700 bg-dark-900/60 px-6 py-12 text-center">
          <Flag className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="mt-4 font-semibold text-white">
            {aims.length === 0 ? 'No goals created yet' : 'No matching goals'}
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            {aims.length === 0
              ? 'Create your first measurable performance target.'
              : 'Try another search term or filter.'}
          </p>
          {aims.length === 0 && (
            <button
              onClick={openCreateModal}
              className="mt-5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-dark-950"
            >
              Create your first goal
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredAims.map((aim) => (
            <AimCard
              key={aim.id}
              aim={aim}
              onEdit={openEditModal}
              onRefresh={refetch}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <TrendingUp className="h-3.5 w-3.5" />
          Higher is better
        </span>
        <span className="inline-flex items-center gap-1">
          <TrendingDown className="h-3.5 w-3.5" />
          Lower is better
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          Deadline-based targets
        </span>
      </div>

      <AimModal
        key={selectedAim?.id ?? 'new-goal'}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          void refetch();
        }}
        initialAim={selectedAim}
      />
    </div>
  );
};