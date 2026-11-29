/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './views/DashboardView';
import { ReportsView } from './views/ReportsView';
import { ResolutionView } from './views/ResolutionView';
import { SourcesView } from './views/SourcesView';
import { mockReports, mockSources, mockGoldenRecords, generateRandomReport } from './data';
import { Report, GoldenRecord } from './types';

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [reports, setReports] = useState<Report[]>(mockReports);
  const [goldenRecords, setGoldenRecords] = useState<GoldenRecord[]>(mockGoldenRecords);
  const [selectedReportIdForResolution, setSelectedReportIdForResolution] = useState<string | undefined>();
  const [isLiveStreamActive, setIsLiveStreamActive] = useState(true);

  // Live data stream simulation
  useEffect(() => {
    if (!isLiveStreamActive) return;

    const intervalId = setInterval(() => {
      setReports(prev => {
        const { newReport, updatedExisting } = generateRandomReport(mockSources, prev);
        let updated = [newReport, ...prev];
        if (updatedExisting) {
          updated = updated.map(r => r.id === updatedExisting.id ? updatedExisting : r);
        }
        
        // Cap at 120 reports, while protecting flagged and benchmark records from truncation
        if (updated.length > 120) {
          const flaggedOrMerged = updated.filter(r => r.status === 'DUPLICATE_FLAGGED' || r.id.startsWith('REP_00'));
          const standardReports = updated.filter(r => r.status !== 'DUPLICATE_FLAGGED' && !r.id.startsWith('REP_00'));
          const keepCount = Math.max(0, 120 - flaggedOrMerged.length);
          updated = [...flaggedOrMerged, ...standardReports.slice(0, keepCount)];
        }
        return updated;
      });
    }, 1200); // 1.2s cadence to balance lively streaming with UI stability

    return () => clearInterval(intervalId);
  }, [isLiveStreamActive]);

  const handleResolveRequest = (reportId: string) => {
    setSelectedReportIdForResolution(reportId);
    setCurrentView('resolution');
  };

  const handleMergeDuplicate = (
    primaryId: string, 
    duplicateIds: string[], 
    reconciledData?: Partial<GoldenRecord>
  ) => {
    const primaryReport = reports.find(r => r.id === primaryId);
    if (!primaryReport) return;

    // Create a golden record with reconciled attributes
    const newGoldenRecord: GoldenRecord = {
      id: `GR_${Math.random().toString(36).substr(2, 7).toUpperCase()}`,
      type: reconciledData?.type || primaryReport.type,
      title: reconciledData?.title || primaryReport.title,
      location: reconciledData?.location || primaryReport.location,
      details: reconciledData?.details || primaryReport.details,
      contributingReports: [primaryId, ...duplicateIds],
      lastUpdated: new Date().toISOString(),
      resolutionNotes: reconciledData?.resolutionNotes || 'Merged via Resolution Center'
    };

    setGoldenRecords(prev => [newGoldenRecord, ...prev]);

    // Update report statuses to MERGED
    setReports(prev => prev.map(r => {
      if (r.id === primaryId || duplicateIds.includes(r.id)) {
        return {
          ...r,
          status: 'MERGED' as const,
          mergedInto: newGoldenRecord.id
        };
      }
      return r;
    }));
  };

  const handleDismissDuplicate = (reportIdA: string, reportIdB: string) => {
    setReports(prev => prev.map(r => {
      if (r.id === reportIdA) {
        const remaining = (r.potentialDuplicates || []).filter(id => id !== reportIdB);
        return {
          ...r,
          potentialDuplicates: remaining,
          status: remaining.length === 0 ? 'RESOLVED' as const : r.status
        };
      }
      if (r.id === reportIdB) {
        const remaining = (r.potentialDuplicates || []).filter(id => id !== reportIdA);
        return {
          ...r,
          potentialDuplicates: remaining,
          status: remaining.length === 0 ? 'RESOLVED' as const : r.status
        };
      }
      return r;
    }));
  };

  const flaggedCount = reports.filter(r => r.status === 'DUPLICATE_FLAGGED').length;

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView}
        flaggedCount={flaggedCount}
        goldenRecordsCount={goldenRecords.length}
        isLiveStreamActive={isLiveStreamActive}
        onToggleLiveStream={() => setIsLiveStreamActive(prev => !prev)}
      />
      
      <main className="flex-1 overflow-y-auto">
        {currentView === 'dashboard' && (
          <DashboardView reports={reports} sources={mockSources} />
        )}
        {currentView === 'reports' && (
          <ReportsView 
            reports={reports} 
            sources={mockSources} 
            onResolve={handleResolveRequest}
          />
        )}
        {currentView === 'resolution' && (
          <ResolutionView 
            reports={reports} 
            sources={mockSources} 
            goldenRecords={goldenRecords}
            resolveDuplicate={handleMergeDuplicate}
            dismissDuplicate={handleDismissDuplicate}
            selectedReportId={selectedReportIdForResolution}
            onSelectReportId={setSelectedReportIdForResolution}
          />
        )}
        {currentView === 'sources' && (
          <SourcesView sources={mockSources} />
        )}
      </main>
    </div>
  );
}
