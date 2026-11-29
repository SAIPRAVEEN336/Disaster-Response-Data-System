import React, { useState, useMemo } from 'react';
import { Report, Source } from '../types';
import { isEmergencyReport } from '../data';
import {
  Search,
  ArrowRight,
  AlertTriangle,
  Copy,
  Clock,
  CheckCircle2,
  MapPin,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ReportsViewProps {
  reports: Report[];
  sources: Source[];
  onResolve: (id: string) => void;
}

type QuickFilter = 'ALL' | 'EMERGENCY' | 'DUPLICATES' | 'PENDING' | 'COMPLETED';

const TYPE_LABELS: Record<Report['type'], string> = {
  MISSING_PERSON: 'Missing Person',
  INCIDENT: 'Incident / Hazard',
  RESOURCE_REQUEST: 'Help & Supplies',
};

const formatDetailLabel = (key: string): string => {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
};

export function ReportsView({ reports, sources, onResolve }: ReportsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      ALL: reports.length,
      EMERGENCY: reports.filter((r) => isEmergencyReport(r)).length,
      DUPLICATES: reports.filter((r) => r.status === 'DUPLICATE_FLAGGED').length,
      PENDING: reports.filter((r) => r.status === 'PENDING').length,
      COMPLETED: reports.filter((r) => r.status === 'RESOLVED' || r.status === 'MERGED').length,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return reports.filter((r) => {
      const sourceName = sources.find((s) => s.id === r.sourceId)?.name.toLowerCase() || '';
      const matchesSearch =
        !query ||
        r.title.toLowerCase().includes(query) ||
        r.location.toLowerCase().includes(query) ||
        sourceName.includes(query);

      const matchesCategory = filterType === 'ALL' || r.type === filterType;

      let matchesQuick = true;
      if (quickFilter === 'EMERGENCY') matchesQuick = isEmergencyReport(r);
      else if (quickFilter === 'DUPLICATES') matchesQuick = r.status === 'DUPLICATE_FLAGGED';
      else if (quickFilter === 'PENDING') matchesQuick = r.status === 'PENDING';
      else if (quickFilter === 'COMPLETED') {
        matchesQuick = r.status === 'RESOLVED' || r.status === 'MERGED';
      }

      return matchesSearch && matchesCategory && matchesQuick;
    });
  }, [reports, sources, searchTerm, filterType, quickFilter]);

  const getPlainStatus = (report: Report) => {
    if (isEmergencyReport(report)) {
      return {
        label: 'Urgent Emergency',
        textClass: 'text-red-700',
        icon: AlertTriangle,
      };
    }
    switch (report.status) {
      case 'DUPLICATE_FLAGGED':
        return {
          label: 'Possible Duplicate',
          textClass: 'text-amber-700',
          icon: Copy,
        };
      case 'PENDING':
        return {
          label: 'Waiting Review',
          textClass: 'text-slate-700',
          icon: Clock,
        };
      case 'MERGED':
        return {
          label: 'Combined',
          textClass: 'text-emerald-700',
          icon: CheckCircle2,
        };
      case 'RESOLVED':
      default:
        return {
          label: 'Completed',
          textClass: 'text-emerald-700',
          icon: CheckCircle2,
        };
    }
  };

  const quickTabs: { id: QuickFilter; label: string; count: number }[] = [
    { id: 'ALL', label: 'All', count: counts.ALL },
    { id: 'EMERGENCY', label: 'Urgent', count: counts.EMERGENCY },
    { id: 'DUPLICATES', label: 'Duplicates', count: counts.DUPLICATES },
    { id: 'PENDING', label: 'Waiting', count: counts.PENDING },
    { id: 'COMPLETED', label: 'Completed', count: counts.COMPLETED },
  ];

  const resetFilters = () => {
    setSearchTerm('');
    setFilterType('ALL');
    setQuickFilter('ALL');
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <header className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">All Reports</h2>
        <p className="text-slate-600 mt-1 text-sm">
          Everything reported by hospitals, rescue teams, and volunteers in plain, easy-to-read cards.
        </p>
      </header>

      {/* Simple Filter Bar */}
      <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg border border-slate-200">
          {quickTabs.map((tab) => {
            const active = quickFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setQuickFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search place, title, or team..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-300 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            aria-label="Filter by report category"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="ALL">All Categories</option>
            <option value="MISSING_PERSON">Missing Person</option>
            <option value="INCIDENT">Incident / Hazard</option>
            <option value="RESOURCE_REQUEST">Help & Supplies</option>
          </select>
        </div>
      </div>

      {/* Plain-Language Report List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filteredReports.map((report) => {
          const source = sources.find((s) => s.id === report.sourceId);
          const statusInfo = getPlainStatus(report);
          const StatusIcon = statusInfo.icon;
          const isExpanded = expandedId === report.id;
          const detailEntries = Object.entries(report.details || {});

          return (
            <div key={report.id} className="p-5 hover:bg-slate-50/70 transition-colors">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5 tabular-nums">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${statusInfo.textClass}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusInfo.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{TYPE_LABELS[report.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(report.timestamp).toLocaleString()}</span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900">{report.title}</h3>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {report.location}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span>Reported by {source?.name || 'Field Team'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : report.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    {isExpanded ? 'Hide Details' : 'Read Details'}
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {report.status === 'DUPLICATE_FLAGGED' ? (
                    <button
                      onClick={() => onResolve(report.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Review Duplicate
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => onResolve(report.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Compare
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                  {detailEntries.map(([key, value]) => (
                    <div key={key}>
                      <p className="text-xs text-slate-500">{formatDetailLabel(key)}</p>
                      <p className="text-slate-900 font-medium mt-0.5">{String(value)}</p>
                    </div>
                  ))}
                  <div>
                    <p className="text-xs text-slate-500">Reference Code</p>
                    <p className="text-slate-700 font-mono text-xs mt-1">{report.id}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredReports.length === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-800">No reports match your search</p>
            <p className="text-sm text-slate-500 mt-1">
              Try clearing your search words or switching back to all reports.
            </p>
            <button
              onClick={resetFilters}
              className="mt-4 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              Show All Reports
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

