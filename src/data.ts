import { Report, Source, GoldenRecord } from './types';

export const mockSources: Source[] = [
  { id: 'SRC_01', name: 'City General Hospital', type: 'HOSPITAL', trustScore: 95 },
  { id: 'SRC_02', name: 'Alpha Rescue Squad', type: 'RESCUE_TEAM', trustScore: 90 },
  { id: 'SRC_03', name: 'FEMA Local Node', type: 'GOV_AGENCY', trustScore: 98 },
  { id: 'SRC_04', name: 'Red Cross Field Tent A', type: 'NGO', trustScore: 85 },
  { id: 'SRC_05', name: 'Community Volunteer Net', type: 'VOLUNTEER', trustScore: 60 },
];

export const mockReports: Report[] = [
  {
    id: 'REP_001',
    type: 'MISSING_PERSON',
    sourceId: 'SRC_01',
    timestamp: '2026-08-15T09:30:00Z',
    location: 'Sector 4, Main St. Clinic',
    title: 'Missing Child: John Doe (8 yrs)',
    details: {
      firstName: 'John',
      lastName: 'Doe',
      age: 8,
      clothing: 'Red t-shirt, blue jeans',
      lastSeen: 'Near the collapsed river bridge',
      medicalStatus: 'Mild hypothermia, stable'
    },
    status: 'DUPLICATE_FLAGGED',
    confidence: 'HIGH',
    potentialDuplicates: ['REP_004']
  },
  {
    id: 'REP_004',
    type: 'MISSING_PERSON',
    sourceId: 'SRC_05',
    timestamp: '2026-08-15T09:45:00Z',
    location: 'Sector 4, Riverside Footpath',
    title: 'Lost Boy: Johnny D. (approx 7-8)',
    details: {
      firstName: 'Johnny',
      lastName: 'D',
      age: 7,
      clothing: 'Red top and dark pants',
      lastSeen: 'Found crying near riverbank',
      guardianContact: 'Rescued by volunteer squad'
    },
    status: 'DUPLICATE_FLAGGED',
    confidence: 'HIGH',
    potentialDuplicates: ['REP_001']
  },
  {
    id: 'REP_002',
    type: 'INCIDENT',
    sourceId: 'SRC_02',
    timestamp: '2026-08-15T10:15:00Z',
    location: 'Downtown Square, 4th & Elm',
    title: 'Commercial Complex Partial Collapse',
    details: {
      severity: 'Critical',
      trappedEstimate: '10-15 civilians',
      structuralDamage: 'East wing compromised',
      hazards: 'Natural gas pipeline rupture suspected'
    },
    status: 'DUPLICATE_FLAGGED',
    confidence: 'HIGH',
    potentialDuplicates: ['REP_005']
  },
  {
    id: 'REP_005',
    type: 'INCIDENT',
    sourceId: 'SRC_03',
    timestamp: '2026-08-15T10:20:00Z',
    location: 'Downtown Commercial Plaza',
    title: 'Structural Collapse at Plaza Center',
    details: {
      severity: 'Critical',
      trappedEstimate: '12 trapped',
      structuralDamage: 'Multi-story collapse',
      hazards: 'Gas odor reported on-site, fire crew dispatched'
    },
    status: 'DUPLICATE_FLAGGED',
    confidence: 'HIGH',
    potentialDuplicates: ['REP_002']
  },
  {
    id: 'REP_003',
    type: 'RESOURCE_REQUEST',
    sourceId: 'SRC_04',
    timestamp: '2026-08-15T11:00:00Z',
    location: 'Shelter B, North High School',
    title: 'Urgent Medical Supplies & Oxygen',
    details: {
      itemsNeeded: 'Oxygen cylinders (x20), Sterile Bandages (x100), IV fluids',
      urgency: 'Immediate',
      recipientCount: '250 evacuees',
      contactLead: 'Dr. Sarah Lin'
    },
    status: 'DUPLICATE_FLAGGED',
    confidence: 'HIGH',
    potentialDuplicates: ['REP_006']
  },
  {
    id: 'REP_006',
    type: 'RESOURCE_REQUEST',
    sourceId: 'SRC_05',
    timestamp: '2026-08-15T11:10:00Z',
    location: 'North High Gymnasium Evacuation Center',
    title: 'O2 Cylinders & First Aid Supplies Requested',
    details: {
      itemsNeeded: 'O2 tanks (15-20), Trauma kits, Saline bags',
      urgency: 'High',
      recipientCount: '300 people in gym',
      contactLead: 'Marcus (Shelter Volunteer)'
    },
    status: 'DUPLICATE_FLAGGED',
    confidence: 'HIGH',
    potentialDuplicates: ['REP_003']
  },
  {
    id: 'REP_007',
    type: 'INCIDENT',
    sourceId: 'SRC_01',
    timestamp: '2026-08-15T11:40:00Z',
    location: 'Industrial District Substation',
    title: 'Transformer Explosion & Power Outage',
    details: {
      severity: 'Medium',
      areaAffected: 'Grid Sector 9',
      hazards: 'Downed electrical wires'
    },
    status: 'PENDING',
    confidence: 'HIGH'
  }
];

export const mockGoldenRecords: GoldenRecord[] = [
  {
    id: 'GR_ARCH_882',
    type: 'INCIDENT',
    title: 'Bridge Damage - West Arterial Highway',
    location: 'West Expressway Bridge Mile 14',
    details: {
      severity: 'High',
      trafficStatus: 'Completely Blocked',
      inspectionResult: 'Pylon structural shift detected',
      detourRoute: 'Rerouting all convoys via Route 9 bypass'
    },
    contributingReports: ['REP_ARCH_01', 'REP_ARCH_02'],
    lastUpdated: '2026-08-14T14:20:00Z',
    resolutionNotes: 'Reconciled DOT civil engineer report with Police dispatch. High confidence structural warning issued.'
  }
];

const EMERGENCY_KEYWORDS = [
  'emergency',
  'critical',
  'immediate',
  'urgent',
  'collapse',
  'trapped',
  'evacuate',
  'sos',
  'mayday',
  'gas leak',
  'rupture',
  'fire',
  'explosion',
  'flash flood',
  'mass casualty',
  'life-threatening',
];

export const hasEmergencySignal = (value: unknown): boolean => {
  if (typeof value === 'boolean') return value;
  if (value === null || value === undefined) return false;
  const text = String(value).toLowerCase();
  return EMERGENCY_KEYWORDS.some((kw) => text.includes(kw));
};

export const isEmergencyReport = (report: Report): boolean => {
  if (report.isEmergency) return true;
  if (hasEmergencySignal(report.title) || hasEmergencySignal(report.location)) {
    return true;
  }
  return Object.entries(report.details || {}).some(
    ([key, val]) =>
      key.toLowerCase().includes('emergency') ||
      key.toLowerCase().includes('severity') ||
      key.toLowerCase().includes('urgency')
        ? hasEmergencySignal(val)
        : false
  );
};

const normalizeReportType = (rawType: unknown): Report['type'] => {
  const val = String(rawType || '').toUpperCase();
  if (val.includes('MISSING') || val.includes('PERSON')) return 'MISSING_PERSON';
  if (val.includes('RESOURCE') || val.includes('SUPPLY') || val.includes('MEDICAL')) {
    return 'RESOURCE_REQUEST';
  }
  return 'INCIDENT';
};

const splitCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
};

export const parseUploadedDataFile = (
  fileName: string,
  content: string,
  sources: Source[]
): { reports: Report[]; emergencyCount: number } => {
  const trimmed = content.trim();
  if (!trimmed) {
    return { reports: [], emergencyCount: 0 };
  }

  const defaultSource = sources[0]?.id || 'SRC_01';
  const fileIndicatesEmergency = hasEmergencySignal(fileName);
  const parsedReports: Report[] = [];

  const toReport = (record: Record<string, unknown>, index: number): Report => {
    const id =
      String(record.id || record.reportId || '').trim() ||
      `FILE_${Math.random().toString(36).substring(2, 7).toUpperCase()}_${index + 1}`;
    const title =
      String(
        record.title ||
          record.incident ||
          record.event ||
          record.subject ||
          record.message ||
          record.description ||
          `Imported Record #${index + 1}`
      ).trim();
    const location = String(
      record.location || record.sector || record.area || record.address || 'Unspecified Sector'
    ).trim();
    const sourceRaw = String(record.sourceId || record.source || '').trim();
    const matchedSource =
      sources.find(
        (s) =>
          s.id.toLowerCase() === sourceRaw.toLowerCase() ||
          s.name.toLowerCase() === sourceRaw.toLowerCase()
      )?.id || defaultSource;

    const details: Record<string, string | number | boolean> = {
      importedFrom: fileName,
    };
    const skipKeys = new Set([
      'id',
      'reportId',
      'type',
      'title',
      'incident',
      'event',
      'subject',
      'location',
      'sector',
      'area',
      'address',
      'sourceId',
      'source',
      'timestamp',
      'status',
      'confidence',
    ]);

    Object.entries(record).forEach(([k, v]) => {
      if (!skipKeys.has(k) && v !== undefined && v !== null && String(v).trim() !== '') {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          details[k] = v;
        } else {
          details[k] = JSON.stringify(v);
        }
      }
    });

    const recordEmergency =
      fileIndicatesEmergency ||
      hasEmergencySignal(record.isEmergency) ||
      hasEmergencySignal(record.emergency) ||
      hasEmergencySignal(record.severity) ||
      hasEmergencySignal(record.urgency) ||
      hasEmergencySignal(record.priority) ||
      hasEmergencySignal(record.level) ||
      hasEmergencySignal(title) ||
      hasEmergencySignal(JSON.stringify(record));

    return {
      id,
      type: normalizeReportType(record.type || record.category),
      sourceId: matchedSource,
      timestamp: record.timestamp ? String(record.timestamp) : new Date().toISOString(),
      location,
      title,
      details,
      status: 'PENDING',
      confidence: recordEmergency ? 'HIGH' : 'MEDIUM',
      potentialDuplicates: [],
      isEmergency: recordEmergency,
    };
  };

  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const json = JSON.parse(trimmed);
      const items: Record<string, unknown>[] = Array.isArray(json)
        ? json
        : Array.isArray(json?.reports)
        ? json.reports
        : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.records)
        ? json.records
        : [json];

      items.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          parsedReports.push(toReport(item as Record<string, unknown>, idx));
        }
      });
    } catch {
      // Fall back to line-based parsing if malformed JSON
    }
  }

  if (parsedReports.length === 0 && (fileName.toLowerCase().endsWith('.csv') || trimmed.includes(','))) {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length >= 2) {
      const headers = splitCsvLine(lines[0]).map((h) => h.replace(/^"|"$/g, '').trim());
      for (let i = 1; i < lines.length; i++) {
        const cols = splitCsvLine(lines[i]);
        const rowObj: Record<string, unknown> = {};
        headers.forEach((header, idx) => {
          if (header) {
            rowObj[header] = cols[idx] ?? '';
          }
        });
        parsedReports.push(toReport(rowObj, i - 1));
      }
    }
  }

  if (parsedReports.length === 0) {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    lines.forEach((line, idx) => {
      parsedReports.push(
        toReport(
          {
            title: line.slice(0, 120),
            severity: fileIndicatesEmergency || hasEmergencySignal(line) ? 'Critical' : 'Standard',
            rawLine: line,
          },
          idx
        )
      );
    });
  }

  const emergencyCount = parsedReports.filter((r) => isEmergencyReport(r)).length;
  return { reports: parsedReports, emergencyCount };
};

export const createEmergencyTestReport = (sources: Source[]): Report => {
  const emergencyTemplates = [
    {
      type: 'INCIDENT' as const,
      title: 'EMERGENCY: Bridge Support Failure & Gas Rupture',
      location: 'Sector 2, Riverfront Overpass',
      severity: 'Critical',
      hazards: 'Active gas leak and structural instability',
    },
    {
      type: 'RESOURCE_REQUEST' as const,
      title: 'EMERGENCY: Immediate Trauma Evacuation & Blood Supply',
      location: 'Shelter C, Central Civic Hall',
      severity: 'Critical',
      hazards: 'Immediate life-safety medical shortage',
    },
    {
      type: 'MISSING_PERSON' as const,
      title: 'EMERGENCY: Trapped Civilians in Basement Ward',
      location: 'Downtown Medical Annex, 5th Ave',
      severity: 'Critical',
      hazards: 'Rising water level, immediate extraction needed',
    },
  ];

  const tpl = emergencyTemplates[Math.floor(Math.random() * emergencyTemplates.length)];
  const source = sources[Math.floor(Math.random() * sources.length)];
  const id = `EMG_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  return {
    id,
    type: tpl.type,
    sourceId: source.id,
    timestamp: new Date().toISOString(),
    location: tpl.location,
    title: tpl.title,
    details: {
      severity: tpl.severity,
      urgency: 'Immediate',
      hazards: tpl.hazards,
      dispatchSource: source.name,
    },
    status: 'PENDING',
    confidence: 'HIGH',
    potentialDuplicates: [],
    isEmergency: true,
  };
};

export const generateRandomReport = (sources: Source[], currentReports: Report[]): { newReport: Report; updatedExisting?: Report } => {
  const types: Report['type'][] = ['MISSING_PERSON', 'INCIDENT', 'RESOURCE_REQUEST'];
  const locations = ['Sector 4', 'Downtown', 'North High School', 'River Bank', 'Main St.', 'Industrial Park', 'East Harbor', 'Oakland Ridge'];
  
  const type = types[Math.floor(Math.random() * types.length)];
  const source = sources[Math.floor(Math.random() * sources.length)];
  const id = `REP_${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  
  // Look for existing reports of the same type to create a realistic duplicate pair
  const candidateMatch = currentReports.find(r => r.type === type && r.status !== 'MERGED');
  const shouldCreateDuplicate = candidateMatch && Math.random() < 0.25;

  if (shouldCreateDuplicate && candidateMatch) {
    const matchedSource = sources.find(s => s.id !== candidateMatch.sourceId) || source;
    const newReport: Report = {
      id,
      type,
      sourceId: matchedSource.id,
      timestamp: new Date().toISOString(),
      location: `${candidateMatch.location} (Secondary Report)`,
      title: `${candidateMatch.title} [Cross-Report]`,
      details: {
        ...candidateMatch.details,
        reportingNote: 'Duplicate report detected from field intake',
        verificationStatus: 'Pending Cross-Resolution'
      },
      status: 'DUPLICATE_FLAGGED',
      confidence: 'MEDIUM',
      potentialDuplicates: [candidateMatch.id]
    };

    const updatedExisting: Report = {
      ...candidateMatch,
      status: 'DUPLICATE_FLAGGED',
      potentialDuplicates: Array.from(new Set([...(candidateMatch.potentialDuplicates || []), id]))
    };

    return { newReport, updatedExisting };
  }

  // Occasionally receive a critical emergency report from the live feed
  if (Math.random() < 0.14) {
    return { newReport: createEmergencyTestReport(sources) };
  }

  const newReport: Report = {
    id,
    type,
    sourceId: source.id,
    timestamp: new Date().toISOString(),
    location: locations[Math.floor(Math.random() * locations.length)],
    title: `${type === 'MISSING_PERSON' ? 'Person Inquiry' : type === 'INCIDENT' ? 'Incident Alert' : 'Resource Logistics'} #${id.slice(-4)}`,
    details: {
      dispatchSource: source.name,
      initialAssessment: 'Standard priority verification queued',
      timeLogged: new Date().toLocaleTimeString()
    },
    status: 'PENDING',
    confidence: ['HIGH', 'MEDIUM', 'LOW'][Math.floor(Math.random() * 3)] as any,
    potentialDuplicates: []
  };

  return { newReport };
};

