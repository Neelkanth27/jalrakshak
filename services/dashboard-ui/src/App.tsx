import React, { useState, useEffect, useCallback } from 'react';
import { SplashScreen } from './components/SplashScreen';
import { Header } from './components/Header';
import { WaterHero } from './components/WaterHero';
import { DiagnosisBanner } from './components/DiagnosisBanner';
import { HistoryTable } from './components/HistoryTable';
import { WqiGauge } from './components/WqiGauge';
import { MetricCards } from './components/MetricCards';
import { TelemetryChart } from './components/TelemetryChart';
import { TelegramModal } from './components/TelegramModal';
import { InstallModal } from './components/InstallModal';
import { ArticlesSection } from './components/ArticlesSection';
import { AboutSection } from './components/AboutSection';
import { generateInspectionCertificate } from './utils/pdfGenerator';
import { TelemetryData } from './types';

const INITIAL_TELEMETRY: TelemetryData = {
  turbidity_ntu: 1.8,
  tds_ppm: 195.0,
  temp_c: 24.8,
  z_turb: 0.1,
  z_tds: 0.2,
  z_temp: 0.1,
  anomaly_score: 0.22,
  state: 'NORMAL',
  device_id: 'ESP32_AQUASURE_01',
  wqi: 94.5,
  wqi_grade: 'Grade A (Pristine Baseline)',
  contaminant_signature: 'Nominal Quiescent Baseline',
  received_at: new Date().toISOString(),
};

const normalizeTelemetry = (raw: any): TelemetryData => {
  if (!raw) return INITIAL_TELEMETRY;
  const turb = typeof raw.turbidity_ntu === 'number' ? raw.turbidity_ntu : 2.0;
  const tds = typeof raw.tds_ppm === 'number' ? raw.tds_ppm : 150.0;
  const temp = typeof raw.temp_c === 'number' ? raw.temp_c : 25.0;
  const wqi = typeof raw.wqi === 'number' ? raw.wqi : 95.0;

  let state = raw.state || 'NORMAL';
  if (state === 'ALARM') state = 'HIGH ANOMALY';

  let wqi_grade = raw.wqi_grade;
  if (!wqi_grade) {
    if (wqi >= 90) wqi_grade = 'Grade A (Pristine Baseline)';
    else if (wqi >= 75) wqi_grade = 'Grade B (Nominal Quiescent)';
    else if (wqi >= 50) wqi_grade = 'Grade C (Caution / Degrading)';
    else wqi_grade = 'Grade D (Critical Anomaly)';
  }

  const z_turb = typeof raw.z_turb === 'number' ? raw.z_turb : Math.max(0, (turb - 2.0) / 3.0);
  const z_tds = typeof raw.z_tds === 'number' ? raw.z_tds : Math.max(0, (tds - 150.0) / 50.0);
  const z_temp = typeof raw.z_temp === 'number' ? raw.z_temp : Math.max(0, (temp - 25.0) / 2.0);
  const anomaly_score =
    typeof raw.anomaly_score === 'number'
      ? raw.anomaly_score
      : Math.sqrt(z_turb ** 2 + z_tds ** 2);

  return {
    turbidity_ntu: turb,
    tds_ppm: tds,
    temp_c: temp,
    z_turb: Number(z_turb.toFixed(2)),
    z_tds: Number(z_tds.toFixed(2)),
    z_temp: Number(z_temp.toFixed(2)),
    anomaly_score: Number(anomaly_score.toFixed(2)),
    state: state as any,
    device_id: raw.device_id || 'ESP32_AQUASURE_01',
    wqi: Number(wqi.toFixed(1)),
    wqi_grade,
    contaminant_signature: raw.contaminant_signature || 'Nominal Quiescent Baseline',
    received_at: raw.received_at || raw.timestamp || new Date().toISOString(),
    alarm_acknowledged: Boolean(raw.alarm_acknowledged),
  };
};

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aquasure_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [telemetry, setTelemetry] = useState<TelemetryData>(INITIAL_TELEMETRY);
  const [history, setHistory] = useState<TelemetryData[]>([INITIAL_TELEMETRY]);
  const [rawMode, setRawMode] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Capture Chrome/Android native PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleOpenInstall = useCallback(async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredInstallPrompt(null);
      }
    } else {
      setIsInstallModalOpen(true);
    }
  }, [deferredInstallPrompt]);

  const handleTriggerNativeInstall = useCallback(async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      setDeferredInstallPrompt(null);
      setIsInstallModalOpen(false);
    }
  }, [deferredInstallPrompt]);

  // Sync Tailwind dark class & browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('aquasure_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#090b0f' : '#f7f7f5');
    }
  }, [isDark]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const getApiUrl = useCallback((path: string) => {
    const customApi = import.meta.env.VITE_API_URL;
    if (customApi) {
      return `${customApi.replace(/\/$/, '')}${path}`;
    }
    const apiHost = window.location.hostname || 'localhost';
    const isHttps = window.location.protocol === 'https:';
    if (isHttps) {
      return `/api${path}`;
    }
    return `http://${apiHost}:8000${path}`;
  }, []);

  const handleAcknowledgeAlarm = useCallback(() => {
    if (isMuted) {
      setIsMuted(false);
      fetch(getApiUrl('/telemetry/reset-alarm'), { method: 'POST' })
        .then((res) => res.json())
        .then((data) => console.log('Buzzer unmuted / re-armed:', data))
        .catch((err) => console.error('Failed to unmute buzzer:', err));
    } else {
      setIsMuted(true);
      fetch(getApiUrl('/telemetry/acknowledge'), { method: 'POST' })
        .then((res) => res.json())
        .then((data) => console.log('Alarm acknowledged / muted:', data))
        .catch((err) => console.error('Failed to acknowledge alarm:', err));
    }
  }, [isMuted, getApiUrl]);

  const getWsUrl = useCallback(() => {
    const customWs = import.meta.env.VITE_WS_URL;
    if (customWs) return customWs;
    const apiHost = window.location.hostname || 'localhost';
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProto}//${apiHost}:8000/ws/telemetry`;
  }, []);

  const fetchHistory = useCallback(() => {
    const query = rawMode ? '?limit=300&downsample=false' : '?limit=100&downsample=true';
    fetch(getApiUrl(`/telemetry/history${query}`))
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Cloud API returned non-200 status');
      })
      .then((data: any[]) => {
        if (data && data.length > 0) {
          const normalized = data.map(normalizeTelemetry);
          setHistory(normalized);
          const latest = normalized[normalized.length - 1];
          setTelemetry(latest);
          if (latest.alarm_acknowledged !== undefined) {
            setIsMuted(latest.alarm_acknowledged);
          }

          const recordTimeMs = new Date(latest.received_at).getTime();
          const nowMs = Date.now();
          const ageSeconds = !isNaN(recordTimeMs) ? (nowMs - recordTimeMs) / 1000 : 999;
          setIsConnected(ageSeconds >= 0 && ageSeconds < 15);
        } else {
          setIsConnected(false);
        }
      })
      .catch(() => {
        setIsConnected(false);
      });
  }, [getApiUrl, rawMode]);

  const handleExportCsv = useCallback(() => {
    if (!history || history.length === 0) return;
    const headers = [
      'Timestamp (ISO)',
      'Device ID',
      'Water Quality Index (WQI)',
      'Grade',
      'Operational State',
      'Turbidity (NTU)',
      'TDS (ppm)',
      'Temperature (C)',
      'Anomaly Score (S_comp)',
      'Contaminant Diagnosis',
    ];

    const rows = history.map((r) => [
      `"${r.received_at}"`,
      `"${r.device_id}"`,
      r.wqi,
      `"${r.wqi_grade}"`,
      `"${r.state}"`,
      r.turbidity_ntu,
      r.tds_ppm,
      r.temp_c,
      r.anomaly_score,
      `"${(r.contaminant_signature || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `aquasure_telemetry_audit_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [history]);

  useEffect(() => {
    fetchHistory();

    const wsUrl = getWsUrl();
    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connectWebSocket = () => {
      if (window.location.protocol === 'https:' && !import.meta.env.VITE_WS_URL) {
        return;
      }
      try {
        ws = new WebSocket(wsUrl);
        ws.onopen = () => setIsConnected(true);
        ws.onmessage = (event) => {
          try {
            const raw = JSON.parse(event.data);
            const freshData = normalizeTelemetry(raw);
            setTelemetry(freshData);
            setHistory((prev) => [...prev.slice(-149), freshData]);
          } catch (e) {
            console.error('Failed to parse WebSocket telemetry packet:', e);
          }
        };
        ws.onclose = () => {
          setIsConnected(false);
          reconnectTimer = setTimeout(connectWebSocket, 4000);
        };
        ws.onerror = () => ws.close();
      } catch {
        setIsConnected(false);
        reconnectTimer = setTimeout(connectWebSocket, 4000);
      }
    };

    connectWebSocket();
    const pollingInterval = setInterval(fetchHistory, 3000);

    return () => {
      clearTimeout(reconnectTimer);
      clearInterval(pollingInterval);
      if (ws) ws.close();
    };
  }, [fetchHistory, getWsUrl]);

  return (
    <div className="min-h-screen bg-[#f7f7f5] dark:bg-[#090b0f] text-[#111111] dark:text-[#f3f3ef] flex flex-col font-sans transition-colors duration-300">
      {/* Animated Editorial Splash Screen */}
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Sticky Editorial Navigation Header */}
      <Header
        state={telemetry.state}
        isConnected={isConnected}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        isMuted={isMuted || telemetry.alarm_acknowledged}
        onToggleMute={handleAcknowledgeAlarm}
        onOpenTelegram={() => setIsTelegramModalOpen(true)}
        onOpenInstall={handleOpenInstall}
        onExportReport={() => generateInspectionCertificate(telemetry)}
        onExportCsv={handleExportCsv}
        onNavigate={scrollToSection}
      />

      {/* Full-Viewport Organic Water Hero */}
      <WaterHero
        isDark={isDark}
        isConnected={isConnected}
        state={telemetry.state}
        wqi={telemetry.wqi}
        onExploreDashboard={() => scrollToSection('dashboard')}
        onOpenReports={() => scrollToSection('reports')}
      />

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
        {/* Section 1: Live SCADA Dashboard */}
        <section id="dashboard" className="space-y-5 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-cyan-400">
                Real-Time Telemetry Console
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111111] dark:text-white mt-0.5">
                Live Water Quality Monitor
              </h2>
            </div>
            <span className="text-xs text-[#7b7b7b] dark:text-slate-400">
              Node: {telemetry.device_id} · Updated{' '}
              {new Date(telemetry.received_at).toLocaleTimeString()}
            </span>
          </div>

          <DiagnosisBanner
            signature={telemetry.contaminant_signature}
            state={telemetry.state}
            isMuted={isMuted || telemetry.alarm_acknowledged}
            onAcknowledgeAlarm={handleAcknowledgeAlarm}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-1">
              <WqiGauge
                wqi={telemetry.wqi}
                grade={telemetry.wqi_grade}
                anomalyScore={telemetry.anomaly_score}
                zTurb={telemetry.z_turb}
                zTds={telemetry.z_tds}
                zTemp={telemetry.z_temp}
                isDark={isDark}
              />
            </div>
            <div className="lg:col-span-2">
              <TelemetryChart history={history} isDark={isDark} />
            </div>
          </div>

          <MetricCards telemetry={telemetry} />
        </section>

        {/* Section 2: Past & All Telemetry Reports */}
        <section id="reports" className="space-y-5 scroll-mt-20">
          <div className="border-b border-neutral-200/80 dark:border-neutral-800 pb-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-cyan-400">
              Audit Archive & Certificates
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111111] dark:text-white mt-0.5">
              Past & All Inspection Reports
            </h2>
            <p className="text-xs sm:text-sm text-[#7b7b7b] dark:text-slate-400 mt-1">
              Inspect every recorded water quality snapshot, filter anomalies, or generate a certified BIS IS 10500:2012 PDF certificate for any past sample or the full reporting period.
            </p>
          </div>

          <HistoryTable
            history={history}
            rawMode={rawMode}
            onToggleRawMode={setRawMode}
            onRefresh={fetchHistory}
            onExportCsv={handleExportCsv}
          />
        </section>

        {/* Section 3: Auto-Updated Water Journal & Habits */}
        <ArticlesSection getApiUrl={getApiUrl} />

        {/* Section 4: About AquaSure */}
        <AboutSection onOpenTelegram={() => setIsTelegramModalOpen(true)} />
      </main>

      {/* Telegram Modal */}
      <TelegramModal
        isOpen={isTelegramModalOpen}
        onClose={() => setIsTelegramModalOpen(false)}
      />

      {/* Mobile PWA Install Guide / Prompt */}
      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        canPromptNative={Boolean(deferredInstallPrompt)}
        onTriggerNativeInstall={handleTriggerNativeInstall}
      />

      {/* Editorial Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-[#f7f7f5] dark:bg-[#090b0f] py-6 px-6 text-center text-xs text-[#7b7b7b] dark:text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <strong className="text-[#111111] dark:text-white font-semibold">AquaSure</strong> · Edge-to-Cloud Water Quality SCADA
          </span>
          <span>
            Node: ESP32-WROOM-32 (FreeRTOS) · Standard: BIS IS 10500:2012 · Bot: @aquasure_scada_bot
          </span>
        </div>
      </footer>
    </div>
  );
};

export default App;
