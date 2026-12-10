import React from 'react';
import { Eye, Zap, Thermometer } from 'lucide-react';
import { TelemetryData } from '../types';

interface MetricCardsProps {
  telemetry: TelemetryData;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ telemetry }) => {
  const turbPct = Math.min(100, Math.max(0, (telemetry.turbidity_ntu / 30.0) * 100));
  const getTurbStatus = () => {
    if (telemetry.turbidity_ntu <= 1.0)
      return {
        label: 'Desirable Baseline (IS 10500)',
        badge:
          'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40',
      };
    if (telemetry.turbidity_ntu <= 5.0)
      return {
        label: 'Permissible Limit (Potable)',
        badge:
          'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/40',
      };
    if (telemetry.turbidity_ntu <= 25.0)
      return {
        label: 'Moderate Sediment Intrusion',
        badge:
          'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/40',
      };
    return {
      label: 'Severe Sediment Contamination',
      badge:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/50',
    };
  };
  const turbStatus = getTurbStatus();

  const tdsPct = Math.min(100, Math.max(0, (telemetry.tds_ppm / 1200.0) * 100));
  const getTdsStatus = () => {
    if (telemetry.tds_ppm <= 300)
      return {
        label: 'Low Mineral / Pristine',
        badge:
          'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40',
      };
    if (telemetry.tds_ppm <= 500)
      return {
        label: 'Desirable Mineral Content',
        badge:
          'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/40',
      };
    if (telemetry.tds_ppm <= 1000)
      return {
        label: 'Permissible Hard Water',
        badge:
          'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/40',
      };
    return {
      label: 'Chemical / Saline Ingress',
      badge:
        'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/50',
    };
  };
  const tdsStatus = getTdsStatus();

  const tempDiff = Math.abs(telemetry.temp_c - 25.0);
  const tempPct = Math.min(100, Math.max(0, ((telemetry.temp_c - 10) / 40) * 100));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* 1. Turbidity Card */}
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-3 transition-all duration-300 hover:border-neutral-300 dark:hover:border-neutral-700">
        <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-cyan-950/60 border border-sky-200 dark:border-cyan-800/80 text-sky-600 dark:text-cyan-400">
              <Eye className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-slate-300 block">
                Optical Turbidity
              </span>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500">
                SEN0189 • ADC1_CH6 (D34)
              </span>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-slate-400 font-semibold tabular-nums">
            Z: +{(telemetry.z_turb ?? 0).toFixed(2)}σ
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold text-[#111111] dark:text-white tracking-tight tabular-nums">
            {telemetry.turbidity_ntu.toFixed(1)}
          </span>
          <span className="text-sm font-medium text-neutral-500 dark:text-slate-400">NTU</span>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-[#f0f0ec] dark:bg-neutral-900 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                telemetry.turbidity_ntu > 5.0
                  ? 'bg-rose-500'
                  : telemetry.turbidity_ntu > 1.0
                  ? 'bg-amber-400'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${turbPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-neutral-400 dark:text-slate-500 tabular-nums">
            <span>0 NTU</span>
            <span>Desirable: 1.0</span>
            <span>Permissible: 5.0</span>
            <span>30+</span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-2 text-xs">
          <span className="text-[11px] text-neutral-500 dark:text-slate-400 font-medium">
            BIS Verdict
          </span>
          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${turbStatus.badge}`}>
            {turbStatus.label}
          </span>
        </div>
      </div>

      {/* 2. TDS Card */}
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-3 transition-all duration-300 hover:border-neutral-300 dark:hover:border-neutral-700">
        <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/80 text-blue-600 dark:text-blue-400">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-slate-300 block">
                Total Dissolved Solids
              </span>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500">
                AC TDS • ADC1_CH7 (D35)
              </span>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-slate-400 font-semibold tabular-nums">
            Z: +{(telemetry.z_tds ?? 0).toFixed(2)}σ
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold text-[#111111] dark:text-white tracking-tight tabular-nums">
            {telemetry.tds_ppm.toFixed(1)}
          </span>
          <span className="text-sm font-medium text-neutral-500 dark:text-slate-400">
            ppm (mg/L)
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-[#f0f0ec] dark:bg-neutral-900 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                telemetry.tds_ppm > 500
                  ? 'bg-rose-500'
                  : telemetry.tds_ppm > 300
                  ? 'bg-amber-400'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${tdsPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-neutral-400 dark:text-slate-500 tabular-nums">
            <span>0 ppm</span>
            <span>Target: 300</span>
            <span>Limit: 500</span>
            <span>1200+</span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-2 text-xs">
          <span className="text-[11px] text-neutral-500 dark:text-slate-400 font-medium">
            Saline Matrix
          </span>
          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${tdsStatus.badge}`}>
            {tdsStatus.label}
          </span>
        </div>
      </div>

      {/* 3. Fluid Temperature Card */}
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-3 transition-all duration-300 hover:border-neutral-300 dark:hover:border-neutral-700">
        <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400">
              <Thermometer className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-slate-300 block">
                Fluid Temperature
              </span>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500">
                DS18B20 • 1-Wire Digital (D4)
              </span>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-slate-400 font-semibold tabular-nums">
            Z: +{(telemetry.z_temp ?? 0).toFixed(2)}σ
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold text-[#111111] dark:text-white tracking-tight tabular-nums">
            {telemetry.temp_c.toFixed(1)}
          </span>
          <span className="text-sm font-medium text-neutral-500 dark:text-slate-400">°C</span>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-[#f0f0ec] dark:bg-neutral-900 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                tempDiff > 5.0 ? 'bg-amber-400' : 'bg-teal-500'
              }`}
              style={{ width: `${tempPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-neutral-400 dark:text-slate-500 tabular-nums">
            <span>10 °C</span>
            <span>EC25 Ref: 25.0 °C</span>
            <span>50 °C</span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-2 text-xs">
          <span className="text-[11px] text-neutral-500 dark:text-slate-400 font-medium">
            Thermal State
          </span>
          <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/40">
            {tempDiff > 3.0
              ? `Deviation: ±${tempDiff.toFixed(1)} °C`
              : 'Nominal Ambient Quiescent'}
          </span>
        </div>
      </div>
    </div>
  );
};
