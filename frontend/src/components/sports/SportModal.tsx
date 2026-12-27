
import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CirclePlus,
  Dumbbell,
  LoaderCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';

interface SportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const categories = [
  { value: 'Athletics', label: 'Athletics / Running' },
  { value: 'Strength', label: 'Strength / Powerlifting' },
  { value: 'Team Sports', label: 'Team Sports' },
  { value: 'Racquet Sports', label: 'Racquet Sports' },
  { value: 'Combat Sports', label: 'Combat Sports' },
  { value: 'Water Sports', label: 'Water Sports' },
  { value: 'Other', label: 'Other category' },
];

export const SportModal: React.FC<SportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { sports, activeSport, switchSport, refreshProfile } = useAuth();

  const [isAdding, setIsAdding] = useState(false);
  const [newSportName, setNewSportName] = useState('');
  const [newSportCategory, setNewSportCategory] = useState('Athletics');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingSportId, setDeletingSportId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsAdding(false);
      setError(null);
      setNewSportName('');
      setNewSportCategory('Athletics');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateSport = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = newSportName.trim();

    if (!cleanName) {
      setError('Enter a sport name first.');
      return;
    }

    if (
      sports.some(
        (sport) => sport.name.trim().toLowerCase() === cleanName.toLowerCase(),
      )
    ) {
      setError('This sport profile already exists.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await apiClient.post('/sports', {
        name: cleanName,
        category: newSportCategory,
      });

      await refreshProfile();
      setNewSportName('');
      setNewSportCategory('Athletics');
      setIsAdding(false);
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not create this sport profile.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSport = async (sportId: string, sportName: string) => {
    if (sports.length <= 1) {
      setError('You must keep at least one sport profile.');
      return;
    }

    const confirmed = window.confirm(
      `Delete "${sportName}" and its associated training records? This action may permanently remove related data.`,
    );

    if (!confirmed) return;

    setError(null);
    setDeletingSportId(sportId);

    try {
      await apiClient.delete(`/sports/${sportId}`);
      await refreshProfile();
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not delete this sport profile.'));
    } finally {
      setDeletingSportId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-start justify-between border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-emerald-400">
              <Dumbbell className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Athlete setup
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">
              Manage sport profiles
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Keep separate training records and targets for each sport.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sports manager"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300"
          >
            {error}
          </div>
        )}

        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Your sports
          </p>
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
            {sports.length} profiles
          </span>
        </div>

        <div className="mb-6 space-y-2">
          {sports.map((sport) => {
            const isActive = sport.id === activeSport?.id;
            const isDeleting = deletingSportId === sport.id;

            return (
              <div
                key={sport.id}
                className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                  isActive
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    switchSport(sport.id);
                    onClose();
                  }}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Activity className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {sport.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {sport.category}
                    </span>
                  </span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300">
                      <Check className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </button>

                {sports.length > 1 && (
                  <button
                    type="button"
                    disabled={isDeleting || deletingSportId !== null}
                    onClick={() => handleDeleteSport(sport.id, sport.name)}
                    aria-label={`Delete ${sport.name}`}
                    title="Delete sport profile"
                    className="rounded-xl p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                  >
                    {isDeleting ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
            );
          })}

          {sports.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center">
              <Activity className="mx-auto h-8 w-8 text-slate-600" />
              <p className="mt-2 text-sm font-semibold text-slate-300">
                No sport profiles yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add your first sport to get started.
              </p>
            </div>
          )}
        </div>

        {!isAdding ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setIsAdding(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/10"
          >
            <CirclePlus className="h-4 w-4" />
            Add another sport
          </button>
        ) : (
          <form
            onSubmit={handleCreateSport}
            className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">
                New sport profile
              </h3>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-400">
                Sport name
              </label>
              <input
                required
                maxLength={80}
                value={newSportName}
                onChange={(event) => setNewSportName(event.target.value)}
                placeholder="e.g. Olympic Weightlifting"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-400">
                Sport category
              </label>
              <select
                value={newSportCategory}
                onChange={(event) => setNewSportCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
              >
                {isSubmitting && (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? 'Saving...' : 'Save sport'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setError(null);
                }}
                disabled={isSubmitting}
                className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
