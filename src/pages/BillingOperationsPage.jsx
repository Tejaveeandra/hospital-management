import React, { useState, useEffect } from 'react';
import {
  IndianRupee,
  Printer,
  Search,
  Wallet,
  FileText,
  Percent,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Download,
  RefreshCw,
} from 'lucide-react';
import api from '../api/api';
import { showToast } from '../components/ToastPopup';
import { hasAnyPermission } from '../utils/permissionUtils';
import styles from './ModulePages.module.css';

const BillingOperationsPage = () => {
  const canCreateBilling = hasAnyPermission('BILLING_CREATE', 'BILLING_WRITE', 'BILLING_MANAGE', 'PAYMENT_MANAGE');
  const canModifyBilling = hasAnyPermission('BILLING_UPDATE', 'BILLING_DELETE', 'BILLING_MANAGE', 'PAYMENT_MANAGE');
  const canManageTariff = hasAnyPermission('TARIFF_MANAGE', 'BILLING_MANAGE', 'PAYMENT_MANAGE');
  const [activeTab, setActiveTab] = useState('reconciliation');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [reconciliation, setReconciliation] = useState(null);
  const [lookupUhid, setLookupUhid] = useState('');
  const [payments, setPayments] = useState([]);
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

  // IPD Advance Wallet state
  const [walletUhid, setWalletUhid] = useState('');
  const [walletInfo, setWalletInfo] = useState(null);
  const [depositAmt, setDepositAmt] = useState('');
  const [settleVisitId, setSettleVisitId] = useState('');

  // IPD Master Invoice state
  const [visitIdLookup, setVisitIdLookup] = useState('');
  const [visitInvoice, setVisitInvoice] = useState(null);
  const [visitPayAmt, setVisitPayAmt] = useState('');
  const [visitPayMethod, setVisitPayMethod] = useState('CASH');

  // Tax Rules Admin state
  const [taxTypes, setTaxTypes] = useState([]);
  const [taxRules, setTaxRules] = useState([]);
  const [newRule, setNewRule] = useState({
    taxTypeId: '',
    branchId: '',
    departmentCategory: 'PHARMACY',
    itemCode: '',
    hsnSacCode: '',
    taxPercent: '',
    supplyScope: 'INTRA_STATE',
    taxInclusive: true,
    minAmountThreshold: '0',
  });

  // Hospital Expenses & P&L state
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [pnl, setPnl] = useState(null);
  const [pnlBranchId, setPnlBranchId] = useState('');
  const [newExpense, setNewExpense] = useState({
    branchId: '',
    categoryId: '',
    title: '',
    vendorName: '',
    invoiceRef: '',
    amount: '',
    taxAmount: '0',
    paymentMethod: 'BANK_TRANSFER',
    expenseDate: new Date().toISOString().split('T')[0],
  });

  const loadReconciliation = async () => {
    setError('');
    try {
      const res = await api.get(`/api/payments/reconciliation/shift?date=${date}`);
      setReconciliation(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shift reconciliation');
    }
  };

  useEffect(() => {
    loadReconciliation();
    loadTaxConfig();
    loadExpensesAndPnl();
  }, [date]);

  const loadExpensesAndPnl = async () => {
    try {
      const q = pnlBranchId ? `?branchId=${pnlBranchId}` : '';
      const [catRes, expRes, pnlRes] = await Promise.all([
        api.get('/api/payments/expenses/categories'),
        api.get(`/api/payments/expenses${q}`),
        api.get(`/api/payments/expenses/pnl${q}`),
      ]);
      setExpenseCategories(catRes.data || []);
      setExpenses(expRes.data || []);
      setPnl(pnlRes.data || null);
    } catch {
      /* Non-admin or optional */
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/payments/expenses', {
        ...newExpense,
        categoryId: Number(newExpense.categoryId),
        branchId: newExpense.branchId ? Number(newExpense.branchId) : null,
        amount: parseFloat(newExpense.amount),
        taxAmount: parseFloat(newExpense.taxAmount || '0'),
      });
      setMessage('Hospital expense recorded.');
      setNewExpense({
        branchId: '',
        categoryId: '',
        title: '',
        vendorName: '',
        invoiceRef: '',
        amount: '',
        taxAmount: '0',
        paymentMethod: 'BANK_TRANSFER',
        expenseDate: new Date().toISOString().split('T')[0],
      });
      loadExpensesAndPnl();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record expense');
    }
  };

  const loadTaxConfig = async () => {
    try {
      const [typesRes, rulesRes] = await Promise.all([
        api.get('/api/payments/tax-types'),
        api.get('/api/payments/tax-rules'),
      ]);
      setTaxTypes(typesRes.data || []);
      setTaxRules(rulesRes.data || []);
    } catch {
      /* Non-admin or optional */
    }
  };

  const downloadPdf = async (url, filename) => {
    try {
      const res = await api.get(url, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.setAttribute('download', filename);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download PDF');
    }
  };

  const handleWalletLookup = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.get(`/api/payments/wallet/patient/${encodeURIComponent(walletUhid.trim())}`);
      setWalletInfo(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load wallet');
    }
  };

  const handleWalletDeposit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/api/payments/wallet/deposit', {
        patientUhid: walletUhid.trim(),
        amount: parseFloat(depositAmt),
        remarks: 'Counter Advance Deposit',
      });
      setWalletInfo(res.data);
      setDepositAmt('');
      setMessage(`Deposited ₹${depositAmt} into ${walletUhid}'s advance wallet.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Wallet deposit failed');
    }
  };

  const handleWalletSettle = async () => {
    if (!settleVisitId) return;
    setError('');
    try {
      const res = await api.post(`/api/payments/wallet/settle-invoice/${settleVisitId}`, {});
      setMessage(
        `Applied ₹${res.data.appliedFromWallet} from wallet to Visit #${settleVisitId}. Remaining due: ₹${res.data.invoiceTotalDue}`
      );
      const w = await api.get(`/api/payments/wallet/patient/${encodeURIComponent(walletUhid.trim())}`);
      setWalletInfo(w.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Wallet settlement failed');
    }
  };

  const handleVisitInvoiceLookup = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.get(`/api/payments/invoices/visit/${visitIdLookup}`);
      setVisitInvoice(res.data);
      setVisitPayAmt(res.data?.totalDue || '');
    } catch (err) {
      setVisitInvoice(null);
      setError(err.response?.data?.message || 'Invoice not found for visit');
    }
  };

  const handlePayVisitInvoice = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/api/payments/invoices/visit/${visitIdLookup}/pay`, {
        amount: parseFloat(visitPayAmt),
        paymentMethod: visitPayMethod,
        idempotencyKey: crypto.randomUUID ? crypto.randomUUID() : `INV-${Date.now()}`,
      });
      setMessage(`Paid ₹${visitPayAmt} (${visitPayMethod}) for Visit #${visitIdLookup}`);
      const res = await api.get(`/api/payments/invoices/visit/${visitIdLookup}`);
      setVisitInvoice(res.data);
      loadReconciliation();
    } catch (err) {
      setError(err.response?.data?.message || 'Visit invoice payment failed');
    }
  };

  const handleCreateTaxRule = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/payments/tax-rules', {
        ...newRule,
        taxTypeId: Number(newRule.taxTypeId),
        branchId: newRule.branchId ? Number(newRule.branchId) : null,
        itemCode: newRule.itemCode || null,
        taxPercent: parseFloat(newRule.taxPercent),
        minAmountThreshold: parseFloat(newRule.minAmountThreshold || '0'),
      });
      setMessage('Tax rule created.');
      loadTaxConfig();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create tax rule');
    }
  };

  const handleToggleTaxRule = async (taxRuleId) => {
    try {
      await api.put(`/api/payments/tax-rules/${taxRuleId}/toggle`);
      loadTaxConfig();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle tax rule');
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.get(`/api/payments/patient/${encodeURIComponent(lookupUhid.trim())}`);
      setPayments(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch patient payments');
    }
  };

  const handleClearance = async (paymentId, status) => {
    const failureReason =
      status === 'FAILED' ? window.prompt('Enter bounce/failure reason:', 'Cheque bounced at bank') : '';
    if (status === 'FAILED' && failureReason === null) return;
    try {
      await api.post(
        `/api/payments/${paymentId}/clearance?status=${status}${failureReason ? `&failureReason=${encodeURIComponent(failureReason)}` : ''
        }`
      );
      setMessage(`Payment #${paymentId} marked ${status}`);
      const res = await api.get(`/api/payments/patient/${encodeURIComponent(lookupUhid.trim())}`);
      setPayments(res.data || []);
      loadReconciliation();
    } catch (err) {
      setError(err.response?.data?.message || 'Clearance update failed');
    }
  };

  const handleRefund = async (paymentId, maxAmount) => {
    const reason = window.prompt('Enter refund reason:', 'Appointment cancelled');
    if (reason === null) return;
    const amtInput = window.prompt(
      `Refund amount (max ₹${maxAmount}, leave blank for full):`,
      String(maxAmount || '')
    );
    if (amtInput === null) return;
    const toWallet = window.confirm('Credit this refund to the patient Advance Wallet? (Cancel = normal refund)');
    try {
      const params = new URLSearchParams({ reason, refundToWallet: String(toWallet) });
      if (amtInput.trim()) params.append('amount', amtInput.trim());
      await api.post(`/api/payments/${paymentId}/refund?${params.toString()}`);
      setMessage(`Payment #${paymentId} refunded (${toWallet ? 'credited to Wallet' : 'standard'}).`);
      const res = await api.get(`/api/payments/patient/${encodeURIComponent(lookupUhid.trim())}`);
      setPayments(res.data || []);
      loadReconciliation();
    } catch (err) {
      setError(err.response?.data?.message || 'Refund failed');
    }
  };

  const pillBtn = (bg, color = '#ffffff', border = 'none') => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '6px 12px',
    borderRadius: 8,
    border,
    background: bg,
    color,
    fontWeight: 600,
    fontSize: '0.8rem',
    cursor: 'pointer',
  });

  const kpiStyle = (bg, borderColor) => ({
    padding: '16px 18px',
    background: bg,
    border: `1px solid ${borderColor}`,
    borderRadius: 12,
  });

  const tabs = [
    { key: 'reconciliation', label: 'Shift & P&L', icon: <TrendingUp size={15} /> },
    { key: 'clearances', label: 'Clearance & Refunds', icon: <Search size={15} /> },
    { key: 'ipd', label: 'IPD Invoice & Wallet', icon: <Wallet size={15} /> },
    { key: 'tax', label: 'GST / Tax Rules', icon: <Percent size={15} /> },
    { key: 'expenses', label: 'Hospital Expenses', icon: <FileText size={15} /> },
  ];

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
            <IndianRupee size={24} color="#2563eb" />
            Billing Operations Console
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Shift cash reconciliation, cheque/DD clearances, IPD invoices, advance wallets, GST rules, and P&amp;L tracking.
          </p>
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
          <Printer size={15} /> Print Report
        </button>
      </div>

      {/* Segmented Section Tabs */}
      <div
        style={{
          display: 'inline-flex',
          gap: 6,
          padding: 5,
          background: '#f1f5f9',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        {tabs.map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '9px 15px',
                borderRadius: 8,
                border: 'none',
                background: active ? '#ffffff' : 'transparent',
                color: active ? '#1d4ed8' : '#475569',
                fontWeight: 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: active ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
              }}
            >
              {t.icon} {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHIFT RECONCILIATION & P&L */}
      {activeTab === 'reconciliation' && (
        <>
          <div className={styles.formCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Daily Shift Reconciliation</h3>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={styles.formInput}
                  style={{ width: 170 }}
                />
                <button type="button" onClick={loadReconciliation} style={pillBtn('#f1f5f9', '#334155', '1px solid #cbd5e1')}>
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>
            </div>

            {reconciliation ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                <div style={kpiStyle('#f8fafc', '#e2e8f0')}>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Total Collected</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                    ₹{Number(reconciliation.totalCollected || 0).toLocaleString()}
                  </div>
                </div>
                <div style={kpiStyle('#f0fdf4', '#bbf7d0')}>
                  <div style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>Cash in Drawer</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#15803d', marginTop: 4 }}>
                    ₹{Number(reconciliation.cashInDrawer || 0).toLocaleString()}
                  </div>
                </div>
                <div style={kpiStyle('#fefce8', '#fde047')}>
                  <div style={{ fontSize: '0.8rem', color: '#a16207', fontWeight: 600 }}>Pending Clearances</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#a16207', marginTop: 4 }}>
                    {reconciliation.pendingClearances ?? 0}
                  </div>
                </div>
                <div style={kpiStyle('#fef2f2', '#fecaca')}>
                  <div style={{ fontSize: '0.8rem', color: '#b91c1c', fontWeight: 600 }}>Total Refunded</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#b91c1c', marginTop: 4 }}>
                    ₹{Number(reconciliation.totalRefunded || 0).toLocaleString()}
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ color: '#64748b', margin: 0 }}>No shift reconciliation summary available for this date.</p>
            )}
          </div>

          <div className={styles.formCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <h3 style={{ margin: 0, border: 'none', padding: 0 }}>Net Profit &amp; Loss (P&amp;L) Summary</h3>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="number"
                  placeholder="Branch ID (optional)"
                  value={pnlBranchId}
                  onChange={(e) => setPnlBranchId(e.target.value)}
                  className={styles.formInput}
                  style={{ width: 170 }}
                />
                <button type="button" onClick={loadExpensesAndPnl} className={styles.submitBtn}>
                  Refresh P&amp;L
                </button>
              </div>
            </div>

            {pnl ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                <div style={kpiStyle('#f8fafc', '#e2e8f0')}><small style={{ color: '#64748b', fontWeight: 600 }}>Collections</small><div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 4 }}>₹{pnl.totalCollections}</div></div>
                <div style={kpiStyle('#fef2f2', '#fecaca')}><small style={{ color: '#b91c1c', fontWeight: 600 }}>Refunds</small><div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#b91c1c', marginTop: 4 }}>₹{pnl.totalRefunds}</div></div>
                <div style={kpiStyle('#fefce8', '#fde68a')}><small style={{ color: '#a16207', fontWeight: 600 }}>GST / Tax</small><div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#a16207', marginTop: 4 }}>₹{pnl.totalTax}</div></div>
                <div style={kpiStyle('#eff6ff', '#bfdbfe')}><small style={{ color: '#1d4ed8', fontWeight: 600 }}>Doctor Share</small><div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1d4ed8', marginTop: 4 }}>₹{pnl.doctorShare}</div></div>
                <div style={kpiStyle('#fff7ed', '#fed7aa')}><small style={{ color: '#c2410c', fontWeight: 600 }}>Expenses</small><div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#c2410c', marginTop: 4 }}>₹{pnl.totalExpenses}</div></div>
                <div style={kpiStyle(Number(pnl.netProfit) >= 0 ? '#ecfdf5' : '#fef2f2', Number(pnl.netProfit) >= 0 ? '#a7f3d0' : '#fecaca')}>
                  <small style={{ fontWeight: 600, color: Number(pnl.netProfit) >= 0 ? '#047857' : '#b91c1c' }}>Net Profit</small>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 4, color: Number(pnl.netProfit) >= 0 ? '#047857' : '#b91c1c' }}>₹{pnl.netProfit}</div>
                </div>
              </div>
            ) : (
              <p style={{ color: '#64748b', margin: 0 }}>Click Refresh P&amp;L to load financial metrics.</p>
            )}
          </div>
        </>
      )}

      {/* TAB 2: CLEARANCE & REFUNDS */}
      {activeTab === 'clearances' && (
        <div className={styles.formCard}>
          <h3>Cheque / DD Clearance &amp; Patient Refunds</h3>
          <form onSubmit={handleLookup} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 20 }}>
            <div className={styles.fieldGroup} style={{ flex: '1 1 280px', maxWidth: 420 }}>
              <label>Patient UHID *</label>
              <input
                placeholder="e.g. UHID-2026-10001"
                value={lookupUhid}
                onChange={(e) => setLookupUhid(e.target.value)}
                required
                className={styles.formInput}
              />
            </div>
            <button type="submit" className={styles.submitBtn}>
              Search Payments
            </button>
          </form>

          {payments.length > 0 ? (
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Method</th>
                  <th>Ref / Bank</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.paymentId}>
                    <td style={{ fontWeight: 600 }}>{p.invoiceNumber || `#${p.paymentId}`}</td>
                    <td>{p.paymentMethod} ({p.paymentType || 'FULL'})</td>
                    <td>{p.referenceNumber ? `${p.referenceNumber} (${p.bankName || ''})` : p.transactionId || '-'}</td>
                    <td style={{ fontWeight: 700 }}>₹{p.amount}</td>
                    <td><span className={p.paymentStatus === 'SUCCESS' ? styles.badgeGreen : styles.badgeBlue}>{p.paymentStatus}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {p.paymentStatus === 'PENDING' && canModifyBilling && (
                          <>
                            <button type="button" onClick={() => handleClearance(p.paymentId, 'SUCCESS')} style={pillBtn('#16a34a')}>
                              Clear
                            </button>
                            <button type="button" onClick={() => handleClearance(p.paymentId, 'FAILED')} style={pillBtn('#dc2626')}>
                              Bounce
                            </button>
                          </>
                        )}
                        {p.paymentStatus === 'SUCCESS' && (
                          <>
                            {canModifyBilling && (
                              <button type="button" onClick={() => handleRefund(p.paymentId, p.amount)} style={pillBtn('#fee2e2', '#b91c1c', '1px solid #fecaca')}>
                                Refund
                              </button>
                            )}
                            <button type="button" onClick={() => downloadPdf(`/api/payments/${p.paymentId}/receipt/pdf`, `receipt-${p.paymentId}.pdf`)} style={pillBtn('#f1f5f9', '#334155', '1px solid #cbd5e1')}>
                              <Download size={13} /> PDF
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ color: '#64748b', margin: 0 }}>Enter a patient UHID above to inspect payments, clear cheques, or issue refunds.</p>
          )}
        </div>
      )}

      {/* TAB 3: IPD INVOICE & ADVANCE WALLET */}
      {activeTab === 'ipd' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 20 }}>
          <div className={styles.formCard} style={{ marginBottom: 0 }}>
            <h3>IPD Master Invoice &amp; Direct Payment</h3>
            <form onSubmit={handleVisitInvoiceLookup} style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 18 }}>
              <div className={styles.fieldGroup} style={{ flex: 1, minWidth: 180 }}>
                <label>Visit ID *</label>
                <input
                  type="number"
                  placeholder="Enter Visit ID"
                  value={visitIdLookup}
                  onChange={(e) => setVisitIdLookup(e.target.value)}
                  required
                  className={styles.formInput}
                />
              </div>
              <button type="submit" className={styles.submitBtn}>Load Invoice</button>
            </form>

            {visitInvoice && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 16, background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, fontSize: '0.9rem' }}>
                  <div><strong>UHID:</strong> {visitInvoice.patientUhid}</div>
                  <div><strong>Status:</strong> <span className={styles.badgeBlue}>{visitInvoice.status}</span></div>
                  <div><strong>Subtotal:</strong> ₹{visitInvoice.subtotalAmount || 0}</div>
                  <div><strong>Tax:</strong> ₹{visitInvoice.totalTaxAmount || 0}</div>
                  <div><strong>Total:</strong> ₹{visitInvoice.totalAmount}</div>
                  <div style={{ color: '#b91c1c', fontWeight: 700 }}><strong>Balance Due:</strong> ₹{visitInvoice.totalDue}</div>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => downloadPdf(`/api/payments/invoices/visit/${visitInvoice.visitId}/pdf`, `invoice-visit-${visitInvoice.visitId}.pdf`)}
                    style={pillBtn('#ffffff', '#334155', '1px solid #cbd5e1')}
                  >
                    <Download size={14} /> Download Invoice PDF
                  </button>
                </div>
                {canCreateBilling && Number(visitInvoice.totalDue) > 0 && (
                  <form onSubmit={handlePayVisitInvoice} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, alignItems: 'end', paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
                    <div className={styles.fieldGroup}>
                      <label>Method</label>
                      <select value={visitPayMethod} onChange={(e) => setVisitPayMethod(e.target.value)} className={styles.formInput}>
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="POS_MACHINE">POS Machine</option>
                      </select>
                    </div>
                    <div className={styles.fieldGroup}>
                      <label>Pay Amount (₹)</label>
                      <input type="number" step="0.01" value={visitPayAmt} onChange={(e) => setVisitPayAmt(e.target.value)} required className={styles.formInput} />
                    </div>
                    <button type="submit" className={styles.submitBtn} style={{ background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)' }}>
                      Pay Invoice
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className={styles.formCard} style={{ marginBottom: 0 }}>
            <h3>IPD Patient Advance Wallet</h3>
            <form onSubmit={handleWalletLookup} style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 18 }}>
              <div className={styles.fieldGroup} style={{ flex: 1, minWidth: 180 }}>
                <label>Patient UHID *</label>
                <input
                  placeholder="e.g. UHID-2026-10001"
                  value={walletUhid}
                  onChange={(e) => setWalletUhid(e.target.value)}
                  required
                  className={styles.formInput}
                />
              </div>
              <button type="submit" className={styles.submitBtn}>Check Wallet</button>
            </form>

            {walletInfo && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 16, background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                <div>
                  <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Available Advance Balance</span>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#15803d' }}>₹{Number(walletInfo.balance || 0).toLocaleString()}</div>
                </div>
                {canCreateBilling && (
                  <>
                    <form onSubmit={handleWalletDeposit} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'end' }}>
                      <div className={styles.fieldGroup}>
                        <label>Deposit Advance Amount (₹)</label>
                        <input type="number" step="0.01" placeholder="5000" value={depositAmt} onChange={(e) => setDepositAmt(e.target.value)} required className={styles.formInput} />
                      </div>
                      <button type="submit" className={styles.submitBtn}>Deposit Advance</button>
                    </form>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'end', paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
                      <div className={styles.fieldGroup}>
                        <label>Settle Visit Invoice ID</label>
                        <input type="number" placeholder="Visit ID" value={settleVisitId} onChange={(e) => setSettleVisitId(e.target.value)} className={styles.formInput} />
                      </div>
                      <button type="button" onClick={handleWalletSettle} className={styles.submitBtn} style={{ background: '#0f172a' }}>
                        Settle from Wallet
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: GST / TAX RULES */}
      {activeTab === 'tax' && (
        <>
          {canManageTariff && (
            <div className={styles.formCard}>
              <h3>Create Tax / GST Rule</h3>
              <form
                onSubmit={handleCreateTaxRule}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px 16px', alignItems: 'end' }}
              >
                <div className={styles.fieldGroup}>
                  <label>Tax Type *</label>
                  <select value={newRule.taxTypeId} onChange={(e) => setNewRule({ ...newRule, taxTypeId: e.target.value })} required className={styles.formInput}>
                    <option value="">-- Select Tax Type --</option>
                    {taxTypes.map((t) => <option key={t.taxTypeId} value={t.taxTypeId}>{t.taxCode}</option>)}
                  </select>
                </div>
                <div className={styles.fieldGroup}>
                  <label>Branch ID (blank = Global)</label>
                  <input type="number" placeholder="All Branches" value={newRule.branchId} onChange={(e) => setNewRule({ ...newRule, branchId: e.target.value })} className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Department Category *</label>
                  <input placeholder="e.g. PHARMACY" value={newRule.departmentCategory} onChange={(e) => setNewRule({ ...newRule, departmentCategory: e.target.value })} required className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Item / HSN Code</label>
                  <input placeholder="Optional" value={newRule.itemCode} onChange={(e) => setNewRule({ ...newRule, itemCode: e.target.value })} className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Tax Rate (%) *</label>
                  <input type="number" step="0.01" placeholder="12.00" value={newRule.taxPercent} onChange={(e) => setNewRule({ ...newRule, taxPercent: e.target.value })} required className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Supply Scope</label>
                  <select value={newRule.supplyScope} onChange={(e) => setNewRule({ ...newRule, supplyScope: e.target.value })} className={styles.formInput}>
                    <option value="INTRA_STATE">INTRA_STATE</option>
                    <option value="INTER_STATE">INTER_STATE</option>
                  </select>
                </div>
                <div>
                  <button type="submit" className={styles.submitBtn} style={{ width: '100%' }}>Add Tax Rule</button>
                </div>
              </form>
            </div>
          )}

          <div className={styles.tableCard}>
            <h3>Configured Tax Rules</h3>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tax</th>
                  <th>Branch</th>
                  <th>Category / Item</th>
                  <th>Scope</th>
                  <th>Rate</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {taxRules.map((r) => (
                  <tr key={r.taxRuleId}>
                    <td>#{r.taxRuleId}</td>
                    <td style={{ fontWeight: 600 }}>{r.taxType?.taxCode}</td>
                    <td>{r.branchId ?? 'Global'}</td>
                    <td>{r.departmentCategory}{r.itemCode ? ` / ${r.itemCode}` : ''}</td>
                    <td>{r.supplyScope}</td>
                    <td style={{ fontWeight: 700 }}>{r.taxPercent}%</td>
                    <td>
                      <button
                        type="button"
                        disabled={!canManageTariff}
                        onClick={() => handleToggleTaxRule(r.taxRuleId)}
                        style={pillBtn(r.active ? '#dcfce7' : '#f1f5f9', r.active ? '#15803d' : '#475569', '1px solid #cbd5e1')}
                      >
                        {r.active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                ))}
                {taxRules.length === 0 && (
                  <tr><td colSpan={7} className={styles.emptyRow}>No tax rules configured.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 5: HOSPITAL EXPENSES */}
      {activeTab === 'expenses' && (
        <>
          {canCreateBilling && (
            <div className={styles.formCard}>
              <h3>Record Hospital Expense</h3>
              <form
                onSubmit={handleCreateExpense}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '14px 16px', alignItems: 'end' }}
              >
                <div className={styles.fieldGroup}>
                  <label>Category *</label>
                  <select value={newExpense.categoryId} onChange={(e) => setNewExpense({ ...newExpense, categoryId: e.target.value })} required className={styles.formInput}>
                    <option value="">-- Select Category --</option>
                    {expenseCategories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.displayName}</option>)}
                  </select>
                </div>
                <div className={styles.fieldGroup}>
                  <label>Branch ID</label>
                  <input type="number" placeholder="Optional" value={newExpense.branchId} onChange={(e) => setNewExpense({ ...newExpense, branchId: e.target.value })} className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Expense Title *</label>
                  <input placeholder="e.g. Electricity Bill" value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} required className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Vendor Name</label>
                  <input placeholder="Supplier / Utility" value={newExpense.vendorName} onChange={(e) => setNewExpense({ ...newExpense, vendorName: e.target.value })} className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Invoice Ref</label>
                  <input placeholder="INV-2026-..." value={newExpense.invoiceRef} onChange={(e) => setNewExpense({ ...newExpense, invoiceRef: e.target.value })} className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Amount (₹) *</label>
                  <input type="number" step="0.01" placeholder="0.00" value={newExpense.amount} onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })} required className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Tax (₹)</label>
                  <input type="number" step="0.01" placeholder="0.00" value={newExpense.taxAmount} onChange={(e) => setNewExpense({ ...newExpense, taxAmount: e.target.value })} className={styles.formInput} />
                </div>
                <div className={styles.fieldGroup}>
                  <label>Expense Date</label>
                  <input type="date" value={newExpense.expenseDate} onChange={(e) => setNewExpense({ ...newExpense, expenseDate: e.target.value })} className={styles.formInput} />
                </div>
                <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className={styles.submitBtn}>Record Expense</button>
                </div>
              </form>
            </div>
          )}

          <div className={styles.tableCard}>
            <h3>Recorded Expenses</h3>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Branch</th>
                  <th>Category</th>
                  <th>Title / Vendor</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((ex) => (
                  <tr key={ex.expenseId}>
                    <td>{ex.expenseDate}</td>
                    <td>{ex.branchId ?? 'Global'}</td>
                    <td><span className={styles.badgeGray}>{ex.category?.categoryCode || '-'}</span></td>
                    <td style={{ fontWeight: 600 }}>{ex.title}{ex.vendorName ? ` (${ex.vendorName})` : ''}</td>
                    <td style={{ fontWeight: 700 }}>₹{ex.totalAmount}</td>
                    <td><span className={styles.badgeGreen}>{ex.status}</span></td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr><td colSpan={6} className={styles.emptyRow}>No hospital expenses recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default BillingOperationsPage;
