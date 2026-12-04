import React, { useEffect, useState, useMemo } from 'react';
import {
  X,
  Shield,
  PackagePlus,
  Sliders,
  Trash2,
  Building2,
  CheckCircle,
  AlertCircle,
  Plus,
  Ban,
} from 'lucide-react';
import api from '../api/api';
import styles from './UserAccessOverrideModal.module.css';

interface PackOption {
  id: number;
  code: string;
  name: string;
  description?: string;
  permissions?: string[];
}

interface AssignedPack {
  assignmentId: number;
  permissionSetId: number;
  code: string;
  name: string;
  description?: string;
  permissions: string[];
  grantedBy?: string;
  reason?: string;
  expiresAt?: string | null;
  active: boolean;
}

interface PermissionOverride {
  id: number;
  permission: string;
  effect: 'GRANT' | 'DENY';
  grantedBy?: string;
  reason?: string;
  expiresAt?: string | null;
  active: boolean;
}

interface AccessBreakdown {
  userId: number;
  username: string;
  email?: string;
  role: string;
  branchId?: number | null;
  departmentId?: number | null;
  baseRolePermissions: string[];
  assignedPacks: AssignedPack[];
  permissionOverrides: PermissionOverride[];
  effectivePermissions: string[];
}

interface PermissionModule {
  moduleKey: string;
  moduleTitle: string;
  permissions: { code: string; label: string }[];
}

interface DepartmentItem {
  departmentId?: number;
  id?: number;
  departmentName?: string;
  name?: string;
}

interface BranchItem {
  branchId?: number;
  id?: number;
  branchName?: string;
  name?: string;
}

interface UserAccessOverrideModalProps {
  user: {
    userId: number;
    username: string;
    role: string;
    email?: string;
  };
  onClose: () => void;
  onUpdated?: () => void;
}

const UserAccessOverrideModal: React.FC<UserAccessOverrideModalProps> = ({
  user,
  onClose,
  onUpdated,
}) => {
  const [breakdown, setBreakdown] = useState<AccessBreakdown | null>(null);
  const [allPacks, setAllPacks] = useState<PackOption[]>([]);
  const [permModules, setPermModules] = useState<PermissionModule[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [branches, setBranches] = useState<BranchItem[]>([]);

  const [branchId, setBranchId] = useState<string>('');
  const [departmentId, setDepartmentId] = useState<string>('');

  // Attach Addon Pack form state
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [packReason, setPackReason] = useState<string>('');
  const [packExpiresAt, setPackExpiresAt] = useState<string>('');

  // Single +/- Override form state
  const [selectedPerm, setSelectedPerm] = useState<string>('');
  const [overrideEffect, setOverrideEffect] = useState<'GRANT' | 'DENY'>('GRANT');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [overrideExpiresAt, setOverrideExpiresAt] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const applyBreakdown = (data: AccessBreakdown) => {
    setBreakdown(data);
    setBranchId(data.branchId != null ? String(data.branchId) : '');
    setDepartmentId(data.departmentId != null ? String(data.departmentId) : '');
  };

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        const [accessRes, packsRes, permsRes] = await Promise.all([
          api.get(`/users/${user.userId}/access-overrides`),
          api.get('/users/permission-sets'),
          api.get('/users/roles/permissions'),
        ]);
        if (!active) return;
        applyBreakdown(accessRes.data);
        setAllPacks(Array.isArray(packsRes.data) ? packsRes.data : []);
        setPermModules(Array.isArray(permsRes.data) ? permsRes.data : []);

        // Best-effort lookup for Branches & Departments dropdowns
        const [deptRes, branchRes] = await Promise.allSettled([
          api.get('/api/departments'),
          api.get('/api/branches'),
        ]);
        if (!active) return;
        if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value.data)) {
          setDepartments(deptRes.value.data);
        }
        if (branchRes.status === 'fulfilled' && Array.isArray(branchRes.value.data)) {
          setBranches(branchRes.value.data);
        }
      } catch (err: any) {
        if (active) {
          showFeedback('error', err?.response?.data?.message || 'Failed to load user access details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, [user.userId]);

  const baseRoleSet = useMemo(
    () => new Set(breakdown?.baseRolePermissions || []),
    [breakdown]
  );

  const handleSaveScope = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put(`/users/${user.userId}/access-overrides/scope`, {
        branchId: branchId ? Number(branchId) : null,
        departmentId: departmentId ? Number(departmentId) : null,
      });
      applyBreakdown(res.data);
      showFeedback('success', 'Branch & Department scope saved.');
      onUpdated?.();
    } catch (err: any) {
      showFeedback('error', err?.response?.data?.message || 'Could not update scope.');
    } finally {
      setSaving(false);
    }
  };

  const handleAttachPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPackId) {
      showFeedback('error', 'Please select an Addon Pack first.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post(`/users/${user.userId}/access-overrides/packs`, {
        permissionSetId: Number(selectedPackId),
        reason: packReason.trim() || null,
        expiresAt: packExpiresAt || null,
      });
      applyBreakdown(res.data);
      setSelectedPackId('');
      setPackReason('');
      setPackExpiresAt('');
      showFeedback('success', 'Addon Pack attached to this user only.');
      onUpdated?.();
    } catch (err: any) {
      showFeedback('error', err?.response?.data?.message || 'Failed to attach Addon Pack.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePack = async (packId: number, code: string) => {
    setSaving(true);
    try {
      const res = await api.delete(`/users/${user.userId}/access-overrides/packs/${packId}`);
      applyBreakdown(res.data);
      showFeedback('success', `Removed Addon Pack ${code}.`);
      onUpdated?.();
    } catch (err: any) {
      showFeedback('error', err?.response?.data?.message || 'Failed to remove Addon Pack.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPerm) {
      showFeedback('error', 'Please select a permission code.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post(`/users/${user.userId}/access-overrides/permissions`, {
        permission: selectedPerm,
        effect: overrideEffect,
        reason: overrideReason.trim() || null,
        expiresAt: overrideExpiresAt || null,
      });
      applyBreakdown(res.data);
      setSelectedPerm('');
      setOverrideReason('');
      setOverrideExpiresAt('');
      showFeedback(
        'success',
        overrideEffect === 'GRANT'
          ? `Added +ALLOW override for ${selectedPerm}.`
          : `Added -BLOCK override for ${selectedPerm}.`
      );
      onUpdated?.();
    } catch (err: any) {
      showFeedback('error', err?.response?.data?.message || 'Failed to save override.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveOverride = async (perm: string) => {
    setSaving(true);
    try {
      const res = await api.delete(
        `/users/${user.userId}/access-overrides/permissions/${encodeURIComponent(perm)}`
      );
      applyBreakdown(res.data);
      showFeedback('success', `Removed override for ${perm}.`);
      onUpdated?.();
    } catch (err: any) {
      showFeedback('error', err?.response?.data?.message || 'Failed to remove override.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>
              <Shield size={22} />
            </div>
            <div>
              <h3 className={styles.title}>Manage Access — {user.username}</h3>
              <div className={styles.subtitle}>
                <span>User ID #{user.userId}</span>
                <span>•</span>
                <span className={styles.rolePill}>Base Role: {breakdown?.role || user.role}</span>
                {breakdown && (
                  <>
                    <span>•</span>
                    <strong>{breakdown.effectivePermissions.length} Final Effective Permissions</strong>
                  </>
                )}
              </div>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {feedback && (
            <div
              className={`${styles.alert} ${feedback.type === 'success' ? styles.alertSuccess : styles.alertError
                }`}
            >
              {feedback.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
              <span>{feedback.text}</span>
            </div>
          )}

          {loading ? (
            <p className={styles.emptyHint}>Loading user permissions, packs, and overrides...</p>
          ) : (
            <>
              {/* 1. Branch & Department Scope */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h4 className={styles.sectionTitle}>
                    <Building2 size={17} color="#4f46e5" />
                    1. Hospital Branch & Department Scope (for HOD / Department Access)
                  </h4>
                </div>
                <form className={styles.formRow} onSubmit={handleSaveScope}>
                  <div className={styles.field}>
                    <label>Hospital Branch</label>
                    {branches.length > 0 ? (
                      <select
                        className={styles.select}
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                      >
                        <option value="">-- Any / Unassigned --</option>
                        {branches.map((b) => {
                          const id = b.branchId ?? b.id;
                          return (
                            <option key={id} value={String(id)}>
                              #{id} — {b.branchName || b.name}
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <input
                        type="number"
                        className={styles.input}
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        placeholder="e.g. 1"
                      />
                    )}
                  </div>
                  <div className={styles.field}>
                    <label>Department</label>
                    {departments.length > 0 ? (
                      <select
                        className={styles.select}
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                      >
                        <option value="">-- Unassigned --</option>
                        {departments.map((d) => {
                          const id = d.departmentId ?? d.id;
                          return (
                            <option key={id} value={String(id)}>
                              #{id} — {d.departmentName || d.name}
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <input
                        type="number"
                        className={styles.input}
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        placeholder="e.g. 1 (General Surgeon)"
                      />
                    )}
                  </div>
                  <button type="submit" className={styles.primaryBtn} disabled={saving}>
                    Save Scope
                  </button>
                </form>
              </div>

              {/* 2. Reusable Addon Packs */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h4 className={styles.sectionTitle}>
                    <PackagePlus size={17} color="#4f46e5" />
                    2. Assigned Addon Packs (Extra Bundles for This User Only)
                  </h4>
                </div>
                <p className={styles.sectionHint}>
                  Attach ready-made bundles like <strong>HOD_PACK</strong>, <strong>PRESCRIPTION_WRITER_PACK</strong>, or{' '}
                  <strong>NARCOTICS_PACK</strong> to this user without affecting anyone else in the {breakdown?.role} role.
                </p>

                {breakdown && breakdown.assignedPacks.length > 0 ? (
                  <div className={styles.list}>
                    {breakdown.assignedPacks.map((pack) => (
                      <div key={pack.permissionSetId} className={styles.itemCard}>
                        <div className={styles.itemMain}>
                          <div className={styles.itemTitleRow}>
                            <strong>{pack.name}</strong>
                            <span className={styles.codeChip}>{pack.code}</span>
                            <span className={pack.active ? styles.badgeActive : styles.badgeExpired}>
                              {pack.active ? 'Active' : 'Expired'}
                            </span>
                          </div>
                          {(pack.reason || pack.grantedBy || pack.expiresAt) && (
                            <div className={styles.metaText}>
                              {pack.reason && <span>Reason: {pack.reason}</span>}
                              {pack.grantedBy && <span> • Granted by: {pack.grantedBy}</span>}
                              {pack.expiresAt && <span> • Expires: {pack.expiresAt.replace('T', ' ')}</span>}
                            </div>
                          )}
                          <div className={styles.permChips}>
                            {pack.permissions.map((p) => (
                              <span key={p} className={`${styles.permChip} ${styles.permChipAdded}`}>
                                +{p}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          disabled={saving}
                          onClick={() => handleRemovePack(pack.permissionSetId, pack.code)}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.emptyHint}>No Addon Packs assigned to this user yet.</p>
                )}

                <form className={styles.formRow} onSubmit={handleAttachPack}>
                  <div className={styles.field}>
                    <label>Choose Addon Pack</label>
                    <select
                      className={styles.select}
                      value={selectedPackId}
                      onChange={(e) => setSelectedPackId(e.target.value)}
                    >
                      <option value="">-- Select Addon Pack --</option>
                      {allPacks.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label>MD / Admin Approval Reason</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={packReason}
                      onChange={(e) => setPackReason(e.target.value)}
                      placeholder="e.g. Approved by MD on 25 Nov"
                    />
                  </div>
                  <div className={styles.field}>
                    <label>Auto-Expiry (Optional)</label>
                    <input
                      type="datetime-local"
                      className={styles.input}
                      value={packExpiresAt}
                      onChange={(e) => setPackExpiresAt(e.target.value)}
                    />
                  </div>
                  <button type="submit" className={styles.primaryBtn} disabled={saving}>
                    <Plus size={15} /> Attach Pack
                  </button>
                </form>
              </div>

              {/* 3. Single Permission +ALLOW / -BLOCK Overrides */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h4 className={styles.sectionTitle}>
                    <Sliders size={17} color="#4f46e5" />
                    3. Single-User Overrides (+ALLOW or -BLOCK Individual Permissions)
                  </h4>
                </div>
                <p className={styles.sectionHint}>
                  Grant a single permission just for this person, or <strong>-BLOCK (DENY)</strong> a permission from their base role
                  (e.g., block <code>PRESCRIPTION_CREATE</code> for a supervised Intern). <strong>-BLOCK always wins.</strong>
                </p>

                {breakdown && breakdown.permissionOverrides.length > 0 ? (
                  <div className={styles.list}>
                    {breakdown.permissionOverrides.map((ov) => (
                      <div key={ov.permission} className={styles.itemCard}>
                        <div className={styles.itemMain}>
                          <div className={styles.itemTitleRow}>
                            <span
                              className={
                                ov.effect === 'GRANT' ? styles.badgeGrant : styles.badgeDeny
                              }
                            >
                              {ov.effect === 'GRANT' ? '+ALLOW (GRANT)' : '-BLOCK (DENY)'}
                            </span>
                            <span className={styles.codeChip}>{ov.permission}</span>
                            {!ov.active && <span className={styles.badgeExpired}>Expired</span>}
                          </div>
                          {(ov.reason || ov.grantedBy || ov.expiresAt) && (
                            <div className={styles.metaText}>
                              {ov.reason && <span>Reason: {ov.reason}</span>}
                              {ov.grantedBy && <span> • Set by: {ov.grantedBy}</span>}
                              {ov.expiresAt && <span> • Expires: {ov.expiresAt.replace('T', ' ')}</span>}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          disabled={saving}
                          onClick={() => handleRemoveOverride(ov.permission)}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.emptyHint}>No individual +ALLOW / -BLOCK overrides set.</p>
                )}

                <form className={styles.formRow} onSubmit={handleSaveOverride}>
                  <div className={styles.field}>
                    <label>Permission Code</label>
                    <select
                      className={styles.select}
                      value={selectedPerm}
                      onChange={(e) => setSelectedPerm(e.target.value)}
                    >
                      <option value="">-- Select Permission --</option>
                      {permModules.map((mod) => (
                        <optgroup key={mod.moduleKey} label={mod.moduleTitle}>
                          {(mod.permissions || []).map((perm) => (
                            <option key={perm.code} value={perm.code}>
                              {perm.code} — {perm.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label>Rule Type</label>
                    <select
                      className={styles.select}
                      value={overrideEffect}
                      onChange={(e) => setOverrideEffect(e.target.value as 'GRANT' | 'DENY')}
                    >
                      <option value="GRANT">+ALLOW (Grant extra permission)</option>
                      <option value="DENY">-BLOCK (Deny even if role allows)</option>
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label>Reason</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="e.g. Supervised intern restriction"
                    />
                  </div>
                  <div className={styles.field}>
                    <label>Auto-Expiry (Optional)</label>
                    <input
                      type="datetime-local"
                      className={styles.input}
                      value={overrideExpiresAt}
                      onChange={(e) => setOverrideExpiresAt(e.target.value)}
                    />
                  </div>
                  <button type="submit" className={styles.primaryBtn} disabled={saving}>
                    {overrideEffect === 'GRANT' ? <Plus size={15} /> : <Ban size={15} />}
                    Save Rule
                  </button>
                </form>
              </div>

              {/* 4. Final Computed Effective Permissions */}
              {breakdown && (
                <div className={styles.section}>
                  <div className={styles.sectionHeader}>
                    <h4 className={styles.sectionTitle}>
                      4. Final Effective Permissions Preview ({breakdown.effectivePermissions.length})
                    </h4>
                  </div>
                  <div className={styles.permChips}>
                    {breakdown.effectivePermissions.map((perm) => {
                      const isExtra = !baseRoleSet.has(perm);
                      return (
                        <span
                          key={perm}
                          className={`${styles.permChip} ${isExtra ? styles.permChipAdded : ''}`}
                          title={isExtra ? 'Added via Addon Pack or +ALLOW override' : 'Inherited from Base Role'}
                        >
                          {isExtra ? `+${perm}` : perm}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={styles.footerNote}>
                <strong>Note:</strong> Changes are saved immediately to PostgreSQL. The user receives their updated
                permissions automatically on next login or JWT token refresh.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserAccessOverrideModal;

