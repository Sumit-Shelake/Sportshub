import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Dumbbell, Target, Trophy, Zap, Percent, Clock, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { WorkoutType, WorkoutSheetData, AimProgressReport, WorkoutLog } from '../types';
import { PerformanceChart } from '../components/analytics/PerformanceChart';
import { PbTimeline } from '../components/analytics/PbTimeline';
import { AimTrajectoryCard } from '../components/analytics/AimTrajectoryCard';
import { LogEditModal } from '../components/analytics/LogEditModal';

export const Analytics: React.FC = () => {
  const { activeSport } = useAuth();
  const [selectedWorkoutTypeId, setSelectedWorkoutTypeId] = useState<string>('');
  const [editingLog, setEditingLog] = useState<WorkoutLog | null>(null);

  // 1. Fetch Workout Types
  const { data: workoutTypes = [] } = useQuery<WorkoutType[]>({
    queryKey: ['workout-types', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/workout-types?sportId=${activeSport.id}`);
      const list = res.data.data || res.data || [];
      if (list.length > 0 && !selectedWorkoutTypeId) {
        setSelectedWorkoutTypeId(list[0].id);
      }
      return list;
    },
    enabled: !!activeSport,
  });

  const activeWorkoutTypeId = selectedWorkoutTypeId || workoutTypes[0]?.id;

  // 2. Fetch Dedicated Per-Workout Sheet Analytics
  const { data: sheetData = null, refetch: refetchSheet, isLoading: isSheetLoading } = useQuery<WorkoutSheetData>({
    queryKey: ['workout-sheet', activeWorkoutTypeId],
    queryFn: async () => {
      if (!activeWorkoutTypeId) return null;
      const res = await apiClient.get(`/analytics/workout-sheet/${activeWorkoutTypeId}`);
      return res.data.data || res.data || null;
    },
    enabled: !!activeWorkoutTypeId,
  });

  // 3. Fetch Aim Trajectory Reports
  const { data: aimReports = [] } = useQuery<AimProgressReport[]>({
    queryKey: ['analytics-aim-progress', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/analytics/aim-progress?sportId=${activeSport.id}`);
      return res.data.data || res.data || [];
    },
    enabled: !!activeSport,
  });

  if (!activeSport) {
    return <div className="text-slate-400 text-sm">Please select a sport profile.</div>;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Sports Science & Progression Vault</span>
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-1">
            {activeSport.name} Analytics Hub
          </h1>
        </div>

        {/* Workout Template Selector Dropdown */}
        {workoutTypes.length > 0 && (
          <div className="flex items-center space-x-2">
            <select
              value={activeWorkoutTypeId || ''}
              onChange={(e) => setSelectedWorkoutTypeId(e.target.value)}
              className="bg-dark-800 text-white border border-dark-700 text-sm font-bold rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {workoutTypes.map((wt) => (
                <option key={wt.id} value={wt.id}>
                  ⚡ {wt.name} ({wt.primaryMetricName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {workoutTypes.length === 0 ? (
        <div className="p-8 bg-dark-900 border border-dark-800 rounded-3xl text-center text-slate-400 text-sm">
          No workout templates created for this sport yet. Define exercise templates on Home to view analytics sheets.
        </div>
      ) : isSheetLoading || !sheetData ? (
        <div className="p-12 text-center text-slate-500 animate-pulse">
          Loading sports performance sheet...
        </div>
      ) : (
        <>
          {/* Key Metric KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 bg-dark-900 border border-dark-800 rounded-2xl space-y-1">
              <span className="text-xs text-slate-400 flex items-center space-x-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>Personal Best</span>
              </span>
              <span className="text-xl md:text-2xl font-black text-white block">
                {sheetData.currentBest !== null ? `${sheetData.currentBest} ${sheetData.workoutType.primaryMetricUnit}` : 'N/A'}
              </span>
            </div>

            <div className="p-5 bg-dark-900 border border-dark-800 rounded-2xl space-y-1">
              <span className="text-xs text-slate-400 flex items-center space-x-1">
                <Percent className="w-3.5 h-3.5 text-emerald-400" />
                <span>Improvement %</span>
              </span>
              <span className="text-xl md:text-2xl font-black text-emerald-400 block">
                {sheetData.improvementPercent > 0 ? `+${sheetData.improvementPercent}%` : `${sheetData.improvementPercent}%`}
              </span>
            </div>

            <div className="p-5 bg-dark-900 border border-dark-800 rounded-2xl space-y-1">
              <span className="text-xs text-slate-400 flex items-center space-x-1">
                <Zap className="w-3.5 h-3.5 text-blue-400" />
                <span>Efficiency Index</span>
              </span>
              <span className="text-xl md:text-2xl font-black text-blue-400 block">
                {sheetData.efficiencyIndex}
              </span>
            </div>

            <div className="p-5 bg-dark-900 border border-dark-800 rounded-2xl space-y-1">
              <span className="text-xs text-slate-400 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-purple-400" />
                <span>Total Sessions</span>
              </span>
              <span className="text-xl md:text-2xl font-black text-white block">
                {sheetData.totalSessions} logs
              </span>
            </div>
          </div>

          {/* Interactive Performance Curve */}
          <PerformanceChart
            trend={sheetData.trend}
            metricName={sheetData.workoutType.primaryMetricName}
            unit={sheetData.workoutType.primaryMetricUnit}
            direction={sheetData.workoutType.direction}
          />

          {/* PB Milestone Timeline & Aim Trajectory Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PbTimeline
              timeline={sheetData.pbTimeline}
              direction={sheetData.workoutType.direction}
            />

            <div className="space-y-4">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Target className="w-4 h-4 text-emerald-400" />
                <span>Aim Trajectories & Rate of Improvement</span>
              </h3>

              {aimReports.length === 0 ? (
                <div className="p-6 bg-dark-900 border border-dashed border-dark-800 rounded-3xl text-center text-slate-500 text-xs">
                  No active aims linked. Lock an aim on the Home dashboard to track target trajectory!
                </div>
              ) : (
                <div className="space-y-3">
                  {aimReports.map((report) => (
                    <AimTrajectoryCard key={report.aimId} aimReport={report} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* History Log Sheet with Reactive Edit Button */}
          <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white">
              Session History ({sheetData.logs.length} entries)
            </h3>

            <div className="divide-y divide-dark-800">
              {sheetData.logs.map((log) => (
                <div
                  key={log.id}
                  className="py-3 flex items-center justify-between text-xs text-slate-300 hover:bg-dark-800/40 px-2 rounded-xl transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-white text-sm">
                        {log.primaryValue} {sheetData.workoutType.primaryMetricUnit}
                      </span>
                      {log.isPersonalBest && (
                        <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                          ★ PB
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500">
                      {new Date(log.performedAt).toLocaleDateString()} • {log.durationMinutes}m • RPE {log.rpe} • {log.trainingLoad} AU
                    </span>
                  </div>

                  <button
                    onClick={() => setEditingLog(log)}
                    className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-dark-800 rounded-lg transition-colors flex items-center space-x-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Reactive Edit Modal */}
      <LogEditModal
        isOpen={!!editingLog}
        onClose={() => setEditingLog(null)}
        log={editingLog}
        onSuccess={refetchSheet}
      />
    </div>
  );
};