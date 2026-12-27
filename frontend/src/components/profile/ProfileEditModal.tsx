
import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Ruler,
  UserRound,
  Weight,
  X,
} from 'lucide-react';
import type { User as UserType } from '../../types';
import { apiClient, getApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType | null;
  onSuccess: () => void | Promise<void>;
}

const today = new Date().toISOString().slice(0, 10);

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  isOpen,
  onClose,
  user,
  onSuccess,
}) => {
  const { refreshProfile } = useAuth();

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('OTHER');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setName(user?.name ?? '');
    setBio(user?.bio ?? '');
    setHeightCm(user?.heightCm?.toString() ?? '');
    setWeightKg(user?.weightKg?.toString() ?? '');
    setDateOfBirth(user?.dateOfBirth?.slice(0, 10) ?? '');
    setGender(user?.gender ?? 'OTHER');
    setError(null);
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const parsedHeight = heightCm ? Number(heightCm) : null;
    const parsedWeight = weightKg ? Number(weightKg) : null;

    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }

    if (parsedHeight !== null && (!Number.isFinite(parsedHeight) || parsedHeight < 50 || parsedHeight > 250)) {
      setError('Height must be between 50 and 250 cm.');
      return;
    }

    if (parsedWeight !== null && (!Number.isFinite(parsedWeight) || parsedWeight < 10 || parsedWeight > 350)) {
      setError('Weight must be between 10 and 350 kg.');
      return;
    }

    if (dateOfBirth && dateOfBirth > today) {
      setError('Date of birth cannot be in the future.');
      return;
    }

    setIsSubmitting(true);

    try {
      await apiClient.patch('/profile', {
        name: cleanName,
        bio: bio.trim() || null,
        heightCm: parsedHeight,
        weightKg: parsedWeight,
        dateOfBirth: dateOfBirth
          ? new Date(`${dateOfBirth}T00:00:00`).toISOString()
          : null,
        gender,
      });

      await refreshProfile();
      await onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not update your profile.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10';

  const labelClass =
    'mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-emerald-400">
              <UserRound className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Athlete identity
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">
              Edit your profile
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Keep your athlete information accurate and up to date.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close profile editor"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className={labelClass}>Full name</label>
            <input
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your full name"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Athlete bio</label>
            <textarea
              rows={4}
              maxLength={1000}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Your sporting background, strengths, achievements and ambitions..."
              className={`${inputClass} resize-y`}
            />
            <p className="mt-1 text-right text-[11px] text-slate-600">
              {bio.length}/1000
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                <span className="inline-flex items-center gap-2">
                  <Ruler className="h-3.5 w-3.5" />
                  Height (cm)
                </span>
              </label>
              <input
                type="number"
                min="50"
                max="250"
                step="0.1"
                value={heightCm}
                onChange={(event) => setHeightCm(event.target.value)}
                placeholder="e.g. 175"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                <span className="inline-flex items-center gap-2">
                  <Weight className="h-3.5 w-3.5" />
                  Weight (kg)
                </span>
              </label>
              <input
                type="number"
                min="10"
                max="350"
                step="0.1"
                value={weightKg}
                onChange={(event) => setWeightKg(event.target.value)}
                placeholder="e.g. 68.5"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Date of birth
                </span>
              </label>
              <input
                type="date"
                max={today}
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Gender</label>
              <select
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className={inputClass}
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other / Prefer not to say</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Saving changes...' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
