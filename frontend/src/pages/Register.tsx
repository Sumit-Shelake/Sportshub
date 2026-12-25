import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Mail, Lock, User, Dumbbell, ArrowRight, AlertCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    sportName: 'Track & Field - Sprinting',
    sportCategory: 'Athletics',
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await apiClient.post('/auth/register', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        initialSportName: formData.sportName,
        initialSportCategory: formData.sportCategory,
      });
      console.log('Register API Response:', res.data);

      const payload = res.data.data || res.data;
      const token = payload.token;
      const user = payload.user;
      const sport = payload.sport;

      if (!token || !user) {
        throw new Error('Server did not return authentication token or user details.');
      }

      login(token, user, sport ? [sport] : user?.sports || []);
      navigate('/', { replace: true });
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Registration failed. Please check your details.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 items-center justify-center text-emerald-400 mb-2">
            <Flame className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-wider text-white">
            SPORTS<span className="text-emerald-400">HUB</span>
          </h1>
          <p className="text-sm text-slate-400">
            Create your private athletic vault & performance engine.
          </p>
        </div>

        <div className="bg-dark-900 border border-dark-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
          <h2 className="text-xl font-bold text-white mb-6">Athlete Profile Setup</h2>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center space-x-3 text-red-400 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Athlete Full Name
              </label>
              <div className="relative">
                <User className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Sumit Shelake"
                  className="w-full bg-dark-800 border border-dark-700 rounded-xl pl-11 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="athlete@sportshub.com"
                  className="w-full bg-dark-800 border border-dark-700 rounded-xl pl-11 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="w-full bg-dark-800 border border-dark-700 rounded-xl pl-11 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-dark-800">
              <label className="block text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                <Dumbbell className="w-4 h-4" />
                <span>Primary Sport</span>
              </label>
              <input
                type="text"
                required
                value={formData.sportName}
                onChange={(e) => setFormData({ ...formData, sportName: e.target.value })}
                placeholder="e.g. 100m Sprint, Powerlifting, Football"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-2 transition-all"
              />

              <select
                value={formData.sportCategory}
                onChange={(e) => setFormData({ ...formData, sportCategory: e.target.value })}
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Athletics">Athletics / Running</option>
                <option value="Strength">Strength / Powerlifting / Crossfit</option>
                <option value="Team Sports">Football / Basketball / Cricket</option>
                <option value="Racquet Sports">Badminton / Tennis / Squash</option>
                <option value="Combat Sports">Boxing / MMA / Wrestling</option>
                <option value="Water Sports">Swimming / Rowing</option>
                <option value="Other">Other Category</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-bold py-3.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all duration-200 shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
            >
              <span>{isLoading ? 'Creating Vault...' : 'Launch Athlete Hub'}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="text-emerald-400 hover:underline font-semibold">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};