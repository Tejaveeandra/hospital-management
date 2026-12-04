import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  UserPlus,
  CalendarClock,
  Wallet,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import api from '../api/api';
import * as generatedApi from '../api/generatedApi';
import { hasAnyPermission } from '../utils/permissionUtils';
import styles from './ModulePages.module.css';

const HRManagementPage = () => {
  const canHireCandidate = hasAnyPermission('STAFF_CREATE', 'STAFF_WRITE', 'HR_MANAGE');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [op, setOp] = useState(searchParams.get('op') || 'credentials');

  const [staff, setStaff] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [credentials, setCredentials] = useState(null);
  const [candidateId, setCandidateId] = useState('');

  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramOp = searchParams.get('op');
    if (paramOp && ['credentials', 'hire'].includes(paramOp)) {
      setOp(paramOp);
    }
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/api/hr/staff')
      .then((res) => setStaff(Array.isArray(res.data) ? res.data : []))
      .catch(() => setStaff([]));
  }, []);

  const handleSelectTab = (tab) => {
    setOp(tab);
    setSearchParams({ op: tab });
    setFeedback(null);
  };

  const handleCheckCredentials = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    setCredentials(null);
    try {
      const res = await generatedApi.getStaffCredentialStatus(selectedStaff);
      setCredentials(res.data);
      setFeedback({ type: 'success', text: 'Staff credential status verified.' });
    } catch (e) {
      setFeedback({
        type: 'error',
        text: 'Error fetching credentials: ' + (e.response?.data?.message || e.message),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleHire = async (e) => {
    e.preventDefault();
    if (!candidateId) {
      setFeedback({ type: 'error', text: 'Please enter a valid Candidate ID.' });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      await generatedApi.hireCandidate(Number(candidateId), {});
      setFeedback({ type: 'success', text: `Candidate #${candidateId} hired successfully!` });
      setCandidateId('');
    } catch (e) {
      setFeedback({
        type: 'error',
        text: 'Error hiring candidate: ' + (e.response?.data?.message || e.message),
      });
    } finally {
      setLoading(false);
    }
  };

  const quickNavBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    borderRadius: 10,
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    color: '#334155',
    fontSize: '0.84rem',
    fontWeight: 600,
    cursor: 'pointer',
  };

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
            <Users size={24} color="#2563eb" />
            HR &amp; Staff Overview Hub
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Verify clinical license validity, process candidate hires, and jump directly to HR modules.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => navigate('/admin/staff')} style={quickNavBtnStyle}>
            <Users size={14} /> Staff Directory ({staff.length}) <ArrowUpRight size={13} />
          </button>
          <button type="button" onClick={() => navigate('/admin/recruitment')} style={quickNavBtnStyle}>
            <Briefcase size={14} /> Recruitment <ArrowUpRight size={13} />
          </button>
          <button type="button" onClick={() => navigate('/admin/shifts')} style={quickNavBtnStyle}>
            <CalendarClock size={14} /> Shifts <ArrowUpRight size={13} />
          </button>
          <button type="button" onClick={() => navigate('/admin/payroll')} style={quickNavBtnStyle}>
            <Wallet size={14} /> Payroll <ArrowUpRight size={13} />
          </button>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div
        style={{
          display: 'inline-flex',
          gap: 6,
          padding: 5,
          background: '#f1f5f9',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          marginBottom: 20,
        }}
      >
        {[
          { key: 'credentials', label: 'Verify Staff Credentials', icon: <ShieldCheck size={15} /> },
          ...(canHireCandidate ? [{ key: 'hire', label: 'Quick Hire Candidate', icon: <UserPlus size={15} /> }] : []),
        ].map((tab) => {
          const active = op === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleSelectTab(tab.key)}
              style={{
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
              }}
            >
              {tab.icon} {tab.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className={`${styles.alert} ${feedback.type === 'success' ? styles.alertSuccess : styles.alertError}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {op === 'credentials' && (
        <div className={styles.formCard}>
          <h3>Check Staff Clinical Credentials</h3>
          <form
            onSubmit={handleCheckCredentials}
            style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, alignItems: 'end' }}
          >
            <div className={styles.fieldGroup}>
              <label>Select Staff Member *</label>
              <select
                value={selectedStaff}
                onChange={(e) => setSelectedStaff(e.target.value)}
                required
                className={styles.formInput}
              >
                <option value="">-- Choose Staff Member --</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.userId}>
                    {s.fullName} ({s.staffCode || `User #${s.userId}`}) — {s.role}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" disabled={loading} className={styles.submitBtn} style={{ height: 42 }}>
              {loading ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          {credentials && (
            <div
              style={{
                marginTop: 22,
                padding: 18,
                background: '#f8fafc',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 14,
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>USER ID</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>#{credentials.userId}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>LICENSE NUMBER</div>
                <div style={{ fontWeight: 700, marginTop: 4, fontFamily: 'monospace' }}>
                  {credentials.licenseNumber || 'N/A'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>VERIFIED</div>
                <div style={{ marginTop: 4 }}>
                  <span className={credentials.isVerified ? styles.badgeGreen : styles.badgeGray}>
                    {credentials.isVerified ? 'VERIFIED' : 'UNVERIFIED'}
                  </span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>STATUS</div>
                <div style={{ marginTop: 4 }}>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 12,
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: credentials.isValid ? '#dcfce7' : '#fee2e2',
                      color: credentials.isValid ? '#15803d' : '#b91c1c',
                    }}
                  >
                    {credentials.isValid ? 'VALID' : 'EXPIRED / INVALID'}
                  </span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>EXPIRY DATE</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{credentials.expiryDate || 'N/A'}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {op === 'hire' && (
        <div className={styles.formCard}>
          <h3>Hire Candidate by Recruitment ID</h3>
          <form
            onSubmit={handleHire}
            style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, alignItems: 'end' }}
          >
            <div className={styles.fieldGroup}>
              <label>Candidate ID (From Recruitment Portal) *</label>
              <input
                type="number"
                required
                className={styles.formInput}
                value={candidateId}
                onChange={(e) => setCandidateId(e.target.value)}
                placeholder="Enter Candidate ID (e.g. 1)"
              />
            </div>
            <button type="submit" disabled={loading} className={styles.submitBtn} style={{ height: 42 }}>
              {loading ? 'Processing...' : 'Process Hire'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default HRManagementPage;
