import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Search, Dumbbell, Pencil, Trash2, ClipboardList,
  ArrowUpRight, ArrowDownRight, Layers3, Activity,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { apiClient, getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Aim, WorkoutType } from '../types';
import { WorkoutTypeModal } from '../components/workouts/WorkoutTypeModal';

export const WorkoutBuilder: React.FC = () => {
  const { activeSport } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<WorkoutType | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const { data: templates = [], isLoading, isError, error, refetch } =
    useQuery<WorkoutType[]>({
      queryKey: ['workout-types', activeSport?.id],
      queryFn: async () => {
        if (!activeSport) return [];
        const response = await apiClient.get(
          `/workout-types?sportId=${activeSport.id}`
        );
        return response.data?.data?.workoutTypes ?? [];
      },
      enabled: !!activeSport,
    });

  const { data: aims = [] } = useQuery<Aim[]>({
    queryKey: ['aims', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const response = await apiClient.get(`/aims?sportId=${activeSport.id}`);
      return response.data?.data?.aims ?? [];
    },
    enabled: !!activeSport,
  });

  const filteredTemplates = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return templates;

    return templates.filter((template) =>
      [
        template.name,
        template.description || '',
        template.primaryMetricName,
        ...(template.customFields || []).map((field) => field.name),
      ].some((value) => value.toLowerCase().includes(term))
    );
  }, [templates, search]);

  const openCreate = () => {
    setSelectedTemplate(null);
    setModalOpen(true);
  };

  const openEdit = (template: WorkoutType) => {
    setSelectedTemplate(template);
    setModalOpen(true);
  };

  const handleDelete = async (template: WorkoutType) => {
    const confirmed = window.confirm(
      `Delete "${template.name}" template? Existing workout history may depend on this template.`
    );

    if (!confirmed) return;

    setDeleteError('');

    try {
      await apiClient.delete(`/workout-types/${template.id}`);
      await queryClient.invalidateQueries({ queryKey: ['workout-types'] });
    } catch (err) {
      setDeleteError(getApiError(err, 'Could not delete this template.'));
    }
  };

  if (!activeSport) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
        <Activity className="mx-auto h-9 w-9 text-emerald-400" />
        <h2 className="mt-3 font-bold text-white">Select a sport first</h2>
        <p className="mt-1 text-sm text-slate-400">
          Choose or create a sport profile to build workout templates.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Training workspace
          </p>
          <h1 className="mt-2 text-2xl font-black text-white md:text-3xl">
            Workout Builder
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Create reusable training templates for {activeSport.name}.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Create template
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Layers3 className="h-4 w-4" />
            <span className="text-xs">Templates</span>
          </div>
          <p className="mt-2 text-2xl font-black text-white">{templates.length}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <ClipboardList className="h-4 w-4" />
            <span className="text-xs">Custom metrics</span>
          </div>
          <p className="mt-2 text-2xl font-black text-white">
            {templates.reduce((total, item) => total + (item.customFields?.length || 0), 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Activity className="h-4 w-4" />
            <span className="text-xs">Linked aims</span>
          </div>
          <p className="mt-2 text-2xl font-black text-white">
            {templates.filter((item) => !!item.linkedAimId).length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-white">Your workout templates</h2>
          <p className="mt-1 text-xs text-slate-500">
            Each template defines the metrics you want to record for a workout.
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search templates or metrics..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-500/50"
          />
        </div>
      </div>

      {deleteError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {deleteError}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
          Loading your workout templates...
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-500/20 bg-slate-900 p-8 text-center">
          <p className="text-sm text-red-300">
            {getApiError(error, 'Could not load workout templates.')}
          </p>
          <button
            onClick={() => refetch()}
            className="mt-4 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white"
          >
            Try again
          </button>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center">
          <Dumbbell className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="mt-4 font-bold text-white">
            {search ? 'No matching templates' : 'Your builder is ready'}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            {search
              ? 'Try another search term.'
              : 'Create your first reusable template. Choose a main metric and add any extra fields you want to track.'}
          </p>
          {!search && (
            <button
              onClick={openCreate}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" />
              Build first template
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredTemplates.map((template) => (
            <article
              key={template.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-slate-700"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-emerald-400">
                    <Dumbbell className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-white">{template.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {template.description || 'No description added'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => openEdit(template)}
                    title="Edit template"
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(template)}
                    title="Delete template"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Primary performance metric
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">{template.primaryMetricName}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Unit: {template.primaryMetricUnit}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    {template.direction === 'LOWER_IS_BETTER' ? (
                      <ArrowDownRight className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 text-emerald-400" />
                    )}
                    {template.direction === 'LOWER_IS_BETTER' ? 'Lower is better' : 'Higher is better'}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-300">Custom fields</p>
                  <span className="text-[10px] text-slate-500">
                    {template.customFields?.length || 0} fields
                  </span>
                </div>

                {template.customFields?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {template.customFields.map((field, index) => (
                      <span
                        key={`${field.name}-${index}`}
                        className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300"
                      >
                        {field.name}
                        {field.unit ? ` (${field.unit})` : ''}
                        <span className="ml-1 text-slate-500">· {field.type}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No additional metrics.</p>
                )}
              </div>

              {template.linkedAim && (
                <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-300">
                  Linked aim: {template.linkedAim.title}
                </div>
              )}

              <div className="mt-5 border-t border-slate-800 pt-4">
                <Link
                  to="/log"
                  className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300"
                >
                  Log a session using this template
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <WorkoutTypeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          refetch();
          queryClient.invalidateQueries({ queryKey: ['workout-types'] });
        }}
        aims={aims}
        initialWorkoutType={selectedTemplate}
      />
    </div>
  );
};