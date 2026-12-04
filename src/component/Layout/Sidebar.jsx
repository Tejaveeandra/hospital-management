import { logoutUser } from '../../api/api';
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  hasPermission,
  hasAnyPermission,
  canRead,
  isSuperAdminUser,
} from '../../utils/permissionUtils';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Stethoscope,
  Calendar,
  Pill,
  Store,
  Receipt,
  Building,
  UserCog,
  Clock,
  Activity,
  ShieldAlert,
  ShieldCheck,
  LogOut,
  ShieldPlus,
  FileText,
  CalendarPlus,
  ClipboardList,
  Bed,
  Building2,
  Syringe,
  Briefcase,
  KeyRound,
  Radio,
  HeartPulse,
} from 'lucide-react';
import styles from './Sidebar.module.css';

/**
 * Single permission-driven Sidebar config.
 * Every staff role (and any Add-On Pack / custom role) renders from this single source of truth.
 */
const buildMenuSections = ({ role, isSuperAdmin }) => {
  const isDoctor = role === 'DOCTOR';
  const isPatient = role === 'PATIENT';
  const isReceptionist = role === 'RECEPTIONIST';

  if (isPatient) {
    return [
      {
        title: 'PATIENT PORTAL',
        items: [
          { to: '/patient/dashboard', label: 'Health Overview', icon: LayoutDashboard },
          { to: '/patient/book-appointment', label: 'Book Consultation', icon: CalendarPlus },
          { to: '/patient/my-prescriptions', label: 'My Prescriptions', icon: Pill },
          { to: '/patient/my-bills', label: 'My Hospital Bills', icon: Receipt },
        ],
      },
    ];
  }

  const allow = (check) => isSuperAdmin || check();

  const sections = [];

  if (isDoctor) {
    sections.push({
      title: 'DOCTOR WORKSPACE',
      items: [
        { to: '/doctor/dashboard', label: 'Doctor Dashboard', icon: LayoutDashboard },
        { to: '/doctor/appointments', label: 'My Consultation Queue', icon: Calendar },
        ...(allow(() => hasAnyPermission('PRESCRIPTION_CREATE', 'PRESCRIPTION_READ'))
          ? [{
            to: '/doctor/prescriptions',
            label: hasPermission('PRESCRIPTION_CREATE') ? 'Write Prescriptions' : 'Prescriptions (View Only)',
            icon: FileText,
          }]
          : []),
        { to: '/doctor/leaves', label: 'My Leave Applications', icon: Clock },
        { to: '/doctor/payslips', label: 'My Payslips', icon: Receipt },
        { to: '/doctor/clinical-records', label: 'Vitals & Discharge', icon: ClipboardList },
      ],
    });
  }

  if (isReceptionist) {
    sections.push({
      title: 'RECEPTION DESK',
      items: [
        { to: '/receptionist/dashboard', label: 'Desk Overview', icon: LayoutDashboard },
        { to: '/receptionist/patient-registration', label: 'Patient Onboarding', icon: ClipboardList },
        { to: '/receptionist/beds', label: 'Live Bed Matrix', icon: Bed },
        { to: '/receptionist/walk-in-appointments', label: 'Walk-in Appointments', icon: CalendarPlus },
        { to: '/receptionist/doctor-availability', label: 'Doctor Availability', icon: Clock },
      ],
    });
  }

  sections.push(
    {
      title: 'OPERATIONS',
      items: [
        ...(!isDoctor && !isReceptionist
          ? [{ to: '/admin/dashboard', label: 'Main Dashboard', icon: LayoutDashboard }]
          : []),
        ...(allow(() => canRead('PATIENT')) && !isReceptionist
          ? [
            { to: '/admin/patients', label: 'Patient Records', icon: UserCheck },
            { to: '/admin/patient-search', label: 'Advanced Patient Search', icon: FileText },
          ]
          : []),
        ...(allow(() => canRead('DOCTOR')) && !isDoctor
          ? [{ to: '/admin/doctors', label: 'Doctor Roster', icon: Stethoscope }]
          : []),
        ...(allow(() => hasAnyPermission('DOCTOR_LEAVE_MANAGE', 'HR_MANAGE'))
          ? [{ to: '/admin/leaves', label: 'Doctor Leave Approvals', icon: Clock }]
          : []),
        ...(allow(() => canRead('APPOINTMENT')) && !isDoctor && !isReceptionist
          ? [{ to: '/admin/appointments', label: 'Master Appointments', icon: Calendar }]
          : []),
      ],
    },
    {
      title: 'CLINICAL & DIAGNOSTICS',
      items: [
        ...(allow(() => hasAnyPermission(
          'EMR_READ', 'EMR_WRITE', 'VITALS_MANAGE', 'DISCHARGE_MANAGE',
          'NURSING_EMAR', 'ER_READ', 'ER_TRIAGE', 'DIET_READ',
          'DIET_MANAGE', 'BIRTH_REGISTRY_MANAGE', 'DEATH_MORTUARY_MANAGE'
        )) && !isDoctor
          ? [{ to: '/admin/clinical-records', label: 'Clinical EMR, Vitals & Discharge', icon: HeartPulse }]
          : []),
        ...(allow(() => canRead('PRESCRIPTION')) && !isDoctor
          ? [{ to: '/admin/prescriptions', label: 'Prescriptions & Drug Safety', icon: Pill }]
          : []),
        ...(allow(() => canRead('PHARMACY') || hasPermission('MEDICINE_DISPENSE'))
          ? [{ to: '/admin/medicine-store', label: 'Pharmacy Store & Supply', icon: Store }]
          : []),
        ...(allow(() => canRead('DIAGNOSTICS') || canRead('RADIOLOGY') || canRead('BLOOD_BANK')) && !isDoctor
          ? [{ to: '/admin/diagnostics', label: 'Diagnostics, PACS & Blood Bank', icon: Activity }]
          : []),
        ...(allow(() => canRead('SURGERY') || hasAnyPermission('SURGERY_CREATE', 'SURGERY_UPDATE', 'SURGERY_MANAGE'))
          ? [{ to: '/admin/surgeries', label: 'Surgery & OT Management', icon: Syringe }]
          : []),
      ],
    },
    {
      title: 'FINANCE & INSURANCE RCM',
      items: [
        ...(allow(() => canRead('CHARGES') || canRead('BILLING') || hasPermission('PAYMENT_MANAGE'))
          ? [{ to: '/admin/hospital-charges', label: 'Hospital Charges & Invoices', icon: Receipt }]
          : []),
        ...(allow(() => canRead('BILLING') || hasPermission('PAYMENT_MANAGE'))
          ? [{ to: '/admin/billing-ops', label: 'Clearance, Deposits & Refunds', icon: ClipboardList }]
          : []),
        ...(allow(() => canRead('INSURANCE') || hasPermission('TARIFF_MANAGE'))
          ? [{ to: '/admin/insurance-claims', label: 'Insurance / TPA & AR Aging', icon: ShieldCheck }]
          : []),
      ],
    },
    {
      title: 'INPATIENT & FACILITIES',
      items: [
        ...(allow(() => canRead('BED') || hasAnyPermission('BED_ALLOCATE', 'BED_TRANSFER', 'BED_CLEAN', 'HOUSEKEEPING_READ')) && !isReceptionist && !isDoctor
          ? [{ to: '/admin/beds', label: 'Beds & Housekeeping', icon: Bed }]
          : []),
        ...(allow(() => hasAnyPermission('DEPARTMENT_UPDATE', 'DEPARTMENT_MANAGE', 'DEPARTMENT_CREATE', 'BRANCH_CREATE', 'BRANCH_MANAGE') || (canRead('DEPARTMENT') && !isDoctor))
          ? [{ to: '/admin/departments', label: 'Departments & Branches', icon: Building }]
          : []),
        ...(allow(() => hasAnyPermission('FACILITY_MANAGE', 'CSSD_READ', 'CSSD_MANAGE', 'BIOMEDICAL_READ', 'BIOMEDICAL_MANAGE'))
          ? [{ to: '/admin/facilities', label: 'Facilities, CSSD & Biomed', icon: Building2 }]
          : []),
      ],
    },
    {
      title: 'HR & PAYROLL',
      items: [
        ...(allow(() => canRead('HR'))
          ? [{ to: '/admin/hr', label: 'HR Overview Hub', icon: Briefcase }]
          : []),
        ...(allow(() => canRead('STAFF') || hasPermission('HR_MANAGE'))
          ? [{ to: '/admin/staff', label: 'HR Staff Directory', icon: UserCog }]
          : []),
        ...(allow(() => canRead('RECRUITMENT') || hasPermission('HR_MANAGE'))
          ? [{ to: '/admin/recruitment', label: 'Recruitment & Candidates', icon: Users }]
          : []),
        ...(allow(() => hasAnyPermission('HR_MANAGE', 'STAFF_UPDATE'))
          ? [{ to: '/admin/employment-types', label: 'Employment Types', icon: Briefcase }]
          : []),
        ...(allow(() => hasAnyPermission('SHIFT_VIEW', 'SHIFT_MANAGE', 'HR_MANAGE'))
          ? [{ to: '/admin/shifts', label: 'Shift Schedules', icon: Clock }]
          : []),
        ...(allow(() => hasAnyPermission('ATTENDANCE_MANAGE', 'HR_READ', 'HR_MANAGE'))
          ? [{ to: '/admin/attendance', label: 'Attendance Pulse', icon: Activity }]
          : []),
        ...(allow(() => canRead('PAYROLL') || hasPermission('HR_MANAGE')) && !isDoctor
          ? [{ to: '/admin/payroll', label: 'Payroll & Extra Duty', icon: Receipt }]
          : []),
      ],
    },
    {
      title: 'INTEROP & LIVE OPS',
      items: [
        ...(allow(() => hasAnyPermission('LIVE_OPS_VIEW', 'LIVE_OPS_PUBLISH', 'FHIR_READ', 'ABDM_MANAGE', 'HL7_LIS_MANAGE', 'BARCODE_PRINT'))
          ? [{ to: '/admin/interop-live', label: 'Live Ops & Interop (FHIR)', icon: Radio }]
          : []),
      ],
    },
    {
      title: 'SECURITY & ACCESS',
      items: [
        ...(allow(() => canRead('USER') || hasAnyPermission('USER_MANAGE', 'ROLE_MANAGE'))
          ? [{ to: '/admin/users', label: 'User & Role Management', icon: Users }]
          : []),
        ...(allow(() => hasAnyPermission('ROLE_MANAGE', 'ROLES_VIEW'))
          ? [{ to: '/admin/roles', label: 'System Roles & Permissions', icon: KeyRound }]
          : []),
        ...(isSuperAdmin
          ? [{
            to: '/admin/audit-logs',
            label: 'Security Audit Logs',
            icon: ShieldAlert,
            iconColor: '#e11d48',
            labelStyle: { color: '#e11d48', fontWeight: 600 },
          }]
          : []),
      ],
    }
  );

  return sections.filter((section) => section.items.length > 0);
};

const Sidebar = ({ isOpen = false, onClose }) => {
  const navigate = useNavigate();
  const rawRole = localStorage.getItem('role') || 'SUPER_ADMIN';
  const role = rawRole.toUpperCase().replace(/-/g, '_');
  const isSuperAdmin = isSuperAdminUser();
  const sections = buildMenuSections({ role, isSuperAdmin });

  const handleLogout = async () => {
    await logoutUser();
    navigate('/');
  };

  const navClass = ({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`;

  return (
    <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}>
      <div className={styles.sidebarHeader}>
        <div className={styles.logoContainer}>
          <div className={styles.logoIcon}>
            <ShieldPlus size={22} color="#ffffff" strokeWidth={2.4} />
          </div>
          <div className={styles.logoText}>
            <h2>MedCenter</h2>
            <div className={styles.statusBadge}>
              <span className={styles.statusDot} />
              <p>Hospital Enterprise</p>
            </div>
          </div>
        </div>
      </div>

      <nav className={styles.navMenu}>
        {sections.map((section) => (
          <React.Fragment key={section.title}>
            <div className={styles.menuSectionTitle}>{section.title}</div>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={navClass} onClick={onClose}>
                  <Icon size={19} color={item.iconColor} className={styles.itemIcon} />
                  <span style={item.labelStyle}>{item.label}</span>
                </NavLink>
              );
            })}
          </React.Fragment>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={17} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
