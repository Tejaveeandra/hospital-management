import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, Calendar, Clock, CalendarPlus } from 'lucide-react';
import api from '../api/api';

interface DoctorItem {
  doctorId: number;
  doctorCode: string;
  doctorName: string;
  departmentName?: string;
  specialization?: string;
  contact?: string;
  status?: string;
  branchId?: number;
}

const ReceptionistDoctorAvailabilityPage: React.FC = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [slotsByCode, setSlotsByCode] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [deptFilter, setDeptFilter] = useState<string>('ALL');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get('/doctors/getAllDoctors');
        const list: DoctorItem[] = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.content)
          ? res.data.content
          : [];
        setDoctors(list);

        const entries = await Promise.all(
          list.map(async (d) => {
            try {
              const sRes = await api.get('/appointments/available-slots', {
                params: { doctorCode: d.doctorCode, date: selectedDate },
              });
              return [d.doctorCode, Array.isArray(sRes.data) ? sRes.data : ['MORNING', 'EVENING']] as const;
            } catch {
              return [d.doctorCode, ['MORNING', 'EVENING']] as const;
            }
          })
        );
        setSlotsByCode(Object.fromEntries(entries));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [selectedDate]);

  const departments = Array.from(new Set(doctors.map((d) => d.departmentName || d.specialization).filter(Boolean))) as string[];
  const filtered = deptFilter === 'ALL'
    ? doctors
    : doctors.filter((d) => (d.departmentName || d.specialization) === deptFilter);

  return (
    <div style={{ padding: '20px 24px', maxWidth: '1220px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Stethoscope size={22} color="#2563eb" />
            Doctor Availability &amp; OPD Shifts
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#64748b' }}>
            Check active physicians and open OPD shifts for walk-in bookings
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem' }}>
            <Calendar size={15} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
          </label>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}
          >
            <option value="ALL">All Departments</option>
            {departments.map((dep) => (
              <option key={dep} value={dep}>{dep}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p style={{ color: '#64748b' }}>Loading physician availability...</p>
      ) : (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px 16px' }}>Doctor Code</th>
                <th style={{ padding: '12px 16px' }}>Physician Name</th>
                <th style={{ padding: '12px 16px' }}>Department</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px' }}>Available Shifts ({selectedDate})</th>
                <th style={{ padding: '12px 16px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const slots = slotsByCode[d.doctorCode] || ['MORNING', 'EVENING'];
                return (
                  <tr key={d.doctorId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#1d4ed8' }}>{d.doctorCode}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{d.doctorName}</td>
                    <td style={{ padding: '12px 16px' }}>{d.departmentName || d.specialization || '-'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ padding: '3px 9px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700, background: '#dcfce7', color: '#166534' }}>
                        {d.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {slots.map((slot) => (
                          <span key={slot} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', borderRadius: '6px', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.75rem', fontWeight: 600 }}>
                            <Clock size={11} /> {slot}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <button
                        type="button"
                        onClick={() => navigate('/receptionist/walk-in-appointments')}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#ffffff', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        <CalendarPlus size={13} /> Book Walk-in
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ReceptionistDoctorAvailabilityPage;

