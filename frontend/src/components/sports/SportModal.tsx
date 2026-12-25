import React, { useState } from 'react';
import { X, Plus, Dumbbell, Trash2, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';

interface SportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SportModal: React.FC<SportModalProps> = ({ isOpen, onClose }) => {
  const { sports, activeSport, switchSport, refreshProfile } = useAuth();
  const [isAdding, setIsAdding] = useState(false);
  const [newSportName, setNewSportName] = useState('');
  const [newSportCategory, setNewSportCategory] = useState('Athletics');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sportError, setSportError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreateSport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSportName.trim()) return;

    setSportError(null);
    setIsSubmitting(true);
    try {
      await apiClient.post('/sports', {
        name: newSportName.trim(),
        category: newSportCategory,
      });
      await refreshProfile();
      setNewSportName('');
      setIsAdding(false);
    } catch (err) {
      console.error('Failed to create sport', err);
      setSportError(getApiError(err, 'Sport save nahi ho paya.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSport = async (sportId: string) => {
    if (sports.length <= 1) {
      alert('You must keep at least one active sport profile.');
      return;
    }
    if (!confirm('Are you sure you want to delete this sport and all associated records?')) return;

    try {
      await apiClient.delete(`/sports/${sportId}`);
      await refreshProfile();
    } catch (err) {
      console.error('Failed to delete sport', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-dark-900 border border-dark-800 w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-dark-800 mb-4">
          <div className="flex items-center space-x-2 text-white font-bold text-lg">
            <Dumbbell className="w-5 h-5 text-emerald-400" />
            <span>Manage Sports</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-dark-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sports List */}
        <div className="space-y-2 mb-6 max-h-60 overflow-y-auto pr-1">
          {sports.map((sport) => {
            const isActive = sport.id === activeSport?.id;
            return (
              <div
                key={sport.id}
                className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                  isActive
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                    : 'bg-dark-800/50 border-dark-700/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div
                  className="flex-1 cursor-pointer flex items-center space-x-2"
                  onClick={() => {
                    switchSport(sport.id);
                    onClose();
                  }}
                >
                  <span className="font-semibold text-sm">{sport.name}</span>
                  <span className="text-xs text-slate-500">({sport.category})</span>
                  {isActive && <Check className="w-4 h-4 text-emerald-400" />}
                </div>

                {sports.length > 1 && (
                  <button
                    onClick={() => handleDeleteSport(sport.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Sport Toggle / Form */}
        {!isAdding ? (
          <button
            onClick={() => setIsAdding(true)}
            className="w-full bg-dark-800 hover:bg-dark-700 border border-dark-700 text-emerald-400 font-semibold py-2.5 rounded-xl flex items-center justify-center space-x-2 text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Another Sport</span>
          </button>
        ) : (
          <form onSubmit={handleCreateSport} className="space-y-3 pt-2 border-t border-dark-800">
            {sportError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{sportError}</p>
            )}
            <input
              type="text"
              required
              value={newSportName}
              onChange={(e) => setNewSportName(e.target.value)}
              placeholder="Sport Name (e.g. Olympic Weightlifting)"
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />

            <select
              value={newSportCategory}
              onChange={(e) => setNewSportCategory(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-3.5 py-2 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="Athletics">Athletics / Running</option>
              <option value="Strength">Strength / Powerlifting</option>
              <option value="Team Sports">Team Sports</option>
              <option value="Racquet Sports">Racquet Sports</option>
              <option value="Combat Sports">Combat Sports</option>
              <option value="Water Sports">Water Sports</option>
              <option value="Other">Other Category</option>
            </select>

            <div className="flex space-x-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-bold py-2 rounded-xl text-sm transition-colors"
              >
                {isSubmitting ? 'Saving...' : 'Save Sport'}
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 bg-dark-800 hover:bg-dark-700 text-slate-400 py-2 rounded-xl text-sm"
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