import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/api';
import { getPatients } from '../api/facilityApi';
import { hasPermission } from '../utils/permissionUtils';
import { Pill, FileText, CheckCircle2, AlertCircle, PlusCircle, Search, RefreshCw, Send, ArrowLeft } from 'lucide-react';
import { showToast } from '../components/ToastPopup';
import styles from './PrescriptionsPage.module.css';

const PrescriptionsPage = ({ initialOperation }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentRole = (localStorage.getItem('role') || '').toUpperCase().replace(/-/g, '_');
  const canCreateRx =
    hasPermission('PRESCRIPTION_CREATE') ||
    hasPermission('PRESCRIPTION_MANAGE') ||
    hasPermission('ALL_PRIVILEGES');
  const canDispenseRx =
    hasPermission('MEDICINE_DISPENSE') ||
    hasPermission('PHARMACY_MANAGE') ||
    hasPermission('ALL_PRIVILEGES') ||
    ['PHARMACIST', 'RECEPTIONIST', 'ADMIN', 'SUPER_ADMIN'].includes(currentRole);

  const paramOp = searchParams.get('op');
  const paramUhid = searchParams.get('uhid') || '';
  const paramDoctorCode = searchParams.get('doctorCode') || '';
  const paramPatientName = searchParams.get('patientName') || '';
  const paramDiagnosis = searchParams.get('diagnosis') || '';
  const paramVisitId = searchParams.get('visitId') || '';
  const paramVisitCode = searchParams.get('visitCode') || '';

  const [operationMode, setOperationMode] = useState(paramOp || initialOperation || null); // 'list' | 'create' | 'dispense' | 'byPatient'
  const [prescriptions, setPrescriptions] = useState([]);
  const [storeMedicines, setStoreMedicines] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);

  // Dispense Form State
  const [dispenseCode, setDispenseCode] = useState('');

  // Search by Patient State
  const [patientSearchUhid, setPatientSearchUhid] = useState(paramUhid);
  const [patientPrescriptions, setPatientPrescriptions] = useState([]);

  // Create Form State
  const [createForm, setCreateForm] = useState({
    patientUhid: paramUhid,
    visitId: paramVisitId,
    visitCode: paramVisitCode,
    doctorCode: paramDoctorCode,
    prescriptionDate: new Date().toISOString().split('T')[0],
    diagnosis: paramDiagnosis,
    medicines: [
      { medicineName: '', dosage: '1 tablet', duration: '5 days', isMorning: true, isAfternoon: false, isEvening: true, quantity: 10 }
    ]
  });

  const showNotification = (text, type = 'info') => {
    if (text) showToast(text, type === 'error' ? 'error' : 'success');
  };

  const fetchAllPrescriptions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/prescriptions');
      if (res.status === 200 && Array.isArray(res.data)) {
        setPrescriptions(res.data);
      }
    } catch (e) {
      console.warn('Could not load all prescriptions:', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOperation = (mode) => {
    setOperationMode(mode);
    if (mode) {
      setSearchParams({ op: mode });
    } else {
      setSearchParams({});
    }
  };

  useEffect(() => {
    setOperationMode(paramOp || initialOperation || null);
  }, [paramOp, initialOperation]);

  useEffect(() => {
    if (paramUhid || paramDoctorCode || paramDiagnosis || paramVisitId || paramVisitCode) {
      setCreateForm(prev => ({
        ...prev,
        patientUhid: paramUhid || prev.patientUhid,
        visitId: paramVisitId || prev.visitId,
        visitCode: paramVisitCode || prev.visitCode,
        doctorCode: paramDoctorCode || prev.doctorCode,
        diagnosis: paramDiagnosis || prev.diagnosis,
      }));
      if (paramUhid) {
        setPatientSearchUhid(paramUhid);
      }
    }
  }, [paramUhid, paramDoctorCode, paramDiagnosis, paramVisitId, paramVisitCode]);

  // Auto-resolve active visitId & visitCode whenever patientUhid changes and visit isn't filled
  useEffect(() => {
    const uhidTrim = (createForm.patientUhid || '').trim();
    if (!uhidTrim || uhidTrim.length < 6) return;
    let active = true;
    api
      .get(`/patients/uhid/${encodeURIComponent(uhidTrim)}/active-visit`)
      .then(res => {
        if (!active || !res.data) return;
        setCreateForm(prev => {
          if ((prev.patientUhid || '').trim() !== uhidTrim) return prev;
          return {
            ...prev,
            visitId: res.data.visitId ? String(res.data.visitId) : prev.visitId,
            visitCode: res.data.visitCode || prev.visitCode,
          };
        });
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [createForm.patientUhid]);

  useEffect(() => {
    fetchAllPrescriptions();
    api.get('/api/medicine-store/list')
      .then(res => setStoreMedicines(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });

    const username = (localStorage.getItem('username') || '').toLowerCase();
    const userIdStr = localStorage.getItem('userId') || '';
    const role = (localStorage.getItem('role') || '').toUpperCase();

    getPatients()
      .then(res => {
        const list = Array.isArray(res.data) ? res.data : [];
        setPatients(list);
        if (role === 'PATIENT') {
          const mine =
            list.find(p => p.username && p.username.toLowerCase() === username) ||
            list.find(p => userIdStr && String(p.userId) === String(userIdStr)) ||
            list[0];
          if (mine?.uhid) {
            setPatientSearchUhid(prev => prev || mine.uhid);
            setCreateForm(prev => (prev.patientUhid ? prev : { ...prev, patientUhid: mine.uhid }));
          }
        }
      })
      .catch(() => setPatients([]));

    if (role === 'DOCTOR' && (username || userIdStr)) {
      api.get('/doctors/getAllDoctors')
        .then(res => {
          const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
          const mine =
            list.find(d => d.username && d.username.toLowerCase() === username) ||
            list.find(d => userIdStr && String(d.userId) === String(userIdStr));
          if (mine?.doctorCode) {
            setCreateForm(prev => (prev.doctorCode ? prev : { ...prev, doctorCode: mine.doctorCode }));
          }
        })
        .catch(() => { });
    }
  }, []);

  useEffect(() => {
    if (operationMode === 'list') {
      fetchAllPrescriptions();
    }
  }, [operationMode]);

  const handleDispense = async (e) => {
    e.preventDefault();
    if (!dispenseCode.trim()) {
      showNotification('Please enter a valid prescription code', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put(`/api/prescriptions/${encodeURIComponent(dispenseCode.trim())}/dispense`);
      showNotification(`Prescription ${dispenseCode} successfully dispensed!`, 'success');
      setDispenseCode('');
      fetchAllPrescriptions();
    } catch (err) {
      const errDetail = err.response?.data?.message || err.message || 'Invalid prescription code or already dispensed';
      showNotification(`Failed to dispense: ${errDetail}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePatientSearch = async (e) => {
    e.preventDefault();
    if (!patientSearchUhid.trim()) {
      showNotification('Please enter a patient UHID or ID', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/api/prescriptions/patient/${encodeURIComponent(patientSearchUhid.trim())}`);
      if (res.status === 200 && Array.isArray(res.data)) {
        setPatientPrescriptions(res.data);
      } else {
        setPatientPrescriptions([]);
        showNotification('No prescriptions found for this patient', 'info');
      }
    } catch (err) {
      // Fallback endpoint check
      try {
        const fallback = await api.get(`/api/prescriptions/getPrescriptionByPatientId/${encodeURIComponent(patientSearchUhid.trim())}`);
        setPatientPrescriptions(Array.isArray(fallback.data) ? fallback.data : []);
      } catch {
        setPatientPrescriptions([]);
        showNotification('No prescriptions found matching patient identifier', 'info');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddMedicineRow = () => {
    setCreateForm(prev => ({
      ...prev,
      medicines: [
        ...prev.medicines,
        { medicineName: '', dosage: '1 tablet', duration: '5 days', isMorning: true, isAfternoon: false, isEvening: true, quantity: 10 }
      ]
    }));
  };

  const handleRemoveMedicineRow = (index) => {
    setCreateForm(prev => ({
      ...prev,
      medicines: prev.medicines.filter((_, idx) => idx !== index)
    }));
  };

  const handleMedicineChange = (index, field, value) => {
    setCreateForm(prev => {
      const updated = [...prev.medicines];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, medicines: updated };
    });
  };

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    if (!createForm.patientUhid.trim()) {
      showNotification('Please enter a valid Patient UHID', 'error');
      return;
    }
    setLoading(true);
    try {
      const resolvedVisitId = createForm.visitId ? Number(createForm.visitId) : null;
      const payload = {
        patientUhid: createForm.patientUhid.trim(),
        visitId: resolvedVisitId,
        doctorCode: createForm.doctorCode.trim() || 'DOC-GEN',
        prescriptionDate: createForm.prescriptionDate,
        confirmAllergyOverride: false,
        medicines: createForm.medicines.map(m => ({
          medicineName: m.medicineName,
          storeMedicineId: m.storeMedicineId || null,
          outsidePharmacy: Boolean(m.outsidePharmacy),
          patientUhid: createForm.patientUhid.trim(),
          visitId: resolvedVisitId,
          dosage: m.dosage,
          duration: m.duration,
          isMorning: Boolean(m.isMorning),
          isAfternoon: Boolean(m.isAfternoon),
          isEvening: Boolean(m.isEvening),
          quantity: Number(m.quantity) || 10
        }))
      };

      let res;
      try {
        res = await api.post('/api/prescriptions', payload);
      } catch (err) {
        const errMsg = err.response?.data?.message || err.message || '';
        if (errMsg.includes('ALLERGY_ALERT')) {
          const override = window.confirm(`${errMsg}\n\nDo you still want to prescribe and override this allergy alert?`);
          if (!override) {
            setLoading(false);
            return;
          }
          res = await api.post('/api/prescriptions', { ...payload, confirmAllergyOverride: true });
        } else {
          throw err;
        }
      }
      showNotification(`Prescription created successfully! Code: ${res.data?.prescriptionCode || 'Generated'}`, 'success');
      setCreateForm(prev => ({
        patientUhid: '',
        doctorCode: prev.doctorCode,
        prescriptionDate: new Date().toISOString().split('T')[0],
        diagnosis: '',
        medicines: [
          { medicineName: '', dosage: '1 tablet', duration: '5 days', isMorning: true, isAfternoon: false, isEvening: true, quantity: 10 }
        ]
      }));
      handleSelectOperation('list');
      fetchAllPrescriptions();
    } catch (err) {
      const errDetail = err.response?.data?.message || err.message || 'Error creating prescription';
      showNotification(`Failed to create prescription: ${errDetail}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>

      {/* HUB VIEW: Operation Cards ONLY when no operation is selected */}
      {!operationMode && (
        <div className={styles.hubWrapper}>
          <div className={styles.hubHeader}>
            <h2 className={styles.hubTitle}>Prescriptions Management</h2>
            <p className={styles.hubSubtitle}>
              Select an operation below to open its dedicated page
            </p>
          </div>

          <div className={styles.operationCardsGrid}>
            <div
              className={styles.opCard}
              onClick={() => handleSelectOperation('list')}
            >
              <div className={styles.opCardIcon}>
                <FileText size={22} />
              </div>
              <div className={styles.opCardInfo}>
                <h4>Prescription Registry</h4>
                <p>Browse and review all patient medication records</p>
              </div>
              <span className={styles.opCardBadge}>{prescriptions.length} Records</span>
            </div>

            {canCreateRx && (
              <div
                className={styles.opCard}
                onClick={() => handleSelectOperation('create')}
              >
                <div className={styles.opCardIcon}>
                  <PlusCircle size={22} />
                </div>
                <div className={styles.opCardInfo}>
                  <h4>Issue Prescription</h4>
                  <p>Prescribe medications, dosage, and frequencies</p>
                </div>
                <span className={`${styles.opCardBadge} ${styles.badgeGreen}`}>+ New Rx</span>
              </div>
            )}

            {canDispenseRx && (
              <div
                className={styles.opCard}
                onClick={() => handleSelectOperation('dispense')}
              >
                <div className={styles.opCardIcon}>
                  <Pill size={22} />
                </div>
                <div className={styles.opCardInfo}>
                  <h4>Pharmacy Dispense</h4>
                  <p>Fulfill and dispense prescribed medicines</p>
                </div>
                <span className={`${styles.opCardBadge} ${styles.badgeOrange}`}>Dispense</span>
              </div>
            )}

            <div
              className={styles.opCard}
              onClick={() => handleSelectOperation('byPatient')}
            >
              <div className={styles.opCardIcon}>
                <Search size={22} />
              </div>
              <div className={styles.opCardInfo}>
                <h4>Patient Rx Lookup</h4>
                <p>Search medication history by Patient UHID</p>
              </div>
              <span className={`${styles.opCardBadge} ${styles.badgeBlue}`}>Lookup</span>
            </div>
          </div>
        </div>
      )}

      {operationMode && (
        <div className={styles.backBar}>
          <button
            type="button"
            onClick={() => handleSelectOperation(null)}
            className={styles.backButton}
          >
            <ArrowLeft size={16} className={styles.backIcon} />
            <span>Back to Prescriptions Hub</span>
          </button>
        </div>
      )}

      {/* TAB 1: LIST PRESCRIPTIONS */}
      {operationMode === 'list' && (
        <div className={styles.section}>
          <h3>Active Hospital Prescriptions</h3>
          {loading ? (
            <p className={styles.loading}>Loading prescription records...</p>
          ) : prescriptions.length > 0 ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Rx Code</th>
                  <th>Date</th>
                  <th>Patient UHID</th>
                  <th>Doctor</th>
                  <th>Status</th>
                  {canDispenseRx && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((p, idx) => {
                  const isDispensed = Boolean(p.dispensed || (p.status || '').toUpperCase() === 'DISPENSED');
                  return (
                    <tr key={p.prescriptionId || p.prescriptionCode || idx}>
                      <td><strong>{p.prescriptionCode || `#${p.prescriptionId}`}</strong></td>
                      <td>{p.prescriptionDate || p.createdAt || 'N/A'}</td>
                      <td>{p.patientUhid || `Patient #${p.patientId}`}</td>
                      <td>{p.doctorName || p.doctorCode || 'Attending Doctor'}</td>
                      <td>
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: isDispensed ? '#ecfdf5' : '#fef3c7',
                          color: isDispensed ? '#059669' : '#d97706'
                        }}>
                          {isDispensed ? 'DISPENSED' : (p.status || 'PENDING')}
                        </span>
                      </td>
                      {canDispenseRx && (
                        <td>
                          {!isDispensed && (
                            <button
                              type="button"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              onClick={() => {
                                setDispenseCode(p.prescriptionCode);
                                handleSelectOperation('dispense');
                              }}
                            >
                              Dispense
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p style={{ color: '#64748b' }}>No prescription logs recorded yet. Click "Issue Prescription" to create one.</p>
          )}
        </div>
      )}

      {/* TAB 2: CREATE PRESCRIPTION */}
      {operationMode === 'create' && canCreateRx && (
        <div className={styles.section}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <h3 style={{ margin: 0 }}>Issue New Medical Prescription</h3>
            {(paramPatientName || createForm.patientUhid || createForm.visitCode) && (
              <span style={{ padding: '5px 12px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontSize: '0.82rem', fontWeight: 600 }}>
                {paramPatientName ? `${paramPatientName} • ` : ''}
                {createForm.patientUhid || 'Select Patient'}
                {createForm.visitCode ? ` • ${createForm.visitCode}` : ''}
              </span>
            )}
          </div>
          <form onSubmit={handleCreatePrescription}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              {patients.length > 0 && (
                <div>
                  <label>Quick Select Patient</label>
                  <select
                    value={patients.some(p => p.uhid === createForm.patientUhid) ? createForm.patientUhid : ''}
                    onChange={e => {
                      const selectedUhid = e.target.value;
                      if (selectedUhid) {
                        setCreateForm(prev => ({ ...prev, patientUhid: selectedUhid }));
                      }
                    }}
                    style={{ width: '100%', maxWidth: '100%' }}
                  >
                    <option value="">-- Choose Patient (Auto-fills UHID) --</option>
                    {patients.map(p => (
                      <option key={p.uhid || p.patientId} value={p.uhid || ''}>
                        {p.patientName || `Patient #${p.patientId}`} ({p.uhid || `ID ${p.patientId}`})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label>Patient UHID *</label>
                <input
                  type="text"
                  list="rx-patient-uhids"
                  placeholder="e.g. UHID-2026-10001"
                  value={createForm.patientUhid}
                  onChange={e => setCreateForm({ ...createForm, patientUhid: e.target.value })}
                  required
                  style={{ width: '100%', maxWidth: '100%' }}
                />
                <datalist id="rx-patient-uhids">
                  {patients.map(p => (
                    <option key={p.uhid || p.patientId} value={p.uhid || ''}>
                      {p.patientName || ''}
                    </option>
                  ))}
                </datalist>
              </div>

              <div>
                <label>Doctor Code *</label>
                <input
                  type="text"
                  placeholder="e.g. DOC-1001"
                  value={createForm.doctorCode}
                  onChange={e => setCreateForm({ ...createForm, doctorCode: e.target.value })}
                  style={{ width: '100%', maxWidth: '100%' }}
                />
              </div>

              <div>
                <label>Prescription Date *</label>
                <input
                  type="date"
                  value={createForm.prescriptionDate}
                  onChange={e => setCreateForm({ ...createForm, prescriptionDate: e.target.value })}
                  required
                  style={{ width: '100%', maxWidth: '100%' }}
                />
              </div>
            </div>

            <h4>Medication Items</h4>
            {createForm.medicines.map((med, idx) => (
              <div key={idx} className={styles.medicineRow}>
                <div style={{ flex: 2, minWidth: '220px' }}>
                  <label>Medicine Name (Store / Outside)</label>
                  <select
                    value={med.outsidePharmacy ? '__OUTSIDE__' : (med.storeMedicineId || '')}
                    onChange={e => {
                      const val = e.target.value;
                      if (val === '__OUTSIDE__') {
                        setCreateForm(prev => {
                          const updated = [...prev.medicines];
                          updated[idx] = { ...updated[idx], outsidePharmacy: true, storeMedicineId: null, medicineName: '' };
                          return { ...prev, medicines: updated };
                        });
                      } else {
                        const found = storeMedicines.find(sm => String(sm.id) === val);
                        setCreateForm(prev => {
                          const updated = [...prev.medicines];
                          updated[idx] = {
                            ...updated[idx],
                            outsidePharmacy: false,
                            storeMedicineId: found ? found.id : null,
                            medicineName: found ? found.name : ''
                          };
                          return { ...prev, medicines: updated };
                        });
                      }
                    }}
                    required={!med.outsidePharmacy}
                    style={{ width: '100%', margin: 0 }}
                  >
                    <option value="">-- Select Store Medicine --</option>
                    {storeMedicines.map(sm => (
                      <option key={sm.id} value={sm.id} disabled={sm.stockCount <= 0}>
                        {sm.name} — Stock: {sm.stockCount} (₹{sm.price}){sm.batchNumber ? ` | Batch: ${sm.batchNumber}` : ''}{sm.expiryDate ? ` | Exp: ${sm.expiryDate}` : ''}
                      </option>
                    ))}
                    <option value="__OUTSIDE__">Other / Outside Pharmacy (Not in Store)</option>
                  </select>
                  {med.outsidePharmacy && (
                    <input
                      type="text"
                      placeholder="Enter outside medicine name *"
                      value={med.medicineName}
                      onChange={e => handleMedicineChange(idx, 'medicineName', e.target.value)}
                      required
                      style={{ width: '100%', marginTop: '6px' }}
                    />
                  )}
                </div>

                <div style={{ flex: 1, minWidth: '120px' }}>
                  <label>Dosage</label>
                  <input
                    type="text"
                    placeholder="1 tablet"
                    value={med.dosage}
                    onChange={e => handleMedicineChange(idx, 'dosage', e.target.value)}
                    required
                    style={{ width: '100%', margin: 0 }}
                  />
                </div>

                <div style={{ flex: 1, minWidth: '100px' }}>
                  <label>Duration</label>
                  <input
                    type="text"
                    placeholder="5 days"
                    value={med.duration}
                    onChange={e => handleMedicineChange(idx, 'duration', e.target.value)}
                    required
                    style={{ width: '100%', margin: 0 }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '20px' }}>
                  <label><input type="checkbox" checked={med.isMorning} onChange={e => handleMedicineChange(idx, 'isMorning', e.target.checked)} /> M</label>
                  <label><input type="checkbox" checked={med.isAfternoon} onChange={e => handleMedicineChange(idx, 'isAfternoon', e.target.checked)} /> A</label>
                  <label><input type="checkbox" checked={med.isEvening} onChange={e => handleMedicineChange(idx, 'isEvening', e.target.checked)} /> E</label>
                </div>

                {createForm.medicines.length > 1 && (
                  <div style={{ paddingTop: '18px' }}>
                    <button type="button" className={styles.danger} onClick={() => handleRemoveMedicineRow(idx)}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}

            <button type="button" onClick={handleAddMedicineRow} style={{ backgroundColor: '#64748b', marginRight: '12px' }}>
              + Add Another Medicine
            </button>

            <button type="submit" disabled={loading}>
              <Send size={15} style={{ display: 'inline', marginRight: '6px' }} />
              {loading ? 'Submitting...' : 'Issue Prescription'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: DISPENSE MEDICINES */}
      {operationMode === 'dispense' && canDispenseRx && (
        <div className={styles.section}>
          <h3>Pharmacy Medicine Dispensing</h3>
          <p style={{ color: '#64748b', marginBottom: '16px' }}>Enter the unique prescription code to verify and dispense medication.</p>
          <form onSubmit={handleDispense} style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, maxWidth: '400px' }}>
              <label>Prescription Code *</label>
              <input
                type="text"
                placeholder="e.g. RX-2026-0001"
                value={dispenseCode}
                onChange={e => setDispenseCode(e.target.value)}
                required
                style={{ width: '100%', margin: 0 }}
              />
            </div>
            <button type="submit" disabled={loading} style={{ margin: 0 }}>
              <Pill size={16} style={{ display: 'inline', marginRight: '6px' }} />
              {loading ? 'Dispensing...' : 'Dispense Prescription'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: PATIENT SEARCH */}
      {operationMode === 'byPatient' && (
        <div className={styles.section}>
          <h3>Lookup Prescriptions by Patient</h3>
          <form onSubmit={handlePatientSearch} style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '20px' }}>
            <div style={{ flex: 1, maxWidth: '400px' }}>
              <label>Patient UHID or ID *</label>
              <input
                type="text"
                placeholder="e.g. UHID-2026-00001"
                value={patientSearchUhid}
                onChange={e => setPatientSearchUhid(e.target.value)}
                required
                style={{ width: '100%', margin: 0 }}
              />
            </div>
            <button type="submit" disabled={loading} style={{ margin: 0 }}>
              <Search size={16} style={{ display: 'inline', marginRight: '6px' }} />
              {loading ? 'Searching...' : 'Find Prescriptions'}
            </button>
          </form>

          {patientPrescriptions.length > 0 && (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Rx Code</th>
                  <th>Date</th>
                  <th>Doctor</th>
                  <th>Medicines Count</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {patientPrescriptions.map((p, idx) => (
                  <tr key={p.prescriptionId || p.prescriptionCode || idx}>
                    <td><strong>{p.prescriptionCode || `#${p.prescriptionId}`}</strong></td>
                    <td>{p.prescriptionDate || p.createdAt || 'N/A'}</td>
                    <td>{p.doctorName || p.doctorCode || 'Doctor'}</td>
                    <td>{p.medicines ? p.medicines.length : 0} items</td>
                    <td>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: p.dispensed ? '#ecfdf5' : '#fef3c7',
                        color: p.dispensed ? '#059669' : '#d97706'
                      }}>
                        {p.dispensed ? 'DISPENSED' : 'PENDING'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default PrescriptionsPage;
