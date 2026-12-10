import React, { useEffect, useRef } from 'react';
import { SystemState } from '../types';

interface WaterHeroProps {
  isDark: boolean;
  isConnected: boolean;
  state: SystemState;
  wqi: number;
  onExploreDashboard: () => void;
  onOpenReports: () => void;
}

// Six inline SVG system & standard emblems
const ECOSYSTEM_MARKS = [
  {
    name: 'AquaPure Lab',
    path: 'M3 15c0-7 5-12 14-12-1 9-6 14-13 13l-1 2-2-1z',
  },
  {
    name: 'BIS IS 10500',
    path: 'M10 1l8 4.5v9L10 19l-8-4.5v-9zM10 6l-4 2.3v4.4L10 15l4-2.3V8.3z',
  },
  {
    name: 'HydroFlow',
    path: 'M1 5q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0zm0 7q4.5-3 9 0t9 0v3q-4.5 3-9 0t-9 0z',
  },
  {
    name: 'OptiSense NTU',
    path: 'M10 1a9 9 0 110 18 9 9 0 010-18zm0 3a6 6 0 100 12 6 6 0 000-12zm0 3a3 3 0 110 6 3 3 0 010-6z',
  },
  {
    name: 'EcoWatershed',
    path: 'M1 17L7 6l3 5 3-7 6 13z',
  },
  {
    name: 'Neon SCADA',
    path: 'M10 1l9 4-9 4-9-4zm-9 8l9 4 9-4v3l-9 4-9-4zm0 5l9 4 9-4v2l-9 4-9-4z',
  },
];

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  speed: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobblePhase: number;
  alpha: number;
}

export const WaterHero: React.FC<WaterHeroProps> = ({
  isDark,
  isConnected,
  state,
  wqi,
  onExploreDashboard,
  onOpenReports,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDarkRef = useRef(isDark);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let DPR = 1;
    let rafId = 0;
    const t0 = performance.now();

    const ripples: Ripple[] = [];
    const bubbles: Bubble[] = [];

    const spawnBubble = (randomY = false) => ({
      x: Math.random() * (W || 1200),
      y: randomY ? (H || 640) * (0.66 + Math.random() * 0.34) : (H || 640) + 10,
      r: 1.5 + Math.random() * 3.2,
      vy: 14 + Math.random() * 20,
      wobblePhase: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.24,
    });

    const spawnRipple = () => {
      if (!W || !H) return;
      ripples.push({
        x: W * (0.12 + Math.random() * 0.76),
        y: H * (0.68 + Math.random() * 0.2),
        r: 4,
        maxR: 55 + Math.random() * 75,
        alpha: 0.28,
        speed: 26 + Math.random() * 18,
      });
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      W = Math.max(320, rect.width);
      H = Math.max(520, rect.height);
      DPR = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);

      bubbles.length = 0;
      const bubbleCount = Math.min(28, Math.max(12, Math.round(W / 55)));
      for (let i = 0; i < bubbleCount; i++) {
        bubbles.push(spawnBubble(true));
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    let lastRippleSpawn = 0;

    const drawWaveLayer = (
      t: number,
      baseYRatio: number,
      amp: number,
      wavelength: number,
      speed: number,
      phaseOffset: number,
      fillStyle: CanvasGradient | string,
      strokeColor: string
    ) => {
      const baseY = H * baseYRatio;
      ctx.beginPath();
      ctx.moveTo(0, H);

      const step = Math.max(8, Math.round(W / 90));
      for (let x = 0; x <= W + step; x += step) {
        const y =
          baseY +
          Math.sin((x / wavelength) * Math.PI * 2 + t * speed + phaseOffset) * amp +
          Math.cos((x / (wavelength * 0.58)) * Math.PI * 2 - t * speed * 0.7) * (amp * 0.35);
        ctx.lineTo(x, y);
      }

      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();

      // Subtle crisp crest highlight
      ctx.beginPath();
      for (let x = 0; x <= W + step; x += step) {
        const y =
          baseY +
          Math.sin((x / wavelength) * Math.PI * 2 + t * speed + phaseOffset) * amp +
          Math.cos((x / (wavelength * 0.58)) * Math.PI * 2 - t * speed * 0.7) * (amp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = (now - t0) / 1000;

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const dark = isDarkRef.current;

      // Water surface strictly occupies lower ~36% so hero copy stays 100% crisp and clear
      const gradBack = ctx.createLinearGradient(0, H * 0.62, 0, H);
      if (dark) {
        gradBack.addColorStop(0, 'rgba(6, 182, 212, 0.14)');
        gradBack.addColorStop(1, 'rgba(14, 116, 144, 0.26)');
      } else {
        gradBack.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
        gradBack.addColorStop(1, 'rgba(14, 165, 233, 0.22)');
      }

      const gradMid = ctx.createLinearGradient(0, H * 0.68, 0, H);
      if (dark) {
        gradMid.addColorStop(0, 'rgba(14, 165, 233, 0.18)');
        gradMid.addColorStop(1, 'rgba(3, 105, 161, 0.32)');
      } else {
        gradMid.addColorStop(0, 'rgba(14, 165, 233, 0.16)');
        gradMid.addColorStop(1, 'rgba(2, 132, 199, 0.26)');
      }

      const gradFront = ctx.createLinearGradient(0, H * 0.74, 0, H);
      if (dark) {
        gradFront.addColorStop(0, 'rgba(20, 184, 166, 0.18)');
        gradFront.addColorStop(1, 'rgba(15, 23, 42, 0.45)');
      } else {
        gradFront.addColorStop(0, 'rgba(6, 182, 212, 0.16)');
        gradFront.addColorStop(1, 'rgba(224, 242, 254, 0.55)');
      }

      drawWaveLayer(
        t,
        0.67,
        14,
        Math.max(420, W * 0.62),
        0.55,
        0.0,
        gradBack,
        dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(14, 165, 233, 0.24)'
      );
      drawWaveLayer(
        t,
        0.73,
        11,
        Math.max(340, W * 0.48),
        -0.75,
        1.7,
        gradMid,
        dark ? 'rgba(34, 211, 238, 0.28)' : 'rgba(2, 132, 199, 0.26)'
      );
      drawWaveLayer(
        t,
        0.79,
        9,
        Math.max(280, W * 0.36),
        0.95,
        3.1,
        gradFront,
        dark ? 'rgba(45, 212, 191, 0.30)' : 'rgba(14, 116, 144, 0.24)'
      );

      // Periodic smooth surface ripples
      if (t - lastRippleSpawn > 1.8) {
        lastRippleSpawn = t;
        spawnRipple();
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += rp.speed * dt;
        const progress = rp.r / rp.maxR;
        if (progress >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const a = rp.alpha * (1 - progress);
        ctx.beginPath();
        // Foreshortened horizontal ellipse to look like water surface ripples
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
        ctx.strokeStyle = dark
          ? `rgba(103, 232, 249, ${a.toFixed(3)})`
          : `rgba(2, 132, 199, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Gentle rising micro-bubbles inside the water band
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.vy * dt;
        const x = b.x + Math.sin(t * 2.0 + b.wobblePhase) * 6;
        if (b.y < H * 0.68) {
          bubbles[i] = spawnBubble(false);
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? `rgba(165, 243, 252, ${b.alpha})`
          : `rgba(255, 255, 255, ${Math.min(0.65, b.alpha * 1.8)})`;
        ctx.fill();
        ctx.strokeStyle = dark
          ? `rgba(34, 211, 238, ${b.alpha * 0.9})`
          : `rgba(14, 165, 233, ${b.alpha * 1.1})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative w-full min-h-[560px] h-[calc(100vh-64px)] max-h-[820px] flex flex-col justify-between overflow-hidden bg-[#f7f7f5] dark:bg-[#090b0f] transition-colors duration-300 border-b border-neutral-200/80 dark:border-neutral-800/80"
    >
      {/* Live Organic Flowing Water & Ripple Canvas */}
      <canvas
        id="water-canvas"
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      {/* Top Live Status Pill */}
      <div className="relative z-[3] flex justify-center pt-6 sm:pt-8 px-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border border-neutral-200/90 dark:border-neutral-800 text-[11px] font-medium text-[#3a3a3a] dark:text-neutral-300 shadow-sm">
          <span
            className={`w-2 h-2 rounded-full ${
              !isConnected
                ? 'bg-neutral-400 animate-pulse'
                : state === 'NORMAL'
                ? 'bg-emerald-500'
                : state === 'WARNING'
                ? 'bg-amber-500 animate-pulse'
                : 'bg-rose-500 animate-ping'
            }`}
          />
          <span>
            {isConnected
              ? `AquaSure Node Live • WQI ${wqi.toFixed(1)} (${state})`
              : 'AquaSure Cloud SCADA • BIS IS 10500:2012'}
          </span>
        </div>
      </div>

      {/* Perfectly Centered Editorial Copy Block — Guaranteed Zero Overlap */}
      <div className="relative z-[3] w-full max-w-2xl mx-auto px-5 text-center my-auto pb-12 sm:pb-16">
        <h1
          className="font-medium tracking-[-0.035em] leading-[1.06] text-[#111111] dark:text-[#f3f3ef]"
          style={{ fontSize: 'clamp(36px, 4.4vw, 66px)' }}
        >
          <span className="block text-[#9a9a9a] dark:text-neutral-500">
            Protecting
          </span>
          Every Drop.
        </h1>

        <p
          className="mx-auto mt-4 max-w-[400px] text-[#7b7b7b] dark:text-neutral-400 leading-[1.48] font-normal"
          style={{ fontSize: 'clamp(13.5px, 1.05vw, 16px)' }}
        >
          Real-time optical turbidity, EC25 dissolved solids, and automated BIS
          IS 10500:2012 anomaly screening built for pure water confidence.
        </p>

        {/* Primary Black Pill CTA with Soft Rainbow Underglow */}
        <div className="mt-7 sm:mt-9 flex items-center justify-center gap-3 flex-wrap">
          <div className="aquasure-cta-wrap">
            <button
              onClick={onExploreDashboard}
              className="aquasure-cta-btn bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-[13.5px] font-medium px-6 py-[11px] rounded-full cursor-pointer shadow-sm"
            >
              Launch Live SCADA
            </button>
          </div>
          <button
            onClick={onOpenReports}
            className="text-[13px] font-medium px-5 py-[10.5px] rounded-full bg-white/95 dark:bg-neutral-900/95 hover:bg-white dark:hover:bg-neutral-800 text-[#111111] dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 transition shadow-sm cursor-pointer"
          >
            View Past Reports
          </button>
        </div>
      </div>

      {/* Bottom Partner / Standards Strip */}
      <div
        className="
          relative z-[3] pb-6 sm:pb-8 w-full
          flex flex-wrap items-center justify-center
          gap-x-[clamp(20px,4vw,54px)] gap-y-2.5 px-4
          text-[#4b5563] dark:text-neutral-300 font-medium tracking-[-0.01em]
        "
        style={{ fontSize: 'clamp(12px, 1.05vw, 15px)' }}
      >
        {ECOSYSTEM_MARKS.map((item) => (
          <div
            key={item.name}
            className="inline-flex items-center gap-[7px] hover:text-[#111111] dark:hover:text-white transition-colors duration-200 select-none"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={item.path} />
            </svg>
            <span>{item.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
