import React from 'react';
import { Droplets } from 'lucide-react';

interface WqiGaugeProps {
  wqi: number;
  grade: string;
  anomalyScore: number;
  zTurb?: number;
  zTds?: number;
  zTemp?: number;
  isDark?: boolean;
}

export const WqiGauge: React.FC<WqiGaugeProps> = ({
  wqi,
  grade,
  anomalyScore,
  zTurb = 0,
  zTds = 0,
  zTemp = 0,
  isDark = false,
}) => {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.max(0, Math.min(100, wqi)) / 100) * circumference;

  const getMetricStyle = (score: number) => {
    if (score >= 90) {
      return {
        stroke: '#10b981',
        text: 'text-emerald-600 dark:text-emerald-400',
        badge:
          'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40',
        potability: 'POTABLE • SAFE FOR CONSUMPTION',
      };
    }
    if (score >= 75) {
      return {
        stroke: '#14b8a6',
        text: 'text-teal-600 dark:text-emerald-300',
        badge:
          'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/40',
        potability: 'POTABLE • NOMINAL MUNICIPAL GRADE',
      };
    }
    if (score >= 50) {
      return {
        stroke: '#f59e0b',
        text: 'text-amber-600 dark:text-amber-400',
        badge:
          'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/40',
        potability: 'CAUTION • PRE-FILTRATION ADVISED',
      };
    }
    return {
      stroke: '#ef4444',
      text: 'text-rose-600 dark:text-rose-400',
      badge:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/50',
      potability: 'NON-POTABLE • HAZARDOUS WATER',
    };
  };

  const style = getMetricStyle(wqi);

  return (
    <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm h-full transition-colors duration-300">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-[#111111] dark:text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-slate-300">
            Water Quality Index
          </h3>
        </div>
        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-slate-400">
          CPCB / BIS Method
        </span>
      </div>

      {/* Dial Gauge */}
      <div className="relative flex items-center justify-center my-4">
        <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 180 180">
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke={isDark ? '#1e293b' : '#ecece8'}
            strokeWidth="12"
            fill="transparent"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke={style.stroke}
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="absolute flex flex-col items-center text-center">
          <span className={`text-4xl font-semibold tracking-tight tabular-nums ${style.text}`}>
            {wqi.toFixed(1)}
          </span>
          <span className="text-[11px] text-neutral-400 dark:text-slate-400 font-medium">
            Score / 100
          </span>
        </div>
      </div>

      {/* Classification & Vector Breakdown */}
      <div className="space-y-3">
        <div className="text-center">
          <div
            className={`inline-block px-3 py-1 rounded-full border text-xs font-semibold tracking-wide ${style.badge}`}
          >
            {grade}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-slate-400 font-medium mt-1.5">
            {style.potability}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-center text-xs tabular-nums">
          <div className="p-1.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
            <span className="text-[9px] text-neutral-400 dark:text-slate-500 block">Z_Turb</span>
            <span
              className={`text-[11px] font-semibold ${
                zTurb > 2.0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#111111] dark:text-slate-200'
              }`}
            >
              +{zTurb.toFixed(2)}σ
            </span>
          </div>
          <div className="p-1.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
            <span className="text-[9px] text-neutral-400 dark:text-slate-500 block">Z_TDS</span>
            <span
              className={`text-[11px] font-semibold ${
                zTds > 2.0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#111111] dark:text-slate-200'
              }`}
            >
              +{zTds.toFixed(2)}σ
            </span>
          </div>
          <div className="p-1.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
            <span className="text-[9px] text-neutral-400 dark:text-slate-500 block">Z_Temp</span>
            <span
              className={`text-[11px] font-semibold ${
                zTemp > 2.0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#111111] dark:text-slate-200'
              }`}
            >
              +{zTemp.toFixed(2)}σ
            </span>
          </div>
          <div className="p-1.5 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
            <span className="text-[9px] text-neutral-400 dark:text-slate-500 block">S_comp</span>
            <span
              className={`text-[11px] font-semibold ${
                anomalyScore > 2.0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[#111111] dark:text-slate-200'
              }`}
            >
              {anomalyScore.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
