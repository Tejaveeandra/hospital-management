import React, { useState, useEffect } from 'react';
import { Radio, CheckCircle2, AlertCircle, Clock, Users } from 'lucide-react';
import api from '../api/api';
import { submitHeartbeat } from '../api/generatedApi';
import { hasAnyPermission } from '../utils/permissionUtils';
import styles from './ModulePages.module.css';

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const formatLogRow = (row) => ({
  id: row.id || Date.now(),
  name: row.staffName || row.username || `User #${row.userId}`,
  code: row.staffCode || `USR-${row.userId}`,
  role: row.role || 'STAFF',
  status: row.status,
  time: row.recordedAt ? new Date(row.recordedAt).toLocaleTimeString() : new Date().toLocaleTimeString(),
});

const AttendanceDashboard = () => {
  const currentUser = getStoredUser();
  const currentRole = String(currentUser?.role || '').replace(/^ROLE_/i, '').toUpperCase();
  const isHrOrAdmin = ['ADMIN', 'SUPER_ADMIN', 'HR'].includes(currentRole)
    || hasAnyPermission('HR_MANAGE', 'ATTENDANCE_MANAGE', 'STAFF_READ');

  const [staff, setStaff] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState(
    !isHrOrAdmin && currentUser?.userId ? String(currentUser.userId) : ''
  );
  const [status, setStatus] = useState('ONLINE');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [recentLogs, setRecentLogs] = useState([]);

  const loadRecentLogs = () => {
    api
      .get('/api/hr/attendance/recent')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setRecentLogs(list.map(formatLogRow));
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadRecentLogs();
    if (isHrOrAdmin) {
      api
        .get('/api/hr/staff')
        .then((res) => setStaff(Array.isArray(res.data) ? res.data : []))
        .catch(() => setStaff([]));
    } else if (currentUser?.userId) {
      setStaff([
        {
          id: currentUser.userId,
          userId: currentUser.userId,
          fullName: currentUser.fullName || currentUser.username || `User #${currentUser.userId}`,
          staffCode: currentUser.username || `USR-${currentUser.userId}`,
          role: currentRole || 'STAFF',
        },
      ]);
      setSelectedStaff(String(currentUser.userId));
    }
  }, [isHrOrAdmin]);

  const handleClockIn = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);
    try {
      const member = staff.find((s) => String(s.userId) === String(selectedStaff));
      const res = await submitHeartbeat({
        userId: Number(selectedStaff),
        status,
        coordinates: '0,0',
        staffName: member?.fullName || currentUser?.username,
        staffCode: member?.staffCode || `USR-${selectedStaff}`,
        role: member?.role || currentRole || 'STAFF',
      });
      setFeedback({
        type: 'success',
        text: `Attendance pulse (${status}) recorded for ${member?.fullName || `User #${selectedStaff}`}.`,
      });
      setRecentLogs((prev) => [formatLogRow(res?.data || {
        userId: selectedStaff,
        staffName: member?.fullName,
        staffCode: member?.staffCode,
        role: member?.role,
        status,
      }), ...prev]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Error recording attendance pulse.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Radio size={24} color="#2563eb" />
            HR Attendance &amp; Presence Pulse
          </h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Record live shift clock-ins and presence heartbeats for active hospital staff.
          </p>
        </div>

        <span className={styles.badgeBlue} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: '0.82rem' }}>
          <Users size={14} /> {staff.length} Active Staff Rostered
        </span>
      </div>

      {feedback && (
        <div className={`${styles.alert} ${feedback.type === 'success' ? styles.alertSuccess : styles.alertError}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className={styles.formCard}>
        <h3>Staff Clock-In (Attendance Heartbeat)</h3>
        <form
          onSubmit={handleClockIn}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px 18px',
            alignItems: 'end',
          }}
        >
          <div className={styles.fieldGroup} style={{ gridColumn: 'span 1' }}>
            <label>Select Staff Member *</label>
            <select
              value={selectedStaff}
              onChange={(e) => setSelectedStaff(e.target.value)}
              className={styles.formInput}
              required
            >
              <option value="">-- Choose Staff Member --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.userId}>
                  {s.fullName} ({s.staffCode || `User #${s.userId}`}) — {s.role}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label>Presence Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={styles.formInput}>
              <option value="ONLINE">ONLINE (On Duty)</option>
              <option value="ON_BREAK">ON_BREAK</option>
              <option value="OFFLINE">OFFLINE (Clock Out)</option>
            </select>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className={styles.submitBtn}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: 42 }}
            >
              <Clock size={16} />
              {loading ? 'Recording...' : 'Record Clock-In'}
            </button>
          </div>
        </form>
      </div>

      {recentLogs.length > 0 && (
        <div className={styles.tableCard}>
          <h3>Session Clock-In Log</h3>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>Time</th>
                <th>Staff Member</th>
                <th>Code</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((log) => (
                <tr key={log.id}>
                  <td>{log.time}</td>
                  <td style={{ fontWeight: 600 }}>{log.name}</td>
                  <td className={styles.fontCode}>{log.code}</td>
                  <td>{log.role}</td>
                  <td><span className={styles.badgeGreen}>{log.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AttendanceDashboard;
