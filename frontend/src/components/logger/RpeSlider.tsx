import React from 'react';
import { Flame } from 'lucide-react';

interface RpeSliderProps {
  value: number;
  onChange: (value: number) => void;
}

const RPE_DESCRIPTIONS: Record<number, { label: string; desc: string; color: string }> = {
  1: { label: 'Very Light', desc: 'Restorative / Recovery walk', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' },
  2: { label: 'Light', desc: 'Easy warmup / Gentle technical drills', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' },
  3: { label: 'Moderate-Light', desc: 'Aerobic recovery pace / Comfortable', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  4: { label: 'Moderate', desc: 'Steady endurance / Could maintain conversation', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  5: { label: 'Moderate-Hard', desc: 'Productive working sets / Sustainable', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  6: { label: 'Hard', desc: 'Heavy strength / High aerobic demand', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  7: { label: 'Very Hard', desc: 'Lactate threshold / Deep focus required', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  8: { label: 'Near Maximal', desc: 'Near failure / High fatigue accumulation', color: 'text-red-400 bg-red-500/10 border-red-500/30' },
  9: { label: 'Extremely Hard', desc: '1 rep in reserve / Maximal speed reps', color: 'text-red-400 bg-red-500/10 border-red-500/30' },
  10: { label: 'Maximal Effort', desc: 'All-out competition / 100% capacity', color: 'text-sports-purple bg-sports-purple/10 border-sports-purple/30' },
};

export const RpeSlider: React.FC<RpeSliderProps> = ({ value, onChange }) => {
  const currentRpe = RPE_DESCRIPTIONS[value] || RPE_DESCRIPTIONS[6];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
          <Flame className="w-3.5 h-3.5 text-amber-400" />
          <span>Foster's RPE Intensity (1–10 Scale)</span>
        </label>
        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${currentRpe.color}`}>
          RPE {value} — {currentRpe.label}
        </span>
      </div>

      {/* 10-Button Rapid Selection Grid */}
      <div className="grid grid-cols-10 gap-1 md:gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const isSelected = value === num;
          let btnColor = 'bg-dark-800 text-slate-400 hover:text-white border-dark-700';

          if (isSelected) {
            if (num <= 3) btnColor = 'bg-blue-500 text-dark-950 font-extrabold border-blue-400 shadow-md shadow-blue-500/30';
            else if (num <= 5) btnColor = 'bg-emerald-500 text-dark-950 font-extrabold border-emerald-400 shadow-md shadow-emerald-500/30';
            else if (num <= 7) btnColor = 'bg-amber-500 text-dark-950 font-extrabold border-amber-400 shadow-md shadow-amber-500/30';
            else if (num <= 9) btnColor = 'bg-red-500 text-white font-extrabold border-red-400 shadow-md shadow-red-500/30';
            else btnColor = 'bg-sports-purple text-white font-extrabold border-purple-400 shadow-md shadow-purple-500/30';
          }

          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              className={`py-2 rounded-xl text-xs md:text-sm font-bold border transition-all active:scale-95 flex items-center justify-center ${btnColor}`}
            >
              {num}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 italic">
        💡 {currentRpe.desc}
      </p>
    </div>
  );
};