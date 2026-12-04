import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { claimInsurance, getInvoicesByPatient } from '../api/financeApi';
import { getPatients } from '../api/facilityApi';
import { hasAnyPermission } from '../utils/permissionUtils';
import styles from './ModulePages.module.css';

const InsuranceClaimsPage = () => {
  const canManageClaims = hasAnyPermission('INSURANCE_MANAGE', 'TARIFF_MANAGE', 'BILLING_MANAGE');
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');

  const [invoices, setInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState('');

  const [claimAmount, setClaimAmount] = useState('');
  const [insuranceProvider, setInsuranceProvider] = useState('');

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    getPatients()
      .then((res) => setPatients(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPatients([]));
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      getInvoicesByPatient(selectedPatient)
        .then((res) => setInvoices(Array.isArray(res.data) ? res.data : []))
        .catch(() => setInvoices([]));
    } else {
      setInvoices([]);
      setSelectedInvoice('');
    }
  }, [selectedPatient]);

  const handleClaim = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      await claimInsurance(selectedInvoice, {
        provider: insuranceProvider,
        amount: parseFloat(claimAmount),
      });
      setFeedback({
        type: 'success',
        text: `Insurance claim for ₹${Number(claimAmount).toLocaleString()} submitted successfully to ${insuranceProvider}.`,
      });
      setSelectedInvoice('');
      setClaimAmount('');
      setInsuranceProvider('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Error submitting claim. Ensure the selected invoice is valid.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={24} color="#2563eb" />
          Insurance &amp; TPA Claims Desk
        </h2>
        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
          Select a patient invoice and submit cashless or reimbursement claims to insurance payers.
        </p>
      </div>

      {feedback && (
        <div className={`${styles.alert} ${feedback.type === 'success' ? styles.alertSuccess : styles.alertError}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {!canManageClaims ? (
        <div className={styles.formCard}>
          <p style={{ margin: 0, color: '#64748b' }}>
            You have read-only access to Insurance &amp; TPA Claims. Claim submission requires <code>INSURANCE_MANAGE</code>, <code>TARIFF_MANAGE</code>, or <code>BILLING_MANAGE</code>.
          </p>
        </div>
      ) : (
      <div className={styles.formCard}>
        <h3>Submit New Insurance Claim</h3>
        <form onSubmit={handleClaim}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px 20px' }}>
            <div className={styles.fieldGroup}>
              <label>Select Patient *</label>
              <select
                value={selectedPatient}
                onChange={(e) => setSelectedPatient(e.target.value)}
                required
                className={styles.formInput}
              >
                <option value="">-- Choose Patient --</option>
                {patients.map((p) => (
                  <option key={p.uhid || p.patientId} value={p.uhid || p.patientId}>
                    {p.patientName || p.firstName || `Patient #${p.patientId}`} ({p.uhid || `ID ${p.patientId}`})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>Select Patient Invoice *</label>
              <select
                value={selectedInvoice}
                onChange={(e) => setSelectedInvoice(e.target.value)}
                required
                className={styles.formInput}
                disabled={!selectedPatient}
              >
                <option value="">
                  {!selectedPatient
                    ? '-- Select Patient First --'
                    : invoices.length === 0
                      ? '-- No Invoices Found --'
                      : '-- Choose Invoice --'}
                </option>
                {invoices.map((inv) => {
                  const invAmt = inv.amount ?? inv.totalAmount ?? 0;
                  return (
                    <option key={inv.id || inv.paymentId || inv.invoiceNumber} value={inv.id || inv.paymentId || inv.invoiceNumber}>
                      Invoice #{inv.invoiceNumber || inv.paymentId || inv.id} — ₹{Number(invAmt).toLocaleString()} ({inv.status || inv.paymentStatus || 'OPEN'})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>Insurance / TPA Provider *</label>
              <input
                type="text"
                placeholder="e.g. Star Health, HDFC Ergo, Medi Assist"
                value={insuranceProvider}
                onChange={(e) => setInsuranceProvider(e.target.value)}
                required
                className={styles.formInput}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label>Claim Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                placeholder="e.g. 25000.00"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value)}
                required
                className={styles.formInput}
              />
            </div>
          </div>

          <div className={styles.formActionsRow}>
            <button
              type="submit"
              disabled={loading}
              className={styles.submitBtn}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <Send size={15} />
              {loading ? 'Submitting Claim...' : 'Submit Claim to Payer'}
            </button>
          </div>
        </form>
      </div>
      )}
    </div>
  );
};

export default InsuranceClaimsPage;
