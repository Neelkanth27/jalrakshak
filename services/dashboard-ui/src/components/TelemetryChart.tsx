import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { TelemetryData } from '../types';

interface TelemetryChartProps {
  history: TelemetryData[];
  isDark?: boolean;
}

type MetricMode = 'WQI' | 'TURBIDITY' | 'TDS' | 'TEMP';

export const TelemetryChart: React.FC<TelemetryChartProps> = ({ history, isDark = false }) => {
  const [mode, setMode] = useState<MetricMode>('WQI');

  const displayHistory = history.length === 1 ? [history[0], history[0]] : history;
  const recentSlice = displayHistory.slice(-30);

  const getValues = () => {
    switch (mode) {
      case 'TURBIDITY':
        return {
          vals: recentSlice.map((d) => d.turbidity_ntu),
          unit: 'NTU',
          maxLimit: 30,
          thresholdLabel: 'BIS Limit (5.0 NTU)',
          thresholdVal: 5.0,
          strokeColor: '#0284c7',
          fillColor: isDark ? 'rgba(6, 182, 212, 0.14)' : 'rgba(2, 132, 199, 0.08)',
        };
      case 'TDS':
        return {
          vals: recentSlice.map((d) => d.tds_ppm),
          unit: 'ppm',
          maxLimit: 1000,
          thresholdLabel: 'BIS Limit (500 ppm)',
          thresholdVal: 500,
          strokeColor: '#2563eb',
          fillColor: isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(37, 99, 235, 0.08)',
        };
      case 'TEMP':
        return {
          vals: recentSlice.map((d) => d.temp_c),
          unit: '°C',
          maxLimit: 40,
          thresholdLabel: 'EC25 Ref (25.0 °C)',
          thresholdVal: 25.0,
          strokeColor: '#0d9488',
          fillColor: isDark ? 'rgba(20, 184, 166, 0.14)' : 'rgba(13, 148, 136, 0.08)',
        };
      case 'WQI':
      default:
        return {
          vals: recentSlice.map((d) => d.wqi),
          unit: 'WQI',
          maxLimit: 100,
          thresholdLabel: 'Potable Baseline (75 WQI)',
          thresholdVal: 75.0,
          strokeColor: '#10b981',
          fillColor: isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.09)',
        };
    }
  };

  const config = getValues();
  const rawValues = config.vals;

  const currentVal = rawValues.length > 0 ? rawValues[rawValues.length - 1] : 0;
  const minVal = rawValues.length > 0 ? Math.min(...rawValues) : 0;
  const maxVal = rawValues.length > 0 ? Math.max(...rawValues) : 0;
  const meanVal =
    rawValues.length > 0 ? rawValues.reduce((a, b) => a + b, 0) / rawValues.length : 0;

  const height = 160;
  const width = 620;
  const paddingLeft = 56;
  const paddingRight = 16;
  const paddingTop = 22;
  const paddingBottom = 20;

  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;

  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(config.maxLimit, val));
    return paddingTop + (1 - clamped / config.maxLimit) * plotHeight;
  };

  const points = rawValues.map((v, index, arr) => {
    const x = paddingLeft + (arr.length > 1 ? (index / (arr.length - 1)) * plotWidth : 0);
    const y = getY(v);
    return `${x},${y}`;
  });

  const pathLine = points.length > 0 ? `M ${points.join(' L ')}` : '';
  const pathArea =
    points.length > 0
      ? `M ${points[0].split(',')[0]},${paddingTop + plotHeight} L ${points.join(' L ')} L ${
          points[points.length - 1].split(',')[0]
        },${paddingTop + plotHeight} Z`
      : '';

  const thresholdY = getY(config.thresholdVal);
  const gridStroke = isDark ? '#1e293b' : '#e5e5e0';
  const axisLabelFill = isDark ? '#64748b' : '#7b7b7b';

  return (
    <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-3.5 h-full flex flex-col justify-between transition-colors duration-300">
      {/* Header & Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#111111] dark:text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-slate-300">
            Real-Time Trend Analyzer
          </h3>
        </div>

        <div className="flex items-center gap-1 bg-[#f7f7f5] dark:bg-neutral-900 p-1 rounded-full border border-neutral-200/80 dark:border-neutral-800 text-xs">
          {(['WQI', 'TURBIDITY', 'TDS', 'TEMP'] as MetricMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                mode === m
                  ? 'bg-[#111111] dark:bg-slate-800 text-white shadow-sm'
                  : 'text-neutral-500 dark:text-slate-400 hover:text-black dark:hover:text-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs tabular-nums">
        <div className="p-2 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
          <span className="text-[10px] text-neutral-400 dark:text-slate-500 block">CURRENT</span>
          <span className="font-semibold text-[#111111] dark:text-white">
            {currentVal.toFixed(1)} {config.unit}
          </span>
        </div>
        <div className="p-2 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
          <span className="text-[10px] text-neutral-400 dark:text-slate-500 block">MEAN</span>
          <span className="font-semibold text-neutral-700 dark:text-slate-300">
            {meanVal.toFixed(1)} {config.unit}
          </span>
        </div>
        <div className="p-2 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
          <span className="text-[10px] text-neutral-400 dark:text-slate-500 block">PEAK</span>
          <span className="font-semibold text-rose-600 dark:text-rose-400">
            {maxVal.toFixed(1)} {config.unit}
          </span>
        </div>
        <div className="p-2 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800/80">
          <span className="text-[10px] text-neutral-400 dark:text-slate-500 block">TROUGH</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {minVal.toFixed(1)} {config.unit}
          </span>
        </div>
      </div>

      {/* SVG Plot */}
      <div className="w-full overflow-hidden pt-1">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
          <text x={paddingLeft - 8} y={paddingTop + 4} textAnchor="end" fill={axisLabelFill} fontSize="10">
            {config.maxLimit}
          </text>
          <text
            x={paddingLeft - 8}
            y={paddingTop + plotHeight / 2 + 3}
            textAnchor="end"
            fill={axisLabelFill}
            fontSize="10"
          >
            {(config.maxLimit / 2).toFixed(0)}
          </text>
          <text
            x={paddingLeft - 8}
            y={paddingTop + plotHeight + 3}
            textAnchor="end"
            fill={axisLabelFill}
            fontSize="10"
          >
            0
          </text>

          <line x1={paddingLeft} y1={paddingTop} x2={width - paddingRight} y2={paddingTop} stroke={gridStroke} strokeDasharray="3 3" />
          <line x1={paddingLeft} y1={paddingTop + plotHeight / 2} x2={width - paddingRight} y2={paddingTop + plotHeight / 2} stroke={gridStroke} strokeDasharray="3 3" />
          <line x1={paddingLeft} y1={paddingTop + plotHeight} x2={width - paddingRight} y2={paddingTop + plotHeight} stroke={gridStroke} />
          <line x1={paddingLeft} y1={paddingTop - 4} x2={paddingLeft} y2={paddingTop + plotHeight} stroke={gridStroke} />

          {config.thresholdVal > 0 && (
            <g>
              <line
                x1={paddingLeft}
                y1={thresholdY}
                x2={width - paddingRight}
                y2={thresholdY}
                stroke="#d97706"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <text x={width - paddingRight} y={thresholdY - 4} textAnchor="end" fill="#d97706" fontSize="9.5" fontWeight="500">
                {config.thresholdLabel}
              </text>
            </g>
          )}

          {pathArea && <path d={pathArea} fill={config.fillColor} />}

          {pathLine && (
            <path
              d={pathLine}
              fill="none"
              stroke={config.strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.length > 0 && (
            <circle
              cx={points[points.length - 1].split(',')[0]}
              cy={points[points.length - 1].split(',')[1]}
              r="4.5"
              fill={config.strokeColor}
              stroke={isDark ? '#11141c' : '#ffffff'}
              strokeWidth="2"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
