import React, { useState } from 'react';
import { Shield, Download, Trash2, FileSpreadsheet, FileJson, AlertTriangle, Loader2, Lock } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const PrivacySettings: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // 1. Export JSON Full Database Dump
  const handleExportJson = async () => {
    setIsExportingJson(true);
    try {
      const response = await apiClient.get('/privacy/export/json', {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `SportsHub_Data_Vault_${user?.name?.replace(/\s+/g, '_') || 'Athlete'}.json`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export JSON:', err);
      alert('Failed to export JSON data. Please try again.');
    } finally {
      setIsExportingJson(false);
    }
  };

  // 2. Export CSV Workout Logs
  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    try {
      const response = await apiClient.get('/privacy/export/csv', {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `SportsHub_Workout_Logs_${user?.name?.replace(/\s+/g, '_') || 'Athlete'}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV:', err);
      alert('Failed to export CSV data. Please try again.');
    } finally {
      setIsExportingCsv(false);
    }
  };

  // 3. Permanent Account Wipe
  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmEmail.trim().toLowerCase() !== user?.email.trim().toLowerCase()) {
      setDeleteError('Email address does not match your account email.');
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      await apiClient.delete('/privacy/account');
      logout();
      navigate('/register', { replace: true });
    } catch (err: any) {
      console.error('Failed to delete account:', err);
      setDeleteError(
        err.response?.data?.message || err.response?.data?.error || 'Failed to wipe account.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* GDPR Data Privacy & Export Card */}
      <div className="p-6 md:p-8 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-6">
        <div className="flex items-center space-x-2">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Data Privacy & Portability (GDPR)</h2>
            <p className="text-xs text-slate-400">
              You own 100% of your training metrics. Default private with zero third-party tracking.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* JSON Export */}
          <div className="p-5 bg-dark-850 border border-dark-800 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-sm font-bold text-white flex items-center space-x-1.5">
                <FileJson className="w-4 h-4 text-emerald-400" />
                <span>Complete JSON Dump</span>
              </span>
              <p className="text-xs text-slate-400">
                Full database backup (Sports, Aims, Logs, PBs, Achievements)
              </p>
            </div>

            <button
              onClick={handleExportJson}
              disabled={isExportingJson}
              className="p-2.5 bg-dark-800 hover:bg-dark-700 text-emerald-400 rounded-xl border border-dark-700 transition-colors flex items-center space-x-1 text-xs font-semibold disabled:opacity-50"
            >
              {isExportingJson ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>JSON</span>
                </>
              )}
            </button>
          </div>

          {/* CSV Export */}
          <div className="p-5 bg-dark-850 border border-dark-800 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-sm font-bold text-white flex items-center space-x-1.5">
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                <span>Workout Logs CSV</span>
              </span>
              <p className="text-xs text-slate-400">
                Spreadsheet format for Excel, Google Sheets & Python ML analysis
              </p>
            </div>

            <button
              onClick={handleExportCsv}
              disabled={isExportingCsv}
              className="p-2.5 bg-dark-800 hover:bg-dark-700 text-blue-400 rounded-xl border border-dark-700 transition-colors flex items-center space-x-1 text-xs font-semibold disabled:opacity-50"
            >
              {isExportingCsv ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>CSV</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Danger Zone: Permanent Account Wipe */}
      <div className="p-6 md:p-8 bg-red-500/5 border border-red-500/20 rounded-3xl shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-red-400 font-bold text-base">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>Danger Zone: Permanent Account Wipe</span>
            </div>
            <p className="text-xs text-slate-400 max-w-xl">
              Permanently delete your athlete account, all sports profiles, training logs, Personal Bests, and Cloudinary media certificates. This action cannot be undone.
            </p>
          </div>

          <button
            onClick={() => setIsConfirmModalOpen(true)}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-bold px-4 py-2.5 rounded-2xl text-xs transition-colors flex items-center space-x-1.5 self-start md:self-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Account & Wipe Vault</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-red-500/30 w-full max-w-md rounded-3xl p-6 md:p-8 shadow-2xl space-y-5 relative">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-white">Permanent Cascade Wipe</h3>
              <p className="text-xs text-slate-400">
                To confirm permanent deletion, please type your email address (<strong>{user?.email}</strong>) below.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
                {deleteError}
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              <input
                type="email"
                required
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder="athlete@sportshub.com"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />

              <div className="flex space-x-2">
                <button
                  type="submit"
                  disabled={isDeleting || !confirmEmail}
                  className="flex-1 bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-red-500/20"
                >
                  {isDeleting ? 'Wiping All Records...' : 'I Understand, Permanently Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsConfirmModalOpen(false);
                    setConfirmEmail('');
                    setDeleteError(null);
                  }}
                  className="px-4 bg-dark-800 hover:bg-dark-700 text-slate-400 py-2.5 rounded-xl text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};