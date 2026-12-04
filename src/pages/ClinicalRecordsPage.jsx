import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  FileText,
  Printer,
  Search,
  CheckCircle2,
  AlertCircle,
  HeartPulse,
  Save,
} from 'lucide-react';
import api from '../api/api';
import { getPatients } from '../api/facilityApi';
import { showToast } from '../components/ToastPopup';
import { hasAnyPermission } from '../utils/permissionUtils';
import {
  SPECIALTY_TEMPLATES,
  resolveDepartmentTemplateKey,
  buildNormalValuesForTemplate,
} from '../config/specialtyEmrTemplates';
import styles from './ModulePages.module.css';

const ClinicalRecordsPage = () => {
  const canWriteVitals = hasAnyPermission('VITALS_MANAGE', 'EMR_WRITE', 'PATIENT_MANAGE');
  const canWriteEmr = hasAnyPermission('EMR_WRITE', 'PATIENT_MANAGE');
  const canManageDischarge = hasAnyPermission('DISCHARGE_MANAGE', 'EMR_WRITE', 'PATIENT_MANAGE');

  const [searchParams] = useSearchParams();
  const paramUhid = searchParams.get('uhid') || '';
  const paramVisitId = searchParams.get('visitId') || '';
  const paramVisitCode = searchParams.get('visitCode') || '';

  const [activeTab, setActiveTab] = useState('vitals');
  const [uhid, setUhid] = useState(paramUhid);
  const [activeVisitCode, setActiveVisitCode] = useState(paramVisitCode);
  const [patients, setPatients] = useState([]);
  const [vitalsList, setVitalsList] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [soapNotes, setSoapNotes] = useState([]);
  const [specialtyKey, setSpecialtyKey] = useState('GENERAL');
  const [specialtyValues, setSpecialtyValues] = useState({});
  const [doctorDeptLabel, setDoctorDeptLabel] = useState('');
  const [breakGlassOpen, setBreakGlassOpen] = useState(false);
  const [breakGlassReason, setBreakGlassReason] = useState('');
  const [breakGlassUnlockedReason, setBreakGlassUnlockedReason] = useState('');
  const [message, setMessageState] = useState('');
  const [error, setErrorState] = useState('');
  const setMessage = (msg) => {
    setMessageState(msg);
    if (msg) showToast(msg, 'success');
  };
  const setError = (err) => {
    setErrorState(err);
    if (err) showToast(err, 'error');
  };
  const [loading, setLoading] = useState(false);

  const [vitalsForm, setVitalsForm] = useState({
    patientUhid: paramUhid,
    visitId: paramVisitId,
    bloodPressure: '',
    temperatureF: '',
    pulseBpm: '',
    spo2Percent: '',
    weightKg: '',
    heightCm: '',
    notes: '',
  });

  const [summaryForm, setSummaryForm] = useState({
    patientUhid: paramUhid,
    visitId: paramVisitId,
    finalDiagnosis: '',
    treatmentGiven: '',
    dischargeMedications: '',
    followUpInstructions: '',
    followUpDate: '',
  });

  const [soapForm, setSoapForm] = useState({
    patientUhid: paramUhid,
    visitId: paramVisitId,
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
    icd10Code: '',
    snomedCode: '',
  });

  useEffect(() => {
    getPatients()
      .then((res) => setPatients(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPatients([]));

    const username = localStorage.getItem('username') || '';
    const userIdStr = localStorage.getItem('userId') || '';
    if (username || userIdStr) {
      api
        .get('/doctors/getAllDoctors')
        .then((res) => {
          const docs = Array.isArray(res.data) ? res.data : res.data?.content || [];
          const mine =
            docs.find((d) => d.username && username && d.username.toLowerCase() === username.toLowerCase()) ||
            docs.find((d) => userIdStr && String(d.userId) === String(userIdStr));
          if (mine) {
            const dept = mine.departmentName || mine.specialization || '';
            setDoctorDeptLabel(dept);
            setSpecialtyKey(resolveDepartmentTemplateKey(dept));
          }
        })
        .catch(() => { });
    }
  }, []);

  useEffect(() => {
    if (paramUhid) {
      setUhid(paramUhid);
      setActiveVisitCode(paramVisitCode);
      setVitalsForm((prev) => ({ ...prev, patientUhid: paramUhid, visitId: paramVisitId || prev.visitId }));
      setSummaryForm((prev) => ({ ...prev, patientUhid: paramUhid, visitId: paramVisitId || prev.visitId }));
      setSoapForm((prev) => ({ ...prev, patientUhid: paramUhid, visitId: paramVisitId || prev.visitId }));
      loadHistoryForUhid(paramUhid);
    }
  }, [paramUhid, paramVisitId, paramVisitCode]);

  const loadHistoryForUhid = async (targetUhid, overrideReason = '') => {
    if (!targetUhid?.trim()) return;
    setError('');
    setLoading(true);
    try {
      const soapUrl = overrideReason
        ? `/patients/emr/soap-notes/uhid/${encodeURIComponent(targetUhid.trim())}?emergencyOverride=true&reason=${encodeURIComponent(overrideReason)}`
        : `/patients/emr/soap-notes/uhid/${encodeURIComponent(targetUhid.trim())}`;
      const [vRes, dRes, sRes, visitRes] = await Promise.allSettled([
        api.get(`/patients/vitals/uhid/${encodeURIComponent(targetUhid.trim())}`),
        api.get(`/patients/discharge-summary/uhid/${encodeURIComponent(targetUhid.trim())}`),
        api.get(soapUrl),
        api.get(`/patients/uhid/${encodeURIComponent(targetUhid.trim())}/active-visit`),
      ]);
      if (vRes.status === 'fulfilled') {
        setVitalsList(Array.isArray(vRes.value.data) ? vRes.value.data : []);
      }
      if (dRes.status === 'fulfilled') {
        setSummaries(Array.isArray(dRes.value.data) ? dRes.value.data : []);
      }
      if (sRes.status === 'fulfilled') {
        setSoapNotes(Array.isArray(sRes.value.data) ? sRes.value.data : []);
        setBreakGlassOpen(false);
        if (overrideReason) setBreakGlassUnlockedReason(overrideReason);
      } else {
        setSoapNotes([]);
        const errMsg = sRes.reason?.response?.data?.message || '';
        if (sRes.reason?.response?.status === 403 || errMsg.includes('CARE_TEAM_RESTRICTED')) {
          setBreakGlassOpen(true);
        }
      }
      if (visitRes.status === 'fulfilled' && visitRes.value.data) {
        const vId = visitRes.value.data.visitId ? String(visitRes.value.data.visitId) : '';
        const vCode = visitRes.value.data.visitCode || '';
        if (vCode) setActiveVisitCode(vCode);
        if (vId) {
          setVitalsForm((prev) => ({ ...prev, visitId: vId }));
          setSummaryForm((prev) => ({ ...prev, visitId: vId }));
          setSoapForm((prev) => ({ ...prev, visitId: vId }));
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load clinical records for this UHID.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoad = async (e) => {
    e.preventDefault();
    await loadHistoryForUhid(uhid);
  };

  const handlePatientQuickSelect = (selectedUhid) => {
    setUhid(selectedUhid);
    setVitalsForm((prev) => ({ ...prev, patientUhid: selectedUhid }));
    setSummaryForm((prev) => ({ ...prev, patientUhid: selectedUhid }));
    setSoapForm((prev) => ({ ...prev, patientUhid: selectedUhid }));
    if (selectedUhid) {
      loadHistoryForUhid(selectedUhid);
    }
  };

  const handleRecordVitals = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await api.post('/patients/vitals', {
        ...vitalsForm,
        visitId: vitalsForm.visitId ? Number(vitalsForm.visitId) : null,
        temperatureF: vitalsForm.temperatureF ? Number(vitalsForm.temperatureF) : null,
        pulseBpm: vitalsForm.pulseBpm ? Number(vitalsForm.pulseBpm) : null,
        spo2Percent: vitalsForm.spo2Percent ? Number(vitalsForm.spo2Percent) : null,
        weightKg: vitalsForm.weightKg ? Number(vitalsForm.weightKg) : null,
        heightCm: vitalsForm.heightCm ? Number(vitalsForm.heightCm) : null,
      });
      const savedUhid = vitalsForm.patientUhid;
      setMessage('Patient vitals recorded successfully.');
      setVitalsForm({
        patientUhid: savedUhid,
        visitId: '',
        bloodPressure: '',
        temperatureF: '',
        pulseBpm: '',
        spo2Percent: '',
        weightKg: '',
        heightCm: '',
        notes: '',
      });
      if (savedUhid) {
        setUhid(savedUhid);
        await loadHistoryForUhid(savedUhid);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record vitals.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSummary = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await api.post('/patients/discharge-summary', {
        ...summaryForm,
        visitId: Number(summaryForm.visitId),
      });
      const savedUhid = summaryForm.patientUhid;
      setMessage('Discharge summary saved successfully.');
      setSummaryForm({
        patientUhid: savedUhid,
        visitId: '',
        finalDiagnosis: '',
        treatmentGiven: '',
        dischargeMedications: '',
        followUpInstructions: '',
        followUpDate: '',
      });
      if (savedUhid) {
        setUhid(savedUhid);
        await loadHistoryForUhid(savedUhid);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save discharge summary.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSoapNote = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!soapForm.patientUhid?.trim()) {
      setError('Patient UHID is required.');
      return;
    }
    setLoading(true);
    try {
      const postUrl = breakGlassUnlockedReason
        ? `/patients/emr/soap-notes?emergencyOverride=true&reason=${encodeURIComponent(breakGlassUnlockedReason)}`
        : '/patients/emr/soap-notes';
      await api.post(postUrl, {
        ...soapForm,
        patientUhid: soapForm.patientUhid.trim(),
        visitId: soapForm.visitId ? Number(soapForm.visitId) : null,
        specialtyTemplate: specialtyKey,
        specialtyData: JSON.stringify(specialtyValues),
      });
      const savedUhid = soapForm.patientUhid.trim();
      setMessage('Case note (SOAP) saved successfully.');
      setSpecialtyValues({});
      setSoapForm((prev) => ({
        patientUhid: savedUhid,
        visitId: prev.visitId,
        subjective: '',
        objective: '',
        assessment: '',
        plan: '',
        icd10Code: '',
        snomedCode: '',
      }));
      if (savedUhid) {
        setUhid(savedUhid);
        await loadHistoryForUhid(savedUhid);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save case note.');
    } finally {
      setLoading(false);
    }
  };

  const tabBarStyle = {
    display: 'inline-flex',
    gap: 6,
    padding: 5,
    background: '#f1f5f9',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
  };

  const tabBtnStyle = (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    padding: '9px 16px',
    borderRadius: 8,
    border: 'none',
    background: active ? '#ffffff' : 'transparent',
    color: active ? '#1d4ed8' : '#475569',
    fontWeight: 600,
    fontSize: '0.88rem',
    cursor: 'pointer',
    boxShadow: active ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
  });

  return (
    <div className={styles.pageContainer}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <HeartPulse size={24} color="#2563eb" />
            Clinical Records — Vitals &amp; Discharge Summary
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Record triage vitals, draft structured discharge summaries, and review patient clinical history.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={tabBarStyle}>
            <button type="button" onClick={() => setActiveTab('vitals')} style={tabBtnStyle(activeTab === 'vitals')}>
              <Activity size={15} /> Vitals &amp; Triage
            </button>
            <button type="button" onClick={() => setActiveTab('soap')} style={tabBtnStyle(activeTab === 'soap')}>
              <FileText size={15} /> Case Notes (SOAP)
            </button>
            <button type="button" onClick={() => setActiveTab('discharge')} style={tabBtnStyle(activeTab === 'discharge')}>
              <FileText size={15} /> Discharge Summary
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 16px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            <Printer size={15} /> Print / PDF
          </button>
        </div>
      </div>

      {/* Patient History Lookup Card */}
      <div className={styles.formCard} style={{ padding: '18px 24px' }}>
        <form
          onSubmit={handleLoad}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
            alignItems: 'end',
          }}
        >
          {patients.length > 0 && (
            <div className={styles.fieldGroup}>
              <label>Quick Select Patient</label>
              <select
                value={uhid}
                onChange={(e) => handlePatientQuickSelect(e.target.value)}
                className={styles.formInput}
              >
                <option value="">-- Choose Registered Patient --</option>
                {patients.map((p) => (
                  <option key={p.uhid || p.patientId} value={p.uhid || ''}>
                    {p.patientName || `Patient #${p.patientId}`} ({p.uhid || `ID ${p.patientId}`})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={styles.fieldGroup}>
            <label>Lookup by Patient UHID</label>
            <input
              type="text"
              placeholder="e.g. UHID-2026-10001"
              value={uhid}
              onChange={(e) => setUhid(e.target.value)}
              required
              className={styles.formInput}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="submit"
              disabled={loading}
              className={styles.submitBtn}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 42 }}
            >
              <Search size={16} /> Load Clinical History
            </button>
          </div>
        </form>
      </div>

      {activeTab === 'vitals' ? (
        <>
          {canWriteVitals && (
          <div className={styles.formCard}>
            <h3>Record Patient Vitals</h3>
            <form
              onSubmit={handleRecordVitals}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '16px 18px',
              }}
            >
              <div className={styles.fieldGroup}>
                <label>Patient UHID *</label>
                <input
                  type="text"
                  placeholder="UHID-2026-10001"
                  value={vitalsForm.patientUhid}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, patientUhid: e.target.value }))}
                  required
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Visit ID</label>
                <input
                  type="number"
                  placeholder="Optional Visit #"
                  value={vitalsForm.visitId}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, visitId: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Blood Pressure (mmHg)</label>
                <input
                  type="text"
                  placeholder="120/80"
                  value={vitalsForm.bloodPressure}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, bloodPressure: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Temperature (°F)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="98.6"
                  value={vitalsForm.temperatureF}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, temperatureF: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Pulse Rate (bpm)</label>
                <input
                  type="number"
                  placeholder="76"
                  value={vitalsForm.pulseBpm}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, pulseBpm: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>SpO2 (%)</label>
                <input
                  type="number"
                  placeholder="99"
                  value={vitalsForm.spo2Percent}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, spo2Percent: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="68.5"
                  value={vitalsForm.weightKg}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, weightKg: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Height (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="172"
                  value={vitalsForm.heightCm}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, heightCm: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Clinical Triage Notes</label>
                <input
                  type="text"
                  placeholder="Observations, pain score, or triage alerts"
                  value={vitalsForm.notes}
                  onChange={(e) => setVitalsForm((p) => ({ ...p, notes: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
                <button
                  type="submit"
                  disabled={loading}
                  className={styles.submitBtn}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <Save size={16} /> Save Vitals
                </button>
              </div>
            </form>
          </div>
          )}

          <div className={styles.tableCard}>
            <h3>Recorded Vitals History {uhid ? `— ${uhid}` : ''}</h3>
            {vitalsList.length > 0 ? (
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Recorded At</th>
                    <th>BP</th>
                    <th>Temp</th>
                    <th>Pulse</th>
                    <th>SpO2</th>
                    <th>Weight</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {vitalsList.map((v) => (
                    <tr key={v.id}>
                      <td>{v.recordedAt ? new Date(v.recordedAt).toLocaleString() : '-'}</td>
                      <td style={{ fontWeight: 600 }}>{v.bloodPressure || '-'}</td>
                      <td>{v.temperatureF ? `${v.temperatureF} °F` : '-'}</td>
                      <td>{v.pulseBpm ? `${v.pulseBpm} bpm` : '-'}</td>
                      <td>{v.spo2Percent ? `${v.spo2Percent}%` : '-'}</td>
                      <td>{v.weightKg ? `${v.weightKg} kg` : '-'}</td>
                      <td>{v.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p style={{ color: '#64748b', margin: 0 }}>
                Select a patient or enter a UHID above to view recorded vitals.
              </p>
            )}
          </div>
        </>
      ) : activeTab === 'soap' ? (
        <>
          {breakGlassOpen && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: 12,
                padding: '16px 20px',
                marginBottom: 16,
              }}
            >
              <div style={{ fontWeight: 700, color: '#991b1b', marginBottom: 6 }}>
                Restricted Chart — Care-Team Access Required
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: '#7f1d1d' }}>
                This patient is not in your active care team. For emergencies or covering duties, enter a clinical reason (min 10 characters) to unlock and log an audit event:
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Reason (e.g. Covering OPD / Emergency stabilization)"
                  value={breakGlassReason}
                  onChange={(e) => setBreakGlassReason(e.target.value)}
                  className={styles.formInput}
                  style={{ flex: 1, minWidth: 260 }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (breakGlassReason.trim().length < 10) {
                      setError('Please enter at least 10 characters for Break-the-Glass audit.');
                      return;
                    }
                    loadHistoryForUhid(uhid || soapForm.patientUhid, breakGlassReason.trim());
                  }}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#dc2626',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Unlock Chart (Audited)
                </button>
              </div>
            </div>
          )}

          {canWriteEmr && (
          <div className={styles.formCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0 }}>
                  {(SPECIALTY_TEMPLATES[specialtyKey] || SPECIALTY_TEMPLATES.GENERAL).title}
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {doctorDeptLabel ? `Auto-selected for ${doctorDeptLabel}` : 'Department-specific clinical note'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  value={specialtyKey}
                  onChange={(e) => {
                    setSpecialtyKey(e.target.value);
                    setSpecialtyValues({});
                  }}
                  className={styles.formInput}
                  style={{ width: 'auto', minWidth: 200 }}
                  title="Switch department template"
                >
                  {Object.values(SPECIALTY_TEMPLATES).map((tpl) => (
                    <option key={tpl.key} value={tpl.key}>
                      {tpl.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSpecialtyValues(buildNormalValuesForTemplate(specialtyKey))}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    border: '1px solid #86efac',
                    background: '#f0fdf4',
                    color: '#15803d',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  ✓ Fill Normal
                </button>
              </div>
            </div>
            <form
              onSubmit={handleSaveSoapNote}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px 18px' }}
            >
              <div className={styles.fieldGroup}>
                <label>Patient UHID *</label>
                <input
                  type="text"
                  placeholder="UHID-2026-10001"
                  value={soapForm.patientUhid}
                  onChange={(e) => setSoapForm((p) => ({ ...p, patientUhid: e.target.value }))}
                  required
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Visit ID</label>
                <input
                  type="number"
                  placeholder="Optional Visit #"
                  value={soapForm.visitId}
                  onChange={(e) => setSoapForm((p) => ({ ...p, visitId: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>ICD-10 Code</label>
                <input
                  type="text"
                  placeholder="e.g. J06.9"
                  value={soapForm.icd10Code}
                  onChange={(e) => setSoapForm((p) => ({ ...p, icd10Code: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>SNOMED Code</label>
                <input
                  type="text"
                  placeholder="Optional SNOMED CT"
                  value={soapForm.snomedCode}
                  onChange={(e) => setSoapForm((p) => ({ ...p, snomedCode: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Subjective (Chief Complaint &amp; History) *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Patient complaints, duration, and symptom history..."
                  value={soapForm.subjective}
                  onChange={(e) => setSoapForm((p) => ({ ...p, subjective: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              {(() => {
                const tpl = SPECIALTY_TEMPLATES[specialtyKey] || SPECIALTY_TEMPLATES.GENERAL;
                return (
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 12,
                      padding: 16,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 12, fontSize: '0.92rem' }}>
                      {tpl.title} — Structured Findings
                    </div>

                    {tpl.table && (
                      <div style={{ overflowX: 'auto', marginBottom: 14 }}>
                        <table className={styles.dataTable} style={{ background: '#ffffff' }}>
                          <thead>
                            <tr>
                              <th>{tpl.table.rowLabelHeader}</th>
                              {tpl.table.columns.map((col) => (
                                <th key={col.key}>{col.label}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tpl.table.rows.map((row) => (
                              <tr key={row.key}>
                                <td style={{ fontWeight: 600 }}>{row.label}</td>
                                {tpl.table.columns.map((col) => (
                                  <td key={col.key}>
                                    <input
                                      type="text"
                                      placeholder={col.placeholder || ''}
                                      value={specialtyValues?.table?.[row.key]?.[col.key] || ''}
                                      onChange={(e) =>
                                        setSpecialtyValues((prev) => ({
                                          ...prev,
                                          table: {
                                            ...(prev.table || {}),
                                            [row.key]: {
                                              ...((prev.table || {})[row.key] || {}),
                                              [col.key]: e.target.value,
                                            },
                                          },
                                        }))
                                      }
                                      className={styles.formInput}
                                      style={{ minWidth: 85, padding: '6px 8px' }}
                                    />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                      {(tpl.fields || []).map((field) => (
                        <div key={field.key} className={styles.fieldGroup}>
                          <label>{field.label}</label>
                          {field.type === 'select' ? (
                            <select
                              value={specialtyValues[field.key] || ''}
                              onChange={(e) =>
                                setSpecialtyValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className={styles.formInput}
                            >
                              <option value="">-- Select --</option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              placeholder={field.placeholder || ''}
                              value={specialtyValues[field.key] || ''}
                              onChange={(e) =>
                                setSpecialtyValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className={styles.formInput}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Additional Objective Notes (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Physical exam findings, systemic observations..."
                  value={soapForm.objective}
                  onChange={(e) => setSoapForm((p) => ({ ...p, objective: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Assessment (Clinical Impression / Diagnosis) *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Provisional or confirmed clinical assessment..."
                  value={soapForm.assessment}
                  onChange={(e) => setSoapForm((p) => ({ ...p, assessment: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Plan (Treatment, Investigations &amp; Follow-up) *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Medications, lab tests ordered, lifestyle advice, follow-up..."
                  value={soapForm.plan}
                  onChange={(e) => setSoapForm((p) => ({ ...p, plan: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
                <button
                  type="submit"
                  disabled={loading}
                  className={styles.submitBtn}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <Save size={16} /> Save Case Note
                </button>
              </div>
            </form>
          </div>
          )}

          <div className={styles.tableCard}>
            <h3>Saved Case Notes (SOAP) {uhid ? `— ${uhid}` : ''}</h3>
            {soapNotes.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {soapNotes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: 12,
                      padding: 18,
                      background: '#f8fafc',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 10,
                        paddingBottom: 10,
                        borderBottom: '1px solid #e2e8f0',
                      }}
                    >
                      <strong style={{ color: '#0f172a' }}>
                        {n.visitId ? `Visit #${n.visitId}` : 'OPD Case Note'} {n.doctorUsername ? `• Dr. ${n.doctorUsername}` : ''}
                        {n.specialtyTemplate ? ` • ${SPECIALTY_TEMPLATES[n.specialtyTemplate]?.title || n.specialtyTemplate}` : ''}
                      </strong>
                      <span className={styles.badgeBlue}>
                        {n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Recorded'}
                        {n.icd10Code ? ` • ICD-10: ${n.icd10Code}` : ''}
                      </span>
                    </div>
                    {(() => {
                      let parsed = null;
                      try {
                        if (n.specialtyData) parsed = JSON.parse(n.specialtyData);
                      } catch {
                        parsed = null;
                      }
                      const tpl = n.specialtyTemplate ? SPECIALTY_TEMPLATES[n.specialtyTemplate] : null;
                      if (!parsed) return null;
                      return (
                        <div style={{ marginBottom: 12, padding: 12, background: '#ffffff', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                          {tpl?.table && parsed.table && (
                            <div style={{ overflowX: 'auto', marginBottom: 8 }}>
                              <table className={styles.dataTable}>
                                <thead>
                                  <tr>
                                    <th>{tpl.table.rowLabelHeader}</th>
                                    {tpl.table.columns.map((c) => (
                                      <th key={c.key}>{c.label}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {tpl.table.rows.map((r) => (
                                    <tr key={r.key}>
                                      <td style={{ fontWeight: 600 }}>{r.label}</td>
                                      {tpl.table.columns.map((c) => (
                                        <td key={c.key}>{parsed.table?.[r.key]?.[c.key] || '-'}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', fontSize: '0.86rem' }}>
                            {(tpl?.fields || []).map((f) =>
                              parsed[f.key] ? (
                                <span key={f.key}>
                                  <strong>{f.label}:</strong> {parsed[f.key]}
                                </span>
                              ) : null
                            )}
                          </div>
                        </div>
                      );
                    })()}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, fontSize: '0.9rem' }}>
                      <div><strong>Subjective:</strong> {n.subjective || '-'}</div>
                      <div><strong>Objective:</strong> {n.objective || '-'}</div>
                      <div><strong>Assessment:</strong> {n.assessment || '-'}</div>
                      <div><strong>Plan:</strong> {n.plan || '-'}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#64748b', margin: 0 }}>
                No case notes recorded yet. Select a patient above to view or write SOAP case notes.
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          {canManageDischarge && (
          <div className={styles.formCard}>
            <h3>Create Discharge Summary</h3>
            <form
              onSubmit={handleCreateSummary}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px 18px' }}
            >
              <div className={styles.fieldGroup}>
                <label>Patient UHID *</label>
                <input
                  type="text"
                  placeholder="UHID-2026-10001"
                  value={summaryForm.patientUhid}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, patientUhid: e.target.value }))}
                  required
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Visit ID *</label>
                <input
                  type="number"
                  placeholder="Enter Visit ID"
                  value={summaryForm.visitId}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, visitId: e.target.value }))}
                  required
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Follow-up Date</label>
                <input
                  type="date"
                  value={summaryForm.followUpDate}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, followUpDate: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Final Diagnosis *</label>
                <textarea
                  rows={2}
                  placeholder="Primary and secondary confirmed diagnoses..."
                  value={summaryForm.finalDiagnosis}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, finalDiagnosis: e.target.value }))}
                  required
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
                <label>Treatment &amp; Procedures Given</label>
                <textarea
                  rows={2}
                  placeholder="Summary of clinical management, IV therapy, procedures performed..."
                  value={summaryForm.treatmentGiven}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, treatmentGiven: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Discharge Medications</label>
                <textarea
                  rows={3}
                  placeholder="Take-home medications and dosage schedule..."
                  value={summaryForm.dischargeMedications}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, dischargeMedications: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Follow-up &amp; Home Care Instructions</label>
                <textarea
                  rows={3}
                  placeholder="Diet, wound care, warning signs, and review visit instructions..."
                  value={summaryForm.followUpInstructions}
                  onChange={(e) => setSummaryForm((p) => ({ ...p, followUpInstructions: e.target.value }))}
                  className={styles.formInput}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
                <button
                  type="submit"
                  disabled={loading}
                  className={styles.submitBtn}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <Save size={16} /> Save Discharge Summary
                </button>
              </div>
            </form>
          </div>
          )}

          <div className={styles.tableCard}>
            <h3>Saved Discharge Summaries {uhid ? `— ${uhid}` : ''}</h3>
            {summaries.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {summaries.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: 12,
                      padding: 18,
                      background: '#f8fafc',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 10,
                        paddingBottom: 10,
                        borderBottom: '1px solid #e2e8f0',
                      }}
                    >
                      <strong style={{ color: '#0f172a' }}>Visit #{s.visitId}</strong>
                      <span className={styles.badgeBlue}>
                        Discharged: {s.dischargedAt ? new Date(s.dischargedAt).toLocaleDateString() : 'Recorded'}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, fontSize: '0.9rem' }}>
                      <div><strong>Diagnosis:</strong> {s.finalDiagnosis || '-'}</div>
                      <div><strong>Treatment:</strong> {s.treatmentGiven || '-'}</div>
                      <div><strong>Medications:</strong> {s.dischargeMedications || '-'}</div>
                      <div><strong>Follow-up:</strong> {s.followUpDate || 'TBD'} {s.followUpInstructions ? `— ${s.followUpInstructions}` : ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#64748b', margin: 0 }}>
                No discharge summaries loaded yet. Select a patient above to view history.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ClinicalRecordsPage;
