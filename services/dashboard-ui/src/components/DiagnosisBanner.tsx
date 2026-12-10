import React from 'react';
import { Microscope, AlertTriangle, ShieldCheck, Flame, Wrench, VolumeX, Volume2 } from 'lucide-react';
import { SystemState } from '../types';

interface DiagnosisBannerProps {
  signature: string;
  state: SystemState;
  isMuted?: boolean;
  onAcknowledgeAlarm?: () => void;
}

export const DiagnosisBanner: React.FC<DiagnosisBannerProps> = ({
  signature,
  state,
  isMuted,
  onAcknowledgeAlarm,
}) => {
  const isAlarm = state === 'HIGH ANOMALY' || (state as string) === 'ALARM';

  const getBannerDetails = () => {
    switch (state) {
      case 'NORMAL':
        return {
          border: 'border-emerald-200/90 dark:border-emerald-500/30',
          bg: 'bg-emerald-50/75 dark:bg-emerald-950/20',
          iconWrap: 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/70',
          icon: ShieldCheck,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
          complianceStatus: 'BIS IS 10500:2012 COMPLIANT • POTABLE',
          complianceBadge:
            'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-500/30',
          recommendation:
            'Baseline water quality conforms to Indian Standard IS 10500 specifications. Suitable for direct municipal delivery and human consumption.',
        };
      case 'WARNING':
        return {
          border: 'border-amber-200 dark:border-amber-500/40',
          bg: 'bg-amber-50/80 dark:bg-amber-950/20',
          iconWrap: 'bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800/70',
          icon: AlertTriangle,
          iconColor: 'text-amber-600 dark:text-amber-400',
          complianceStatus: 'PERMISSIBLE LIMIT EXCEEDED • FILTRATION ADVISED',
          complianceBadge:
            'bg-amber-100/80 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border-amber-300/70 dark:border-amber-500/40',
          recommendation:
            'Turbidity or dissolved solids exceed Desirable Limits but remain within maximum Permissible limits. Secondary filtration recommended prior to consumption.',
        };
      case 'HIGH ANOMALY':
      case 'ALARM' as any:
        return {
          border: 'border-rose-300 dark:border-rose-500/50',
          bg: 'bg-rose-50/85 dark:bg-rose-950/25',
          iconWrap: 'bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800/70',
          icon: Flame,
          iconColor: 'text-rose-600 dark:text-rose-400',
          complianceStatus: 'NON-POTABLE • CRITICAL ANOMALY (IS 10500)',
          complianceBadge:
            'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-500/50',
          recommendation:
            'Severe anomaly detected exceeding permissible safety thresholds. Immediate diversion or shutdown of supply line required. Do not consume untreated water.',
        };
      case 'HARDWARE FAULT':
        return {
          border: 'border-purple-200 dark:border-purple-500/40',
          bg: 'bg-purple-50/80 dark:bg-purple-950/20',
          iconWrap: 'bg-white dark:bg-slate-900 border-purple-200 dark:border-purple-800/70',
          icon: Wrench,
          iconColor: 'text-purple-600 dark:text-purple-400',
          complianceStatus: 'INSTRUMENTATION FAULT • INSPECT PROBE',
          complianceBadge:
            'bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-500/40',
          recommendation:
            'ADC signal out-of-range or 1-Wire bus timeout. Inspect physical wiring, 4.7kΩ pull-up resistor, and probe electrode condition.',
        };
      default:
        return {
          border: 'border-emerald-200/90 dark:border-emerald-500/30',
          bg: 'bg-emerald-50/75 dark:bg-emerald-950/20',
          iconWrap: 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/70',
          icon: ShieldCheck,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
          complianceStatus: 'BIS IS 10500:2012 COMPLIANT • POTABLE',
          complianceBadge:
            'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-500/30',
          recommendation: 'Baseline water quality conforms to Indian Standard IS 10500 specifications.',
        };
    }
  };

  const details = getBannerDetails();
  const Icon = details.icon;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${details.bg} ${details.border} transition-all duration-300 shadow-sm`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 flex-1">
          <div className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${details.iconWrap}`}>
            <Icon className={`h-5 w-5 ${details.iconColor}`} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 flex items-center gap-1">
                <Microscope className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                Root-Cause Signature
              </span>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full border font-semibold ${details.complianceBadge}`}
              >
                {details.complianceStatus}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[#111111] dark:text-white tracking-tight">
              {signature}
            </h2>
            <p className="text-xs text-[#5f5f5f] dark:text-slate-300 leading-relaxed max-w-3xl">
              {details.recommendation}
            </p>
          </div>
        </div>

        {isAlarm && onAcknowledgeAlarm && (
          <div className="shrink-0 flex items-center md:self-center">
            {isMuted ? (
              <button
                onClick={onAcknowledgeAlarm}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-emerald-950/80 hover:bg-emerald-50 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer shadow-sm"
                title="Siren is silenced. Click to turn siren back ON"
              >
                <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Buzzer Muted (Turn ON)</span>
              </button>
            ) : (
              <button
                onClick={onAcknowledgeAlarm}
                className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer shadow-md border border-rose-400/40 animate-pulse"
                title="Alarm is sounding. Click to acknowledge and silence buzzer"
              >
                <VolumeX className="h-4 w-4" />
                <span>Acknowledge & Mute Siren</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
