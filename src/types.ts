export type SourceType = 'HOSPITAL' | 'RESCUE_TEAM' | 'GOV_AGENCY' | 'NGO' | 'VOLUNTEER';
export type ReportType = 'MISSING_PERSON' | 'INCIDENT' | 'RESOURCE_REQUEST';
export type ReportStatus = 'PENDING' | 'RESOLVED' | 'DUPLICATE_FLAGGED' | 'MERGED';
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  trustScore: number; // 0 to 100
}

export interface Report {
  id: string;
  type: ReportType;
  sourceId: string;
  timestamp: string;
  location: string;
  title: string;
  details: Record<string, string | number | boolean>;
  status: ReportStatus;
  confidence: ConfidenceLevel;
  potentialDuplicates?: string[]; // Array of Report IDs
  mergedInto?: string; // ID of the Golden Record
  isEmergency?: boolean;
}

export interface GoldenRecord {
  id: string;
  type: ReportType;
  title: string;
  location: string;
  details: Record<string, string | number | boolean>;
  contributingReports: string[]; // IDs of reports merged into this
  lastUpdated: string;
  resolutionNotes?: string;
}

export interface EmergencyNotification {
  id: string;
  title: string;
  message: string;
  sourceLabel: string;
  timestamp: string;
  isEmergency: boolean;
  reportId?: string;
}

export interface IntakeHistoryPoint {
  time: string;
  total: number;
  emergencies: number;
  duplicates: number;
  resolved: number;
}
