import React from 'react';
import { Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../component/Layout/AdminLayout';
import AdminDashboardContent from '../pages/AdminDashboardContent';
import UserManagementPage from '../pages/UserManagementPage';
import PatientPage from '../pages/PatientPage';
import DoctorPage from '../pages/DoctorPage';
import DoctorLeavePage from '../pages/DoctorLeavePage';
import AppointmentPage from '../pages/AppointmentPage';
import DepartmentsPage from '../pages/DepartmentsPage';
import PrescriptionsPage from '../pages/PrescriptionsPage';
import MedicineStorePage from '../pages/MedicineStorePage';
import HospitalChargesPage from '../pages/HospitalChargesPage';
import InsuranceClaimsPage from '../pages/InsuranceClaimsPage';
import AdvancedPatientSearchPage from '../pages/AdvancedPatientSearchPage';
import HRManagementPage from '../pages/HRManagementPage';
import StaffManagementPage from '../pages/StaffManagementPage';
import CandidateRecruitmentPage from '../pages/CandidateRecruitmentPage';
import ShiftManagementPage from '../pages/ShiftManagementPage';
import AttendanceDashboard from '../pages/AttendanceDashboard';
import AuditLogsPage from '../pages/AuditLogsPage';
import BedManagementPage from '../pages/BedManagementPage';
import EmploymentTypePage from '../pages/EmploymentTypePage';
import RoleManagementPage from '../pages/RoleManagementPage';
import DiagnosticsPage from '../pages/DiagnosticsPage';
import SurgeryPage from '../pages/SurgeryPage';
import FacilityManagementPage from '../pages/FacilityManagementPage';
import PayrollManagementPage from '../pages/PayrollManagementPage';
import BillingOperationsPage from '../pages/BillingOperationsPage';
import ClinicalRecordsPage from '../pages/ClinicalRecordsPage';
import InteroperabilityLiveOpsPage from '../pages/InteroperabilityLiveOpsPage';
import DoctorConsultationQueuePage from '../pages/DoctorConsultationQueuePage';
import PatientPortalDashboard from '../pages/PatientPortalDashboard';
import PatientBillsPage from '../pages/PatientBillsPage';
import ReceptionistDoctorAvailabilityPage from '../pages/ReceptionistDoctorAvailabilityPage';
import {
  canRead,
  hasPermission,
  hasAnyPermission,
  isSuperAdminUser,
} from '../utils/permissionUtils';

const GuardedRoute = ({ allow, children }) => {
  if (isSuperAdminUser() || allow()) {
    return children;
  }
  return (
    <div style={{ padding: '32px', maxWidth: '640px', margin: '32px auto', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>Access Restricted</h2>
      <p style={{ margin: 0, color: '#64748b' }}>
        You do not have permission to open this module. Contact your Super Admin if you need access or an Add-On Pack.
      </p>
    </div>
  );
};

export const AdminPortalRoutes = () => {
  const [searchParams] = useSearchParams();
  const op = searchParams.get('op') || undefined;

  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardContent />} />
        <Route
          path="users"
          element={
            <GuardedRoute allow={() => canRead('USER') || hasAnyPermission('USER_MANAGE', 'ROLE_MANAGE')}>
              <UserManagementPage isEmbedded={true} initialOperation={op} key={`users-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="patients"
          element={
            <GuardedRoute allow={() => canRead('PATIENT')}>
              <PatientPage isEmbedded={true} showHeaders={false} initialOperation={op} key={`patients-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="patient-search"
          element={
            <GuardedRoute allow={() => canRead('PATIENT')}>
              <AdvancedPatientSearchPage />
            </GuardedRoute>
          }
        />
        <Route
          path="doctors"
          element={
            <GuardedRoute allow={() => canRead('DOCTOR')}>
              <DoctorPage isEmbedded={true} showHeaders={false} initialOperation={op} key={`doctors-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="leaves"
          element={
            <GuardedRoute allow={() => hasAnyPermission('DOCTOR_LEAVE_MANAGE', 'HR_MANAGE')}>
              <DoctorLeavePage isEmbedded={true} initialOperation={op} key={`leaves-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="appointments"
          element={
            <GuardedRoute allow={() => canRead('APPOINTMENT')}>
              <AppointmentPage isEmbedded={true} operationMode={op} initialOperation={op} key={`appts-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="departments"
          element={
            <GuardedRoute allow={() => canRead('DEPARTMENT') || hasAnyPermission('DEPARTMENT_UPDATE', 'DEPARTMENT_MANAGE', 'DEPARTMENT_CREATE', 'BRANCH_CREATE', 'BRANCH_MANAGE')}>
              <DepartmentsPage isEmbedded={true} initialOperation={op} key={`depts-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="prescriptions"
          element={
            <GuardedRoute allow={() => canRead('PRESCRIPTION')}>
              <PrescriptionsPage isEmbedded={true} initialOperation={op} key={`presc-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="medicine-store"
          element={
            <GuardedRoute allow={() => canRead('PHARMACY') || hasPermission('MEDICINE_DISPENSE')}>
              <MedicineStorePage isEmbedded={true} initialOperation={op} key={`med-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="hospital-charges"
          element={
            <GuardedRoute allow={() => canRead('CHARGES') || canRead('BILLING') || hasPermission('PAYMENT_MANAGE')}>
              <HospitalChargesPage isEmbedded={true} initialOperation={op} key={`charges-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="insurance-claims"
          element={
            <GuardedRoute allow={() => canRead('INSURANCE') || hasPermission('TARIFF_MANAGE')}>
              <InsuranceClaimsPage />
            </GuardedRoute>
          }
        />
        <Route
          path="diagnostics"
          element={
            <GuardedRoute allow={() => canRead('DIAGNOSTICS') || canRead('RADIOLOGY') || canRead('BLOOD_BANK')}>
              <DiagnosticsPage isEmbedded={true} initialOperation={op} key={`diag-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="surgeries"
          element={
            <GuardedRoute allow={() => canRead('SURGERY') || hasAnyPermission('SURGERY_CREATE', 'SURGERY_UPDATE', 'SURGERY_MANAGE')}>
              <SurgeryPage isEmbedded={true} initialOperation={op} key={`surg-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="staff"
          element={
            <GuardedRoute allow={() => canRead('STAFF') || hasPermission('HR_MANAGE')}>
              <StaffManagementPage />
            </GuardedRoute>
          }
        />
        <Route
          path="candidates"
          element={
            <GuardedRoute allow={() => canRead('RECRUITMENT') || hasPermission('HR_MANAGE')}>
              <CandidateRecruitmentPage />
            </GuardedRoute>
          }
        />
        <Route
          path="recruitment"
          element={
            <GuardedRoute allow={() => canRead('RECRUITMENT') || hasPermission('HR_MANAGE')}>
              <CandidateRecruitmentPage />
            </GuardedRoute>
          }
        />
        <Route
          path="employment-types"
          element={
            <GuardedRoute allow={() => hasAnyPermission('HR_MANAGE', 'STAFF_UPDATE')}>
              <EmploymentTypePage />
            </GuardedRoute>
          }
        />
        <Route
          path="shifts"
          element={
            <GuardedRoute allow={() => hasAnyPermission('SHIFT_VIEW', 'SHIFT_MANAGE', 'HR_MANAGE')}>
              <ShiftManagementPage />
            </GuardedRoute>
          }
        />
        <Route
          path="attendance"
          element={
            <GuardedRoute allow={() => hasAnyPermission('ATTENDANCE_MANAGE', 'HR_READ', 'HR_MANAGE')}>
              <AttendanceDashboard />
            </GuardedRoute>
          }
        />
        <Route
          path="audit-logs"
          element={
            <GuardedRoute allow={() => false}>
              <AuditLogsPage />
            </GuardedRoute>
          }
        />
        <Route
          path="beds"
          element={
            <GuardedRoute allow={() => canRead('BED') || hasAnyPermission('BED_ALLOCATE', 'BED_TRANSFER', 'BED_CLEAN', 'HOUSEKEEPING_READ')}>
              <BedManagementPage isEmbedded={true} initialOperation={op} key={`beds-${op}`} />
            </GuardedRoute>
          }
        />
        <Route
          path="facilities"
          element={
            <GuardedRoute allow={() => hasAnyPermission('FACILITY_MANAGE', 'CSSD_READ', 'CSSD_MANAGE', 'BIOMEDICAL_READ', 'BIOMEDICAL_MANAGE')}>
              <FacilityManagementPage isEmbedded={true} initialOperation={op} key={`fac-${op}`} />
            </GuardedRoute>
          }
        />
        <Route path="master-console" element={<Navigate to="/admin/roles" replace />} />
        <Route
          path="roles"
          element={
            <GuardedRoute allow={() => hasAnyPermission('ROLE_MANAGE', 'ROLES_VIEW')}>
              <RoleManagementPage />
            </GuardedRoute>
          }
        />
        <Route
          path="hr"
          element={
            <GuardedRoute allow={() => canRead('HR')}>
              <HRManagementPage initialOperation={op} />
            </GuardedRoute>
          }
        />
        <Route
          path="payroll"
          element={
            <GuardedRoute allow={() => canRead('PAYROLL') || hasPermission('HR_MANAGE')}>
              <PayrollManagementPage defaultTab="payroll" />
            </GuardedRoute>
          }
        />
        <Route
          path="billing-ops"
          element={
            <GuardedRoute allow={() => canRead('BILLING') || hasPermission('PAYMENT_MANAGE')}>
              <BillingOperationsPage />
            </GuardedRoute>
          }
        />
        <Route
          path="clinical-records"
          element={
            <GuardedRoute allow={() => hasAnyPermission('EMR_READ', 'EMR_WRITE', 'VITALS_MANAGE', 'DISCHARGE_MANAGE', 'NURSING_EMAR', 'ER_READ', 'ER_TRIAGE', 'DIET_READ', 'DIET_MANAGE', 'BIRTH_REGISTRY_MANAGE', 'DEATH_MORTUARY_MANAGE')}>
              <ClinicalRecordsPage />
            </GuardedRoute>
          }
        />
        <Route
          path="interop-live"
          element={
            <GuardedRoute allow={() => hasAnyPermission('LIVE_OPS_VIEW', 'LIVE_OPS_PUBLISH', 'FHIR_READ', 'ABDM_MANAGE', 'HL7_LIS_MANAGE', 'BARCODE_PRINT')}>
              <InteroperabilityLiveOpsPage />
            </GuardedRoute>
          }
        />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export const DoctorPortalRoutes = () => {
  const canCreateRx = hasPermission('PRESCRIPTION_CREATE') || hasPermission('ALL_PRIVILEGES');
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DoctorConsultationQueuePage defaultTab="today" isDashboard={true} />} />
        <Route path="appointments" element={<DoctorConsultationQueuePage defaultTab="today" isDashboard={false} />} />
        <Route path="prescriptions" element={<PrescriptionsPage isEmbedded={true} initialOperation={canCreateRx ? 'create' : 'list'} />} />
        <Route path="leaves" element={<DoctorLeavePage isEmbedded={true} mode="doctor" />} />
        <Route path="payslips" element={<PayrollManagementPage defaultTab="my" />} />
        <Route path="clinical-records" element={<ClinicalRecordsPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export const PatientPortalRoutes = () => {
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PatientPortalDashboard />} />
        <Route path="book-appointment" element={<AppointmentPage isEmbedded={true} operationMode="Create Appointment" initialOperation="Create Appointment" />} />
        <Route path="my-prescriptions" element={<PrescriptionsPage isEmbedded={true} initialOperation="list" />} />
        <Route path="my-bills" element={<PatientBillsPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export const ReceptionistPortalRoutes = () => {
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PatientPage isEmbedded={true} showHeaders={false} initialOperation="viewAll" />} />
        <Route path="patient-registration" element={<PatientPage isEmbedded={true} showHeaders={false} initialOperation="create" />} />
        <Route path="walk-in-appointments" element={<AppointmentPage isEmbedded={true} operationMode="Create Appointment" initialOperation="Create Appointment" />} />
        <Route path="doctor-availability" element={<ReceptionistDoctorAvailabilityPage />} />
        <Route path="beds" element={<BedManagementPage isEmbedded={true} />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
};

