import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Calendar, Pill, Receipt, CalendarPlus, Stethoscope } from 'lucide-react';
import api from '../api/api';

interface PatientProfile {
  patientId: number;
  uhid?: string;
  patientName?: string;
  username?: string;
  userId?: number;
  contact?: string;
  age?: number;
  gender?: string;
  disease?: string;
  assignedDoctorUsername?: string;
  status?: string;
}

interface PatientAppointment {
  appointmentId: number;
  appointmentCode?: string;
  doctorName?: string;
  disease?: string;
  appointmentDate: string;
  timeSlot?: string;
  status?: string;
  isPaid?: boolean;
}

const PatientPortalDashboard: React.FC = () => {
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || '';
  const userId = localStorage.getItem('userId') || '';

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [patRes, apptRes] = await Promise.allSettled([
          api.get('/patients/getAllPatients', { params: { page: 0, size: 100 } }),
          api.get('/appointments/ViewAllAppointments', { params: { page: 0, size: 50, sortBy: 'appointmentDate' } }),
        ]);

        if (!active) return;

        if (patRes.status === 'fulfilled') {
          const list: PatientProfile[] = Array.isArray(patRes.value.data?.content)
            ? patRes.value.data.content
            : Array.isArray(patRes.value.data)
              ? patRes.value.data
              : [];
          const mine =
            list.find((p) => p.username && p.username.toLowerCase() === username.toLowerCase()) ||
            list.find((p) => userId && String(p.userId) === String(userId)) ||
            list[0] ||
            null;
          setProfile(mine);
        }

        if (apptRes.status === 'fulfilled') {
          const rows: PatientAppointment[] = Array.isArray(apptRes.value.data?.content)
            ? apptRes.value.data.content
            : Array.isArray(apptRes.value.data)
              ? apptRes.value.data
              : [];
          setAppointments(rows);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [username, userId]);

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1180px', margin: '0 auto' }}>
      <h2 style={{ margin: '0 0 6px', color: '#0f172a', fontSize: '1.45rem' }}>
        Welcome, {profile?.patientName || username}
      </h2>
      <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '0.9rem' }}>
        Your personal MedCenter health overview, appointments, prescriptions, and billing
      </p>

      {loading ? (
        <p style={{ color: '#64748b' }}>Loading your health records...</p>
      ) : (
        <>
          {/* Patient Identity Card */}
          {profile && (
            <div
              style={{
                background: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 100%)',
                border: '1px solid #c7d2fe',
                borderRadius: '14px',
                padding: '18px 22px',
                marginBottom: '20px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '14px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', color: '#4f46e5', fontWeight: 700 }}>UHID</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  {profile.uhid || `PAT-${profile.patientId}`}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>PATIENT NAME</div>
                <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <User size={15} /> {profile.patientName}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>AGE / GENDER</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>
                  {profile.age ?? '-'} yrs • {profile.gender || '-'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>CONTACT</div>
                <div style={{ fontWeight: 600, color: '#334155' }}>{profile.contact || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>ASSIGNED DOCTOR</div>
                <div style={{ fontWeight: 600, color: '#334155', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Stethoscope size={14} /> {profile.assignedDoctorUsername || 'Unassigned'}
                </div>
              </div>
            </div>
          )}

          {/* Quick Action Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              marginBottom: '22px',
            }}
          >
            {[
              { title: 'Book Consultation', desc: 'Schedule a new OPD visit', icon: <CalendarPlus size={20} color="#2563eb" />, to: '/patient/book-appointment' },
              { title: 'My Prescriptions', desc: 'View prescribed medicines', icon: <Pill size={20} color="#7c3aed" />, to: '/patient/my-prescriptions' },
              { title: 'My Hospital Bills', desc: 'View invoices & payment history', icon: <Receipt size={20} color="#059669" />, to: '/patient/my-bills' },
            ].map((card) => (
              <div
                key={card.to}
                onClick={() => navigate(card.to)}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '16px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {card.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{card.title}</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{card.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* My Appointments Table */}
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={17} color="#2563eb" />
              My Consultations &amp; Appointments ({appointments.length})
            </div>
            {appointments.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                No appointments booked yet. Click &ldquo;Book Consultation&rdquo; above to schedule your visit.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '11px 16px' }}>Code</th>
                      <th style={{ padding: '11px 16px' }}>Date</th>
                      <th style={{ padding: '11px 16px' }}>Shift / Slot</th>
                      <th style={{ padding: '11px 16px' }}>Doctor</th>
                      <th style={{ padding: '11px 16px' }}>Reason</th>
                      <th style={{ padding: '11px 16px' }}>Status</th>
                      <th style={{ padding: '11px 16px' }}>Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((a) => (
                      <tr key={a.appointmentId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 16px', fontWeight: 700 }}>{a.appointmentCode || `#${a.appointmentId}`}</td>
                        <td style={{ padding: '12px 16px' }}>{a.appointmentDate}</td>
                        <td style={{ padding: '12px 16px' }}>{a.timeSlot || 'MORNING'}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600 }}>{a.doctorName || '-'}</td>
                        <td style={{ padding: '12px 16px' }}>{a.disease || 'Consultation'}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600 }}>{a.status || 'BOOKED'}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{ padding: '3px 9px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, background: a.isPaid ? '#dcfce7' : '#fef3c7', color: a.isPaid ? '#166534' : '#92400e' }}>
                            {a.isPaid ? 'Paid' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default PatientPortalDashboard;

