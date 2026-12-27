import React from 'react';
import {
  Activity,
  Watch,
  Smartphone,
  HeartPulse,
  Footprints,
  ShieldCheck,
  RefreshCw,
  Info,
} from 'lucide-react';

const integrations = [
  {
    name: 'Apple Health',
    description: 'Health and activity data from supported Apple devices.',
    icon: HeartPulse,
    platform: 'iOS',
  },
  {
    name: 'Google Health Connect',
    description: 'Activity and health records shared by compatible Android apps.',
    icon: Smartphone,
    platform: 'Android',
  },
  {
    name: 'Garmin',
    description: 'Training activities and performance metrics from Garmin devices.',
    icon: Watch,
    platform: 'Wearable',
  },
  {
    name: 'Other fitness devices',
    description: 'Additional wearable and activity platforms may be supported later.',
    icon: Footprints,
    platform: 'Other',
  },
];

export const ConnectedDevices: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
          Training data integrations
        </p>
        <h1 className="mt-2 text-2xl md:text-3xl font-black text-white">
          Connected Devices
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Manage the sources you may use to bring training and activity data into SportsHub.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-bold text-white">Device integration status</h2>
            <p className="mt-1 text-sm text-slate-400">
              No automatic wearable connection is currently active in this version.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <p className="text-xs leading-5 text-slate-300">
              These integrations are shown as planned connection options, not active connections.
              SportsHub will only display imported device data after the relevant integration,
              permissions and backend sync are implemented.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {integrations.map((device) => {
          const Icon = device.icon;

          return (
            <section
              key={device.name}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white">{device.name}</h3>
                    <p className="mt-1 text-[11px] text-slate-500">{device.platform}</p>
                  </div>
                </div>

                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-400">
                  Not connected
                </span>
              </div>

              <p className="mt-4 min-h-10 text-xs leading-5 text-slate-400">
                {device.description}
              </p>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-800 pt-4 text-xs text-slate-500">
                <RefreshCw className="h-3.5 w-3.5" />
                Integration not enabled yet
              </div>
            </section>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="font-bold text-white">Manual workout tracking remains available</h2>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          You can continue recording workouts, duration, effort and custom metrics from the
          Training Log. Do not treat heart rate or calorie estimates alone as proof of recovery
          or training readiness.
        </p>
      </section>
    </div>
  );
};