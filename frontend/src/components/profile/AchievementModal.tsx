import React, { useState } from 'react';
import { X, Award, Upload, AlertCircle, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';

interface AchievementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AchievementModal: React.FC<AchievementModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { activeSport } = useAuth();
  const [title, setTitle] = useState('');
  const [competitionName, setCompetitionName] = useState('');
  const [level, setLevel] = useState('STATE');
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [positionOrMedal, setPositionOrMedal] = useState('');
  const [officialRecordValue, setOfficialRecordValue] = useState('');
  const [notes, setNotes] = useState('');
  const [certificateFile, setCertificateFile] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSport) return;

    setError(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('sportId', activeSport.id);
      formData.append('title', title);
      formData.append('competitionName', competitionName);
      formData.append('level', level);
      formData.append('eventDate', new Date(eventDate).toISOString());
      if (positionOrMedal) formData.append('positionOrMedal', positionOrMedal);
      if (officialRecordValue) formData.append('officialRecordValue', officialRecordValue);
      if (notes) formData.append('notes', notes);
      if (certificateFile) formData.append('certificate', certificateFile);

      await apiClient.post('/achievements', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to upload achievement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-dark-900 border border-dark-800 w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-dark-800 mb-6">
          <div className="flex items-center space-x-2 text-white font-bold text-lg">
            <Award className="w-5 h-5 text-amber-400" />
            <span>Add Career Achievement / Certificate</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-dark-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center space-x-2 text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Achievement Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Gold Medal - 100m Dash"
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Competition Name
              </label>
              <input
                type="text"
                required
                value={competitionName}
                onChange={(e) => setCompetitionName(e.target.value)}
                placeholder="e.g. State Athletics Meet 2024"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Competition Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="CLUB">Club / District</option>
                <option value="COLLEGE">University / College</option>
                <option value="STATE">State Level</option>
                <option value="NATIONAL">National Level</option>
                <option value="INTERNATIONAL">International / Global</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Medal / Position
              </label>
              <input
                type="text"
                value={positionOrMedal}
                onChange={(e) => setPositionOrMedal(e.target.value)}
                placeholder="e.g. 1st Place / Gold Medal"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Official Mark / Time
              </label>
              <input
                type="text"
                value={officialRecordValue}
                onChange={(e) => setOfficialRecordValue(e.target.value)}
                placeholder="e.g. 10.94s or 195kg"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Event Date
            </label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Certificate Image Upload (Cloudinary) */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Certificate Photo (PNG / JPG / PDF)</span>
            </label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-500/10 file:text-emerald-400 hover:file:bg-emerald-500/20 cursor-pointer"
            />
          </div>

          <div className="pt-3 flex space-x-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-bold py-3 rounded-xl text-sm transition-all"
            >
              {isSubmitting ? 'Uploading to Vault...' : 'Save Achievement'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 bg-dark-800 hover:bg-dark-700 text-slate-400 py-3 rounded-xl text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};