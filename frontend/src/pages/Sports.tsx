import React, { useState } from 'react';
import { Activity, Plus, CheckCircle2, Layers3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SportModal } from '../components/sports/SportModal';

export const Sports: React.FC = () => {
  const { sports, activeSport, switchSport } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  const handleSwitch = async (sportId: string) => {
    if (sportId === activeSport?.id) return;

    setSwitchingId(sportId);
    try {
      await switchSport(sportId);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-emerald-400">Athlete settings</p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            My Sports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your sporting disciplines and choose your active training profile.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-dark-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Manage sports
        </button>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <Layers3 className="h-4 w-4" />
            <span className="text-sm">Sport profiles</span>
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{sports.length}</p>
        </div>

        <div className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
          <div className="flex items-center gap-2 text-slate-400">
            <Activity className="h-4 w-4" />
            <span className="text-sm">Currently active</span>
          </div>
          <p className="mt-3 text-xl font-bold text-white">
            {activeSport?.name ?? 'Not selected'}
          </p>
        </div>
      </section>

      {sports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-dark-700 bg-dark-900/60 px-6 py-12 text-center">
          <Activity className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="mt-4 font-semibold text-white">
            No sport profile found
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Add a sport to start organising your training data.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-dark-950"
          >
            Add a sport
          </button>
        </div>
      ) : (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-white">Your disciplines</h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a sport to view its goals, workouts and performance data.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sports.map((sport) => {
              const isActive = sport.id === activeSport?.id;
              const isSwitching = switchingId === sport.id;

              return (
                <article
                  key={sport.id}
                  className={`rounded-2xl border bg-dark-900 p-5 transition ${
                    isActive
                      ? 'border-emerald-500/50'
                      : 'border-dark-800 hover:border-dark-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 text-emerald-400">
                        <Activity className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-white">
                          {sport.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-400">
                          {sport.category}
                        </p>
                      </div>
                    </div>

                    {isActive && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Active
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => void handleSwitch(sport.id)}
                    disabled={isActive || switchingId !== null}
                    className={`mt-5 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'cursor-default border border-dark-700 bg-dark-800 text-slate-500'
                        : 'bg-emerald-500 text-dark-950 hover:bg-emerald-400 disabled:opacity-50'
                    }`}
                  >
                    {isActive
                      ? 'Current training profile'
                      : isSwitching
                        ? 'Switching...'
                        : 'Switch to this sport'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className="rounded-2xl border border-dark-800 bg-dark-900/70 p-4">
        <p className="text-sm font-semibold text-white">
          How sport profiles work
        </p>
        <p className="mt-1 text-sm leading-6 text-slate-400">
          Each sport keeps its own goals, workout templates, training logs and
          performance analysis. Switching your active sport changes the training
          context across the app; it does not delete your other sport data.
        </p>
      </div>

      <SportModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};