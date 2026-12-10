import React from 'react';
import { Cpu, ShieldCheck, Radio, Layers, Send } from 'lucide-react';

interface AboutSectionProps {
  onOpenTelegram: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ onOpenTelegram }) => {
  return (
    <section id="about" className="space-y-8 scroll-mt-20">
      {/* Header */}
      <div className="border-b border-neutral-200/80 dark:border-neutral-800 pb-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-cyan-400">
          About AquaSure
        </span>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111111] dark:text-white mt-1">
          Engineered for Continuous Water Safety
        </h2>
        <p className="text-xs sm:text-sm text-[#7b7b7b] dark:text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
          AquaSure is an edge-to-cloud multi-sensor instrumentation platform built to screen drinking water in real time against Bureau of Indian Standards (BIS IS 10500:2012) benchmarks without recurring commercial analyzer costs.
        </p>
      </div>

      {/* 4 Architecture Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-[#111111] dark:text-cyan-400">
            <Cpu className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
            ESP32-WROOM-32 Edge Node
          </h3>
          <p className="text-xs text-[#7b7b7b] dark:text-slate-400 leading-relaxed">
            Dual-core 240 MHz FreeRTOS firmware sampling ADC1 (D34/D35) and 1-Wire temperature (D4) with 64x multisample noise rejection and EMA filtering.
          </p>
        </div>

        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-[#111111] dark:text-emerald-400">
            <Layers className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
            Dual-Domain Sensor Fusion
          </h3>
          <p className="text-xs text-[#7b7b7b] dark:text-slate-400 leading-relaxed">
            Combines 940nm infrared nephelometry with EC25-compensated AC conductivity to isolate suspended sediment from dissolved chemical/saline intrusion.
          </p>
        </div>

        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-[#111111] dark:text-amber-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
            30s False-Alarm Shield
          </h3>
          <p className="text-xs text-[#7b7b7b] dark:text-slate-400 leading-relaxed">
            Schmitt-trigger hysteresis and a continuous 30-second persistence window eliminate false sirens from surface ripples, droplets, or trapped air bubbles.
          </p>
        </div>

        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-[#111111] dark:text-sky-400">
            <Radio className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
            Bidirectional SCADA & Alerts
          </h3>
          <p className="text-xs text-[#7b7b7b] dark:text-slate-400 leading-relaxed">
            Persists every reading in Neon Serverless PostgreSQL, pushes instant alerts via @aquasure_scada_bot, and lets operators mute sirens remotely.
          </p>
        </div>
      </div>

      {/* Ownership & Support Card */}
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400 dark:text-slate-500">
            Deployment Specifications
          </div>
          <h3 className="text-base font-semibold text-[#111111] dark:text-white">
            Station ID: ESP32_AQUASURE_01 · Compliance: BIS IS 10500:2012
          </h3>
          <p className="text-xs text-[#7b7b7b] dark:text-slate-400">
            Custom 3D-printed 195×145×46mm PETG housing with full-size 830-point bus, top-lid status bezels, and active double-chime buzzer.
          </p>
        </div>

        <button
          onClick={onOpenTelegram}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-medium hover:opacity-90 transition shrink-0 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          Connect @aquasure_scada_bot
        </button>
      </div>
    </section>
  );
};
