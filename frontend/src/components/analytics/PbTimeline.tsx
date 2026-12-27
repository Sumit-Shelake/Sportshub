
import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Trophy,
} from 'lucide-react';
import type { PbTimelineEntry } from '../../types';

interface Props {
  timeline: PbTimelineEntry[];
  direction: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
}

export const PbTimeline: React.FC<Props> = ({ timeline, direction }) => {
  const entries = [...timeline].sort(
    (a, b) =>
      new Date(a.performedAt).getTime() -
      new Date(b.performedAt).getTime(),
  );

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-9 text-center">
        <Trophy size={26} className="mx-auto mb-3 text-slate-600" />
        <p className="text-sm font-semibold text-slate-300">No PB milestones yet</p>
        <p className="mt-1 text-xs text-slate-500">
          Your record-breaking performances will appear here.
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Record milestones</h3>
          <p className="mt-1 text-xs text-slate-500">Chronological personal best history</p>
        </div>
        <span className="rounded-lg bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300">
          {entries.length} records
        </span>
      </div>

      <div className="relative space-y-3 pl-6 before:absolute before:bottom-4 before:left-[9px] before:top-3 before:w-px before:bg-white/10">
        {entries.map((entry, index) => {
          const isLatest = index === entries.length - 1;
          const DeltaIcon =
            direction === 'LOWER_IS_BETTER' ? ArrowDownRight : ArrowUpRight;

          return (
            <article key={entry.logId} className="relative">
              <span className={`absolute -left-6 top-4 grid h-5 w-5 place-items-center rounded-full border ${
                isLatest
                  ? 'border-amber-300 bg-amber-400 text-[#17130a]'
                  : 'border-white/10 bg-[#263445] text-slate-400'
              }`}>
                <Trophy size={10} />
              </span>

              <div className={`rounded-xl border p-4 ${
                isLatest
                  ? 'border-amber-400/20 bg-amber-400/[0.05]'
                  : 'border-white/[0.06] bg-black/10'
              }`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-black text-white">
                        {entry.value} {entry.unit}
                      </span>
                      {isLatest && (
                        <span className="rounded-full bg-amber-400/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                          Latest record
                        </span>
                      )}
                    </div>

                    {entry.improvementDelta !== 0 && (
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                        <DeltaIcon size={13} />
                        {Math.abs(entry.improvementDelta)} {entry.unit} improvement
                      </span>
                    )}
                  </div>

                  <div className="text-right text-[10px] text-slate-500">
                    <p className="inline-flex items-center gap-1">
                      <CalendarDays size={12} />
                      {new Date(entry.performedAt).toLocaleDateString()}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1">
                      <Clock3 size={12} />
                      {entry.durationMinutes} min · RPE {entry.rpe}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
