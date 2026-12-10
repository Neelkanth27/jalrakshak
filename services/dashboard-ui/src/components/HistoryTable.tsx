import React, { useState, useMemo } from 'react';
import {
  Database,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  AlertOctagon,
  FileDown,
  FileSpreadsheet,
} from 'lucide-react';
import { TelemetryData } from '../types';
import { generateInspectionCertificate, generateFullAuditReport } from '../utils/pdfGenerator';

interface HistoryTableProps {
  history: TelemetryData[];
  rawMode: boolean;
  onToggleRawMode: (raw: boolean) => void;
  onRefresh: () => void;
  onExportCsv?: () => void;
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  history,
  rawMode,
  onToggleRawMode,
  onRefresh,
  onExportCsv,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCount, setShowCount] = useState<number>(30);

  const summary = useMemo(() => {
    if (!history.length) {
      return { total: 0, compliancePct: 100, avgWqi: 0, peakTurb: 0, peakTds: 0, anomalies: 0 };
    }
    const total = history.length;
    const normalCount = history.filter((r) => r.state === 'NORMAL').length;
    const avgWqi = history.reduce((sum, r) => sum + r.wqi, 0) / total;
    const peakTurb = Math.max(...history.map((r) => r.turbidity_ntu));
    const peakTds = Math.max(...history.map((r) => r.tds_ppm));
    return {
      total,
      compliancePct: (normalCount / total) * 100,
      avgWqi,
      peakTurb,
      peakTds,
      anomalies: total - normalCount,
    };
  }, [history]);

  const filteredRecords = useMemo(() => {
    return [...history].reverse().filter((record) => {
      const sig = (record.contaminant_signature || '').toLowerCase();
      const grade = (record.wqi_grade || '').toLowerCase();
      const st = (record.state || '').toLowerCase();
      const q = searchTerm.toLowerCase();
      const matchesSearch = sig.includes(q) || grade.includes(q) || st.includes(q);
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ANOMALIES_ONLY' && record.state !== 'NORMAL') ||
        record.state === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [history, searchTerm, statusFilter]);

  const getStatusBadge = (state: string) => {
    switch (state) {
      case 'NORMAL':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/40">
            <ShieldCheck className="h-3 w-3" /> NORMAL
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/40">
            <AlertTriangle className="h-3 w-3" /> WARNING
          </span>
        );
      case 'HIGH ANOMALY':
      case 'ALARM' as any:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/50">
            <AlertOctagon className="h-3 w-3" /> ALARM
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300 border border-neutral-200 dark:border-slate-700">
            {state}
          </span>
        );
    }
  };

  const formatTimestamp = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return (
        date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
        ' · ' +
        date.toLocaleDateString([], { month: 'short', day: 'numeric' })
      );
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="space-y-4">
      {/* Period Analytics KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-medium text-neutral-400 dark:text-slate-500 block">
            Logged Reports
          </span>
          <span className="text-2xl font-semibold text-[#111111] dark:text-white tabular-nums">
            {summary.total}
          </span>
        </div>
        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-medium text-neutral-400 dark:text-slate-500 block">
            BIS Compliance Rate
          </span>
          <span className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {summary.compliancePct.toFixed(0)}%
          </span>
        </div>
        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-medium text-neutral-400 dark:text-slate-500 block">
            Mean Period WQI
          </span>
          <span className="text-2xl font-semibold text-[#111111] dark:text-white tabular-nums">
            {summary.avgWqi.toFixed(1)}
          </span>
        </div>
        <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 shadow-sm">
          <span className="text-[11px] font-medium text-neutral-400 dark:text-slate-500 block">
            Peak Turbidity / TDS
          </span>
          <span className="text-sm font-semibold text-[#111111] dark:text-white tabular-nums block mt-1.5">
            {summary.peakTurb.toFixed(1)} NTU · {summary.peakTds.toFixed(0)} ppm
          </span>
        </div>
        <div className="col-span-2 md:col-span-1 bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-medium text-neutral-400 dark:text-slate-500 block">
            Export All Past Reports
          </span>
          <button
            onClick={() => generateFullAuditReport(history)}
            className="mt-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-medium hover:opacity-90 transition cursor-pointer"
          >
            <FileDown className="h-3.5 w-3.5" />
            Full Period PDF
          </button>
        </div>
      </div>

      {/* Main Historical Archive Card */}
      <div className="bg-white dark:bg-[#11141c] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl shadow-sm overflow-hidden transition-colors duration-300">
        {/* Toolbar */}
        <div className="p-4 border-b border-neutral-100 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#f7f7f5] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-[#111111] dark:text-cyan-400">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-800 dark:text-slate-200">
                Past & All Telemetry Audit Reports
              </h3>
              <p className="text-[11px] text-neutral-400 dark:text-slate-500">
                Neon PostgreSQL Archive • Showing {filteredRecords.length} matching records
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Resolution Switch: 2-Min Snapshots vs All Raw Logs */}
            <div className="inline-flex items-center bg-[#f7f7f5] dark:bg-neutral-900 p-0.5 rounded-full border border-neutral-200 dark:border-neutral-800 text-[11px]">
              <button
                onClick={() => onToggleRawMode(false)}
                className={`px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                  !rawMode
                    ? 'bg-[#111111] dark:bg-slate-800 text-white'
                    : 'text-neutral-500 dark:text-slate-400'
                }`}
              >
                Audit Intervals
              </button>
              <button
                onClick={() => onToggleRawMode(true)}
                className={`px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                  rawMode
                    ? 'bg-[#111111] dark:bg-slate-800 text-white'
                    : 'text-neutral-500 dark:text-slate-400'
                }`}
              >
                All Raw Logs
              </button>
            </div>

            {/* Search */}
            <div className="relative flex-1 sm:w-48">
              <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search diagnosis..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-[#f7f7f5] dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-full text-xs text-[#111111] dark:text-white placeholder-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-cyan-500"
              />
            </div>

            {/* Filter */}
            <div className="flex items-center gap-1 bg-[#f7f7f5] dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-full px-2.5 py-1 text-xs">
              <Filter className="h-3 w-3 text-neutral-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-[#111111] dark:text-slate-200 text-xs focus:outline-none cursor-pointer"
              >
                <option value="ALL">All States</option>
                <option value="ANOMALIES_ONLY">Anomalies Only</option>
                <option value="NORMAL">Normal Only</option>
                <option value="WARNING">Warning Only</option>
                <option value="HIGH ANOMALY">Alarm Only</option>
              </select>
            </div>

            {onExportCsv && (
              <button
                onClick={onExportCsv}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-slate-300 rounded-full text-xs font-medium transition cursor-pointer"
                title="Download CSV"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>CSV</span>
              </button>
            )}

            <button
              onClick={onRefresh}
              className="p-2 bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-500 hover:text-[#111111] dark:hover:text-white rounded-full transition cursor-pointer"
              title="Refresh from Neon Postgres"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto max-h-[430px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#f7f7f5]/95 dark:bg-neutral-950/90 border-b border-neutral-200/80 dark:border-neutral-800 text-[11px] uppercase text-neutral-500 dark:text-slate-400 sticky top-0 z-10 backdrop-blur">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                <th className="py-2.5 px-3 font-semibold">WQI</th>
                <th className="py-2.5 px-3 font-semibold">State</th>
                <th className="py-2.5 px-3 font-semibold">Turbidity</th>
                <th className="py-2.5 px-3 font-semibold">TDS</th>
                <th className="py-2.5 px-3 font-semibold">Temp</th>
                <th className="py-2.5 px-3 font-semibold">Diagnosis</th>
                <th className="py-2.5 px-4 font-semibold text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60 tabular-nums">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400 dark:text-slate-500">
                    No historical reports match your current filter.
                  </td>
                </tr>
              ) : (
                filteredRecords.slice(0, showCount).map((record, index) => (
                  <tr
                    key={`${record.received_at}-${index}`}
                    className="hover:bg-[#f7f7f5]/80 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="py-2.5 px-4 text-neutral-500 dark:text-slate-400 whitespace-nowrap text-[11px]">
                      {formatTimestamp(record.received_at)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#111111] dark:text-white whitespace-nowrap">
                      {record.wqi.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">{getStatusBadge(record.state)}</td>
                    <td className="py-2.5 px-3 text-neutral-700 dark:text-slate-300 whitespace-nowrap">
                      {record.turbidity_ntu.toFixed(1)} NTU
                    </td>
                    <td className="py-2.5 px-3 text-neutral-700 dark:text-slate-300 whitespace-nowrap">
                      {record.tds_ppm.toFixed(1)} ppm
                    </td>
                    <td className="py-2.5 px-3 text-neutral-700 dark:text-slate-300 whitespace-nowrap">
                      {record.temp_c.toFixed(1)} °C
                    </td>
                    <td className="py-2.5 px-3 text-neutral-600 dark:text-slate-300 max-w-xs truncate text-[11px]">
                      {record.contaminant_signature}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => generateInspectionCertificate(record)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f7f7f5] dark:bg-neutral-900 hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#111111] border border-neutral-200 dark:border-neutral-700 text-[10px] font-medium transition cursor-pointer"
                        title="Download PDF Certificate for this specific sample"
                      >
                        <FileDown className="h-3 w-3" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Load More Pagination Footer */}
        {filteredRecords.length > showCount && (
          <div className="p-3 border-t border-neutral-100 dark:border-neutral-800 text-center bg-[#f7f7f5]/50 dark:bg-neutral-950/40">
            <button
              onClick={() => setShowCount((c) => c + 50)}
              className="px-4 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-[#111111] dark:text-neutral-200 hover:bg-neutral-100 transition cursor-pointer"
            >
              Load More Past Reports ({filteredRecords.length - showCount} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
