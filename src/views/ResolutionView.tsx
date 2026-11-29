import React, { useState, useEffect, useMemo } from 'react';
import { Report, Source, GoldenRecord } from '../types';
import { 
  ShieldAlert, 
  AlertTriangle, 
  Check, 
  ArrowRightLeft, 
  GitMerge, 
  Copy, 
  Sparkles, 
  Search, 
  Split, 
  Clock, 
  MapPin, 
  Layers, 
  FileCheck2, 
  Info,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ResolutionViewProps {
  reports: Report[];
  sources: Source[];
  goldenRecords: GoldenRecord[];
  resolveDuplicate: (primaryId: string, duplicateIds: string[], reconciledData?: Partial<GoldenRecord>) => void;
  dismissDuplicate: (reportIdA: string, reportIdB: string) => void;
  selectedReportId?: string;
  onSelectReportId?: (id: string | undefined) => void;
}

export function ResolutionView({ 
  reports, 
  sources, 
  goldenRecords,
  resolveDuplicate, 
  dismissDuplicate,
  selectedReportId,
  onSelectReportId
}: ResolutionViewProps) {
  const [activeTab, setActiveTab] = useState<'queue' | 'manual' | 'golden_records'>('queue');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Primary active report
  const [activeReportId, setActiveReportId] = useState<string | null>(selectedReportId || null);
  // Target report being compared against
  const [compareTargetId, setCompareTargetId] = useState<string | null>(null);

  // Manual compare selection states
  const [manualReportAId, setManualReportAId] = useState<string>('');
  const [manualReportBId, setManualReportBId] = useState<string>('');

  // Conflict resolution chosen field values
  const [selectedFieldSources, setSelectedFieldSources] = useState<Record<string, 'A' | 'B'>>({});
  const [customNotes, setCustomNotes] = useState<string>('');
  const [resolutionSuccessMessage, setResolutionSuccessMessage] = useState<string | null>(null);

  // Filter flagged reports
  const flaggedReports = useMemo(() => {
    return reports.filter(r => 
      r.status === 'DUPLICATE_FLAGGED' && 
      (filterType === 'ALL' || r.type === filterType) &&
      (r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
       r.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
       r.id.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [reports, filterType, searchQuery]);

  // Sync with selectedReportId prop
  useEffect(() => {
    if (selectedReportId) {
      setActiveReportId(selectedReportId);
      setActiveTab('queue');
    }
  }, [selectedReportId]);

  // If activeReportId is null or invalid, pick first flagged report
  useEffect(() => {
    if (flaggedReports.length > 0) {
      if (!activeReportId || !reports.some(r => r.id === activeReportId)) {
        setActiveReportId(flaggedReports[0].id);
      }
    } else if (!reports.some(r => r.id === activeReportId)) {
      setActiveReportId(null);
    }
  }, [flaggedReports, activeReportId, reports]);

  const activeReport = reports.find(r => r.id === activeReportId);

  // Potential duplicate candidate reports for active report
  const candidateDuplicates = useMemo(() => {
    if (!activeReport) return [];
    
    // 1. Direct flagged duplicates
    const directIds = activeReport.potentialDuplicates || [];
    const directMatches = reports.filter(r => directIds.includes(r.id) && r.id !== activeReport.id);

    // 2. Fuzzy/Same type matches in case direct IDs were missing
    const fallbackMatches = reports.filter(r => 
      r.id !== activeReport.id && 
      r.status !== 'MERGED' &&
      r.type === activeReport.type && 
      !directMatches.some(m => m.id === r.id)
    );

    return [...directMatches, ...fallbackMatches];
  }, [activeReport, reports]);

  // Set default compareTargetId whenever activeReport or candidates change
  useEffect(() => {
    if (candidateDuplicates.length > 0) {
      if (!compareTargetId || !candidateDuplicates.some(c => c.id === compareTargetId)) {
        setCompareTargetId(candidateDuplicates[0].id);
      }
    } else {
      setCompareTargetId(null);
    }
  }, [candidateDuplicates, compareTargetId]);

  const targetReport = reports.find(r => r.id === compareTargetId);

  const sourceA = activeReport ? sources.find(s => s.id === activeReport.sourceId) : undefined;
  const sourceB = targetReport ? sources.find(s => s.id === targetReport.sourceId) : undefined;

  // Initialize selected field sources when active pair changes
  useEffect(() => {
    if (activeReport && targetReport) {
      const trustA = sourceA?.trustScore ?? 50;
      const trustB = sourceB?.trustScore ?? 50;
      const defaultSource = trustA >= trustB ? 'A' : 'B';

      const initial: Record<string, 'A' | 'B'> = {
        title: defaultSource,
        location: defaultSource
      };

      // Combine detail keys
      const allDetailKeys = Array.from(new Set([
        ...Object.keys(activeReport.details || {}),
        ...Object.keys(targetReport.details || {})
      ]));

      allDetailKeys.forEach(k => {
        const hasA = activeReport.details?.[k] !== undefined;
        const hasB = targetReport.details?.[k] !== undefined;
        if (hasA && !hasB) initial[k] = 'A';
        else if (!hasA && hasB) initial[k] = 'B';
        else initial[k] = defaultSource;
      });

      setSelectedFieldSources(initial);
      setCustomNotes(`Reconciled and merged reports ${activeReport.id} and ${targetReport.id}. Weighted by ${trustA >= trustB ? sourceA?.name : sourceB?.name} trust score.`);
    }
  }, [activeReport?.id, targetReport?.id, sourceA?.trustScore, sourceB?.trustScore]);

  // Handle auto-resolving conflicts based on highest trust source
  const handleAutoResolveByTrust = () => {
    if (!activeReport || !targetReport) return;
    const trustA = sourceA?.trustScore ?? 50;
    const trustB = sourceB?.trustScore ?? 50;
    const winner = trustA >= trustB ? 'A' : 'B';

    const updated: Record<string, 'A' | 'B'> = {
      title: winner,
      location: winner
    };

    const allDetailKeys = Array.from(new Set([
      ...Object.keys(activeReport.details || {}),
      ...Object.keys(targetReport.details || {})
    ]));

    allDetailKeys.forEach(k => {
      const hasA = activeReport.details?.[k] !== undefined;
      const hasB = targetReport.details?.[k] !== undefined;
      if (hasA && !hasB) updated[k] = 'A';
      else if (!hasA && hasB) updated[k] = 'B';
      else updated[k] = winner;
    });

    setSelectedFieldSources(updated);
  };

  // Swap primary and candidate
  const handleSwapRecords = () => {
    if (activeReportId && compareTargetId) {
      const temp = activeReportId;
      setActiveReportId(compareTargetId);
      setCompareTargetId(temp);
    }
  };

  // Compute reconciled Golden Record preview
  const reconciledPreview = useMemo(() => {
    if (!activeReport || !targetReport) return null;

    const chosenTitle = selectedFieldSources.title === 'A' ? activeReport.title : targetReport.title;
    const chosenLocation = selectedFieldSources.location === 'A' ? activeReport.location : targetReport.location;

    const mergedDetails: Record<string, any> = {};
    const allDetailKeys = Array.from(new Set([
      ...Object.keys(activeReport.details || {}),
      ...Object.keys(targetReport.details || {})
    ]));

    allDetailKeys.forEach(key => {
      const choice = selectedFieldSources[key];
      if (choice === 'A' && activeReport.details?.[key] !== undefined) {
        mergedDetails[key] = activeReport.details[key];
      } else if (choice === 'B' && targetReport.details?.[key] !== undefined) {
        mergedDetails[key] = targetReport.details[key];
      } else if (activeReport.details?.[key] !== undefined) {
        mergedDetails[key] = activeReport.details[key];
      } else if (targetReport.details?.[key] !== undefined) {
        mergedDetails[key] = targetReport.details[key];
      }
    });

    return {
      type: activeReport.type,
      title: chosenTitle,
      location: chosenLocation,
      details: mergedDetails,
      contributingReports: [activeReport.id, targetReport.id],
      resolutionNotes: customNotes
    };
  }, [activeReport, targetReport, selectedFieldSources, customNotes]);

  // Execute merge
  const handleConfirmMerge = () => {
    if (!activeReport || !targetReport || !reconciledPreview) return;

    resolveDuplicate(activeReport.id, [targetReport.id], reconciledPreview);
    setResolutionSuccessMessage(`Successfully merged ${activeReport.id} and ${targetReport.id} into Golden Record!`);
    setTimeout(() => setResolutionSuccessMessage(null), 4000);

    // Pick next available flagged report
    const nextFlagged = flaggedReports.find(r => r.id !== activeReport.id && r.id !== targetReport.id);
    if (nextFlagged) {
      setActiveReportId(nextFlagged.id);
    } else {
      setActiveReportId(null);
      setCompareTargetId(null);
    }
  };

  // Mark as separate / false duplicate
  const handleDismissAsSeparate = () => {
    if (!activeReport || !targetReport) return;

    dismissDuplicate(activeReport.id, targetReport.id);
    setResolutionSuccessMessage(`Marked ${activeReport.id} and ${targetReport.id} as distinct separate incidents.`);
    setTimeout(() => setResolutionSuccessMessage(null), 4000);

    const nextFlagged = flaggedReports.find(r => r.id !== activeReport.id);
    if (nextFlagged) {
      setActiveReportId(nextFlagged.id);
    } else {
      setActiveReportId(null);
      setCompareTargetId(null);
    }
  };

  // Manual comparison launcher
  const handleStartManualCompare = () => {
    if (manualReportAId && manualReportBId && manualReportAId !== manualReportBId) {
      setActiveReportId(manualReportAId);
      setCompareTargetId(manualReportBId);
      setActiveTab('queue');
    }
  };

  // Calculate conflict count
  const conflictCount = useMemo(() => {
    if (!activeReport || !targetReport) return 0;
    let count = 0;
    if (activeReport.title !== targetReport.title) count++;
    if (activeReport.location !== targetReport.location) count++;

    const allKeys = Array.from(new Set([
      ...Object.keys(activeReport.details || {}),
      ...Object.keys(targetReport.details || {})
    ]));

    allKeys.forEach(k => {
      const valA = activeReport.details?.[k];
      const valB = targetReport.details?.[k];
      if (valA !== undefined && valB !== undefined && String(valA) !== String(valB)) {
        count++;
      }
    });

    return count;
  }, [activeReport, targetReport]);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header & Tabs */}
      <header className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <GitMerge className="w-6 h-6 text-indigo-600" />
            Resolution Center
          </h2>
          <p className="text-slate-500 mt-0.5 text-sm">
            Cross-examine conflicting emergency feeds, compare differences, and merge into verified Golden Records.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-xl border border-slate-300/60">
          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'queue'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            Duplicate Queue
            <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              {flaggedReports.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('manual')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'manual'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-500" />
            Manual Compare
          </button>

          <button
            onClick={() => setActiveTab('golden_records')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'golden_records'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Golden Records
            <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              {goldenRecords.length}
            </span>
          </button>
        </div>
      </header>

      {/* Success Banner */}
      <AnimatePresence>
        {resolutionSuccessMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-800 text-sm font-medium shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{resolutionSuccessMessage}</span>
            </div>
            <button 
              onClick={() => setResolutionSuccessMessage(null)}
              className="text-xs text-emerald-700 hover:text-emerald-900 underline font-semibold"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB 1: DUPLICATE QUEUE & INTERACTIVE COMPARE */}
      {activeTab === 'queue' && (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Column: Duplicate Queue List */}
          <div className="w-full lg:w-80 shrink-0 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Flagged for Review ({flaggedReports.length})
              </h3>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Types</option>
                <option value="MISSING_PERSON">Missing Persons</option>
                <option value="INCIDENT">Incidents</option>
                <option value="RESOURCE_REQUEST">Resources</option>
              </select>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search flagged cases..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-2.5 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
              {flaggedReports.map((report) => {
                const isSelected = activeReportId === report.id;
                const source = sources.find(s => s.id === report.sourceId);
                const hasDupeCandidates = (report.potentialDuplicates && report.potentialDuplicates.length > 0);

                return (
                  <button
                    key={report.id}
                    onClick={() => {
                      setActiveReportId(report.id);
                      if (onSelectReportId) onSelectReportId(report.id);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all relative ${
                      isSelected
                        ? 'bg-indigo-50/50 border-indigo-500 shadow-sm ring-1 ring-indigo-500'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-semibold text-slate-900 text-sm line-clamp-1">
                        {report.title}
                      </span>
                      <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        {report.type.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center text-xs text-slate-500 gap-1.5 mb-2">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{report.location}</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100 text-slate-500">
                      <div className="flex items-center gap-1 truncate max-w-[140px]">
                        <span className="font-medium text-slate-700">{source?.name || 'Unknown'}</span>
                      </div>
                      <span className="flex items-center gap-1 font-semibold text-indigo-600 bg-indigo-50/80 px-2 py-0.5 rounded">
                        <Copy className="w-2.5 h-2.5" />
                        {hasDupeCandidates ? `${report.potentialDuplicates?.length} Match` : 'Cross-Match'}
                      </span>
                    </div>
                  </button>
                );
              })}

              {flaggedReports.length === 0 && (
                <div className="p-8 text-center bg-white border border-dashed border-slate-200 rounded-xl">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-800">No Flagged Duplicates</p>
                  <p className="text-xs text-slate-500 mt-1">All incoming emergency records are reconciled and verified.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: In-Depth Compare & Resolution Workstation */}
          <div className="flex-1 min-w-0">
            {activeReport && targetReport ? (
              <div className="space-y-6">
                {/* Comparison Control Bar */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                        <ArrowRightLeft className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                          Comparing Potential Duplicate Records
                          <span className="text-xs font-semibold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                            {conflictCount} {conflictCount === 1 ? 'Difference' : 'Differences'} Detected
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500">
                          Inspect discrepancies between reporting agencies, select canonical values, and compile the Golden Record.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={handleSwapRecords}
                        title="Swap primary and secondary records"
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                        Swap Sides
                      </button>
                      <button
                        onClick={handleAutoResolveByTrust}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        Auto-Resolve by Trust
                      </button>
                    </div>
                  </div>

                  {/* Candidate Switcher if multiple duplicates exist */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs font-medium text-slate-500">Comparing with candidate:</span>
                    {candidateDuplicates.map((cand, idx) => {
                      const candSource = sources.find(s => s.id === cand.sourceId);
                      const isSelected = cand.id === compareTargetId;
                      return (
                        <button
                          key={cand.id}
                          onClick={() => setCompareTargetId(cand.id)}
                          className={`text-xs px-2.5 py-1 rounded-md font-medium transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {cand.id} ({candSource?.name || 'Source'})
                        </button>
                      );
                    })}

                    {/* Quick selector to pair with any other record */}
                    <div className="ml-auto flex items-center gap-1.5 text-xs">
                      <span className="text-slate-400">or compare against:</span>
                      <select
                        value={compareTargetId || ''}
                        onChange={(e) => setCompareTargetId(e.target.value)}
                        className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-700 focus:outline-none"
                      >
                        {reports
                          .filter(r => r.id !== activeReport.id)
                          .map(r => (
                            <option key={r.id} value={r.id}>
                              {r.id}: {r.title.slice(0, 30)}...
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Side-by-Side Dual Source Header Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Record A (Primary) */}
                  <div className="bg-white border-2 border-indigo-200 rounded-xl p-4 shadow-xs relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                        Record A (Primary)
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-500">{activeReport.id}</span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-base">{activeReport.title}</h4>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {new Date(activeReport.timestamp).toLocaleString()}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className={`w-4 h-4 ${sourceA && sourceA.trustScore > 80 ? 'text-emerald-600' : 'text-amber-500'}`} />
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{sourceA?.name || 'Agency'}</p>
                          <p className="text-[10px] text-slate-500 uppercase">{sourceA?.type.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-900">{sourceA?.trustScore}%</span>
                        <p className="text-[10px] text-slate-400 font-medium">Trust Score</p>
                      </div>
                    </div>
                  </div>

                  {/* Record B (Duplicate Candidate) */}
                  <div className="bg-white border-2 border-amber-200 rounded-xl p-4 shadow-xs relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                        Record B (Comparison)
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-500">{targetReport.id}</span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-base">{targetReport.title}</h4>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {new Date(targetReport.timestamp).toLocaleString()}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className={`w-4 h-4 ${sourceB && sourceB.trustScore > 80 ? 'text-emerald-600' : 'text-amber-500'}`} />
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{sourceB?.name || 'Agency'}</p>
                          <p className="text-[10px] text-slate-500 uppercase">{sourceB?.type.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-900">{sourceB?.trustScore}%</span>
                        <p className="text-[10px] text-slate-400 font-medium">Trust Score</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Field-by-Field Diff Matrix (The Core Compare Tool) */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Attribute Comparison & Field Reconciler</h4>
                      <p className="text-xs text-slate-500">
                        Click on the value you wish to retain for the canonical Golden Record.
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                      Green = Match • Amber = Divergent Values
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 text-sm">
                    {/* Title Row */}
                    <div className="p-4 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-xs uppercase tracking-wider text-slate-600">
                          Incident Title / Name
                        </span>
                        {activeReport.title === targetReport.title ? (
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded flex items-center gap-1">
                            <Check className="w-3 h-3" /> Exact Match
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Conflicting Name
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <button
                          onClick={() => setSelectedFieldSources(prev => ({ ...prev, title: 'A' }))}
                          className={`p-3 rounded-lg text-left border transition-all ${
                            selectedFieldSources.title === 'A'
                              ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-500">Source A ({sourceA?.name})</span>
                            {selectedFieldSources.title === 'A' && (
                              <span className="text-indigo-700 font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> Selected
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-slate-900">{activeReport.title}</p>
                        </button>

                        <button
                          onClick={() => setSelectedFieldSources(prev => ({ ...prev, title: 'B' }))}
                          className={`p-3 rounded-lg text-left border transition-all ${
                            selectedFieldSources.title === 'B'
                              ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-500">Source B ({sourceB?.name})</span>
                            {selectedFieldSources.title === 'B' && (
                              <span className="text-indigo-700 font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> Selected
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-slate-900">{targetReport.title}</p>
                        </button>
                      </div>
                    </div>

                    {/* Location Row */}
                    <div className="p-4 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-xs uppercase tracking-wider text-slate-600">
                          Reported Location
                        </span>
                        {activeReport.location === targetReport.location ? (
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded flex items-center gap-1">
                            <Check className="w-3 h-3" /> Exact Location Match
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Location Divergence
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <button
                          onClick={() => setSelectedFieldSources(prev => ({ ...prev, location: 'A' }))}
                          className={`p-3 rounded-lg text-left border transition-all ${
                            selectedFieldSources.location === 'A'
                              ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-500">Source A ({sourceA?.name})</span>
                            {selectedFieldSources.location === 'A' && (
                              <span className="text-indigo-700 font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> Selected
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-slate-900 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {activeReport.location}
                          </p>
                        </button>

                        <button
                          onClick={() => setSelectedFieldSources(prev => ({ ...prev, location: 'B' }))}
                          className={`p-3 rounded-lg text-left border transition-all ${
                            selectedFieldSources.location === 'B'
                              ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-500">Source B ({sourceB?.name})</span>
                            {selectedFieldSources.location === 'B' && (
                              <span className="text-indigo-700 font-bold flex items-center gap-1">
                                <Check className="w-3 h-3" /> Selected
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-slate-900 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {targetReport.location}
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Detailed Attributes Diff Rows */}
                    {Array.from(new Set([
                      ...Object.keys(activeReport.details || {}),
                      ...Object.keys(targetReport.details || {})
                    ])).map((key) => {
                      const valA = activeReport.details?.[key];
                      const valB = targetReport.details?.[key];
                      const isIdentical = valA !== undefined && valB !== undefined && String(valA) === String(valB);
                      const isMissingInOne = valA === undefined || valB === undefined;

                      return (
                        <div key={key} className="p-4 hover:bg-slate-50/50 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-xs uppercase tracking-wider text-slate-600">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </span>
                            {isIdentical ? (
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded flex items-center gap-1">
                                <Check className="w-3 h-3" /> Match
                              </span>
                            ) : isMissingInOne ? (
                              <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded flex items-center gap-1">
                                <Info className="w-3 h-3" /> Unique Attribute
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> Value Conflict
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <button
                              disabled={valA === undefined}
                              onClick={() => setSelectedFieldSources(prev => ({ ...prev, [key]: 'A' }))}
                              className={`p-3 rounded-lg text-left border transition-all ${
                                valA === undefined
                                  ? 'bg-slate-50 border-dashed border-slate-200 text-slate-400 cursor-not-allowed'
                                  : selectedFieldSources[key] === 'A'
                                  ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-semibold text-slate-500">Record A</span>
                                {selectedFieldSources[key] === 'A' && valA !== undefined && (
                                  <span className="text-indigo-700 font-bold flex items-center gap-1">
                                    <Check className="w-3 h-3" /> Selected
                                  </span>
                                )}
                              </div>
                              <p className="font-medium text-slate-900">
                                {valA !== undefined ? String(valA) : <span className="italic text-xs">Not recorded in Source A</span>}
                              </p>
                            </button>

                            <button
                              disabled={valB === undefined}
                              onClick={() => setSelectedFieldSources(prev => ({ ...prev, [key]: 'B' }))}
                              className={`p-3 rounded-lg text-left border transition-all ${
                                valB === undefined
                                  ? 'bg-slate-50 border-dashed border-slate-200 text-slate-400 cursor-not-allowed'
                                  : selectedFieldSources[key] === 'B'
                                  ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-semibold text-slate-500">Record B</span>
                                {selectedFieldSources[key] === 'B' && valB !== undefined && (
                                  <span className="text-indigo-700 font-bold flex items-center gap-1">
                                    <Check className="w-3 h-3" /> Selected
                                  </span>
                                )}
                              </div>
                              <p className="font-medium text-slate-900">
                                {valB !== undefined ? String(valB) : <span className="italic text-xs">Not recorded in Source B</span>}
                              </p>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Golden Record Synthesis Preview & Final Merge Action */}
                {reconciledPreview && (
                  <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 text-white rounded-2xl p-6 shadow-md border border-indigo-500/30">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-800/40">
                      <div>
                        <span className="text-[10px] font-bold tracking-widest text-indigo-300 uppercase px-2 py-0.5 bg-indigo-500/20 rounded border border-indigo-400/30">
                          Reconciled Golden Record Output
                        </span>
                        <h4 className="text-lg font-bold text-white mt-1.5 flex items-center gap-2">
                          {reconciledPreview.title}
                        </h4>
                        <p className="text-xs text-indigo-200 flex items-center gap-1.5 mt-0.5">
                          <MapPin className="w-3 h-3 text-indigo-400" />
                          {reconciledPreview.location}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <p className="text-xs text-indigo-200 font-medium">Merged Provenance</p>
                          <p className="text-[11px] font-mono text-indigo-300 font-semibold">
                            {reconciledPreview.contributingReports.join(' + ')}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="my-4">
                      <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2">
                        Merged Key Attributes
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        {Object.entries(reconciledPreview.details).map(([k, v]) => (
                          <div key={k} className="bg-white/5 border border-white/10 rounded-lg p-2.5">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              {k.replace(/([A-Z])/g, ' $1').trim()}
                            </span>
                            <span className="text-xs font-semibold text-white truncate block mt-0.5">
                              {String(v)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mb-5">
                      <label className="text-xs font-semibold text-indigo-300 uppercase tracking-wider block mb-1.5">
                        Resolution Audit Log & Notes
                      </label>
                      <input
                        type="text"
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        placeholder="Add operator notes about why conflicts were resolved this way..."
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-indigo-800/40">
                      <button
                        onClick={handleDismissAsSeparate}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-300 bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        <Split className="w-3.5 h-3.5 text-slate-300" />
                        Mark as Separate (False Duplicate)
                      </button>

                      <button
                        onClick={handleConfirmMerge}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-500 hover:bg-indigo-600 transition-colors shadow-sm"
                      >
                        <GitMerge className="w-4 h-4 text-white" />
                        Merge & Generate Golden Record
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl bg-white p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                  <ArrowRightLeft className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Select a Record Pair to Compare</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Choose a flagged case from the left panel, or switch to Manual Compare to test any two records across the database.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL COMPARE MODE */}
      {activeTab === 'manual' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <ArrowRightLeft className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Custom Side-by-Side Comparison</h3>
              <p className="text-xs text-slate-500 mt-1">
                Select any two emergency records from the database to compare their attributes, examine conflicting info, and optionally merge them.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                  Select Record 1 (Primary)
                </label>
                <select
                  value={manualReportAId}
                  onChange={(e) => setManualReportAId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">-- Choose first report --</option>
                  {reports.map(r => (
                    <option key={r.id} value={r.id}>
                      [{r.id}] {r.type}: {r.title.slice(0, 32)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                  Select Record 2 (To Compare Against)
                </label>
                <select
                  value={manualReportBId}
                  onChange={(e) => setManualReportBId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">-- Choose second report --</option>
                  {reports
                    .filter(r => r.id !== manualReportAId)
                    .map(r => (
                      <option key={r.id} value={r.id}>
                        [{r.id}] {r.type}: {r.title.slice(0, 32)}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="text-center">
              <button
                disabled={!manualReportAId || !manualReportBId || manualReportAId === manualReportBId}
                onClick={handleStartManualCompare}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-2 mx-auto"
              >
                <ArrowRightLeft className="w-4 h-4" />
                Launch Full Comparison
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GOLDEN RECORDS MASTER LIST */}
      {activeTab === 'golden_records' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Verified Golden Records ({goldenRecords.length})</h3>
              <p className="text-xs text-slate-500">
                Single authoritative master records formed through multi-source deduplication and cross-agency conflict resolution.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goldenRecords.map(gr => (
              <div key={gr.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      {gr.id}
                    </span>
                    <h4 className="font-bold text-slate-900 text-base mt-1.5">{gr.title}</h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 uppercase">
                    {gr.type.replace('_', ' ')}
                  </span>
                </div>

                <p className="text-xs text-slate-600 flex items-center gap-1 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {gr.location}
                </p>

                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs space-y-1.5 mb-3">
                  <span className="font-bold text-[10px] uppercase text-slate-400 tracking-wider block">
                    Reconciled Attributes
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {Object.entries(gr.details).map(([k, v]) => (
                      <div key={k} className="truncate">
                        <span className="text-slate-500">{k}: </span>
                        <span className="font-medium text-slate-800">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {gr.resolutionNotes && (
                  <p className="text-[11px] text-slate-500 italic bg-amber-50/60 p-2 rounded border border-amber-100 mb-3">
                    <strong>Audit Trail:</strong> {gr.resolutionNotes}
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  <span>Contributing: {gr.contributingReports.join(', ')}</span>
                  <span>Updated: {new Date(gr.lastUpdated).toLocaleDateString()}</span>
                </div>
              </div>
            ))}

            {goldenRecords.length === 0 && (
              <div className="col-span-2 p-12 text-center bg-white border border-dashed border-slate-200 rounded-xl">
                <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">No Golden Records Yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Resolve and merge duplicate cases from the Duplicate Queue to produce canonical records.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
