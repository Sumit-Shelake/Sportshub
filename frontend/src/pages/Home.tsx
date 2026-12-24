import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Target, Dumbbell, Plus, Flame, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { Aim, WorkoutType, DailyReadiness, ACWRAnalytics, ConsistencyData } from '../types';
import { AimModal } from '../components/aims/AimModal';
import { AimCard } from '../components/aims/AimCard';
import { WorkoutTypeModal } from '../components/workouts/WorkoutTypeModal';
import { ReadinessCard } from '../components/analytics/ReadinessCard';
import { AcwrGauge } from '../components/analytics/AcwrGauge';
import { ConsistencyHeatmap } from '../components/analytics/ConsistencyHeatmap';
import { Link } from 'react-router-dom';

export const Home: React.FC = () => {
  const { user, activeSport } = useAuth();
  const [isAimModalOpen, setIsAimModalOpen] = useState(false);
  const [selectedAim, setSelectedAim] = useState<Aim | null>(null);

  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [selectedWorkoutType, setSelectedWorkoutType] = useState<WorkoutType | null>(null);

  // Fetch Daily Dynamic Readiness
  const { data: readiness = null, isLoading: isReadinessLoading } = useQuery<DailyReadiness>({
    queryKey: ['daily-readiness', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return null;
      const res = await apiClient.get(`/analytics/daily-readiness?sportId=${activeSport.id}`);
      return res.data.data || res.data || null;
    },
    enabled: !!activeSport,
  });

  // Fetch ACWR Load Analytics
  const { data: loadData = null, isLoading: isLoadLoading } = useQuery<ACWRAnalytics>({
    queryKey: ['analytics-load', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return null;
      const res = await apiClient.get(`/analytics/load?sportId=${activeSport.id}`);
      return res.data.data || res.data || null;
    },
    enabled: !!activeSport,
  });

  // Fetch 28-Day Consistency Analytics
  const { data: consistencyData = null, isLoading: isConsistencyLoading } = useQuery<ConsistencyData>({
    queryKey: ['analytics-consistency', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return null;
      const res = await apiClient.get(`/analytics/consistency?sportId=${activeSport.id}`);
      return res.data.data || res.data || null;
    },
    enabled: !!activeSport,
  });

  // Fetch Active Aims
  const { data: aims = [], refetch: refetchAims } = useQuery<Aim[]>({
    queryKey: ['aims', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/aims?sportId=${activeSport.id}`);
      return res.data.data || res.data || [];
    },
    enabled: !!activeSport,
  });

  // Fetch Workout Types
  const { data: workoutTypes = [], refetch: refetchWorkoutTypes } = useQuery<WorkoutType[]>({
    queryKey: ['workout-types', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/workout-types?sportId=${activeSport.id}`);
      return res.data.data || res.data || [];
    },
    enabled: !!activeSport,
  });

  return (
    <div className="space-y-8">
      {/* 1. Daily Dynamic Readiness Hero Card */}
      <ReadinessCard
        readiness={readiness}
        isLoading={isReadinessLoading}
      />

      {/* 2. ACWR Gauge & Consistency Heatmap Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AcwrGauge
          data={loadData}
          isLoading={isLoadLoading}
        />
        <ConsistencyHeatmap
          data={consistencyData}
          isLoading={isConsistencyLoading}
        />
      </div>

      {/* 3. Performance Aims Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Target Aims & Objectives</h2>
              <p className="text-xs text-slate-400">Active performance milestones and deadlines</p>
            </div>
          </div>

          <button
            onClick={() => {
              setSelectedAim(null);
              setIsAimModalOpen(true);
            }}
            className="bg-dark-800 hover:bg-dark-700 text-emerald-400 border border-dark-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Lock New Aim</span>
          </button>
        </div>

        {aims.length === 0 ? (
          <div className="p-8 bg-dark-900/50 border border-dashed border-dark-800 rounded-3xl text-center space-y-3">
            <Target className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">No performance aims locked for {activeSport?.name} yet.</p>
            <button
              onClick={() => {
                setSelectedAim(null);
                setIsAimModalOpen(true);
              }}
              className="text-xs font-bold text-emerald-400 hover:underline"
            >
              + Lock your first target metric
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aims.map((aim) => (
              <AimCard
                key={aim.id}
                aim={aim}
                onEdit={(a) => {
                  setSelectedAim(a);
                  setIsAimModalOpen(true);
                }}
                onRefresh={refetchAims}
              />
            ))}
          </div>
        )}
      </div>

      {/* 4. Custom Workout Templates Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Workout Types & Exercises</h2>
              <p className="text-xs text-slate-400">Custom metric templates with dynamic fields</p>
            </div>
          </div>

          <button
            onClick={() => {
              setSelectedWorkoutType(null);
              setIsWorkoutModalOpen(true);
            }}
            className="bg-dark-800 hover:bg-dark-700 text-blue-400 border border-dark-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Exercise Template</span>
          </button>
        </div>

        {workoutTypes.length === 0 ? (
          <div className="p-8 bg-dark-900/50 border border-dashed border-dark-800 rounded-3xl text-center space-y-3">
            <Dumbbell className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">No custom workout templates defined for this sport.</p>
            <button
              onClick={() => {
                setSelectedWorkoutType(null);
                setIsWorkoutModalOpen(true);
              }}
              className="text-xs font-bold text-blue-400 hover:underline"
            >
              + Build custom exercise template
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {workoutTypes.map((wt) => (
              <div
                key={wt.id}
                onClick={() => {
                  setSelectedWorkoutType(wt);
                  setIsWorkoutModalOpen(true);
                }}
                className="p-5 bg-dark-900 border border-dark-800 rounded-2xl hover:border-dark-700 cursor-pointer transition-all space-y-3 group"
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded-md">
                    {wt.primaryMetricName} ({wt.primaryMetricUnit})
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors">
                  {wt.name}
                </h3>
                {wt.customFields && wt.customFields.length > 0 && (
                  <p className="text-xs text-slate-400">
                    +{wt.customFields.length} custom sub-metrics ({wt.customFields.map((f) => f.name).join(', ')})
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <AimModal
        isOpen={isAimModalOpen}
        onClose={() => setIsAimModalOpen(false)}
        onSuccess={refetchAims}
        initialAim={selectedAim}
      />

      <WorkoutTypeModal
        isOpen={isWorkoutModalOpen}
        onClose={() => setIsWorkoutModalOpen(false)}
        onSuccess={refetchWorkoutTypes}
        aims={aims}
        initialWorkoutType={selectedWorkoutType}
      />
    </div>
  );
};