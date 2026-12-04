import React, { useState } from 'react';
import { Shield, Package } from 'lucide-react';
import AddRoleForm from '../components/AddRoleForm';
import AddonPacksManager from '../components/AddonPacksManager';
import styles from './ModulePages.module.css';

/**
 * System Roles & Reusable Addon Packs Console (/admin/roles)
 * Tab 1: Base Roles (roles + role_permissions tables)
 * Tab 2: Reusable Addon Packs / Permission Sets (permission_sets + permission_set_permissions tables)
 */
const RoleManagementPage = () => {
  const [activeTab, setActiveTab] = useState('roles');

  return (
    <div className={styles.pageContainer}>
      <div
        style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '18px',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'roles' ? '1px solid #4f46e5' : '1px solid #cbd5e1',
            background: activeTab === 'roles' ? '#4f46e5' : '#ffffff',
            color: activeTab === 'roles' ? '#ffffff' : '#334155',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
          }}
        >
          <Shield size={16} />
          <span>Base System Roles</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('packs')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'packs' ? '1px solid #4f46e5' : '1px solid #cbd5e1',
            background: activeTab === 'packs' ? '#4f46e5' : '#ffffff',
            color: activeTab === 'packs' ? '#ffffff' : '#334155',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: 'pointer',
          }}
        >
          <Package size={16} />
          <span>Addon Packs (Permission Sets)</span>
        </button>
      </div>

      {activeTab === 'roles' ? <AddRoleForm /> : <AddonPacksManager />}
    </div>
  );
};

export default RoleManagementPage;
