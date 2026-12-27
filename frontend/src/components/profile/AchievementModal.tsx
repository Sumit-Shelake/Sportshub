
import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  FileText,
  ImagePlus,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';

interface AchievementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
}

const today = new Date().toISOString().slice(0, 10);
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const AchievementModal: React.FC<AchievementModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { activeSport } = useAuth();

  const [title, setTitle] = useState('');
  const [competitionName, setCompetitionName] = useState('');
  const [level, setLevel] = useState('STATE');
  const [eventDate, setEventDate] = useState(today);
  const [positionOrMedal, setPositionOrMedal] = useState('');
  const [officialRecordValue, setOfficialRecordValue] = useState('');
  const [notes, setNotes] = useState('');
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setCompetitionName('');
    setLevel('STATE');
    setEventDate(today);
    setPositionOrMedal('');
    setOfficialRecordValue('');
    setNotes('');
    setCertificateFile(null);
    setError(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setError(null);

    if (!file) {
      setCertificateFile(null);
      return;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a JPG, PNG, WEBP or PDF file.');
      event.target.value = '';
      setCertificateFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('File size must be 10 MB or less.');
      event.target.value = '';
      setCertificateFile(null);
      return;
    }

    setCertificateFile(file);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!activeSport) {
      setError('Please select a sport before adding an achievement.');
      return;
    }

    if (!title.trim() || !competitionName.trim()) {
      setError('Achievement title and competition name are required.');
      return;
    }

    if (eventDate > today) {
      setError('Event date cannot be in the future.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('sportId', activeSport.id);
      formData.append('title', title.trim());
      formData.append('competitionName', competitionName.trim());
      formData.append('level', level);
      formData.append(
        'eventDate',
        new Date(`${eventDate}T00:00:00`).toISOString(),
      );

      if (positionOrMedal.trim()) {
        formData.append('positionOrMedal', positionOrMedal.trim());
      }
      if (officialRecordValue.trim()) {
        formData.append('officialRecordValue', officialRecordValue.trim());
      }
      if (notes.trim()) formData.append('notes', notes.trim());
      if (certificateFile) {
        formData.append('certificate', certificateFile);
      }

      await apiClient.post('/achievements', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      await onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not save this achievement.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/10';

  const labelClass =
    'mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-purple-300">
              <Award className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Athlete portfolio
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">
              Add achievement
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Record a competition result, medal or sporting recognition.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close achievement form"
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
            <label className={labelClass}>Achievement title *</label>
            <input
              required
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Gold medal — 400m sprint"
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Competition / event *</label>
              <input
                required
                maxLength={120}
                value={competitionName}
                onChange={(event) => setCompetitionName(event.target.value)}
                placeholder="e.g. State Athletics Championship"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Competition level</label>
              <select
                value={level}
                onChange={(event) => setLevel(event.target.value)}
                className={inputClass}
              >
                <option value="CLUB">Club / District</option>
                <option value="COLLEGE">University / College</option>
                <option value="STATE">State</option>
                <option value="NATIONAL">National</option>
                <option value="INTERNATIONAL">International</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Medal / position</label>
              <input
                maxLength={80}
                value={positionOrMedal}
                onChange={(event) => setPositionOrMedal(event.target.value)}
                placeholder="e.g. 1st place / Gold"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Official mark / result</label>
              <input
                maxLength={80}
                value={officialRecordValue}
                onChange={(event) => setOfficialRecordValue(event.target.value)}
                placeholder="e.g. 10.94 seconds / 195 kg"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Event date *</label>
            <input
              required
              type="date"
              max={today}
              value={eventDate}
              onChange={(event) => setEventDate(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Certificate or proof document</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-950/70 px-5 py-7 text-center transition hover:border-purple-400/60 hover:bg-purple-500/5">
              {certificateFile ? (
                <>
                  <FileText className="h-8 w-8 text-emerald-400" />
                  <span className="mt-3 max-w-full break-all text-sm font-semibold text-white">
                    {certificateFile.name}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    {(certificateFile.size / (1024 * 1024)).toFixed(2)} MB ·
                    Click to change file
                  </span>
                </>
              ) : (
                <>
                  <ImagePlus className="h-8 w-8 text-purple-300" />
                  <span className="mt-3 text-sm font-semibold text-slate-200">
                    Choose a certificate file
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    JPG, PNG, WEBP or PDF · Maximum 10 MB
                  </span>
                  <span className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300">
                    <UploadCloud className="h-4 w-4" />
                    Browse files
                  </span>
                </>
              )}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <label className={labelClass}>Additional notes</label>
            <textarea
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add details about the event, category, team or recognition..."
              className={`${inputClass} resize-y`}
            />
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
              disabled={isSubmitting || !activeSport}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-purple-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4" />
              {isSubmitting ? 'Saving achievement...' : 'Save achievement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
