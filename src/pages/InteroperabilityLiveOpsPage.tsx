import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Barcode,
  FileCode2,
  HeartPulse,
  Radio,
  ShieldCheck,
  Send,
  RefreshCw,
} from 'lucide-react';
import {
  createAbdmConsent,
  fetchAbdmCareContexts,
  fetchAbdmConsents,
  fetchBloodBagBarcodeSvg,
  fetchDoctorOpdLiveQueue,
  fetchFhirDiagnosticReports,
  fetchFhirMetadata,
  fetchFhirPatientEverything,
  fetchHl7Logs,
  fetchPatientWristbandSvg,
  fetchSampleVialBarcodeSvg,
  generateHl7Orm,
  ingestHl7Oru,
  linkAbdmCareContext,
  linkAbhaToPatient,
  publishLiveOpsEvent,
  triggerAbdmHiTransfer,
  updateAbdmConsentStatus,
  validateAbhaNumber,
} from '../api/interopApi';
import { useLiveOpsStream } from '../hooks/useLiveOpsStream';
import type { LiveChannel } from '../types/hospital';

type ActiveTab = 'live' | 'fhir' | 'abdm' | 'hl7' | 'barcodes';

const SAMPLE_ORU_R01 = `MSH|^~\\&|ROCHE_COBAS_6000|CENTRAL_LAB|HOSPITAL_HIS|MAIN|20261124143000||ORU^R01|MSG-2026-001|P|2.5.1
PID|1||PAT-2025-001^^^HOSPITAL^MR||DOE^JOHN
ORC|RE|1|LAB-2026-1
OBR|1|1|LAB-2026-1|2823-3^Potassium [Moles/volume] in Serum^LN|||20261124142500
OBX|1|NM|2823-3^Potassium^LN||6.8|mmol/L|3.5-5.1|HH|||F
NTE|1||Auto-transmitted from Cobas 6000 Analyzer`;

const InteroperabilityLiveOpsPage: React.FC = () => {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<ActiveTab>('live');

  // Live Ops State
  const [channel, setChannel] = useState<LiveChannel>('all');
  const { events, transport } = useLiveOpsStream(channel);
  const [doctorCode, setDoctorCode] = useState('DOC-1001');
  const [broadcastText, setBroadcastText] = useState('');

  // FHIR / ABDM State
  const [uhid, setUhid] = useState('PAT-2025-001');
  const [abhaNumber, setAbhaNumber] = useState('91-1234-5678-9012');
  const [abhaAddress, setAbhaAddress] = useState('patient.demo@abdm');
  const [hiuId, setHiuId] = useState('HIU-APOLLO-001');
  const [abdmResultJson, setAbdmResultJson] = useState<string>('');

  // HL7 v2 State
  const [hl7Input, setHl7Input] = useState(SAMPLE_ORU_R01);
  const [ormOrderId, setOrmOrderId] = useState('1');
  const [hl7Output, setHl7Output] = useState<string>('');

  // Barcode SVG State
  const [barcodeOrderId, setBarcodeOrderId] = useState('1');
  const [bloodUnitId, setBloodUnitId] = useState('1');
  const [svgPreview, setSvgPreview] = useState<string>('');

  // TanStack Queries
  const fhirMetadataQuery = useQuery({
    queryKey: ['fhir', 'metadata'],
    queryFn: fetchFhirMetadata,
    enabled: activeTab === 'fhir',
  });

  const fhirChartQuery = useQuery({
    queryKey: ['fhir', 'everything', uhid],
    queryFn: () => fetchFhirPatientEverything(uhid),
    enabled: false,
  });

  const fhirLabQuery = useQuery({
    queryKey: ['fhir', 'diagnostic-reports', uhid],
    queryFn: () => fetchFhirDiagnosticReports(uhid),
    enabled: false,
  });

  const opdQueueQuery = useQuery({
    queryKey: ['opd', 'live-queue', doctorCode],
    queryFn: () => fetchDoctorOpdLiveQueue(doctorCode),
    enabled: activeTab === 'live' && doctorCode.trim().length > 0,
  });

  const careContextsQuery = useQuery({
    queryKey: ['abdm', 'care-contexts', uhid],
    queryFn: () => fetchAbdmCareContexts(uhid),
    enabled: activeTab === 'abdm' && uhid.trim().length > 0,
  });

  const consentsQuery = useQuery({
    queryKey: ['abdm', 'consents', uhid],
    queryFn: () => fetchAbdmConsents(uhid),
    enabled: activeTab === 'abdm' && uhid.trim().length > 0,
  });

  const hl7LogsQuery = useQuery({
    queryKey: ['hl7', 'logs'],
    queryFn: () => fetchHl7Logs(),
    enabled: activeTab === 'hl7',
  });

  // Mutations
  const publishLiveMutation = useMutation({
    mutationFn: () =>
      publishLiveOpsEvent(channel === 'all' ? 'opd-queue' : channel, 'LIVE_UPDATE', {
        message: broadcastText || 'Live hospital status ping',
        source: 'ENTERPRISE_CONSOLE',
      }),
    onSuccess: () => setBroadcastText(''),
  });

  const linkAbhaMutation = useMutation({
    mutationFn: async () => {
      const check = await validateAbhaNumber(abhaNumber);
      if (!check.valid) throw new Error(check.message);
      return linkAbhaToPatient({
        uhid,
        abhaNumber: check.formattedAbhaNumber,
        abhaAddress,
        verificationMethod: 'AADHAAR_OTP',
      });
    },
    onSuccess: (data) => {
      setAbdmResultJson(JSON.stringify(data, null, 2));
      qc.invalidateQueries({ queryKey: ['abdm'] });
    },
  });

  const linkCareContextMutation = useMutation({
    mutationFn: () =>
      linkAbdmCareContext({
        patientUhid: uhid,
        displayTitle: 'OPD Consultation Record',
        hiType: 'OPConsultation',
      }),
    onSuccess: (data) => {
      setAbdmResultJson(JSON.stringify(data, null, 2));
      qc.invalidateQueries({ queryKey: ['abdm', 'care-contexts', uhid] });
    },
  });

  const createConsentMutation = useMutation({
    mutationFn: () =>
      createAbdmConsent({
        patientUhid: uhid,
        hiuId,
        hiuName: 'External Partner HIU',
        purpose: 'CAREMGT',
        hiTypesCsv: 'OPConsultation,DischargeSummary,DiagnosticReport',
      }),
    onSuccess: (data) => {
      setAbdmResultJson(JSON.stringify(data, null, 2));
      qc.invalidateQueries({ queryKey: ['abdm', 'consents', uhid] });
    },
  });

  const grantAndTransferMutation = useMutation({
    mutationFn: async (consentId: string) => {
      await updateAbdmConsentStatus(consentId, 'GRANTED');
      return triggerAbdmHiTransfer(consentId);
    },
    onSuccess: (bundle) => {
      setAbdmResultJson(JSON.stringify(bundle, null, 2));
      qc.invalidateQueries({ queryKey: ['abdm', 'consents', uhid] });
    },
  });

  const ingestOruMutation = useMutation({
    mutationFn: () => ingestHl7Oru(hl7Input),
    onSuccess: (data) => {
      setHl7Output(JSON.stringify(data, null, 2));
      qc.invalidateQueries({ queryKey: ['hl7', 'logs'] });
    },
  });

  const generateOrmMutation = useMutation({
    mutationFn: () => generateHl7Orm(Number(ormOrderId)),
    onSuccess: (data) => {
      setHl7Output(data.hl7Message);
      qc.invalidateQueries({ queryKey: ['hl7', 'logs'] });
    },
  });

  const cardStyle: React.CSSProperties = {
    background: '#ffffff',
    borderRadius: 12,
    padding: 20,
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
    marginBottom: 16,
  };

  const btnPrimary: React.CSSProperties = {
    background: '#0f172a',
    color: '#ffffff',
    border: 'none',
    borderRadius: 8,
    padding: '8px 14px',
    cursor: 'pointer',
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
  };

  const inputStyle: React.CSSProperties = {
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: 14,
  };

  return (
    <div style={{ padding: 20, maxWidth: 1280, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Interoperability & Real-Time Operations Console</h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>
            HL7 FHIR R4 • ABDM/ABHA • HL7 v2.5.1 LIS Engine • Live WebSocket/SSE Ops • Code-128 Barcodes (Vite + TypeScript + TanStack Query)
          </p>
        </div>
        <span
          style={{
            padding: '6px 12px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            background: transport === 'WEBSOCKET' ? '#dcfce7' : transport === 'SSE' ? '#dbeafe' : '#fee2e2',
            color: transport === 'WEBSOCKET' ? '#166534' : transport === 'SSE' ? '#1e40af' : '#991b1b',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Radio size={14} /> {transport}
        </span>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {(
          [
            ['live', 'Live Ops Stream (WS/SSE)', HeartPulse],
            ['fhir', 'HL7 FHIR R4', FileCode2],
            ['abdm', 'ABDM / ABHA', ShieldCheck],
            ['hl7', 'HL7 v2.5.1 LIS', Activity],
            ['barcodes', 'Barcode & QR Labels', Barcode],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            style={{
              ...btnPrimary,
              background: activeTab === id ? '#0284c7' : '#f1f5f9',
              color: activeTab === id ? '#ffffff' : '#334155',
            }}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: LIVE WEBSOCKET / SSE OPS */}
      {activeTab === 'live' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16 }}>
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Real-Time Hospital Event Feed</h3>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as LiveChannel)}
                style={inputStyle}
              >
                <option value="all">All Channels</option>
                <option value="critical-lab-alerts">Critical Lab Panic Alerts</option>
                <option value="opd-queue">OPD Queue Token Calls</option>
                <option value="er-triage">ER Triage Arrivals</option>
                <option value="bed-board">Bed & Housekeeping Board</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input
                style={{ ...inputStyle, flex: 1 }}
                placeholder="Broadcast test alert to connected monitors..."
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
              />
              <button
                type="button"
                style={btnPrimary}
                onClick={() => publishLiveMutation.mutate()}
                disabled={publishLiveMutation.isPending}
              >
                <Send size={14} /> Broadcast
              </button>
            </div>

            <div style={{ maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {events.length === 0 ? (
                <div style={{ color: '#64748b', padding: 16, textAlign: 'center', background: '#f8fafc', borderRadius: 8 }}>
                  Listening on channel <code>{channel}</code>... Incoming critical lab panics, OPD token calls, and ER triage updates appear here instantly.
                </div>
              ) : (
                events.map((evt, idx) => (
                  <div
                    key={evt.eventId || idx}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      background: evt.channel === 'critical-lab-alerts' ? '#fef2f2' : '#f8fafc',
                      borderLeft: `4px solid ${evt.channel === 'critical-lab-alerts' ? '#dc2626' : '#0284c7'}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#475569' }}>
                      <strong>{evt.channel.toUpperCase()} • {evt.type}</strong>
                      <span>{new Date(evt.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <pre style={{ margin: '6px 0 0', fontSize: 12, whiteSpace: 'pre-wrap' }}>
                      {typeof evt.payload === 'string' ? evt.payload : JSON.stringify(evt.payload, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Live OPD Queue Display</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                style={{ ...inputStyle, flex: 1 }}
                value={doctorCode}
                onChange={(e) => setDoctorCode(e.target.value)}
                placeholder="Doctor Code (e.g. DOC-1001)"
              />
              <button type="button" style={btnPrimary} onClick={() => opdQueueQuery.refetch()}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
            {opdQueueQuery.data && (
              <div style={{ background: '#0f172a', color: '#ffffff', padding: 16, borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: '#38bdf8' }}>NOW SERVING • {opdQueueQuery.data.doctorCode}</div>
                <div style={{ fontSize: 28, fontWeight: 800, margin: '8px 0' }}>
                  {opdQueueQuery.data.nowServing
                    ? `Token #${String(opdQueueQuery.data.nowServing.tokenNumber ?? '-')}`
                    : 'Waiting for Call'}
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1' }}>
                  Waiting: {opdQueueQuery.data.waitingCount} | Completed: {opdQueueQuery.data.completedCount}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HL7 FHIR R4 */}
      {activeTab === 'fhir' && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>HL7 FHIR R4 (4.0.1) Clinical Data Exchange</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <input
              style={inputStyle}
              value={uhid}
              onChange={(e) => setUhid(e.target.value)}
              placeholder="Patient UHID (e.g. PAT-2025-001)"
            />
            <button type="button" style={btnPrimary} onClick={() => fhirChartQuery.refetch()}>
              Fetch Patient/$everything Bundle
            </button>
            <button type="button" style={btnPrimary} onClick={() => fhirLabQuery.refetch()}>
              Fetch DiagnosticReport Bundle
            </button>
          </div>
          <pre
            style={{
              background: '#0f172a',
              color: '#e2e8f0',
              padding: 16,
              borderRadius: 10,
              maxHeight: 420,
              overflow: 'auto',
              fontSize: 12,
            }}
          >
            {JSON.stringify(
              fhirChartQuery.data || fhirLabQuery.data || fhirMetadataQuery.data || { info: 'Enter a Patient UHID to inspect FHIR R4 resources.' },
              null,
              2
            )}
          </pre>
        </div>
      )}

      {/* TAB 3: ABDM / ABHA */}
      {activeTab === 'abdm' && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>ABDM / ABHA Health ID & Consent Manager (M1 / M2 / M3)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 14 }}>
            <input style={inputStyle} value={uhid} onChange={(e) => setUhid(e.target.value)} placeholder="Patient UHID" />
            <input style={inputStyle} value={abhaNumber} onChange={(e) => setAbhaNumber(e.target.value)} placeholder="14-digit ABHA Number" />
            <input style={inputStyle} value={abhaAddress} onChange={(e) => setAbhaAddress(e.target.value)} placeholder="ABHA Address (@abdm)" />
            <input style={inputStyle} value={hiuId} onChange={(e) => setHiuId(e.target.value)} placeholder="HIU ID" />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <button type="button" style={btnPrimary} onClick={() => linkAbhaMutation.mutate()}>
              1. Verify & Link ABHA
            </button>
            <button type="button" style={btnPrimary} onClick={() => linkCareContextMutation.mutate()}>
              2. Link M2 Care Context
            </button>
            <button type="button" style={btnPrimary} onClick={() => createConsentMutation.mutate()}>
              3. Request M3 Consent
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <strong>Linked Care Contexts ({careContextsQuery.data?.length ?? 0})</strong>
              {(careContextsQuery.data || []).map((cc) => (
                <div key={cc.id} style={{ fontSize: 12, marginTop: 6 }}>
                  {cc.careContextReference} • {cc.hiType} ({cc.status})
                </div>
              ))}
            </div>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <strong>Consent Artefacts ({consentsQuery.data?.length ?? 0})</strong>
              {(consentsQuery.data || []).map((c) => (
                <div key={c.id} style={{ fontSize: 12, marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{c.hiuId} • {c.status}</span>
                  <button
                    type="button"
                    style={{ ...btnPrimary, padding: '4px 8px', fontSize: 11 }}
                    onClick={() => grantAndTransferMutation.mutate(c.consentId)}
                  >
                    Grant & HI-Transfer
                  </button>
                </div>
              ))}
            </div>
          </div>

          {abdmResultJson && (
            <pre style={{ background: '#0f172a', color: '#e2e8f0', padding: 14, borderRadius: 8, maxHeight: 280, overflow: 'auto', fontSize: 12 }}>
              {abdmResultJson}
            </pre>
          )}
        </div>
      )}

      {/* TAB 4: HL7 v2.5.1 LIS ANALYZER */}
      {activeTab === 'hl7' && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>HL7 v2.5.1 LIS Analyzer Interface (ORU^R01 & ORM^O01)</h3>
          <textarea
            rows={7}
            style={{ ...inputStyle, width: '100%', fontFamily: 'monospace', fontSize: 12, marginBottom: 10 }}
            value={hl7Input}
            onChange={(e) => setHl7Input(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <button type="button" style={btnPrimary} onClick={() => ingestOruMutation.mutate()}>
              Ingest ORU^R01 (Get ACK^R01)
            </button>
            <input
              style={{ ...inputStyle, width: 120 }}
              value={ormOrderId}
              onChange={(e) => setOrmOrderId(e.target.value)}
              placeholder="Order ID"
            />
            <button type="button" style={btnPrimary} onClick={() => generateOrmMutation.mutate()}>
              Generate Outbound ORM^O01
            </button>
          </div>

          {hl7Output && (
            <pre style={{ background: '#0f172a', color: '#86efac', padding: 14, borderRadius: 8, fontSize: 12, overflow: 'auto' }}>
              {hl7Output}
            </pre>
          )}

          <h4 style={{ marginBottom: 8 }}>Recent HL7 Message Audit Logs ({hl7LogsQuery.data?.length ?? 0})</h4>
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {(hl7LogsQuery.data || []).map((log) => (
              <div key={log.id} style={{ fontSize: 12, padding: '6px 0', borderBottom: '1px solid #e2e8f0' }}>
                <strong>[{log.direction}] {log.messageType}</strong> • ACK: <code>{log.ackCode}</code> • UHID: {log.patientUhid || '-'} • {log.processingNotes}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: BARCODE & QR LABELS */}
      {activeTab === 'barcodes' && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Code-128B Printable Hospital Barcode Labels (SVG)</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <input style={inputStyle} value={uhid} onChange={(e) => setUhid(e.target.value)} placeholder="Patient UHID" />
            <button
              type="button"
              style={btnPrimary}
              onClick={async () => setSvgPreview(await fetchPatientWristbandSvg(uhid))}
            >
              Load Patient Wristband
            </button>
            <input style={{ ...inputStyle, width: 100 }} value={barcodeOrderId} onChange={(e) => setBarcodeOrderId(e.target.value)} placeholder="Order ID" />
            <button
              type="button"
              style={btnPrimary}
              onClick={async () => setSvgPreview(await fetchSampleVialBarcodeSvg(Number(barcodeOrderId)))}
            >
              Load Lab Vial Barcode
            </button>
            <input style={{ ...inputStyle, width: 100 }} value={bloodUnitId} onChange={(e) => setBloodUnitId(e.target.value)} placeholder="Unit ID" />
            <button
              type="button"
              style={btnPrimary}
              onClick={async () => setSvgPreview(await fetchBloodBagBarcodeSvg(Number(bloodUnitId)))}
            >
              Load Blood Bag Barcode
            </button>
          </div>
          {svgPreview && (
            <div
              style={{ padding: 20, background: '#f8fafc', borderRadius: 10, display: 'inline-block', border: '1px dashed #94a3b8' }}
              dangerouslySetInnerHTML={{ __html: svgPreview }}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default InteroperabilityLiveOpsPage;

