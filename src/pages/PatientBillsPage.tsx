import React, { useEffect, useState } from 'react';
import { Receipt, Wallet, RefreshCw } from 'lucide-react';
import api from '../api/api';

interface PaymentRecord {
  paymentId?: number;
  id?: number;
  appointmentId?: number;
  amount?: number;
  totalAmount?: number;
  paymentMethod?: string;
  status?: string;
  paymentStatus?: string;
  createdAt?: string;
  transactionId?: string;
}

const PatientBillsPage: React.FC = () => {
  const username = localStorage.getItem('username') || '';
  const userId = localStorage.getItem('userId') || '';

  const [uhid, setUhid] = useState<string>('');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const loadBills = async () => {
    setLoading(true);
    setError('');
    try {
      const patRes = await api.get('/patients/getAllPatients', { params: { page: 0, size: 100 } });
      const list = Array.isArray(patRes.data?.content)
        ? patRes.data.content
        : Array.isArray(patRes.data)
        ? patRes.data
        : [];
      const mine =
        list.find((p: any) => p.username && p.username.toLowerCase() === username.toLowerCase()) ||
        list.find((p: any) => userId && String(p.userId) === String(userId)) ||
        list[0];

      if (!mine?.uhid) {
        setError('Could not locate your patient UHID.');
        setLoading(false);
        return;
      }

      setUhid(mine.uhid);
      const [payRes, walletRes] = await Promise.allSettled([
        api.get(`/api/payments/patient/${encodeURIComponent(mine.uhid)}`),
        api.get(`/api/payments/wallet/patient/${encodeURIComponent(mine.uhid)}`),
      ]);

      if (payRes.status === 'fulfilled') {
        setPayments(Array.isArray(payRes.value.data) ? payRes.value.data : []);
      }
      if (walletRes.status === 'fulfilled' && walletRes.value.data) {
        setWalletBalance(Number(walletRes.value.data.balance ?? walletRes.value.data.availableBalance ?? 0));
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load your billing history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBills();
  }, []);

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1120px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Receipt size={22} color="#059669" />
            My Hospital Bills &amp; Receipts
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#64748b' }}>
            Patient UHID: <strong>{uhid || 'Loading...'}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={loadBills}
          disabled={loading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 600 }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {walletBalance !== null && (
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '14px 18px', marginBottom: '18px', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
          <Wallet size={20} color="#059669" />
          <div>
            <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>IPD ADVANCE WALLET BALANCE</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#065f46' }}>₹{walletBalance.toFixed(2)}</div>
          </div>
        </div>
      )}

      {error && (
        <div style={{ padding: '12px', background: '#fef2f2', color: '#991b1b', borderRadius: '10px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>Loading your bills...</div>
        ) : payments.length === 0 ? (
          <div style={{ padding: '42px', textAlign: 'center', color: '#64748b' }}>
            No hospital bills or payment records found for {uhid || 'your account'} yet.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px 16px' }}>Receipt / Payment ID</th>
                <th style={{ padding: '12px 16px' }}>Appointment</th>
                <th style={{ padding: '12px 16px' }}>Method</th>
                <th style={{ padding: '12px 16px' }}>Amount</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px' }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p, i) => (
                <tr key={p.paymentId || p.id || i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700 }}>#{p.paymentId || p.id || i + 1}</td>
                  <td style={{ padding: '12px 16px' }}>{p.appointmentId ? `APP #${p.appointmentId}` : '-'}</td>
                  <td style={{ padding: '12px 16px' }}>{p.paymentMethod || 'STANDARD'}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700 }}>₹{Number(p.amount ?? p.totalAmount ?? 0).toFixed(2)}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{p.status || p.paymentStatus || 'RECORDED'}</td>
                  <td style={{ padding: '12px 16px', color: '#64748b' }}>{p.createdAt ? String(p.createdAt).slice(0, 10) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default PatientBillsPage;

