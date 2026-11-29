import React, { useState, useMemo } from 'react';
import { IntakeHistoryPoint, Report } from '../types';
import { isEmergencyReport } from '../data';

interface LiveChartsProps {
  history: IntakeHistoryPoint[];
  reports: Report[];
  isBlinkingRed: boolean;
}

type SeriesKey = 'total' | 'duplicates' | 'emergencies';

const SERIES_META: Record<
  SeriesKey,
  { label: string; stroke: string; fill: string; dotClass: string }
> = {
  total: {
    label: 'Total Reports',
    stroke: '#4f46e5',
    fill: 'rgba(79, 70, 229, 0.12)',
    dotClass: 'bg-indigo-600',
  },
  duplicates: {
    label: 'Duplicates',
    stroke: '#d97706',
    fill: 'rgba(217, 119, 6, 0.10)',
    dotClass: 'bg-amber-600',
  },
  emergencies: {
    label: 'Emergencies',
    stroke: '#dc2626',
    fill: 'rgba(220, 38, 38, 0.14)',
    dotClass: 'bg-red-600',
  },
};

export function LiveCharts({ history, reports, isBlinkingRed }: LiveChartsProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    total: true,
    duplicates: true,
    emergencies: true,
  });

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.total && !next.duplicates && !next.emergencies) {
        return prev;
      }
      return next;
    });
  };

  // SVG dimensions
  const width = 640;
  const height = 220;
  const padLeft = 38;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const chartData = useMemo(() => {
    const points = history.length > 0 ? history : [];
    const activeKeys = (Object.keys(visibleSeries) as SeriesKey[]).filter((k) => visibleSeries[k]);
    let maxVal = 10;
    points.forEach((pt) => {
      activeKeys.forEach((k) => {
        if (pt[k] > maxVal) maxVal = pt[k];
      });
    });
    const yMax = Math.max(10, Math.ceil(maxVal / 5) * 5);

    const getX = (idx: number) => {
      if (points.length <= 1) return padLeft + innerW / 2;
      return padLeft + (idx / (points.length - 1)) * innerW;
    };

    const getY = (val: number) => {
      return padTop + innerH - (val / yMax) * innerH;
    };

    const buildLinePath = (key: SeriesKey) => {
      if (points.length === 0) return '';
      return points
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(pt[key]).toFixed(1)}`)
        .join(' ');
    };

    const buildAreaPath = (key: SeriesKey) => {
      if (points.length === 0) return '';
      const line = buildLinePath(key);
      const lastX = getX(points.length - 1).toFixed(1);
      const firstX = getX(0).toFixed(1);
      const baseY = (padTop + innerH).toFixed(1);
      return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
    };

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: Math.round(yMax * ratio),
      y: padTop + innerH - ratio * innerH,
    }));

    return { points, yMax, getX, getY, buildLinePath, buildAreaPath, yTicks };
  }, [history, visibleSeries, innerW, innerH]);

  const activePointIndex =
    hoveredIndex !== null && hoveredIndex < chartData.points.length
      ? hoveredIndex
      : chartData.points.length - 1;
  const activePoint = chartData.points[activePointIndex];

  const categoryBreakdown = useMemo(() => {
    const total = Math.max(1, reports.length);
    const incidents = reports.filter((r) => r.type === 'INCIDENT').length;
    const missing = reports.filter((r) => r.type === 'MISSING_PERSON').length;
    const resources = reports.filter((r) => r.type === 'RESOURCE_REQUEST').length;

    return [
      {
        label: 'Incidents',
        count: incidents,
        pct: Math.round((incidents / total) * 100),
        barClass: 'bg-indigo-600',
      },
      {
        label: 'Missing Persons',
        count: missing,
        pct: Math.round((missing / total) * 100),
        barClass: 'bg-sky-600',
      },
      {
        label: 'Resource Requests',
        count: resources,
        pct: Math.round((resources / total) * 100),
        barClass: 'bg-teal-600',
      },
    ];
  }, [reports]);

  const statusBreakdown = useMemo(() => {
    const total = Math.max(1, reports.length);
    const emergency = reports.filter((r) => isEmergencyReport(r)).length;
    const flagged = reports.filter((r) => r.status === 'DUPLICATE_FLAGGED').length;
    const pending = reports.filter((r) => r.status === 'PENDING').length;
    const resolved = reports.filter((r) => r.status === 'RESOLVED' || r.status === 'MERGED').length;

    return [
      {
        label: 'Emergency Flagged',
        count: emergency,
        pct: Math.round((emergency / total) * 100),
        barClass: 'bg-red-600',
      },
      {
        label: 'Duplicate Flagged',
        count: flagged,
        pct: Math.round((flagged / total) * 100),
        barClass: 'bg-amber-600',
      },
      {
        label: 'Pending Verification',
        count: pending,
        pct: Math.round((pending / total) * 100),
        barClass: 'bg-slate-600',
      },
      {
        label: 'Resolved / Merged',
        count: resolved,
        pct: Math.round((resolved / total) * 100),
        barClass: 'bg-emerald-600',
      },
    ];
  }, [reports]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
      {/* Left 7 columns: Live Time-Series Line/Area Graph */}
      <div
        className={`lg:col-span-7 bg-white rounded-xl border p-6 ${
          isBlinkingRed ? 'emergency-blink-card' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Live Report & Emergency Stream
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Rolling window ({chartData.points.length} snapshots) · Hover chart to inspect
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(SERIES_META) as SeriesKey[]).map((key) => {
              const meta = SERIES_META[key];
              const active = visibleSeries[key];
              return (
                <button
                  key={key}
                  onClick={() => toggleSeries(key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-50 border-slate-300 text-slate-800'
                      : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-xs ${active ? meta.dotClass : 'bg-slate-300'}`}
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {activePoint && (
          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 border-b border-slate-100 pb-2.5 tabular-nums">
            <span className="font-mono font-semibold text-slate-800">{activePoint.time}</span>
            <span>
              Total: <strong className="text-indigo-700">{activePoint.total}</strong>
            </span>
            <span>
              Duplicates: <strong className="text-amber-700">{activePoint.duplicates}</strong>
            </span>
            <span>
              Emergencies: <strong className="text-red-700">{activePoint.emergencies}</strong>
            </span>
          </div>
        )}

        <div className="w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 overflow-visible select-none"
            role="img"
            aria-label="Live report and emergency intake line chart"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Horizontal grid lines & Y labels */}
            {chartData.yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1={padLeft}
                  y1={tick.y}
                  x2={width - padRight}
                  y2={tick.y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  strokeDasharray={tick.value === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {tick.value}
                </text>
              </g>
            ))}

            {/* Area fills */}
            {(Object.keys(SERIES_META) as SeriesKey[]).map((key) =>
              visibleSeries[key] && chartData.points.length > 1 ? (
                <path
                  key={`${key}-area`}
                  d={chartData.buildAreaPath(key)}
                  fill={SERIES_META[key].fill}
                />
              ) : null
            )}

            {/* Line strokes */}
            {(Object.keys(SERIES_META) as SeriesKey[]).map((key) =>
              visibleSeries[key] && chartData.points.length > 0 ? (
                <path
                  key={`${key}-line`}
                  d={chartData.buildLinePath(key)}
                  fill="none"
                  stroke={SERIES_META[key].stroke}
                  strokeWidth={key === 'emergencies' ? 2.5 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null
            )}

            {/* Vertical hover guideline */}
            {activePoint && chartData.points.length > 0 && (
              <line
                x1={chartData.getX(activePointIndex)}
                y1={padTop}
                x2={chartData.getX(activePointIndex)}
                y2={padTop + innerH}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}

            {/* Active dots */}
            {activePoint &&
              (Object.keys(SERIES_META) as SeriesKey[]).map((key) =>
                visibleSeries[key] ? (
                  <circle
                    key={`${key}-dot`}
                    cx={chartData.getX(activePointIndex)}
                    cy={chartData.getY(activePoint[key])}
                    r={4}
                    fill="#ffffff"
                    stroke={SERIES_META[key].stroke}
                    strokeWidth="2.5"
                  />
                ) : null
              )}

            {/* X-axis labels (first, middle, last) */}
            {chartData.points.length > 0 &&
              Array.from(
                new Set([0, Math.floor((chartData.points.length - 1) / 2), chartData.points.length - 1])
              ).map((idx) => (
                <text
                  key={`x-${idx}`}
                  x={chartData.getX(idx)}
                  y={height - 6}
                  textAnchor={
                    idx === 0 ? 'start' : idx === chartData.points.length - 1 ? 'end' : 'middle'
                  }
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {chartData.points[idx]?.time}
                </text>
              ))}

            {/* Invisible hover hit columns for smooth point inspection */}
            {chartData.points.map((pt, idx) => {
              const colW =
                chartData.points.length > 1 ? innerW / (chartData.points.length - 1) : innerW;
              const x = chartData.getX(idx) - colW / 2;
              return (
                <rect
                  key={`hit-${pt.time}-${idx}`}
                  x={Math.max(padLeft, x)}
                  y={padTop}
                  width={colW}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIndex(idx)}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Right 5 columns: Live Category & Status Distribution Bars */}
      <div
        className={`lg:col-span-5 bg-white rounded-xl border p-6 flex flex-col justify-between gap-6 ${
          isBlinkingRed ? 'emergency-blink-card' : 'border-slate-200'
        }`}
      >
        <div>
          <h3 className="text-base font-semibold text-slate-900">Live Category Breakdown</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4 tabular-nums">
            Distribution across {reports.length} active records
          </p>
          <div className="space-y-3">
            {categoryBreakdown.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${item.barClass}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <h4 className="text-sm font-semibold text-slate-900 mb-3">Live Status & Integrity</h4>
          <div className="space-y-2.5">
            {statusBreakdown.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${item.barClass}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
