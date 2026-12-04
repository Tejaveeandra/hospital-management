import api from './api';
import type {
  AbdmCareContext,
  AbdmConsentArtefact,
  AbhaValidationResponse,
  FhirBundle,
  Hl7MessageLog,
  Hl7OruResponse,
  LiveChannel,
  LiveOpsSnapshot,
  OpdLiveQueueBoard,
} from '../types/hospital';

// --- HL7 FHIR R4 ---
export const fetchFhirMetadata = async () => {
  const { data } = await api.get<Record<string, unknown>>('/fhir/r4/metadata');
  return data;
};

export const fetchFhirPatientEverything = async (uhid: string) => {
  const { data } = await api.get<FhirBundle>(`/fhir/r4/Patient/${encodeURIComponent(uhid)}/$everything`);
  return data;
};

export const fetchFhirDiagnosticReports = async (uhid: string) => {
  const { data } = await api.get<FhirBundle>('/fhir/r4/DiagnosticReport', { params: { patient: uhid } });
  return data;
};

// --- ABDM / ABHA ---
export const validateAbhaNumber = async (abhaNumber: string) => {
  const { data } = await api.get<AbhaValidationResponse>('/patients/abdm/validate-abha', {
    params: { abhaNumber },
  });
  return data;
};

export const linkAbhaToPatient = async (payload: {
  uhid: string;
  abhaNumber: string;
  abhaAddress?: string;
  verificationMethod?: string;
}) => {
  const { data } = await api.post('/patients/abdm/link-abha', payload);
  return data;
};

export const fetchAbdmCareContexts = async (uhid: string) => {
  const { data } = await api.get<AbdmCareContext[]>(`/patients/abdm/care-contexts/${encodeURIComponent(uhid)}`);
  return data;
};

export const linkAbdmCareContext = async (payload: {
  patientUhid: string;
  displayTitle: string;
  hiType: string;
  visitId?: number;
}) => {
  const { data } = await api.post<AbdmCareContext>('/patients/abdm/care-contexts/link', payload);
  return data;
};

export const fetchAbdmConsents = async (uhid: string) => {
  const { data } = await api.get<AbdmConsentArtefact[]>(`/patients/abdm/consents/${encodeURIComponent(uhid)}`);
  return data;
};

export const createAbdmConsent = async (payload: {
  patientUhid: string;
  hiuId: string;
  hiuName: string;
  purpose: string;
  hiTypesCsv: string;
}) => {
  const { data } = await api.post<AbdmConsentArtefact>('/patients/abdm/consents', payload);
  return data;
};

export const updateAbdmConsentStatus = async (consentId: string, status: string) => {
  const { data } = await api.put<AbdmConsentArtefact>(
    `/patients/abdm/consents/${encodeURIComponent(consentId)}/status`,
    null,
    { params: { status } }
  );
  return data;
};

export const triggerAbdmHiTransfer = async (consentId: string) => {
  const { data } = await api.post<FhirBundle>(`/patients/abdm/hi-transfer/${encodeURIComponent(consentId)}`);
  return data;
};

// --- HL7 v2.5.1 LIS Analyzer ---
export const ingestHl7Oru = async (message: string) => {
  const { data } = await api.post<Hl7OruResponse>('/api/diagnostics/hl7v2/oru-json', { message });
  return data;
};

export const generateHl7Orm = async (orderId: number) => {
  const { data } = await api.get<{ orderId: number; messageControlId: string; messageType: string; hl7Message: string }>(
    `/api/diagnostics/hl7v2/order/${orderId}/orm`
  );
  return data;
};

export const fetchHl7Logs = async (uhid?: string) => {
  const { data } = await api.get<Hl7MessageLog[]>('/api/diagnostics/hl7v2/logs', {
    params: uhid ? { uhid } : undefined,
  });
  return data;
};

// --- Live Hospital Operations (WebSocket / SSE / OPD Queue) ---
export const fetchLiveOpsSnapshot = async (channel: LiveChannel) => {
  const { data } = await api.get<LiveOpsSnapshot>(`/api/notifications/live/snapshot/${channel}`);
  return data;
};

export const publishLiveOpsEvent = async (
  channel: LiveChannel,
  eventType: string,
  payload: Record<string, unknown>
) => {
  const { data } = await api.post(`/api/notifications/live/publish/${channel}`, payload, {
    params: { eventType },
  });
  return data;
};

export const fetchDoctorOpdLiveQueue = async (doctorCode: string) => {
  const { data } = await api.get<OpdLiveQueueBoard>(
    `/appointments/live-queue/doctor/${encodeURIComponent(doctorCode)}`
  );
  return data;
};

// --- Barcode SVG Loaders ---
export const fetchPatientWristbandSvg = async (uhid: string) => {
  const { data } = await api.get<string>(`/patients/barcodes/wristband/${encodeURIComponent(uhid)}`, {
    responseType: 'text',
  });
  return data;
};

export const fetchSampleVialBarcodeSvg = async (orderId: number) => {
  const { data } = await api.get<string>(`/api/diagnostics/barcodes/sample/${orderId}`, {
    responseType: 'text',
  });
  return data;
};

export const fetchBloodBagBarcodeSvg = async (unitId: number) => {
  const { data } = await api.get<string>(`/api/diagnostics/barcodes/blood-bag/${unitId}`, {
    responseType: 'text',
  });
  return data;
};

