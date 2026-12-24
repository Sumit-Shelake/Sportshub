import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { WorkoutType, WorkoutLog } from '../types';
import { WorkoutLogForm } from '../components/logger/WorkoutLogForm';
import { RecentLogsList } from '../components/logger/RecentLogsList';
import { Link } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';

export const LogWorkout: React.FC = () => {
  const { activeSport } = useAuth();

  // Fetch Workout Types for Active Sport
  const { data: workoutTypes = [], refetch: refetchWorkoutTypes } = useQuery<WorkoutType[]>({
    queryKey: ['workout-types', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/workout-types?sportId=${activeSport.id}`);
      return res.data.data || res.data || [];
    },
    enabled: !!activeSport,
  });

  // Fetch Recent Workout Logs
  const { data: logs = [], refetch: refetchLogs } = useQuery<WorkoutLog[]>({
    queryKey: ['workout-logs', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/workout-logs?sportId=${activeSport.id}`);
      return res.data.data || res.data || [];
    },
    enabled: !!activeSport,
  });

  const handleRefresh = () => {
    refetchLogs();
  };

  if (!activeSport) {
    return <div className="text-slate-400 text-sm">Please select or create a sport profile first.</div>;
  }

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      {workoutTypes.length === 0 ? (
        <div className="p-8 bg-dark-900 border border-dark-800 rounded-3xl text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center mx-auto">
            <Dumbbell className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-white">No Workout Templates Available</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            To start logging training sessions for <strong>{activeSport.name}</strong>, create at least one exercise template on the Dashboard.
          </p>
          <Link
            to="/"
            className="inline-block bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-bold px-5 py-2.5 rounded-xl text-sm transition-all"
          >
            Create Workout Template
          </Link>
        </div>
      ) : (
        <>
          <WorkoutLogForm
            workoutTypes={workoutTypes}
            onLogSuccess={handleRefresh}
          />

          <RecentLogsList
            logs={logs}
            onRefresh={handleRefresh}
          />
        </>
      )}
    </div>
  );
};