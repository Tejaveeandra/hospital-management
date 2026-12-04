export type LiveChannel = 'all' | 'critical-lab-alerts' | 'opd-queue' | 'er-triage' | 'bed-board';

export interface LiveOpsEvent {
  eventId?: string;
  channel: string;
  type: string;
  timestamp: string;
  payload: unknown;
}

export interface LiveOpsSnapshot {
  channel: string;
  events: LiveOpsEvent[];
  stats: {
    activeWebSocketsByChannel: Record<string, number>;
    activeSseStreamsByChannel: Record<string, number>;
    trackedChannels: string[];
  };
}

export interface FhirBundle {
  resourceType: 'Bundle';
  id: string;
  type: string;
  timestamp: string;
  total: number;
  entry: Array<{
    fullUrl: string;
    resource: Record<string, unknown>;
  }>;
}

export interface AbhaValidationResponse {
  valid: boolean;
  formattedAbhaNumber: string;
  digitCount: number;
  message: string;
}

export interface AbdmCareContext {
  id: number;
  patientUhid: string;
  abhaNumber?: string;
  abhaAddress?: string;
  visitId?: number;
  careContextReference: string;
  displayTitle: string;
  hiType: string;
  status: string;
  linkedBy?: string;
  linkedAt: string;
}

export interface AbdmConsentArtefact {
  id: number;
  consentId: string;
  patientUhid: string;
  abhaAddress?: string;
  hiuId: string;
  hiuName?: string;
  purpose: string;
  hiTypesCsv: string;
  expiryAt: string;
  status: string;
  createdAt: string;
}

export interface Hl7OruResponse {
  ackCode: 'AA' | 'AE' | 'AR';
  ackMessage: string;
  messageControlId: string;
  patientUhid?: string;
  matchedOrderId?: number;
  criticalValueDetected: boolean;
  abnormalFlag?: string;
  observations: Array<Record<string, string>>;
  notes: string;
}

export interface Hl7MessageLog {
  id: number;
  direction: 'INBOUND' | 'OUTBOUND';
  messageType: string;
  messageControlId?: string;
  sendingApplication?: string;
  patientUhid?: string;
  matchedOrderId?: number;
  rawHl7Message: string;
  ackCode?: string;
  processingNotes?: string;
  processedAt: string;
}

export interface OpdLiveQueueBoard {
  doctorCode: string;
  date: string;
  shift: string;
  nowServing: Record<string, unknown> | null;
  upNext: Array<Record<string, unknown>>;
  waitingCount: number;
  completedCount: number;
}

