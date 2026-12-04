import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { getDiagnosticsCatalog, createDiagnosticsCatalog, createDiagnosticOrder } from '../api/clinicalApi';
import { getPatients } from '../api/facilityApi';
import styles from './ModulePages.module.css';
import { useSearchParams } from 'react-router-dom';
import { showToast } from '../components/ToastPopup';
import { hasAnyPermission } from '../utils/permissionUtils';

const DiagnosticsPage = () => {
  const canCreateCatalog = hasAnyPermission('DIAGNOSTICS_CREATE', 'DIAGNOSTICS_WRITE', 'DIAGNOSTICS_MANAGE', 'LAB_MANAGE', 'LAB_WRITE');
  const canOrderTest = hasAnyPermission('DIAGNOSTICS_CREATE', 'DIAGNOSTICS_WRITE', 'DIAGNOSTICS_MANAGE', 'LAB_MANAGE', 'LAB_WRITE', 'EMR_WRITE');
  const [searchParams, setSearchParams] = useSearchParams();
  const op = searchParams.get('op') || 'viewAll';
  const role = (localStorage.getItem('role') || '').toUpperCase();

  // Catalog State
  const [catalog, setCatalog] = useState([]);
  const [orders, setOrders] = useState([]);
  const [testName, setTestName] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [department, setDepartment] = useState('PATHOLOGY');
  const [modality, setModality] = useState('BLOOD');
  const [requiresSample, setRequiresSample] = useState(true);
  const [requiresFasting, setRequiresFasting] = useState(false);
  const [preparationInstructions, setPreparationInstructions] = useState('');

  // Order State
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [selectedTestId, setSelectedTestId] = useState('');
  const [bodyPart, setBodyPart] = useState('');
  const [contrastUsed, setContrastUsed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [msg, setMsgState] = useState('');
  const setMsg = (m) => {
    setMsgState(m);
    if (m) showToast(m, (m.includes('Error') || m.includes('Failed') || m.includes('No ')) ? 'error' : 'success');
  };

  useEffect(() => {
    loadCatalog();
    loadOrders();
    if (op === 'order') {
      loadPatients();
    }
  }, [op]);

  const loadCatalog = async () => {
    try {
      const res = await getDiagnosticsCatalog();
      setCatalog(res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadOrders = async () => {
    try {
      const res = await api.get('/api/diagnostics/orders');
      setOrders(res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadPatients = async () => {
    try {
      const res = await getPatients();
      setPatients(res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const selectedCatalogItem = catalog.find(c => String(c.id) === String(selectedTestId));

  const handleCreateCatalog = async (e) => {
    e.preventDefault();
    setLoading(true); setMsg('');
    try {
      await createDiagnosticsCatalog({
        testName,
        price: parseFloat(basePrice),
        department,
        modality,
        requiresSample,
        requiresFasting,
        preparationInstructions
      });
      setTestName(''); setBasePrice(''); setPreparationInstructions('');
      setMsg('Test added to Catalog!');
      loadCatalog();
    } catch (e) {
      setMsg('Error adding test.');
    } finally {
      setLoading(false);
    }
  };

  const handleOrder = async (e) => {
    e.preventDefault();
    setLoading(true); setMsg('');
    try {
      await createDiagnosticOrder({
        patientUhid: selectedPatient,
        testCatalog: { id: Number(selectedTestId) },
        bodyPart: selectedCatalogItem?.department === 'RADIOLOGY' ? bodyPart : null,
        contrastUsed: selectedCatalogItem?.department === 'RADIOLOGY' ? contrastUsed : false
      });
      setMsg('Diagnostic Test Ordered Successfully!');
      setSelectedPatient(''); setSelectedTestId(''); setBodyPart(''); setContrastUsed(false);
      loadOrders();
    } catch (e) {
      setMsg('Failed to order test.');
    } finally {
      setLoading(false);
    }
  };

  const handleCollectSample = async (orderId, defaultType) => {
    try {
      await api.put(`/api/diagnostics/order/${orderId}/collect-sample?sampleType=${encodeURIComponent(defaultType || 'BLOOD')}`);
      setMsg(`Sample collected for Order #${orderId}`);
      loadOrders();
    } catch (e) {
      setMsg('Error collecting sample.');
    }
  };

  const handleUploadReport = async (orderId, file) => {
    if (!file) return;
    setLoading(true); setMsg('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.post(`/api/diagnostics/order/${orderId}/upload-report`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMsg(`Report uploaded for Order #${orderId}!`);
      loadOrders();
    } catch (e) {
      setMsg('Error uploading report file.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewReport = async (orderId) => {
    try {
      const res = await api.get(`/api/diagnostics/order/${orderId}/report-file`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      window.open(url, '_blank');
    } catch (e) {
      setMsg('No uploaded report file found.');
    }
  };

  const handleCompleteOrder = async (order) => {
    const isRadiology = order.testCatalog?.department === 'RADIOLOGY';
    const resultNote = window.prompt(isRadiology ? 'Enter Radiology Findings:' : 'Enter Lab Result Notes:');
    if (!resultNote) return;
    const impression = isRadiology ? window.prompt('Enter Impression / Summary:', '') : '';
    const reportUrl = window.prompt('Enter Report / Scan URL (optional):', '');
    try {
      const params = new URLSearchParams({ resultNote });
      if (impression) params.append('impression', impression);
      if (reportUrl) params.append('reportUrl', reportUrl);
      await api.put(`/api/diagnostics/order/${order.id}/result?${params.toString()}`);
      setMsg(`Order #${order.id} completed.`);
      loadOrders();
    } catch (e) {
      setMsg('Error completing order.');
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0 }}>Diagnostics Management</h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Order pathology &amp; radiology tests, collect samples, upload lab reports, and manage test catalog.
          </p>
        </div>
        <span style={{ padding: '6px 12px', borderRadius: 999, background: '#e0f2fe', color: '#0369a1', fontSize: '0.82rem', fontWeight: 700 }}>
          Scope: {role || 'ALL'}
        </span>
      </div>
      <div style={{ display: 'inline-flex', gap: '6px', padding: '5px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {[
          { key: 'viewAll', label: 'Orders & Catalog' },
          ...(canOrderTest ? [{ key: 'order', label: 'Order Lab / Scan Test' }] : []),
          ...(canCreateCatalog ? [{ key: 'create', label: 'Add Test to Catalog' }] : []),
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSearchParams({ op: tab.key })}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              border: 'none',
              background: op === tab.key ? '#ffffff' : 'transparent',
              color: op === tab.key ? '#1d4ed8' : '#475569',
              fontWeight: 600,
              fontSize: '0.86rem',
              cursor: 'pointer',
              boxShadow: op === tab.key ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {msg && (
        <div className={`${styles.alert} ${msg.includes('Error') || msg.includes('Failed') ? styles.alertError : styles.alertSuccess}`}>
          {msg}
        </div>
      )}

      {op === 'create' && canCreateCatalog && (
        <div className={styles.formCard}>
          <h3>Add New Test to Catalog</h3>
          <form onSubmit={handleCreateCatalog} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px 20px' }}>
            <div className={styles.fieldGroup}>
              <label>Test Name *</label>
              <input type="text" placeholder="e.g. Complete Blood Count (CBC)" value={testName} onChange={e => setTestName(e.target.value)} required className={styles.formInput} />
            </div>
            <div className={styles.fieldGroup}>
              <label>Department</label>
              <select value={department} onChange={e => {
                const d = e.target.value;
                setDepartment(d);
                setRequiresSample(d === 'PATHOLOGY');
                setModality(d === 'PATHOLOGY' ? 'BLOOD' : d === 'RADIOLOGY' ? 'MRI' : 'ECG');
              }} className={styles.formInput}>
                <option value="PATHOLOGY">PATHOLOGY (Blood / Urine)</option>
                <option value="RADIOLOGY">RADIOLOGY (MRI / CT / X-Ray)</option>
                <option value="CARDIOLOGY">CARDIOLOGY (ECG / Echo)</option>
              </select>
            </div>
            <div className={styles.fieldGroup}>
              <label>Modality</label>
              <select value={modality} onChange={e => setModality(e.target.value)} className={styles.formInput}>
                <option value="BLOOD">BLOOD</option>
                <option value="URINE">URINE</option>
                <option value="MRI">MRI</option>
                <option value="CT">CT</option>
                <option value="XRAY">XRAY</option>
                <option value="USG">USG</option>
                <option value="ECG">ECG</option>
              </select>
            </div>
            <div className={styles.fieldGroup}>
              <label>Price (₹) *</label>
              <input type="number" step="0.01" placeholder="500.00" value={basePrice} onChange={e => setBasePrice(e.target.value)} required className={styles.formInput} />
            </div>
            <div className={styles.fieldGroup} style={{ gridColumn: '1 / -1' }}>
              <label>Preparation Instructions</label>
              <input type="text" value={preparationInstructions} onChange={e => setPreparationInstructions(e.target.value)} placeholder="e.g., Remove metal objects / 8hr fasting" className={styles.formInput} />
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', margin: 0, cursor: 'pointer' }}>
                <input type="checkbox" checked={requiresSample} onChange={e => setRequiresSample(e.target.checked)} />
                Requires Blood / Lab Sample
              </label>
              <label style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', margin: 0, cursor: 'pointer' }}>
                <input type="checkbox" checked={requiresFasting} onChange={e => setRequiresFasting(e.target.checked)} />
                Requires Fasting
              </label>
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
              <button type="submit" disabled={loading} className={styles.submitBtn}>Add to Catalog</button>
            </div>
          </form>
        </div>
      )}

      {op === 'order' && canOrderTest && (
        <div className={styles.formCard}>
          <h3>Order a Diagnostic Test</h3>
          <form onSubmit={handleOrder} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px 20px' }}>
            <div className={styles.fieldGroup}>
              <label>Select Patient *</label>
              <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} required className={styles.formInput}>
                <option value="">-- Choose Patient --</option>
                {patients.map(p => (
                  <option key={p.uhid || p.patientId} value={p.uhid || p.patientId}>
                    {p.patientName || p.firstName} (ID: {p.uhid || p.patientId})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>Select Test from Catalog *</label>
              <select value={selectedTestId} onChange={e => setSelectedTestId(e.target.value)} required className={styles.formInput}>
                <option value="">-- Choose Test --</option>
                {catalog.map(c => (
                  <option key={c.id} value={c.id}>{c.testName} ({c.department} / {c.modality || '-'}) — ₹{c.price}</option>
                ))}
              </select>
            </div>

            {selectedCatalogItem?.department === 'RADIOLOGY' && (
              <>
                <div className={styles.fieldGroup}>
                  <label>Body Part (Radiology) *</label>
                  <input type="text" value={bodyPart} onChange={e => setBodyPart(e.target.value)} placeholder="e.g., Brain, Spine, Right Knee" required className={styles.formInput} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', paddingTop: 20 }}>
                  <label style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', margin: 0, cursor: 'pointer' }}>
                    <input type="checkbox" checked={contrastUsed} onChange={e => setContrastUsed(e.target.checked)} />
                    Contrast Required
                  </label>
                </div>
              </>
            )}

            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
              <button type="submit" disabled={loading} className={styles.submitBtn}>Submit Diagnostic Order</button>
            </div>
          </form>
        </div>
      )}

      {op === 'viewAll' && (
        <>
          <div className={styles.tableCard} style={{ marginBottom: '1.5rem' }}>
            <h3>Diagnostic Orders Queue (Filtered by Login)</h3>
            <table className={styles.dataTable}>
              <thead>
                <tr><th>ID</th><th>Patient UHID</th><th>Test</th><th>Category</th><th>Details</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 700, color: '#64748b' }}>#{o.id}</td>
                    <td className={styles.fontCode}>{o.patientUhid}</td>
                    <td style={{ fontWeight: 600 }}>{o.testCatalog?.testName}</td>
                    <td><span className={styles.badgeBlue}>{o.testCatalog?.department} / {o.testCatalog?.modality || '-'}</span></td>
                    <td>
                      {o.testCatalog?.department === 'RADIOLOGY'
                        ? `${o.bodyPart || '-'} ${o.contrastUsed ? '(Contrast)' : ''}`
                        : (o.testCatalog?.requiresSample ? (o.sampleCollected ? `Sample: ${o.sampleType}` : 'Sample Pending') : 'No Sample')}
                    </td>
                    <td>
                      <span className={o.status === 'COMPLETED' ? styles.badgeGreen : styles.badgeGray}>
                        {o.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                        {o.testCatalog?.requiresSample && o.status === 'PENDING' && (
                          <button type="button" onClick={() => handleCollectSample(o.id, o.testCatalog?.modality)} style={{ padding: '6px 10px', borderRadius: 7, border: 'none', background: '#0284c7', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                            Collect Sample
                          </button>
                        )}
                        {o.status !== 'COMPLETED' && (
                          <button type="button" onClick={() => handleCompleteOrder(o)} style={{ padding: '6px 10px', borderRadius: 7, border: 'none', background: '#16a34a', color: '#fff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                            Enter Result
                          </button>
                        )}
                        <label style={{ cursor: 'pointer', padding: '5px 10px', border: '1px solid #cbd5e1', borderRadius: 7, fontSize: '0.78rem', fontWeight: 600, background: '#ffffff', color: '#334155', margin: 0 }}>
                          Upload PDF/Scan
                          <input type="file" accept=".pdf,.png,.jpg,.jpeg,.dcm" style={{ display: 'none' }} onChange={(e) => handleUploadReport(o.id, e.target.files?.[0])} />
                        </label>
                        {o.reportUrl && (
                          <button type="button" onClick={() => handleViewReport(o.id)} style={{ padding: '6px 10px', borderRadius: 7, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                            View Report
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan="7" className={styles.emptyRow}>No orders found for your department/modality.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className={styles.tableCard}>
            <h3>Diagnostics Catalog (Filtered by Login)</h3>
            <table className={styles.dataTable}>
              <thead>
                <tr><th>ID</th><th>Test Name</th><th>Department</th><th>Modality</th><th>Sample?</th><th>Price</th></tr>
              </thead>
              <tbody>
                {catalog.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700, color: '#64748b' }}>#{t.id}</td>
                    <td style={{ fontWeight: 600 }}>{t.testName}</td>
                    <td><span className={styles.badgeBlue}>{t.department}</span></td>
                    <td>{t.modality || '-'}</td>
                    <td>{t.requiresSample ? 'Yes' : 'No'}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>₹{t.price}</td>
                  </tr>
                ))}
                {catalog.length === 0 && <tr><td colSpan="6" className={styles.emptyRow}>No diagnostic tests found for your scope.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default DiagnosticsPage;
