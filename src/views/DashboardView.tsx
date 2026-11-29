import React, { useState, useEffect, useRef } from 'react';
import { Report, Source, IntakeHistoryPoint } from '../types';
import { isEmergencyReport } from '../data';
import { LiveCharts } from '../components/LiveCharts';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Activity,
  Zap,
  Upload,
  ShieldAlert,
  CalendarDays,
} from 'lucide-react';
import { motion } from 'motion/react';

export interface ActiveEmergencyState {
  id: string;
  title: string;
  sourceLabel: string;
  timestamp: string;
  count: number;
}

interface DashboardViewProps {
  reports: Report[];
  sources: Source[];
  intakeHistory: IntakeHistoryPoint[];
  activeEmergency: ActiveEmergencyState | null;
  onAcknowledgeEmergency: () => void;
  onUploadDataFile: (file: File) => void;
  onTriggerEmergencyTest: () => void;
}

export function DashboardView({
  reports,
  sources,
  intakeHistory,
  activeEmergency,
  onAcknowledgeEmergency,
  onUploadDataFile,
  onTriggerEmergencyTest,
}: DashboardViewProps) {
  const [msClock, setMsClock] = useState('000');
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const requestRef = useRef<number>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString());
      setMsClock(now.getMilliseconds().toString().padStart(3, '0'));
      requestRef.current = requestAnimationFrame(updateTime);
    };
    requestRef.current = requestAnimationFrame(updateTime);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUploadDataFile(file);
      event.target.value = '';
    }
  };

  const emergencyCount = reports.filter((r) => isEmergencyReport(r)).length;
  const todayKey = new Date().toDateString();
  const todayCasesCount = reports.filter(
    (r) => new Date(r.timestamp).toDateString() === todayKey
  ).length;
  const todayLabel = new Date().toLocaleDateString([], { month: 'short', day: 'numeric' });
  const isBlinkingRed = Boolean(activeEmergency);

  const stats = [
    {
      label: 'Total Reports',
      value: reports.length,
      icon: Activity,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Emergency Alerts',
      value: emergencyCount,
      icon: ShieldAlert,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      label: 'Duplicates Flagged',
      value: reports.filter((r) => r.status === 'DUPLICATE_FLAGGED').length,
      icon: Copy,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Resolved / Merged',
      value: reports.filter((r) => r.status === 'RESOLVED' || r.status === 'MERGED').length,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
  ];

  return (
    <div
      className={`min-h-full transition-colors duration-200 ${
        isBlinkingRed ? 'emergency-blink-surface' : 'bg-slate-50'
      }`}
    >
      <div className="p-8 max-w-7xl mx-auto">
        {activeEmergency && (
          <div
            role="alert"
            className="mb-6 rounded-xl bg-red-600 text-white border border-red-700 px-5 py-4 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-red-700 shrink-0">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold">
                  Emergency Data Active — {activeEmergency.title}
                </p>
                <p className="text-xs text-red-100 mt-0.5 tabular-nums">
                  Source: {activeEmergency.sourceLabel} · {activeEmergency.count} emergency{' '}
                  {activeEmergency.count === 1 ? 'record' : 'records'} received at{' '}
                  {new Date(activeEmergency.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>

            <button
              onClick={onAcknowledgeEmergency}
              className="px-4 py-2 rounded-lg bg-white text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Acknowledge Alert
            </button>
          </div>
        )}

        <header className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">System Overview</h2>
            <p className="text-slate-600 mt-1 text-sm">
              Real-time metrics, file intake, and emergency monitoring for disaster response data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.txt,.log"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              Import Data File
            </button>

            <button
              onClick={onTriggerEmergencyTest}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="w-4 h-4" />
              Trigger Emergency
            </button>

            <div
              className={`flex items-center gap-3.5 bg-white px-5 py-4 min-h-[88px] rounded-xl border ${
                isBlinkingRed ? 'emergency-blink-card' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-emerald-50 shrink-0">
                <CalendarDays className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Today&apos;s Total Cases · {todayLabel}
                </p>
                <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums leading-tight mt-0.5">
                  {todayCasesCount}{' '}
                  <span className="text-xs font-semibold text-emerald-700 align-middle">Live</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-slate-200">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50">
                <Zap className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Live Stream</p>
                <p className="text-sm font-bold text-slate-900 font-mono tabular-nums flex items-baseline">
                  {currentTime}
                  <span className="text-indigo-600 text-xs ml-0.5">.{msClock}</span>
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.2 }}
                key={stat.label}
                className={`bg-white p-6 rounded-xl border transition-colors ${
                  isBlinkingRed ? 'emergency-blink-card' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg ${stat.bg}`}>
                    <Icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
                <div>
                  <p className="text-3xl font-bold text-slate-900 tabular-nums">{stat.value}</p>
                  <p className="text-sm font-medium text-slate-500 mt-1">{stat.label}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <LiveCharts
          history={intakeHistory}
          reports={reports}
          isBlinkingRed={isBlinkingRed}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div
            className={`bg-white rounded-xl border p-6 ${
              isBlinkingRed ? 'emergency-blink-card' : 'border-slate-200'
            }`}
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Trusted Data Sources</h3>
            <div className="divide-y divide-slate-100">
              {sources.map((source) => (
                <div
                  key={source.id}
                  className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium text-slate-900 text-sm">{source.name}</p>
                    <p className="text-xs text-slate-500">
                      {source.type.replace('_', ' ')} · {source.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-28 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          source.trustScore > 85
                            ? 'bg-emerald-600'
                            : source.trustScore > 60
                            ? 'bg-amber-600'
                            : 'bg-red-600'
                        }`}
                        style={{ width: `${source.trustScore}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-slate-700 tabular-nums w-10 text-right">
                      {source.trustScore}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`bg-white rounded-xl border p-6 ${
              isBlinkingRed ? 'emergency-blink-card' : 'border-slate-200'
            }`}
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity</h3>
            <div className="divide-y divide-slate-100">
              {reports.slice(0, 6).map((report) => {
                const emergency = isEmergencyReport(report);
                return (
                  <div key={report.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="mt-0.5 shrink-0">
                      {emergency ? (
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-sm font-medium truncate ${
                            emergency ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {report.title}
                        </p>
                        {emergency && (
                          <span className="text-xs font-semibold text-red-700 shrink-0">
                            Emergency
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {report.location} · {new Date(report.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

