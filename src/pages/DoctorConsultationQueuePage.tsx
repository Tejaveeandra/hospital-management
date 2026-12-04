import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Play,
  FileText,
  HeartPulse,
  RefreshCw,
  AlertTriangle,
  User,
  Stethoscope,
  Megaphone,
} from 'lucide-react';
import api from '../api/api';
import { hasPermission } from '../utils/permissionUtils';

interface DoctorProfile {
  doctorId: number;
  doctorCode: string;
  doctorName: string;
  username?: string;
  userId?: number;
  specialization?: string;
  departmentName?: string;
}

interface DoctorAppointment {
  appointmentId: number;
  appointmentCode?: string;
  patientId: number;
  patientName?: string;
  patientUhid?: string;
  patientCode?: string;
  visitId?: number;
  visitCode?: string;
  patientUsername?: string;
  disease?: string;
  assignedDoctorCode?: string;
  doctorId?: number;
  doctorName?: string;
  doctorUsername?: string;
  appointmentDate: string;
  timeSlot?: string;
  shift?: string;
  tokenNumber?: number;
  isEmergency?: boolean;
  emergency?: boolean;
  emergencySeverity?: string;
  seniorAssistanceRequested?: boolean;
  supervisingDoctorCode?: string;
  supervisingDoctorName?: string;
  isPaid?: boolean;
  paid?: boolean;
  status?: string;
}

interface LiveQueueBoard {
  doctorCode?: string;
  date?: string;
  shift?: string;
  nowServing?: DoctorAppointment | null;
  upNext?: DoctorAppointment[];
  waitingCount?: number;
  completedCount?: number;
}

interface DoctorConsultationQueuePageProps {
  defaultTab?: 'today' | 'all';
  isDashboard?: boolean;
}

const getLocalTodayIso = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const statusBadgeStyle = (status?: string): React.CSSProperties => {
  const s = (status || 'BOOKED').toUpperCase();
  if (s === 'IN_PROGRESS') {
    return { background: '#dbeafe', color: '#1d4ed8', border: '1px solid #93c5fd' };
  }
  if (s === 'CHECKED_IN') {
    return { background: '#fef3c7', color: '#b45309', border: '1px solid #fcd34d' };
  }
  if (s === 'COMPLETED') {
    return { background: '#dcfce7', color: '#15803d', border: '1px solid #86efac' };
  }
  if (s === 'CANCELLED') {
    return { background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' };
  }
  return { background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1' };
};

const DoctorConsultationQueuePage: React.FC<DoctorConsultationQueuePageProps> = ({
  defaultTab = 'today',
  isDashboard = false,
}) => {
  const navigate = useNavigate();
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const username = localStorage.getItem('username') || '';
  const userIdStr = localStorage.getItem('userId') || '';

  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [activeTab, setActiveTab] = useState<'today' | 'all'>(defaultTab);
  const [shiftFilter, setShiftFilter] = useState<string>('ALL');

  const [dateAppointments, setDateAppointments] = useState<DoctorAppointment[]>([]);
  const [allAppointments, setAllAppointments] = useState<DoctorAppointment[]>([]);
  const [liveBoard, setLiveBoard] = useState<LiveQueueBoard | null>(null);
  const [openSeniorRequests, setOpenSeniorRequests] = useState<DoctorAppointment[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canWritePrescription =
    hasPermission('PRESCRIPTION_CREATE') || hasPermission('ALL_PRIVILEGES');

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4500);
  };

  // 1. Resolve logged-in Doctor's doctorId & doctorCode
  useEffect(() => {
    let mounted = true;
    const resolveProfile = async () => {
      try {
        const res = await api.get('/doctors/getAllDoctors');
        const list: DoctorProfile[] = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.content)
            ? res.data.content
            : [];
        const match =
          list.find((d) => d.username && d.username.toLowerCase() === username.toLowerCase()) ||
          list.find((d) => userIdStr && String(d.userId) === String(userIdStr)) ||
          null;
        if (mounted) setDoctorProfile(match);
      } catch {
        if (mounted) setDoctorProfile(null);
      }
    };
    resolveProfile();
    return () => {
      mounted = false;
    };
  }, [username, userIdStr]);

  // 2. Fetch appointments using backend /appointments/doctor/{doctorId}/date/{date},
  //    /appointments/live-queue/doctor/{doctorCode}, and /appointments/ViewAllAppointments
  const loadQueueData = useCallback(async () => {
    setLoading(true);
    try {
      const requests: Promise<any>[] = [
        api.get('/appointments/ViewAllAppointments', {
          params: { page: 0, size: 100, sortBy: 'appointmentDate' },
        }),
      ];

      if (doctorProfile?.doctorId) {
        requests.push(
          api.get(`/appointments/doctor/${doctorProfile.doctorId}/date/${selectedDate}`, {
            validateStatus: (s) => s === 200 || s === 204,
          })
        );
      } else {
        requests.push(Promise.resolve({ data: null }));
      }

      if (doctorProfile?.doctorCode && selectedDate === todayIso) {
        requests.push(
          api
            .get(`/appointments/live-queue/doctor/${encodeURIComponent(doctorProfile.doctorCode)}`, {
              params: shiftFilter !== 'ALL' ? { shift: shiftFilter } : {},
            })
            .catch(() => ({ data: null }))
        );
      } else {
        requests.push(Promise.resolve({ data: null }));
      }

      const [allRes, byDateRes, liveRes] = await Promise.all(requests);

      const allRows: DoctorAppointment[] = Array.isArray(allRes.data?.content)
        ? allRes.data.content
        : Array.isArray(allRes.data)
          ? allRes.data
          : [];
      setAllAppointments(allRows);

      if (byDateRes && byDateRes.status === 204) {
        setDateAppointments([]);
      } else if (Array.isArray(byDateRes?.data)) {
        setDateAppointments(byDateRes.data);
      } else {
        // Fallback filter from ViewAllAppointments (already scoped by doctorUserId on backend)
        setDateAppointments(allRows.filter((a) => a.appointmentDate === selectedDate));
      }

      setLiveBoard(liveRes?.data || null);

      try {
        const assistRes = await api.get('/appointments/senior-assist/open', {
          params: { date: selectedDate },
        });
        setOpenSeniorRequests(Array.isArray(assistRes.data) ? assistRes.data : []);
      } catch {
        setOpenSeniorRequests([]);
      }
    } catch (err: any) {
      showBanner('error', err?.response?.data?.message || 'Failed to load your consultation queue.');
    } finally {
      setLoading(false);
    }
  }, [doctorProfile, selectedDate, todayIso, shiftFilter]);

  useEffect(() => {
    loadQueueData();
  }, [loadQueueData]);

  const displayedAppointments = useMemo(() => {
    let rows = activeTab === 'today' ? dateAppointments : allAppointments;
    if (shiftFilter !== 'ALL') {
      rows = rows.filter((a) => {
        const s = (a.shift || a.timeSlot || '').toUpperCase();
        return s.includes(shiftFilter);
      });
    }
    return [...rows].sort((a, b) => {
      const aEmg = a.isEmergency || a.emergency ? 1 : 0;
      const bEmg = b.isEmergency || b.emergency ? 1 : 0;
      if (aEmg !== bEmg) return bEmg - aEmg;
      if (a.appointmentDate !== b.appointmentDate) {
        return activeTab === 'today'
          ? a.appointmentDate.localeCompare(b.appointmentDate)
          : b.appointmentDate.localeCompare(a.appointmentDate);
      }
      return (a.tokenNumber || a.appointmentId) - (b.tokenNumber || b.appointmentId);
    });
  }, [activeTab, dateAppointments, allAppointments, shiftFilter]);

  const activeForDate = useMemo(
    () => dateAppointments.filter((a) => (a.status || '').toUpperCase() !== 'CANCELLED'),
    [dateAppointments]
  );

  const waitingCount =
    liveBoard?.waitingCount ??
    activeForDate.filter((a) => ['BOOKED', 'CHECKED_IN'].includes((a.status || 'BOOKED').toUpperCase()))
      .length;
  const inProgressCount = activeForDate.filter(
    (a) => (a.status || '').toUpperCase() === 'IN_PROGRESS'
  ).length;
  const completedCount =
    liveBoard?.completedCount ??
    activeForDate.filter((a) => (a.status || '').toUpperCase() === 'COMPLETED').length;

  const handleCallNextToken = async (appointmentId: number) => {
    setBusyId(appointmentId);
    try {
      try {
        await api.post(`/appointments/live-queue/${appointmentId}/call`, null, {
          params: { roomNumber: doctorProfile?.departmentName || 'OPD-ROOM' },
        });
      } catch {
        await api.put(`/appointments/${appointmentId}/status`, null, {
          params: { status: 'IN_PROGRESS' },
        });
      }
      showBanner('success', 'Patient called into consultation room (status: IN PROGRESS).');
      await loadQueueData();
    } catch (err: any) {
      showBanner('error', err?.response?.data?.message || 'Failed to start consultation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (appointmentId: number) => {
    setBusyId(appointmentId);
    try {
      await api.put(`/appointments/${appointmentId}/status`, null, {
        params: { status: 'COMPLETED' },
      });
      showBanner('success', 'Consultation marked COMPLETED.');
      await loadQueueData();
    } catch (err: any) {
      showBanner('error', err?.response?.data?.message || 'Failed to mark appointment completed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestSeniorAssist = async (appointmentId: number) => {
    setBusyId(appointmentId);
    try {
      await api.post(`/appointments/${appointmentId}/request-senior-assist`);
      showBanner('success', 'Senior assistance broadcast sent to on-duty Senior doctors.');
      await loadQueueData();
    } catch (err: any) {
      showBanner('error', err?.response?.data?.message || 'Failed to request senior assistance.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptSeniorAssist = async (appointmentId: number) => {
    setBusyId(appointmentId);
    try {
      await api.post(`/appointments/${appointmentId}/accept-senior-assist`, null, {
        params: doctorProfile?.doctorCode ? { doctorCode: doctorProfile.doctorCode } : undefined,
      });
      showBanner('success', 'Senior assist accepted. Other Senior doctors have been cleared.');
      await loadQueueData();
    } catch (err: any) {
      showBanner('error', err?.response?.data?.message || 'Request was already accepted by another Senior doctor.');
      await loadQueueData();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.45rem',
              fontWeight: 700,
              color: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <Stethoscope size={24} color="#2563eb" />
            <span>
              {isDashboard
                ? `Doctor Dashboard — ${doctorProfile?.doctorName || username}`
                : 'My Consultation Queue'}
            </span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: '#64748b' }}>
            {doctorProfile
              ? `${doctorProfile.doctorCode} • ${doctorProfile.departmentName || doctorProfile.specialization || 'Doctor'}`
              : `Logged in as ${username}`}{' '}
            • Queue Date: <strong>{selectedDate}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadQueueData}
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 14px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={15} />
            Refresh Queue
          </button>
          {canWritePrescription && (
            <button
              type="button"
              onClick={() => {
                const active = liveBoard?.nowServing;
                const patUhid = active?.patientCode || active?.patientUhid || '';
                const docCode = doctorProfile?.doctorCode || active?.assignedDoctorCode || '';
                const params = new URLSearchParams({ op: 'create' });
                if (patUhid) params.set('uhid', patUhid);
                if (docCode) params.set('doctorCode', docCode);
                if (active?.patientName) params.set('patientName', active.patientName);
                navigate(`/doctor/prescriptions?${params.toString()}`);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '10px',
                border: 'none',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <FileText size={15} />
              Write Prescription
            </button>
          )}
        </div>
      </div>

      {/* Live Now Serving Strip */}
      {liveBoard?.nowServing && (
        <div
          style={{
            background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
            color: '#ffffff',
            borderRadius: '14px',
            padding: '14px 20px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Megaphone size={22} />
            <div>
              <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', opacity: 0.85, fontWeight: 700 }}>
                Now Serving in Consultation Room
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                Token #{liveBoard.nowServing.tokenNumber || 1} —{' '}
                {liveBoard.nowServing.patientName || `Patient #${liveBoard.nowServing.patientId}`} (
                {liveBoard.nowServing.appointmentCode || `#${liveBoard.nowServing.appointmentId}`})
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleComplete(liveBoard.nowServing!.appointmentId)}
            disabled={busyId === liveBoard.nowServing.appointmentId}
            style={{
              background: '#ffffff',
              color: '#1d4ed8',
              border: 'none',
              borderRadius: '9px',
              padding: '8px 14px',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            Mark Completed
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
            {selectedDate === todayIso ? "Today's Patients" : `Patients (${selectedDate})`}
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
            {activeForDate.length}
          </div>
        </div>
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#b45309', textTransform: 'uppercase' }}>
            Waiting / Checked-In
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b45309', marginTop: '4px' }}>
            {waitingCount}
          </div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#1d4ed8', textTransform: 'uppercase' }}>
            In Consultation
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1d4ed8', marginTop: '4px' }}>
            {inProgressCount}
          </div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#15803d', textTransform: 'uppercase' }}>
            Completed
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#15803d', marginTop: '4px' }}>
            {completedCount}
          </div>
        </div>
      </div>

      {banner && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '0.88rem',
            fontWeight: 600,
            background: banner.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: banner.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${banner.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          {banner.text}
        </div>
      )}

      {/* Main Queue Table */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '16px 20px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayIso);
                setActiveTab('today');
              }}
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                border: activeTab === 'today' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                background: activeTab === 'today' ? '#2563eb' : '#ffffff',
                color: activeTab === 'today' ? '#ffffff' : '#334155',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              Date Queue ({dateAppointments.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                border: activeTab === 'all' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                background: activeTab === 'all' ? '#2563eb' : '#ffffff',
                color: activeTab === 'all' ? '#ffffff' : '#334155',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              All My Appointments ({allAppointments.length})
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {activeTab === 'today' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#475569' }}>
                <Calendar size={15} />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: '0.84rem',
                  }}
                />
              </label>
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#475569' }}>
              <Clock size={15} />
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '0.84rem',
                }}
              >
                <option value="ALL">All Shifts</option>
                <option value="MORNING">Morning</option>
                <option value="EVENING">Evening</option>
              </select>
            </label>
          </div>
        </div>

        {openSeniorRequests.filter((r) => r.assignedDoctorCode !== doctorProfile?.doctorCode).length > 0 && (
          <div
            style={{
              margin: '14px 16px 0',
              padding: '14px 16px',
              borderRadius: '12px',
              background: '#fffbeb',
              border: '1px solid #fcd34d',
            }}
          >
            <div style={{ fontWeight: 700, color: '#92400e', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={16} />
              Open Senior Assistance Requests ({openSeniorRequests.filter((r) => r.assignedDoctorCode !== doctorProfile?.doctorCode).length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {openSeniorRequests
                .filter((r) => r.assignedDoctorCode !== doctorProfile?.doctorCode)
                .map((req) => (
                  <div
                    key={req.appointmentId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                      background: '#ffffff',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #fde68a',
                    }}
                  >
                    <div style={{ fontSize: '0.86rem', color: '#1e293b' }}>
                      <strong>{req.patientName || `Patient #${req.patientId}`}</strong> ({req.patientCode || req.patientUhid || 'OPD'}) • Token #{req.tokenNumber} •{' '}
                      <span style={{ color: '#b45309', fontWeight: 600 }}>{req.disease || 'Emergency'}</span>
                      {req.doctorName ? ` • Requested by ${req.doctorName}` : ''}
                    </div>
                    <button
                      type="button"
                      disabled={busyId === req.appointmentId}
                      onClick={() => handleAcceptSeniorAssist(req.appointmentId)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#d97706',
                        color: '#ffffff',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Accept Assist
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            Loading your consultation queue...
          </div>
        ) : displayedAppointments.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', color: '#64748b' }}>
            <Calendar size={36} color="#94a3b8" style={{ marginBottom: '10px' }} />
            <h4 style={{ margin: '0 0 6px', color: '#334155' }}>
              {activeTab === 'today'
                ? `No appointments scheduled on ${selectedDate}`
                : 'No appointments assigned to your profile yet'}
            </h4>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>
              {activeTab === 'today' && allAppointments.length > 0
                ? 'Pick another date above or switch to "All My Appointments".'
                : 'Patients booked with you will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '12px 16px' }}>Code / Token</th>
                  <th style={{ padding: '12px 16px' }}>Patient</th>
                  <th style={{ padding: '12px 16px' }}>Chief Complaint / Disease</th>
                  <th style={{ padding: '12px 16px' }}>Date &amp; Slot</th>
                  <th style={{ padding: '12px 16px' }}>Payment</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedAppointments.map((appt, idx) => {
                  const isEmg = Boolean(appt.isEmergency || appt.emergency);
                  const isPaid = Boolean(appt.isPaid || appt.paid);
                  const status = (appt.status || 'BOOKED').toUpperCase();
                  const busy = busyId === appt.appointmentId;

                  return (
                    <tr
                      key={appt.appointmentId}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: isEmg ? '#fff1f2' : '#ffffff',
                      }}
                    >
                      <td style={{ padding: '14px 16px', fontWeight: 700, color: '#0f172a' }}>
                        <div>{appt.appointmentCode || `#${appt.appointmentId}`}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                          Token #{appt.tokenNumber || idx + 1}
                          {appt.visitCode && (
                            <span
                              style={{
                                marginLeft: '6px',
                                background: '#eff6ff',
                                color: '#1d4ed8',
                                border: '1px solid #bfdbfe',
                                padding: '1px 6px',
                                borderRadius: '6px',
                                fontSize: '0.7rem',
                                fontWeight: 600,
                              }}
                            >
                              {appt.visitCode}
                            </span>
                          )}
                          {isEmg && (
                            <span
                              style={{
                                marginLeft: '6px',
                                background: '#dc2626',
                                color: '#ffffff',
                                padding: '1px 6px',
                                borderRadius: '999px',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                              }}
                            >
                              <AlertTriangle size={10} style={{ verticalAlign: 'middle', marginRight: '2px' }} />
                              {appt.emergencySeverity || 'EMERGENCY'}
                            </span>
                          )}
                          {appt.seniorAssistanceRequested && (
                            <span
                              style={{
                                marginLeft: '6px',
                                background: '#fef3c7',
                                color: '#92400e',
                                border: '1px solid #fcd34d',
                                padding: '1px 6px',
                                borderRadius: '999px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                              }}
                              title="All Senior doctors were busy; Senior doctor notified for review/assistance"
                            >
                              {appt.supervisingDoctorName
                                ? `Senior Assist: ${appt.supervisingDoctorName}`
                                : 'Waiting for Senior...'}
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <User size={14} color="#64748b" />
                          <span>{appt.patientName || `Patient #${appt.patientId}`}</span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          {appt.patientCode || appt.patientUhid || `Patient ID #${appt.patientId}`}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', color: '#334155' }}>
                        {appt.disease || 'General Consultation'}
                      </td>

                      <td style={{ padding: '14px 16px', color: '#334155' }}>
                        <div style={{ fontWeight: 600 }}>{appt.appointmentDate}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          {appt.timeSlot || appt.shift || 'MORNING'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            background: isPaid ? '#dcfce7' : '#fef3c7',
                            color: isPaid ? '#166534' : '#92400e',
                          }}
                        >
                          {isPaid ? 'Paid' : 'Pending'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            ...statusBadgeStyle(status),
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            display: 'inline-block',
                          }}
                        >
                          {status.replace('_', ' ')}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {(status === 'BOOKED' || status === 'CHECKED_IN') && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCallNextToken(appt.appointmentId)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#2563eb',
                                color: '#ffffff',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <Play size={12} /> Call / Start
                            </button>
                          )}

                          {status === 'IN_PROGRESS' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleComplete(appt.appointmentId)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#16a34a',
                                color: '#ffffff',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <CheckCircle2 size={12} /> Complete
                            </button>
                          )}

                          {(status === 'BOOKED' || status === 'CHECKED_IN' || status === 'IN_PROGRESS') && !appt.seniorAssistanceRequested && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRequestSeniorAssist(appt.appointmentId)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: '1px solid #fcd34d',
                                background: '#fffbeb',
                                color: '#92400e',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                              title="Broadcast assistance request to available Senior doctors"
                            >
                              <Megaphone size={12} /> Call Senior
                            </button>
                          )}

                          {canWritePrescription && status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => {
                                const patUhid = appt.patientCode || appt.patientUhid || '';
                                const docCode = doctorProfile?.doctorCode || appt.assignedDoctorCode || '';
                                const params = new URLSearchParams({ op: 'create' });
                                if (patUhid) params.set('uhid', patUhid);
                                if (docCode) params.set('doctorCode', docCode);
                                if (appt.patientName) params.set('patientName', appt.patientName);
                                if (appt.disease) params.set('diagnosis', appt.disease);
                                if (appt.visitId) params.set('visitId', String(appt.visitId));
                                if (appt.visitCode) params.set('visitCode', appt.visitCode);
                                navigate(`/doctor/prescriptions?${params.toString()}`);
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: '1px solid #c7d2fe',
                                background: '#eef2ff',
                                color: '#3730a3',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <FileText size={12} /> Rx
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const patUhid = appt.patientCode || appt.patientUhid || '';
                              const params = new URLSearchParams();
                              if (patUhid) params.set('uhid', patUhid);
                              if (appt.visitId) params.set('visitId', String(appt.visitId));
                              if (appt.visitCode) params.set('visitCode', appt.visitCode);
                              navigate(
                                `/doctor/clinical-records${params.toString() ? `?${params.toString()}` : ''}`
                              );
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#334155',
                              fontSize: '0.76rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <HeartPulse size={12} /> EMR
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorConsultationQueuePage;

