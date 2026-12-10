import React, { useEffect, useRef } from 'react';
import { SystemState } from '../types';

interface DotMatrixHeroProps {
  isDark: boolean;
  isConnected: boolean;
  state: SystemState;
  wqi: number;
  onExploreDashboard: () => void;
  onOpenReports: () => void;
}

const SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85';

const SRC = {
  LA: [0, 0.06, 0.47, 0.40],
  RA: [0.53, 0.06, 0.47, 0.40],
  LB: [0, 0.55, 0.47, 0.40],
  RB: [0.53, 0.55, 0.47, 0.40],
} as const;

const LOOP = 20;
const LEVELS = [0, 0.26, 0.52, 0.78, 1];

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mixAt = (t: number, on: number, off: number, dur: number) =>
  smooth(on, on + dur, t) * (1 - smooth(off, off + dur, t));
const fract = (x: number) => x - Math.floor(x);
const hash = (a: number, b: number) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

// Six inline SVG partner/ecosystem emblems adapted cleanly for AquaSure (viewBox 0 0 20 20)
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

export const DotMatrixHero: React.FC<DotMatrixHeroProps> = ({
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
    let step = 7;
    let rowStep = 14.35;
    let cols = 0;
    let rows = 0;
    let R = 3.2;
    let seeds = new Float32Array(0);

    const fA = document.createElement('canvas');
    const fB = document.createElement('canvas');
    const cA = fA.getContext('2d', { willReadFrequently: true });
    const cB = fB.getContext('2d', { willReadFrequently: true });

    interface Tiles {
      LA: HTMLCanvasElement;
      RA: HTMLCanvasElement;
      LB: HTMLCanvasElement;
      RB: HTMLCanvasElement;
    }
    let tiles: Tiles | null = null;
    let rafId = 0;
    let t0 = performance.now();

    const makeTile = (img: HTMLImageElement, rect: readonly [number, number, number, number]) => {
      const [rx, ry, rw, rh] = rect;
      const sx = rx * img.naturalWidth;
      const sy = ry * img.naturalHeight;
      const sw = rw * img.naturalWidth;
      const sh = rh * img.naturalHeight;
      const tw = 420;
      const th = Math.round(tw * (sh / sw));
      const c = document.createElement('canvas');
      c.width = tw;
      c.height = th;
      const cctx = c.getContext('2d');
      if (cctx) {
        cctx.imageSmoothingEnabled = true;
        cctx.imageSmoothingQuality = 'high';
        cctx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
      }
      return c;
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      W = Math.max(320, rect.width);
      H = Math.max(560, rect.height);
      DPR = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);

      step = Math.max(5, W / 205);
      rowStep = step * 2.05;
      cols = Math.ceil(W / step);
      rows = Math.ceil(H / rowStep);
      R = step * 0.46;

      fA.width = cols;
      fA.height = rows;
      fB.width = cols;
      fB.height = rows;

      seeds = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          seeds[j * cols + i] = 0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7);
        }
      }
    };

    const drawHand = (
      fCtx: CanvasRenderingContext2D,
      tile: HTMLCanvasElement,
      left: boolean,
      t: number,
      hw: number,
      hh: number,
      cy: number
    ) => {
      const a = (2 * Math.PI * t) / LOOP;
      const ph = left ? 0 : Math.PI;
      const reach = (0.035 * Math.sin(a + ph) + 0.012 * Math.sin(2 * a + 1.3 + ph)) * W;
      const scale = 1 + 0.07 * Math.sin(a + 0.9 + ph);
      const rot = (left ? 1 : -1) * 0.045 * Math.sin(a + 2.1 + ph);
      const x = left ? reach - W * 0.045 : W - hw + W * 0.045 - reach;
      const pivotX = left ? 0 : W;

      fCtx.save();
      fCtx.scale(cols / W, rows / H);
      fCtx.translate(pivotX, cy);
      fCtx.rotate(rot);
      fCtx.scale(scale, scale);
      fCtx.translate(-pivotX, -cy);
      fCtx.drawImage(tile, x, cy - hh / 2, hw, hh);
      fCtx.restore();
    };

    const render = (rawT: number) => {
      const t = ((rawT % LOOP) + LOOP) % LOOP;

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (!tiles || !cA || !cB || cols === 0 || rows === 0) return;

      const portrait = H > W;
      const hw = W * (portrait ? 0.66 : 0.53);
      const hh = hw * ((0.40 * 1520) / (0.47 * 2688));
      const cy = H * (portrait ? 0.66 : 0.54);

      cA.fillStyle = '#ffffff';
      cA.fillRect(0, 0, cols, rows);
      drawHand(cA, tiles.LA, true, t, hw, hh, cy);
      drawHand(cA, tiles.RA, false, t, hw, hh, cy);

      cB.fillStyle = '#ffffff';
      cB.fillRect(0, 0, cols, rows);
      drawHand(cB, tiles.LB, true, t, hw, hh, cy);
      drawHand(cB, tiles.RB, false, t, hw, hh, cy);

      const dA = cA.getImageData(0, 0, cols, rows).data;
      const dB = cB.getImageData(0, 0, cols, rows).data;

      const mL = mixAt(t, 6.2, 14.6, 1.6);
      const mR = mixAt(t, 2.4, 10.4, 1.6);
      const tick = Math.floor(t * 7);
      const halfCols = cols / 2;
      const exDiv = portrait ? 0.44 : 0.2;
      const eyCenter = portrait ? 0.33 : 0.385;

      ctx.fillStyle = isDarkRef.current ? '#e6e6e0' : '#0d0d0d';

      for (let j = 0; j < rows; j++) {
        const rowGlitch = hash(j, tick) > 0.965;
        const shift = rowGlitch ? Math.round((hash(tick, j) - 0.5) * 8) : 0;
        const py = (j + 0.5) * rowStep;
        const ey = (py / H - eyCenter) / 0.085;

        for (let i = 0; i < cols; i++) {
          const idx = j * cols + i;
          const seed = seeds[idx];
          const m = i < halfCols ? mL : mR;
          const useB = seed < m;

          const si = clamp(i - shift, 0, cols - 1);
          const pIdx = (j * cols + si) * 4;
          const lum = (useB ? dB[pIdx] : dA[pIdx]) / 255;

          let v = clamp((1 - lum - 0.16) / 0.42, 0, 1);
          if (v <= 0) continue;

          // Transition glitch front
          if (m > 0.001 && m < 0.999) {
            const dist = Math.abs(seed - m);
            if (dist < 0.12) {
              v *= dist / 0.12;
              if (hash(i + tick, j) <= 0.4) {
                v *= 0.3;
              }
            }
          }

          // Subtle shimmer
          v *= 0.86 + 0.14 * Math.sin(t * 3.2 + seed * 40);

          // Center dissolve fade so hands reach toward each other without colliding across CTA
          const cx = Math.abs((i + 0.5) / cols - 0.5);
          v *= smooth(0.035, 0.11, cx);

          // Quiet zone around headline & subline
          const ex = cx / exDiv;
          v *= smooth(0.85, 1.25, Math.hypot(ex, ey));

          // Quantize to 5 crisp LED halftone levels
          let bestLevel = 0;
          for (let k = LEVELS.length - 1; k >= 1; k--) {
            if (v >= LEVELS[k] - 0.13) {
              bestLevel = LEVELS[k];
              break;
            }
          }
          if (bestLevel === 0) continue;

          const radius = bestLevel === LEVELS[1] ? R * 0.38 : R * bestLevel;
          const px = (i + 0.5) * step;

          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    (window as any).__render = render;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      tiles = {
        LA: makeTile(img, SRC.LA),
        RA: makeTile(img, SRC.RA),
        LB: makeTile(img, SRC.LB),
        RB: makeTile(img, SRC.RB),
      };
      render((performance.now() - t0) / 1000);
    };
    img.src = SHEET_URL;

    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      render((now - t0) / 1000);
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      delete (window as any).__render;
    };
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative w-full h-[calc(100vh-64px)] min-h-[640px] max-h-[960px] overflow-hidden bg-[#f7f7f5] dark:bg-[#090b0f] transition-colors duration-300 border-b border-neutral-200/80 dark:border-neutral-800/80"
    >
      {/* Live Generative Dot-Matrix Hands Canvas */}
      <canvas
        id="dots"
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      {/* Top Live Status Pill subtle anchor inside Hero */}
      <div className="relative z-[3] flex justify-center pt-5 sm:pt-7 px-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border border-neutral-200/90 dark:border-neutral-800 text-[11px] font-medium text-[#3a3a3a] dark:text-neutral-300 shadow-sm">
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

      {/* Centered Editorial Copy Block */}
      <div className="absolute left-1/2 top-[17%] sm:top-[21%] -translate-x-1/2 z-[3] w-[min(92vw,720px)] text-center animate-fade-up">
        <h1
          className="font-medium tracking-[-0.035em] leading-[1.04] text-[#111111] dark:text-[#f3f3ef]"
          style={{ fontSize: 'clamp(38px, 4.1vw, 68px)' }}
        >
          <span className="block text-[#9a9a9a] dark:text-neutral-500">
            Reconnecting
          </span>
          Safe Pure Water.
        </h1>

        <p
          className="mx-auto mt-5 max-w-[360px] text-[#7b7b7b] dark:text-neutral-400 leading-[1.42] font-normal"
          style={{ fontSize: 'clamp(13.5px, 1.05vw, 16px)' }}
        >
          We’re not building another sensor box. We’re building live confidence
          in every drop people drink.
        </p>

        {/* Primary Black Pill CTA with Rainbow Spectrum Underglow */}
        <div className="mt-8 sm:mt-11 flex items-center justify-center gap-3 flex-wrap">
          <div className="aquasure-cta-wrap">
            <button
              onClick={onExploreDashboard}
              className="aquasure-cta-btn bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-[13.5px] font-medium px-5 py-[11px] rounded-full cursor-pointer shadow-sm"
            >
              Launch Live SCADA
            </button>
          </div>
          <button
            onClick={onOpenReports}
            className="text-[13px] font-medium px-4 py-[10px] rounded-full bg-white/85 dark:bg-neutral-900/85 hover:bg-white dark:hover:bg-neutral-800 text-[#3a3a3a] dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 transition backdrop-blur-sm"
          >
            View Past Reports
          </button>
        </div>
      </div>

      {/* Bottom Partner / System Standards Strip (Inline SVGs matching exact geometry) */}
      <div
        className="
          absolute bottom-[clamp(22px,5vh,54px)] left-0 w-full z-[3]
          flex flex-wrap items-center justify-center
          gap-x-[clamp(22px,4.2vw,60px)] gap-y-3.5 px-4
          text-[#8d8d8d] dark:text-neutral-500 font-medium tracking-[-0.01em]
        "
        style={{ fontSize: 'clamp(12.5px, 1.12vw, 16px)' }}
      >
        {ECOSYSTEM_MARKS.map((item) => (
          <div
            key={item.name}
            className="inline-flex items-center gap-[7px] hover:text-[#111111] dark:hover:text-neutral-200 transition-colors duration-200 select-none"
          >
            <svg
              width="17"
              height="17"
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
