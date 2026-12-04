import React, { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  CheckCircle,
  ShieldAlert,
  Trash2,
  Key,
  Users,
  Edit3,
  Lock,
} from 'lucide-react';
import api from '../api/api';
import { showToast } from './ToastPopup';
import styles from './AddonPacksManager.module.css';

interface PermissionModule {
  moduleKey: string;
  moduleTitle: string;
  permissions: { code: string; label: string }[];
}

interface PackRecord {
  id: number;
  code: string;
  name: string;
  description?: string;
  isSystemPack: boolean;
  permissions: string[];
  userCount: number;
}

const AddonPacksManager: React.FC = () => {
  const [packs, setPacks] = useState<PackRecord[]>([]);
  const [modules, setModules] = useState<PermissionModule[]>([]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingIsSystem, setEditingIsSystem] = useState<boolean>(false);
  const [code, setCode] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const setMessage = (msg: { type: 'success' | 'error'; text: string } | null) => {
    if (msg?.text) showToast(msg.text, msg.type);
  };

  const fetchPacks = async () => {
    try {
      const res = await api.get('/users/permission-sets');
      setPacks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching addon packs', err);
    }
  };

  const fetchModules = async () => {
    try {
      const res = await api.get('/users/roles/permissions');
      setModules(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching permissions catalog', err);
    }
  };

  useEffect(() => {
    fetchPacks();
    fetchModules();
  }, []);

  const togglePerm = (permCode: string) => {
    setSelectedPerms((prev) =>
      prev.includes(permCode) ? prev.filter((p) => p !== permCode) : [...prev, permCode]
    );
  };

  const toggleModuleAll = (perms: { code: string }[]) => {
    const codes = perms.map((p) => p.code);
    const allSelected = codes.every((c) => selectedPerms.includes(c));
    if (allSelected) {
      setSelectedPerms((prev) => prev.filter((c) => !codes.includes(c)));
    } else {
      setSelectedPerms((prev) => Array.from(new Set([...prev, ...codes])));
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setEditingIsSystem(false);
    setCode('');
    setName('');
    setDescription('');
    setSelectedPerms([]);
  };

  const startEdit = (pack: PackRecord) => {
    setEditingId(pack.id);
    setEditingIsSystem(pack.isSystemPack);
    setCode(pack.code);
    setName(pack.name);
    setDescription(pack.description || '');
    setSelectedPerms(Array.isArray(pack.permissions) ? pack.permissions : []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedCode = code.trim().toUpperCase().replace(/\s+/g, '_');
    if (!formattedCode || !name.trim()) {
      setMessage({ type: 'error', text: 'Pack Code and Display Name are required.' });
      return;
    }
    if (selectedPerms.length === 0) {
      setMessage({ type: 'error', text: 'Select at least 1 permission checkbox for this Addon Pack.' });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      if (editingId) {
        await api.put(`/users/permission-sets/${editingId}`, {
          code: formattedCode,
          name: name.trim(),
          description: description.trim(),
          permissions: selectedPerms,
        });
        setMessage({ type: 'success', text: `Addon Pack '${formattedCode}' updated in database.` });
      } else {
        await api.post('/users/permission-sets', {
          code: formattedCode,
          name: name.trim(),
          description: description.trim(),
          permissions: selectedPerms,
        });
        setMessage({
          type: 'success',
          text: `Addon Pack '${formattedCode}' created with ${selectedPerms.length} permission(s)!`,
        });
      }
      resetForm();
      fetchPacks();
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.response?.data || 'Failed to save Addon Pack.';
      setMessage({ type: 'error', text: typeof errMsg === 'string' ? errMsg : 'Failed to save Addon Pack.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (pack: PackRecord) => {
    if (!window.confirm(`Delete custom Addon Pack '${pack.code}'?`)) return;
    setLoading(true);
    setMessage(null);
    try {
      await api.delete(`/users/permission-sets/${pack.id}`);
      setMessage({ type: 'success', text: `Addon Pack '${pack.code}' deleted.` });
      if (editingId === pack.id) resetForm();
      fetchPacks();
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.response?.data || 'Failed to delete Addon Pack.';
      setMessage({ type: 'error', text: typeof errMsg === 'string' ? errMsg : 'Failed to delete Addon Pack.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div className={styles.iconBox}>
          <Package size={24} />
        </div>
        <div>
          <h2 className={styles.title}>Reusable Addon Packs (Permission Sets)</h2>
          <p className={styles.subtitle}>
            Create and customize mini permission bundles (1, 2, or more checkboxes) to attach to any individual user
            in User Management without changing their base role.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formGrid}>
          <div className={styles.inputGroup}>
            <label>Pack Code *</label>
            <input
              type="text"
              className={styles.input}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. PRESCRIPTION_WRITER_PACK"
              required
              disabled={loading || (editingId !== null && editingIsSystem)}
            />
          </div>
          <div className={styles.inputGroup}>
            <label>Display Name *</label>
            <input
              type="text"
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Prescriptions — View & Create"
              required
              disabled={loading}
            />
          </div>
          <div className={styles.inputGroup}>
            <label>Purpose / Description</label>
            <input
              type="text"
              className={styles.input}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When should an admin attach this pack?"
              disabled={loading}
            />
          </div>
        </div>

        <div className={styles.permHeaderRow}>
          <h3>
            <Key size={17} color="#4f46e5" />
            Select Permissions Included in This Addon Pack
          </h3>
          <span className={styles.counter}>{selectedPerms.length} Selected</span>
        </div>

        <div className={styles.modulesGrid}>
          {modules.map((mod) => {
            const modPerms = mod.permissions || [];
            const allChecked = modPerms.length > 0 && modPerms.every((p) => selectedPerms.includes(p.code));
            return (
              <div key={mod.moduleKey} className={styles.moduleCard}>
                <div className={styles.moduleHeader}>
                  <h4>{mod.moduleTitle}</h4>
                  <button
                    type="button"
                    className={styles.selectAllBtn}
                    onClick={() => toggleModuleAll(modPerms)}
                  >
                    {allChecked ? 'Clear' : 'All'}
                  </button>
                </div>
                <div className={styles.checkboxList}>
                  {modPerms.map((p) => (
                    <label key={p.code} className={styles.checkboxLabel}>
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.code)}
                        onChange={() => togglePerm(p.code)}
                      />
                      <span>
                        {p.label}
                        <code className={styles.permCode}>{p.code}</code>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.buttonRow}>
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            <Plus size={16} />
            {editingId ? 'Update Addon Pack' : 'Create Addon Pack'}
          </button>
          {editingId && (
            <button type="button" className={styles.cancelBtn} onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <h3 className={styles.packsTitle}>Available Addon Packs in Database ({packs.length})</h3>
      <div className={styles.packsGrid}>
        {packs.map((pack) => (
          <div
            key={pack.id}
            className={`${styles.packCard} ${editingId === pack.id ? styles.packCardActive : ''}`}
          >
            <div className={styles.packHeader}>
              <div className={styles.packTitleGroup}>
                <strong>{pack.name}</strong>
                <div className={styles.packBadges}>
                  <span className={styles.codeBadge}>{pack.code}</span>
                  {pack.isSystemPack ? (
                    <span className={styles.systemBadge}>
                      <Lock size={11} /> Built-in Pack
                    </span>
                  ) : (
                    <span className={styles.customBadge}>Custom Pack</span>
                  )}
                </div>
              </div>
              <div className={styles.packActions}>
                <button
                  type="button"
                  title="Edit Pack Permissions"
                  className={styles.iconBtn}
                  onClick={() => startEdit(pack)}
                >
                  <Edit3 size={14} />
                </button>
                {!pack.isSystemPack && (
                  <button
                    type="button"
                    title="Delete Custom Pack"
                    className={`${styles.iconBtn} ${styles.dangerIconBtn}`}
                    onClick={() => handleDelete(pack)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            {pack.description && <p className={styles.packDesc}>{pack.description}</p>}

            <div className={styles.permList}>
              {(pack.permissions || []).map((perm) => (
                <span key={perm} className={styles.permPill}>
                  {perm}
                </span>
              ))}
            </div>

            <div className={styles.statsRow}>
              <span>
                <Users size={13} /> {pack.userCount} User(s)
              </span>
              <span>
                <Key size={13} /> {(pack.permissions || []).length} Permission(s)
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AddonPacksManager;

