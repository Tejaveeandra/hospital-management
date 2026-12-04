import React, { useState, useEffect } from 'react';
import { Briefcase, PlusCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../api/api';
import { hasAnyPermission } from '../utils/permissionUtils';
import styles from './ModulePages.module.css';

const EmploymentTypePage = () => {
  const canCreateEmploymentType = hasAnyPermission('STAFF_CREATE', 'STAFF_WRITE', 'HR_MANAGE');
  const [types, setTypes] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const fetchTypes = async () => {
    try {
      const response = await api.get('/api/hr/employment-types');
      setTypes(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', text: 'Failed to load employment types.' });
    }
  };

  useEffect(() => {
    fetchTypes();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      await api.post('/api/hr/employment-types', { name: name.trim(), description: description.trim() });
      setFeedback({ type: 'success', text: `Employment type "${name.trim()}" created.` });
      setName('');
      setDescription('');
      fetchTypes();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to create employment type.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Briefcase size={24} color="#2563eb" />
          Manage Employment Types
        </h2>
        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
          Define staff contract classifications such as Full-Time, Visiting Consultant, Intern, or Locum.
        </p>
      </div>

      {feedback && (
        <div className={`${styles.alert} ${feedback.type === 'success' ? styles.alertSuccess : styles.alertError}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {canCreateEmploymentType && (
      <div className={styles.formCard}>
        <h3>Create New Employment Type</h3>
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px 18px',
            alignItems: 'end',
          }}
        >
          <div className={styles.fieldGroup}>
            <label>Type Code / Name *</label>
            <input
              type="text"
              placeholder="e.g. FULL_TIME"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={styles.formInput}
            />
          </div>
          <div className={styles.fieldGroup}>
            <label>Description *</label>
            <input
              type="text"
              placeholder="e.g. Permanent salaried hospital employee"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className={styles.formInput}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <button
              type="submit"
              disabled={loading}
              className={styles.submitBtn}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: 42 }}
            >
              <PlusCircle size={16} />
              {loading ? 'Saving...' : 'Add Type'}
            </button>
          </div>
        </form>
      </div>
      )}

      <div className={styles.tableCard}>
        <h3>Existing Employment Types ({types.length})</h3>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Type Code</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {types.map((t) => (
              <tr key={t.id}>
                <td style={{ fontWeight: 700, color: '#64748b' }}>#{t.id}</td>
                <td>
                  <span className={styles.badgeBlue}>{t.name}</span>
                </td>
                <td>{t.description || '-'}</td>
              </tr>
            ))}
            {types.length === 0 && (
              <tr>
                <td colSpan={3} className={styles.emptyRow}>
                  No employment types configured yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EmploymentTypePage;
