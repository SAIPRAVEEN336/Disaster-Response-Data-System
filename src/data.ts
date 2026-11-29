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

