import React from 'react';
import styles from '../../pages/AppointmentPage.module.css';

const AppointmentTable = ({ appointments, user, getAppointmentCharge, onPay, prescribedAppointmentCodes }) => {
  if (!appointments || appointments.length === 0) {
    return <p className={styles['message']}>No appointments found.</p>;
  }

  return (
    <div className={styles['results-section']}>
      <table className={styles['appointments-table']}>
        <thead>
          <tr>
            <th>Appointment ID</th>
            <th>Patient ID</th>
            <th>Patient Name</th>
            <th>Disease</th>
            <th>Doctor ID</th>
            <th>Doctor Name</th>
            <th>Date</th>
            <th>Time Slot</th>
            <th>Emergency</th>
            <th>Preferred Doctor</th>
            <th>Charge (₹)</th>
            <th>Payment Status</th>
            <th>Prescription Status</th>
            {(user?.role === 'patient' || user?.role === 'admin') && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => {
            const isPrescribed = 
              appointment.hasPrescription || 
              appointment.prescriptionGiven || 
              appointment.status === 'COMPLETED' || 
              appointment.status === 'PRESCRIBED' || 
              !!appointment.prescriptionId ||
              (prescribedAppointmentCodes && (
                (appointment.appointmentCode && prescribedAppointmentCodes.has(appointment.appointmentCode)) ||
                (appointment.appointmentId && (
                  prescribedAppointmentCodes.has(String(appointment.appointmentId)) || 
                  prescribedAppointmentCodes.has(appointment.appointmentId)
                ))
              ));

            const isPaid = Boolean(
              appointment.isPaid === true ||
              appointment.paid === true ||
              (appointment.status && String(appointment.status).trim().toUpperCase() === 'PAID') ||
              (appointment.paymentStatus && String(appointment.paymentStatus).trim().toUpperCase() === 'PAID')
            );

            return (
              <tr key={appointment.appointmentId || appointment.appointmentCode}>
                <td>{appointment.appointmentCode || `#${appointment.appointmentId}`}</td>
                <td>{appointment.patientId}</td>
                <td>{appointment.patientName}</td>
                <td>{appointment.disease}</td>
                <td>{appointment.doctorId}</td>
                <td>{appointment.doctorName}</td>
                <td>{appointment.appointmentDate}</td>
                <td>{appointment.timeSlot}</td>
                <td>
                  <span className={appointment.isEmergency || appointment.emergency ? styles['status-unpaid'] : styles['status-paid']}>
                    {appointment.isEmergency || appointment.emergency ? "Yes" : "No"}
                  </span>
                  {appointment.seniorAssistanceRequested && (
                    <div style={{ marginTop: '4px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 7px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: appointment.supervisingDoctorName ? '#dcfce7' : '#fef3c7',
                          color: appointment.supervisingDoctorName ? '#166534' : '#92400e',
                          border: `1px solid ${appointment.supervisingDoctorName ? '#86efac' : '#fcd34d'}`,
                        }}
                      >
                        {appointment.supervisingDoctorName
                          ? `Senior Assist: ${appointment.supervisingDoctorName}`
                          : 'Senior Assist Requested'}
                      </span>
                    </div>
                  )}
                </td>
                <td>{appointment.isPreferredDoctor ? "Yes" : "No"}</td>
                <td>{getAppointmentCharge(appointment)}</td>
                <td>
                  {isPaid ? (
                    <span className={styles['status-paid']}>Paid</span>
                  ) : (
                    <span className={styles['status-unpaid']}>Unpaid</span>
                  )}
                </td>
                <td>
                  {isPrescribed ? (
                    <span className={styles['status-paid']}>Given</span>
                  ) : (
                    <span className={styles['status-unpaid']}>Pending</span>
                  )}
                </td>
                {(user?.role === 'patient' || user?.role === 'admin') && (
                  <td>
                    {!isPaid && (
                      <button
                        onClick={() => onPay(appointment.appointmentId, getAppointmentCharge(appointment))}
                        className={styles['pay-button-table']}
                      >
                        Pay Now
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default AppointmentTable;
