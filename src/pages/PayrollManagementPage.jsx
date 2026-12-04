import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Printer,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  Receipt,
  PlusCircle,
  FileSpreadsheet,
} from 'lucide-react';
import api from '../api/api';
import { showToast } from '../components/ToastPopup';
import { hasAnyPermission } from '../utils/permissionUtils';
import styles from './ModulePages.module.css';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const statusBadgeStyle = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'PAID' || s === 'APPROVED') {
    return { background: '#dcfce7', color: '#15803d', border: '1px solid #86efac' };
  }
  if (s === 'REJECTED') {
    return { background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' };
  }
  if (s === 'DRAFT') {
    return { background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' };
  }
  return { background: '#fef3c7', color: '#b45309', border: '1px solid #fcd34d' };
};

const PayrollManagementPage = ({ defaultTab = 'my' }) => {
  const role = (localStorage.getItem('role') || '').toUpperCase();
  const isAdminOrHr = ['ADMIN', 'SUPER_ADMIN', 'HR'].includes(role)
    || hasAnyPermission('HR_MANAGE', 'PAYROLL_MANAGE', 'PAYROLL_READ');
  const [activeTab, setActiveTab] = useState(isAdminOrHr && defaultTab !== 'my' ? defaultTab : 'my');

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [payrolls, setPayrolls] = useState([]);
  const [myPayslips, setMyPayslips] = useState([]);
  const [extraDuties, setExtraDuties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bankReference, setBankReference] = useState('');
  const setMessage = (msg) => {
    if (msg) showToast(msg, 'success');
  };
  const setError = (err) => {
    if (err) showToast(err, 'error');
  };

  const [manualExtra, setManualExtra] = useState({
    employeeType: 'DOCTOR',
    doctorId: '',
    staffId: '',
    dutyType: 'NIGHT_DUTY',
    amount: '',
    remarks: '',
  });

  const loadPayrolls = async () => {
    if (!isAdminOrHr) return;
    setLoading(true);
    try {
      const res = await api.get(`/api/hr/payroll?month=${month}&year=${year}`);
      setPayrolls(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payroll records.');
    } finally {
      setLoading(false);
    }
  };

  const loadMyPayslips = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/hr/payroll/my-payslips');
      setMyPayslips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your payslips.');
    } finally {
      setLoading(false);
    }
  };

  const loadExtraDuties = async () => {
    if (!isAdminOrHr) return;
    setLoading(true);
    try {
      const res = await api.get('/api/hr/extra-duty');
      setExtraDuties(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load extra duty logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setError('');
    setMessage('');
    if (activeTab === 'payroll') loadPayrolls();
    else if (activeTab === 'extra') loadExtraDuties();
    else loadMyPayslips();
  }, [activeTab, month, year]);

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await api.post(`/api/hr/payroll/generate?month=${month}&year=${year}`);
      setMessage(`Payroll generated for ${MONTHS[month - 1]} ${year}.`);
      await loadPayrolls();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate payroll.');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    setError('');
    try {
      const url = action === 'mark-paid' && bankReference.trim()
        ? `/api/hr/payroll/${id}/mark-paid?bankReference=${encodeURIComponent(bankReference.trim())}`
        : `/api/hr/payroll/${id}/${action}`;
      await api.put(url);
      setMessage(`Payroll #${id} updated (${action}).`);
      await loadPayrolls();
    } catch (err) {
      setError(err.response?.data?.message || `Action ${action} failed.`);
    }
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectablePayrolls = payrolls.filter((p) => p.status !== 'PAID');
  const allSelectableChecked =
    selectablePayrolls.length > 0 && selectablePayrolls.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allSelectableChecked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectablePayrolls.map((p) => p.id));
    }
  };

  const handleBulkAction = async (endpoint) => {
    if (selectedIds.length === 0) {
      setError('Select at least one employee payroll row.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = endpoint === 'bulk-mark-paid'
        ? { ids: selectedIds, bankReference: bankReference.trim() || null }
        : { ids: selectedIds };
      const res = await api.post(`/api/hr/payroll/${endpoint}`, payload);
      const count = Array.isArray(res.data) ? res.data.length : selectedIds.length;
      setMessage(
        endpoint === 'bulk-mark-paid'
          ? `Marked ${count} payroll record(s) as PAID${bankReference.trim() ? ` (Ref: ${bankReference.trim()})` : ''}.`
          : `Approved ${count} payroll record(s).`
      );
      setSelectedIds([]);
      await loadPayrolls();
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk payroll update failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleExtraStatus = async (id, status) => {
    try {
      await api.put(`/api/hr/extra-duty/${id}/status?status=${status}`);
      await loadExtraDuties();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update extra duty status.');
    }
  };

  const handleAddExtra = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/hr/extra-duty', {
        employeeType: manualExtra.employeeType,
        doctorId: manualExtra.employeeType === 'DOCTOR' ? Number(manualExtra.doctorId) : null,
        staffId: manualExtra.employeeType === 'STAFF' ? Number(manualExtra.staffId) : null,
        dutyType: manualExtra.dutyType,
        amount: Number(manualExtra.amount),
        remarks: manualExtra.remarks,
        status: 'APPROVED',
      });
      setManualExtra({ employeeType: 'DOCTOR', doctorId: '', staffId: '', dutyType: 'NIGHT_DUTY', amount: '', remarks: '' });
      setMessage('Extra duty added and approved.');
      await loadExtraDuties();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add extra duty.');
    }
  };

  const tabBarStyle = {
    display: 'inline-flex',
    gap: 6,
    padding: 5,
    background: '#f1f5f9',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    flexWrap: 'wrap',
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

  const smallBtnStyle = (bg) => ({
    padding: '6px 12px',
    borderRadius: 8,
    border: 'none',
    background: bg,
    color: '#ffffff',
    fontWeight: 600,
    fontSize: '0.8rem',
    cursor: 'pointer',
  });

  const totalNet = myPayslips.reduce((sum, p) => sum + Number(p.netSalary || 0), 0);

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
            <Wallet size={24} color="#2563eb" />
            Payroll &amp; Compensation
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            {activeTab === 'my'
              ? 'View your monthly salary statements, consultation share, and extra duty earnings.'
              : 'Run monthly hospital payroll, approve extra duty allowances, and disburse salaries.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={tabBarStyle}>
            {isAdminOrHr && (
              <>
                <button type="button" onClick={() => setActiveTab('payroll')} style={tabBtnStyle(activeTab === 'payroll')}>
                  <FileSpreadsheet size={15} /> Monthly Payroll Run
                </button>
                <button type="button" onClick={() => setActiveTab('extra')} style={tabBtnStyle(activeTab === 'extra')}>
                  <CalendarClock size={15} /> Extra Duty / Overtime
                </button>
              </>
            )}
            <button type="button" onClick={() => setActiveTab('my')} style={tabBtnStyle(activeTab === 'my')}>
              <Receipt size={15} /> My Payslips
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

      {activeTab === 'payroll' && isAdminOrHr && (
        <div className={styles.tableCard}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 14,
              marginBottom: 18,
              paddingBottom: 16,
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div className={styles.fieldGroup} style={{ minWidth: 160 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Month</label>
                <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={styles.formInput}>
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>{m}</option>
                  ))}
                </select>
              </div>
              <div className={styles.fieldGroup} style={{ width: 120 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>Year</label>
                <input
                  type="number"
                  min="2020"
                  max="2035"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className={styles.formInput}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className={styles.submitBtn}
              style={{ background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)' }}
            >
              {loading ? 'Generating...' : `Generate ${MONTHS[month - 1]} ${year} Payroll`}
            </button>
          </div>

          {payrolls.length > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                padding: '12px 16px',
                marginBottom: 14,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                  {selectedIds.length} selected
                </span>
                <input
                  type="text"
                  placeholder="Bank Deposit / UTR Ref (e.g. NEFT-NOV26-001)"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  className={styles.formInput}
                  style={{ minWidth: 280 }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={loading || selectedIds.length === 0}
                  onClick={() => handleBulkAction('bulk-approve')}
                  style={{
                    ...smallBtnStyle('#2563eb'),
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    opacity: selectedIds.length === 0 ? 0.5 : 1,
                  }}
                >
                  Approve Selected
                </button>
                <button
                  type="button"
                  disabled={loading || selectedIds.length === 0}
                  onClick={() => handleBulkAction('bulk-mark-paid')}
                  style={{
                    ...smallBtnStyle('#16a34a'),
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    opacity: selectedIds.length === 0 ? 0.5 : 1,
                  }}
                >
                  Mark Selected Paid
                </button>
              </div>
            </div>
          )}

          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={allSelectableChecked}
                    onChange={toggleSelectAll}
                    title="Select all unpaid rows"
                  />
                </th>
                <th>Type</th>
                <th>Employee</th>
                <th>Base</th>
                <th>Consult Share</th>
                <th>Extra Duty</th>
                <th>Leave Ded.</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payrolls.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.status !== 'PAID' && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelectId(p.id)}
                      />
                    )}
                  </td>
                  <td><span className={styles.badgeBlue}>{p.employeeType}</span></td>
                  <td style={{ fontWeight: 600 }}>{p.employeeName}</td>
                  <td>₹{Number(p.baseSalary || 0).toLocaleString()}</td>
                  <td>₹{Number(p.consultationEarnings || 0).toLocaleString()}</td>
                  <td>₹{Number(p.extraDutyPay || 0).toLocaleString()}</td>
                  <td>₹{Number(p.leaveDeductions || 0).toLocaleString()}</td>
                  <td style={{ fontWeight: 700, color: '#0f172a' }}>₹{Number(p.netSalary || 0).toLocaleString()}</td>
                  <td>
                    <span
                      style={{
                        ...statusBadgeStyle(p.status),
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                      }}
                    >
                      {p.status}
                    </span>
                    {p.status === 'PAID' && (p.bankReference || p.paidAt) && (
                      <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 4 }}>
                        {p.bankReference ? `Ref: ${p.bankReference}` : 'Deposited'}
                        {p.paidAt ? ` • ${new Date(p.paidAt).toLocaleDateString()}` : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {p.status === 'DRAFT' && (
                        <button type="button" onClick={() => handleAction(p.id, 'approve')} style={smallBtnStyle('#2563eb')}>
                          Approve
                        </button>
                      )}
                      {p.status === 'APPROVED' && (
                        <button type="button" onClick={() => handleAction(p.id, 'mark-paid')} style={smallBtnStyle('#16a34a')}>
                          Mark Paid
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {payrolls.length === 0 && (
                <tr>
                  <td colSpan={9} className={styles.emptyRow}>
                    No payroll records generated for {MONTHS[month - 1]} {year} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'extra' && isAdminOrHr && (
        <>
          <div className={styles.formCard}>
            <h3>Record Extra Duty / Overtime Allowance</h3>
            <form
              onSubmit={handleAddExtra}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '14px 16px',
                alignItems: 'end',
              }}
            >
              <div className={styles.fieldGroup}>
                <label>Employee Type</label>
                <select
                  value={manualExtra.employeeType}
                  onChange={(e) => setManualExtra((prev) => ({ ...prev, employeeType: e.target.value }))}
                  className={styles.formInput}
                >
                  <option value="DOCTOR">DOCTOR</option>
                  <option value="STAFF">STAFF</option>
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label>{manualExtra.employeeType === 'DOCTOR' ? 'Doctor ID *' : 'Staff ID *'}</label>
                {manualExtra.employeeType === 'DOCTOR' ? (
                  <input
                    type="number"
                    placeholder="e.g. 1"
                    value={manualExtra.doctorId}
                    onChange={(e) => setManualExtra((prev) => ({ ...prev, doctorId: e.target.value }))}
                    required
                    className={styles.formInput}
                  />
                ) : (
                  <input
                    type="number"
                    placeholder="e.g. 1"
                    value={manualExtra.staffId}
                    onChange={(e) => setManualExtra((prev) => ({ ...prev, staffId: e.target.value }))}
                    required
                    className={styles.formInput}
                  />
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label>Duty Category</label>
                <select
                  value={manualExtra.dutyType}
                  onChange={(e) => setManualExtra((prev) => ({ ...prev, dutyType: e.target.value }))}
                  className={styles.formInput}
                >
                  <option value="NIGHT_DUTY">Night Duty</option>
                  <option value="EXTRA_SHIFT">Extra Shift</option>
                  <option value="EMERGENCY_CALL">Emergency Call</option>
                  <option value="BONUS">Bonus</option>
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label>Allowance Amount (₹) *</label>
                <input
                  type="number"
                  placeholder="2500"
                  value={manualExtra.amount}
                  onChange={(e) => setManualExtra((prev) => ({ ...prev, amount: e.target.value }))}
                  required
                  className={styles.formInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label>Remarks</label>
                <input
                  type="text"
                  placeholder="Shift coverage note"
                  value={manualExtra.remarks}
                  onChange={(e) => setManualExtra((prev) => ({ ...prev, remarks: e.target.value }))}
                  className={styles.formInput}
                />
              </div>

              <div>
                <button
                  type="submit"
                  className={styles.submitBtn}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, width: '100%', justifyContent: 'center' }}
                >
                  <PlusCircle size={16} /> Add Extra Duty
                </button>
              </div>
            </form>
          </div>

          <div className={styles.tableCard}>
            <h3>Extra Duty Logs</h3>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>Duty Type</th>
                  <th>Hours</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {extraDuties.map((ex) => (
                  <tr key={ex.id}>
                    <td>{ex.dutyDate || '-'}</td>
                    <td style={{ fontWeight: 600 }}>{ex.employeeType} #{ex.doctorId || ex.staffId}</td>
                    <td>{ex.dutyType}</td>
                    <td>{ex.hours ?? '-'}</td>
                    <td style={{ fontWeight: 700 }}>₹{Number(ex.amount || 0).toLocaleString()}</td>
                    <td>
                      <span
                        style={{
                          ...statusBadgeStyle(ex.status),
                          padding: '4px 10px',
                          borderRadius: 999,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td>
                      {ex.status === 'PENDING' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" onClick={() => handleExtraStatus(ex.id, 'APPROVED')} style={smallBtnStyle('#16a34a')}>
                            Approve
                          </button>
                          <button type="button" onClick={() => handleExtraStatus(ex.id, 'REJECTED')} style={smallBtnStyle('#dc2626')}>
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {extraDuties.length === 0 && (
                  <tr>
                    <td colSpan={7} className={styles.emptyRow}>No extra duty entries recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'my' && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              marginBottom: 20,
            }}
          >
            <div className={styles.formCard} style={{ marginBottom: 0, padding: '18px 22px' }}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Total Statements</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{myPayslips.length}</div>
            </div>
            <div className={styles.formCard} style={{ marginBottom: 0, padding: '18px 22px' }}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Cumulative Net Salary</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#15803d', marginTop: 4 }}>
                ₹{totalNet.toLocaleString()}
              </div>
            </div>
            <div className={styles.formCard} style={{ marginBottom: 0, padding: '18px 22px' }}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Latest Status</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#1d4ed8', marginTop: 8 }}>
                {myPayslips[0]?.status || 'Pending Payroll Run'}
              </div>
            </div>
          </div>

          <div className={styles.tableCard}>
            <h3>My Monthly Payslips</h3>
            {myPayslips.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                <Receipt size={38} color="#94a3b8" />
                <h4 style={{ margin: '10px 0 4px', color: '#334155' }}>No payslips generated yet</h4>
                <p style={{ margin: 0, fontSize: '0.88rem' }}>
                  Once HR runs monthly payroll, your itemized payslips will appear here for viewing and PDF printing.
                </p>
              </div>
            ) : (
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Base Salary</th>
                    <th>Consult Share</th>
                    <th>Extra Duty</th>
                    <th>Deductions</th>
                    <th>Net Salary</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myPayslips.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>
                        {MONTHS[(p.payMonth || 1) - 1] || p.payMonth} {p.payYear}
                      </td>
                      <td>₹{Number(p.baseSalary || 0).toLocaleString()}</td>
                      <td>₹{Number(p.consultationEarnings || 0).toLocaleString()}</td>
                      <td>₹{Number(p.extraDutyPay || 0).toLocaleString()}</td>
                      <td>₹{Number((p.leaveDeductions || 0) + (p.otherDeductions || 0)).toLocaleString()}</td>
                      <td style={{ fontWeight: 700, color: '#0f172a' }}>₹{Number(p.netSalary || 0).toLocaleString()}</td>
                      <td>
                        <span
                          style={{
                            ...statusBadgeStyle(p.status),
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {p.status}
                        </span>
                        {p.status === 'PAID' && (p.bankReference || p.paidAt) && (
                          <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 4 }}>
                            {p.bankReference ? `Bank Ref: ${p.bankReference}` : 'Deposited'}
                            {p.paidAt ? ` • ${new Date(p.paidAt).toLocaleDateString()}` : ''}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default PayrollManagementPage;
