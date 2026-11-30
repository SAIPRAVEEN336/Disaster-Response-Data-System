/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { EmergencyNotifications } from './components/EmergencyNotifications';
import { DashboardView, ActiveEmergencyState } from './views/DashboardView';
import { ReportsView } from './views/ReportsView';
import { ResolutionView } from './views/ResolutionView';
import { SourcesView } from './views/SourcesView';
import {
  mockReports,
  mockSources,
  mockGoldenRecords,
  generateRandomReport,
  parseUploadedDataFile,
  createEmergencyTestReport,
  isEmergencyReport,
} from './data';
import { Report, GoldenRecord, EmergencyNotification, IntakeHistoryPoint } from './types';
import { SpeedInsights } from '@vercel/speed-insights/react';

const buildHistorySnapshot = (list: Report[]): IntakeHistoryPoint => ({
  time: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  total: list.length,
  emergencies: list.filter((r) => isEmergencyReport(r)).length,
  duplicates: list.filter((r) => r.status === 'DUPLICATE_FLAGGED').length,
  resolved: list.filter((r) => r.status === 'RESOLVED' || r.status === 'MERGED').length,
});

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [reports, setReports] = useState<Report[]>(mockReports);
  const [goldenRecords, setGoldenRecords] = useState<GoldenRecord[]>(mockGoldenRecords);
  const [selectedReportIdForResolution, setSelectedReportIdForResolution] = useState<string | undefined>();
  const [isLiveStreamActive, setIsLiveStreamActive] = useState(true);
  const [notifications, setNotifications] = useState<EmergencyNotification[]>([]);
  const [activeEmergency, setActiveEmergency] = useState<ActiveEmergencyState | null>(null);
  const [intakeHistory, setIntakeHistory] = useState<IntakeHistoryPoint[]>(() => [
    buildHistorySnapshot(mockReports),
  ]);

  const reportsRef = useRef<Report[]>(reports);
  reportsRef.current = reports;

  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    setIntakeHistory((prev) => [...prev.slice(-19), buildHistorySnapshot(reports)]);
  }, [reports]);

  const emergencyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notificationTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (notificationTimeoutsRef.current[id]) {
      clearTimeout(notificationTimeoutsRef.current[id]);
      delete notificationTimeoutsRef.current[id];
    }
  }, []);

  const pushNotification = useCallback(
    (payload: Omit<EmergencyNotification, 'id'>) => {
      const id = `NOTIF_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const entry: EmergencyNotification = { id, ...payload };

      setNotifications((prev) => [entry, ...prev].slice(0, 4));

      notificationTimeoutsRef.current[id] = setTimeout(() => {
        dismissNotification(id);
      }, 10000);
    },
    [dismissNotification]
  );

  const triggerEmergencyAlert = useCallback(
    (title: string, message: string, sourceLabel: string, count: number, reportId?: string) => {
      const timestamp = new Date().toISOString();

      setActiveEmergency({
        id: `ALERT_${Date.now()}`,
        title,
        sourceLabel,
        timestamp,
        count,
      });

      if (emergencyTimeoutRef.current) {
        clearTimeout(emergencyTimeoutRef.current);
      }
      emergencyTimeoutRef.current = setTimeout(() => {
        setActiveEmergency(null);
      }, 15000);

      pushNotification({
        title: 'Emergency Data Alert',
        message,
        sourceLabel,
        timestamp,
        isEmergency: true,
        reportId,
      });
    },
    [pushNotification]
  );

  const handleAcknowledgeEmergency = useCallback(() => {
    if (emergencyTimeoutRef.current) {
      clearTimeout(emergencyTimeoutRef.current);
      emergencyTimeoutRef.current = null;
    }
    setActiveEmergency(null);
  }, []);

  useEffect(() => {
    return () => {
      if (emergencyTimeoutRef.current) {
        clearTimeout(emergencyTimeoutRef.current);
      }
      Object.values(notificationTimeoutsRef.current).forEach(clearTimeout);
    };
  }, []);

  // Live data stream simulation
  useEffect(() => {
    if (!isLiveStreamActive) return;

    const intervalId = setInterval(() => {
      const current = reportsRef.current;
      const { newReport, updatedExisting } = generateRandomReport(mockSources, current);

      setReports((prev) => {
        let updated = [newReport, ...prev];
        if (updatedExisting) {
          updated = updated.map((r) => (r.id === updatedExisting.id ? updatedExisting : r));
        }

        // Cap at 120 reports, while protecting flagged and benchmark records from truncation
        if (updated.length > 120) {
          const flaggedOrMerged = updated.filter(
            (r) => r.status === 'DUPLICATE_FLAGGED' || r.id.startsWith('REP_00')
          );
          const standardReports = updated.filter(
            (r) => r.status !== 'DUPLICATE_FLAGGED' && !r.id.startsWith('REP_00')
          );
          const keepCount = Math.max(0, 120 - flaggedOrMerged.length);
          updated = [...flaggedOrMerged, ...standardReports.slice(0, keepCount)];
        }
        return updated;
      });

      if (isEmergencyReport(newReport)) {
        const srcName =
          mockSources.find((s) => s.id === newReport.sourceId)?.name || newReport.sourceId;
        triggerEmergencyAlert(
          newReport.title,
          `${newReport.title} (${newReport.location})`,
          `Live Stream · ${srcName}`,
          1,
          newReport.id
        );
      }
    }, 1200);

    return () => clearInterval(intervalId);
  }, [isLiveStreamActive, triggerEmergencyAlert]);

  const handleUploadDataFile = async (file: File) => {
    try {
      const content = await file.text();
      const { reports: importedReports, emergencyCount } = parseUploadedDataFile(
        file.name,
        content,
        mockSources
      );

      if (importedReports.length === 0) {
        pushNotification({
          title: 'Empty File Imported',
          message: `No readable records were found in "${file.name}".`,
          sourceLabel: file.name,
          timestamp: new Date().toISOString(),
          isEmergency: false,
        });
        return;
      }

      setReports((prev) => [...importedReports, ...prev]);

      if (emergencyCount > 0) {
        const firstEmergency =
          importedReports.find((r) => isEmergencyReport(r)) || importedReports[0];
        triggerEmergencyAlert(
          firstEmergency.title,
          `Detected ${emergencyCount} emergency ${
            emergencyCount === 1 ? 'record' : 'records'
          } in "${file.name}".`,
          `File Upload · ${file.name}`,
          emergencyCount,
          firstEmergency.id
        );
      } else {
        pushNotification({
          title: 'Data File Imported',
          message: `Added ${importedReports.length} standard ${
            importedReports.length === 1 ? 'record' : 'records'
          } from "${file.name}".`,
          sourceLabel: `File Upload · ${file.name}`,
          timestamp: new Date().toISOString(),
          isEmergency: false,
          reportId: importedReports[0].id,
        });
      }
    } catch {
      pushNotification({
        title: 'File Read Failed',
        message: `Could not read "${file.name}". Please upload a valid JSON, CSV, or text file.`,
        sourceLabel: file.name,
        timestamp: new Date().toISOString(),
        isEmergency: true,
      });
    }
  };

  const handleTriggerEmergencyTest = () => {
    const emergencyReport = createEmergencyTestReport(mockSources);
    setReports((prev) => [emergencyReport, ...prev]);

    const srcName =
      mockSources.find((s) => s.id === emergencyReport.sourceId)?.name || emergencyReport.sourceId;
    triggerEmergencyAlert(
      emergencyReport.title,
      `${emergencyReport.title} at ${emergencyReport.location}`,
      `Incoming Feed · ${srcName}`,
      1,
      emergencyReport.id
    );
  };

  const handleResolveRequest = (reportId: string) => {
    setSelectedReportIdForResolution(reportId);
    setCurrentView('resolution');
  };

  const handleMergeDuplicate = (
    primaryId: string,
    duplicateIds: string[],
    reconciledData?: Partial<GoldenRecord>
  ) => {
    const primaryReport = reports.find((r) => r.id === primaryId);
    if (!primaryReport) return;

    const newGoldenRecord: GoldenRecord = {
      id: `GR_${Math.random().toString(36).substr(2, 7).toUpperCase()}`,
      type: reconciledData?.type || primaryReport.type,
      title: reconciledData?.title || primaryReport.title,
      location: reconciledData?.location || primaryReport.location,
      details: reconciledData?.details || primaryReport.details,
      contributingReports: [primaryId, ...duplicateIds],
      lastUpdated: new Date().toISOString(),
      resolutionNotes: reconciledData?.resolutionNotes || 'Merged via Resolution Center',
    };

    setGoldenRecords((prev) => [newGoldenRecord, ...prev]);

    setReports((prev) =>
      prev.map((r) => {
        if (r.id === primaryId || duplicateIds.includes(r.id)) {
          return {
            ...r,
            status: 'MERGED' as const,
            mergedInto: newGoldenRecord.id,
          };
        }
        return r;
      })
    );
  };

  const handleDismissDuplicate = (reportIdA: string, reportIdB: string) => {
    setReports((prev) =>
      prev.map((r) => {
        if (r.id === reportIdA) {
          const remaining = (r.potentialDuplicates || []).filter((id) => id !== reportIdB);
          return {
            ...r,
            potentialDuplicates: remaining,
            status: remaining.length === 0 ? ('RESOLVED' as const) : r.status,
          };
        }
        if (r.id === reportIdB) {
          const remaining = (r.potentialDuplicates || []).filter((id) => id !== reportIdA);
          return {
            ...r,
            potentialDuplicates: remaining,
            status: remaining.length === 0 ? ('RESOLVED' as const) : r.status,
          };
        }
        return r;
      })
    );
  };

  const flaggedCount = reports.filter((r) => r.status === 'DUPLICATE_FLAGGED').length;

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      <SpeedInsights />
      <EmergencyNotifications
        notifications={notifications}
        onDismiss={dismissNotification}
        onInspectReport={handleResolveRequest}
      />

      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        flaggedCount={flaggedCount}
        goldenRecordsCount={goldenRecords.length}
        isLiveStreamActive={isLiveStreamActive}
        onToggleLiveStream={() => setIsLiveStreamActive((prev) => !prev)}
      />

      <main className="flex-1 overflow-y-auto">
        {currentView === 'dashboard' && (
          <DashboardView
            reports={reports}
            sources={mockSources}
            intakeHistory={intakeHistory}
            activeEmergency={activeEmergency}
            onAcknowledgeEmergency={handleAcknowledgeEmergency}
            onUploadDataFile={handleUploadDataFile}
            onTriggerEmergencyTest={handleTriggerEmergencyTest}
          />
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
        {currentView === 'sources' && <SourcesView sources={mockSources} />}
      </main>
    </div>
  );
}
