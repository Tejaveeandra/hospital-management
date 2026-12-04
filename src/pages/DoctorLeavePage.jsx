
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  FilePlus2,
  ClipboardList,
  Trash2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import api from "../api/api";
import { showToast } from "../components/ToastPopup";
import styles from "./DoctorLeavePage.module.css";

const getLocalToday = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const LeaveManagement = ({ allowedOperations, doctorId: propDoctorId, mode, isEmbedded = false }) => {
  const rawRole = (localStorage.getItem("role") || "").toUpperCase().replace(/-/g, "_");
  const username = localStorage.getItem("username") || "";
  const userIdStr = localStorage.getItem("userId") || "";
  const isDoctorMode = mode === "doctor" || (mode !== "admin" && rawRole === "DOCTOR");

  const defaultOps = isDoctorMode
    ? ["Create Leave", "My Leaves"]
    : ["View Pending Leaves", "View All Leaves", "Create Leave"];

  const ops =
    Array.isArray(allowedOperations) && allowedOperations.length > 0
      ? allowedOperations
      : defaultOps;

  const [operationMode, setOperationMode] = useState(ops[0]);
  const [doctors, setDoctors] = useState([]);
  const [resolvedDoctorId, setResolvedDoctorId] = useState(propDoctorId ? String(propDoctorId) : "");
  const [formData, setFormData] = useState({
    doctorId: propDoctorId ? String(propDoctorId) : "",
    startDate: getLocalToday(),
    endDate: getLocalToday(),
    leaveType: "FULL_DAY",
    startTime: "",
    endTime: "",
  });
  const setFeedback = (fb) => {
    if (fb?.text) showToast(fb.text, fb.type === "error" ? "error" : "success");
  };
  const [loading, setLoading] = useState(false);
  const [leaves, setLeaves] = useState([]);
  const [recentLeaves, setRecentLeaves] = useState([]);

  const fetchRecentLeaves = useCallback(
    async (docId) => {
      try {
        if (isDoctorMode && docId) {
          const res = await api.get(`/api/doctor-leaves/doctorLeave/${docId}`);
          setRecentLeaves(Array.isArray(res.data) ? res.data : []);
        } else if (!isDoctorMode) {
          const res = await api.get("/api/doctor-leaves");
          setRecentLeaves(Array.isArray(res.data) ? res.data : []);
        }
      } catch {
        setRecentLeaves([]);
      }
    },
    [isDoctorMode]
  );

  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const res = await api.get("/doctors/getAllDoctors");
        const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
        setDoctors(list);
        if (!propDoctorId && isDoctorMode) {
          const mine =
            list.find((d) => d.username && d.username.toLowerCase() === username.toLowerCase()) ||
            list.find((d) => userIdStr && String(d.userId) === String(userIdStr));
          if (mine?.doctorId) {
            const idStr = String(mine.doctorId);
            setResolvedDoctorId(idStr);
            setFormData((prev) => ({ ...prev, doctorId: idStr }));
            fetchRecentLeaves(idStr);
          }
        } else if (propDoctorId) {
          fetchRecentLeaves(String(propDoctorId));
        } else if (!isDoctorMode) {
          fetchRecentLeaves("");
        }
      } catch {
        setDoctors([]);
      }
    };
    loadDoctors();
  }, [propDoctorId, isDoctorMode, username, userIdStr, fetchRecentLeaves]);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      if (operationMode === "View Pending Leaves") {
        const res = await api.get("/api/doctor-leaves/doctor-leave/pending");
        setLeaves(Array.isArray(res.data) ? res.data : []);
      } else if (operationMode === "View All Leaves") {
        const res = await api.get("/api/doctor-leaves");
        setLeaves(Array.isArray(res.data) ? res.data : []);
      } else if (operationMode === "My Leaves" || operationMode === "View Leave by Doctor ID") {
        const targetId = resolvedDoctorId || formData.doctorId;
        if (targetId) {
          const res = await api.get(`/api/doctor-leaves/doctorLeave/${targetId}`);
          setLeaves(Array.isArray(res.data) ? res.data : []);
        } else {
          setLeaves([]);
        }
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.response?.data?.message || "Could not load leave records.",
      });
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  }, [operationMode, resolvedDoctorId, formData.doctorId]);

  useEffect(() => {
    setFeedback(null);
    if (operationMode !== "Create Leave") {
      fetchLeaves();
    }
  }, [operationMode, fetchLeaves]);

  const durationSummary = useMemo(() => {
    if (!formData.startDate || !formData.endDate) return null;
    const start = new Date(`${formData.startDate}T00:00:00`);
    const end = new Date(`${formData.endDate}T00:00:00`);
    const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays <= 0) return "Invalid date range";
    if (formData.leaveType === "HALF_DAY") {
      return diffDays === 1 ? "Half Day (0.5 day)" : `${diffDays} days (Half Day)`;
    }
    return diffDays === 1 ? "1 Day (Full Day)" : `${diffDays} Days (Full Day)`;
  }, [formData.startDate, formData.endDate, formData.leaveType]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "startDate" && prev.endDate < value) {
        next.endDate = value;
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    const targetDocId = resolvedDoctorId || formData.doctorId;
    if (!targetDocId || isNaN(Number(targetDocId))) {
      setFeedback({ type: "error", text: "Please select a valid Doctor." });
      return;
    }
    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      setFeedback({ type: "error", text: "Start Date cannot be after End Date." });
      return;
    }
    if (formData.leaveType === "HALF_DAY" && (!formData.startTime || !formData.endTime)) {
      setFeedback({ type: "error", text: "Please enter both Start Time and End Time for half-day leave." });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        doctorId: Number(targetDocId),
        startDate: formData.startDate,
        endDate: formData.endDate,
        leaveType: formData.leaveType,
        startTime: formData.leaveType === "HALF_DAY" ? formData.startTime : undefined,
        endTime: formData.leaveType === "HALF_DAY" ? formData.endTime : undefined,
      };
      const response = await api.post("/api/doctor-leaves/addLeave", payload);
      setFeedback({
        type: "success",
        text: `Leave request submitted successfully (Request #${response.data?.leaveId || response.data?.id || "OK"}).`,
      });
      setFormData((prev) => ({
        ...prev,
        startDate: getLocalToday(),
        endDate: getLocalToday(),
        leaveType: "FULL_DAY",
        startTime: "",
        endTime: "",
      }));
      fetchRecentLeaves(targetDocId);
    } catch (error) {
      setFeedback({
        type: "error",
        text: `Error submitting leave: ${error?.response?.data?.message || error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    setLoading(true);
    setFeedback(null);
    try {
      await api.put(`/api/doctor-leaves/doctor-leave/${id}/status`, null, {
        params: { status },
      });
      setFeedback({ type: "success", text: `Leave request #${id} marked as ${status}.` });
      fetchLeaves();
    } catch (error) {
      setFeedback({
        type: "error",
        text: `Error updating leave: ${error?.response?.data?.message || error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete leave request #${id}?`)) return;
    setLoading(true);
    try {
      await api.delete(`/api/doctor-leaves/${id}`);
      setFeedback({ type: "success", text: `Leave request #${id} deleted.` });
      fetchLeaves();
    } catch (error) {
      setFeedback({
        type: "error",
        text: `Error deleting leave: ${error?.response?.data?.message || error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const doctorNameById = (id) => {
    const d = doctors.find((doc) => String(doc.doctorId) === String(id));
    return d ? `${d.doctorName} (${d.doctorCode})` : `Doctor #${id}`;
  };

  const statusBadgeClass = (status) => {
    const s = (status || "PENDING").toUpperCase();
    if (s === "APPROVED") return `${styles.badge} ${styles.badgeApproved}`;
    if (s === "REJECTED") return `${styles.badge} ${styles.badgeRejected}`;
    return `${styles.badge} ${styles.badgePending}`;
  };

  return (
    <div className={`${styles.pageWrapper} ${isEmbedded ? styles.embeddedView : ""}`}>
      <div className={styles.headerRow}>
        <div className={styles.titleBlock}>
          <h2>
            <CalendarDays size={24} color="#2563eb" />
            {isDoctorMode ? "My Leave Applications" : "Doctor Leave Approvals"}
          </h2>
          <p>
            {isDoctorMode
              ? "Request time off and track approval status for your scheduled OPD shifts."
              : "Review pending leave applications, approve or reject requests, and record doctor time off."}
          </p>
        </div>

        <div className={styles.tabBar}>
          {ops.map((tab) => {
            const isActive = operationMode === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setOperationMode(tab)}
                className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ""}`}
              >
                {tab === "Create Leave" ? <FilePlus2 size={15} /> : <ClipboardList size={15} />}
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {operationMode === "Create Leave" && (
        <div className={styles.splitGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderTitle}>
                <h3>Apply for Doctor Leave</h3>
                <p>Select leave dates and shift duration. Approved leaves automatically block OPD bookings.</p>
              </div>
              {durationSummary && (
                <span className={styles.durationPill}>
                  <Clock size={14} /> {durationSummary}
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Doctor</label>
                  {isDoctorMode && resolvedDoctorId ? (
                    <input
                      type="text"
                      className={styles.input}
                      value={doctorNameById(resolvedDoctorId)}
                      disabled
                    />
                  ) : (
                    <select
                      name="doctorId"
                      value={formData.doctorId}
                      onChange={handleInputChange}
                      required
                      className={styles.select}
                    >
                      <option value="">-- Select Doctor --</option>
                      {doctors.map((d) => (
                        <option key={d.doctorId} value={d.doctorId}>
                          {d.doctorName} ({d.doctorCode}) {d.specialization ? `— ${d.specialization}` : ""}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Leave Type</label>
                  <select
                    name="leaveType"
                    value={formData.leaveType}
                    onChange={handleInputChange}
                    className={styles.select}
                  >
                    <option value="FULL_DAY">Full Day</option>
                    <option value="HALF_DAY">Half Day</option>
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Start Date</label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleInputChange}
                    required
                    className={styles.input}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>End Date</label>
                  <input
                    type="date"
                    name="endDate"
                    min={formData.startDate}
                    value={formData.endDate}
                    onChange={handleInputChange}
                    required
                    className={styles.input}
                  />
                </div>

                {formData.leaveType === "HALF_DAY" && (
                  <>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>Start Time</label>
                      <input
                        type="time"
                        name="startTime"
                        value={formData.startTime}
                        onChange={handleInputChange}
                        required
                        className={styles.input}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel}>End Time</label>
                      <input
                        type="time"
                        name="endTime"
                        value={formData.endTime}
                        onChange={handleInputChange}
                        required
                        className={styles.input}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className={styles.formFooter}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      startDate: getLocalToday(),
                      endDate: getLocalToday(),
                      leaveType: "FULL_DAY",
                      startTime: "",
                      endTime: "",
                    }))
                  }
                >
                  Reset
                </button>
                <button type="submit" disabled={loading} className={styles.primaryBtn}>
                  <CalendarDays size={16} />
                  {loading ? "Submitting..." : "Submit Leave Request"}
                </button>
              </div>
            </form>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderTitle}>
                <h3>{isDoctorMode ? "My Leave Overview" : "Recent Leave Activity"}</h3>
                <p>Summary of submitted requests and scheduling rules</p>
              </div>
            </div>

            <div className={styles.summaryStatGrid}>
              <div className={styles.summaryStatBox}>
                <div className={styles.summaryStatLabel}>Total</div>
                <div className={styles.summaryStatValue}>{recentLeaves.length}</div>
              </div>
              <div className={styles.summaryStatBox}>
                <div className={styles.summaryStatLabel}>Pending</div>
                <div className={styles.summaryStatValue} style={{ color: "#b45309" }}>
                  {recentLeaves.filter((l) => (l.status || "PENDING") === "PENDING").length}
                </div>
              </div>
              <div className={styles.summaryStatBox}>
                <div className={styles.summaryStatLabel}>Approved</div>
                <div className={styles.summaryStatValue} style={{ color: "#15803d" }}>
                  {recentLeaves.filter((l) => l.status === "APPROVED").length}
                </div>
              </div>
            </div>

            <div className={styles.policyBox}>
              <strong>Scheduling Policy:</strong> Once approved by Department Head / Admin, your OPD time slots for the selected dates are automatically unavailable to receptionists and patients.
            </div>

            {recentLeaves.length > 0 ? (
              <div className={styles.recentList}>
                {recentLeaves.slice(0, 4).map((leave) => {
                  const id = leave.leaveId ?? leave.id;
                  return (
                    <div key={id} className={styles.recentItem}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "#0f172a" }}>
                          {leave.startDate === leave.endDate
                            ? leave.startDate
                            : `${leave.startDate} → ${leave.endDate}`}
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: 2 }}>
                          {leave.leaveType === "HALF_DAY" ? "Half Day" : "Full Day"}
                          {!isDoctorMode ? ` • ${doctorNameById(leave.doctorId)}` : ""}
                        </div>
                      </div>
                      <span className={statusBadgeClass(leave.status)}>{leave.status || "PENDING"}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: "0.85rem", color: "#64748b", textAlign: "center", padding: "12px 0" }}>
                No leave requests submitted yet.
              </div>
            )}
          </div>
        </div>
      )}

      {operationMode !== "Create Leave" && (
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h3>{operationMode}</h3>
              <p>{leaves.length} leave record{leaves.length === 1 ? "" : "s"} found</p>
            </div>
            <button type="button" className={styles.secondaryBtn} onClick={fetchLeaves} disabled={loading}>
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className={styles.emptyState}>
              <p>Loading leave requests...</p>
            </div>
          ) : leaves.length > 0 ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Leave ID</th>
                    <th>Doctor</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Type</th>
                    <th>Status</th>
                    {!isDoctorMode && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => {
                    const id = leave.leaveId ?? leave.id;
                    return (
                      <tr key={id}>
                        <td style={{ fontWeight: 700, color: "#475569" }}>#{id}</td>
                        <td style={{ fontWeight: 600 }}>{doctorNameById(leave.doctorId)}</td>
                        <td>{leave.startDate}</td>
                        <td>{leave.endDate}</td>
                        <td>
                          <span className={`${styles.badge} ${styles.badgeType}`}>
                            {leave.leaveType === "HALF_DAY" ? "Half Day" : "Full Day"}
                          </span>
                        </td>
                        <td>
                          <span className={statusBadgeClass(leave.status)}>
                            {leave.status || "PENDING"}
                          </span>
                        </td>
                        {!isDoctorMode && (
                          <td>
                            {(() => {
                              const myDoc = doctors.find(
                                (d) =>
                                  (d.username && d.username.toLowerCase() === username.toLowerCase()) ||
                                  (userIdStr && String(d.userId) === String(userIdStr))
                              );
                              const isSelfLeave =
                                rawRole === "DOCTOR" &&
                                myDoc &&
                                Number(myDoc.doctorId) === Number(leave.doctorId);

                              if (isSelfLeave) {
                                return (
                                  <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>
                                    Admin / HR Approval Required
                                  </span>
                                );
                              }

                              const isPending = (leave.status || "PENDING").toUpperCase() === "PENDING";

                              return (
                                <div className={styles.actionGroup}>
                                  {isPending && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleStatusUpdate(id, "APPROVED")}
                                        className={`${styles.actionBtn} ${styles.btnApprove}`}
                                      >
                                        <CheckCircle2 size={14} /> Approve
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleStatusUpdate(id, "REJECTED")}
                                        className={`${styles.actionBtn} ${styles.btnReject}`}
                                      >
                                        <XCircle size={14} /> Reject
                                      </button>
                                    </>
                                  )}
                                  {!isPending && rawRole === "DOCTOR" && (
                                    <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>
                                      Finalized
                                    </span>
                                  )}
                                  {rawRole !== "DOCTOR" && (
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(id)}
                                      className={`${styles.actionBtn} ${styles.btnDelete}`}
                                    >
                                      <Trash2 size={14} /> Delete
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.emptyState}>
              <CalendarDays size={36} color="#94a3b8" />
              <h4>No leave requests yet</h4>
              <p>Switch to "Create Leave" to submit a new leave request.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LeaveManagement;
