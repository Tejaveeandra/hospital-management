import React, { useState, useEffect } from "react";
import {
  IndianRupee,
  List,
  PlusCircle,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import api from "../api/api";
import { hasAnyPermission } from "../utils/permissionUtils";
import styles from "./HospitalChargesPage.module.css";

const HospitalChargesPage = ({ allowedOperations = [], initialOperation, isEmbedded = false }) => {
  const canAddCharge = hasAnyPermission("CHARGES_CREATE", "CHARGES_WRITE", "BILLING_CREATE", "BILLING_WRITE", "BILLING_MANAGE", "PAYMENT_MANAGE");
  const canUpdateCharge = hasAnyPermission("CHARGES_UPDATE", "CHARGES_WRITE", "BILLING_UPDATE", "BILLING_MANAGE", "PAYMENT_MANAGE");
  const canDeleteCharge = hasAnyPermission("BILLING_DELETE", "BILLING_MANAGE", "PAYMENT_MANAGE");
  const normalizeOp = (op) => {
    if (!op || op === "list") return "List Charges";
    if (op === "create" || op === "add") return "Add Charge";
    if (op === "update" || op === "edit") return "Update Charge";
    if (op === "delete") return "Delete Charge";
    return op;
  };
  const [operationMode, setOperationMode] = useState(normalizeOp(initialOperation));
  const [charges, setCharges] = useState([]);
  const [chargeName, setChargeName] = useState("");
  const [amount, setAmount] = useState("");
  const [deleteId, setDeleteId] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialOperation) {
      setOperationMode(normalizeOp(initialOperation));
    } else if (allowedOperations?.length > 0) {
      setOperationMode(normalizeOp(allowedOperations[0]));
    } else {
      setOperationMode("List Charges");
    }
  }, [initialOperation, allowedOperations]);

  useEffect(() => {
    setFeedback(null);
  }, [operationMode]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/hospital-charges/list");
      setCharges(Array.isArray(res.data) ? res.data : []);
    } catch {
      setFeedback({ type: "error", text: "Error loading hospital charges." });
      setCharges([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = chargeName?.trim();
    const amt = Number(amount);
    if (!name) {
      setFeedback({ type: "error", text: "Enter a charge name (e.g. GENERAL_CONSULTATION)." });
      return;
    }
    if (isNaN(amt) || amt < 0) {
      setFeedback({ type: "error", text: "Enter a valid non-negative amount." });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      await api.post(`/api/hospital-charges/add?name=${encodeURIComponent(name)}&amount=${amt}`);
      setFeedback({ type: "success", text: `Charge "${name}" created successfully.` });
      setChargeName("");
      setAmount("");
      fetchList();
    } catch (err) {
      setFeedback({ type: "error", text: err?.response?.data?.message || "Error creating charge." });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    const name = chargeName?.trim();
    const amt = Number(amount);
    if (!name) {
      setFeedback({ type: "error", text: "Enter or select a charge name." });
      return;
    }
    if (isNaN(amt) || amt < 0) {
      setFeedback({ type: "error", text: "Enter a valid non-negative amount." });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      await api.post(`/api/hospital-charges/update?name=${encodeURIComponent(name)}&amount=${amt}`);
      setFeedback({ type: "success", text: `Charge "${name}" updated to ₹${amt.toFixed(2)}.` });
      setChargeName("");
      setAmount("");
      fetchList();
    } catch (err) {
      setFeedback({ type: "error", text: err?.response?.data?.message || "Error updating charge." });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteById = async (targetId) => {
    const idStr = String(targetId || deleteId).trim();
    if (!idStr) {
      setFeedback({ type: "error", text: "Enter Charge ID to delete." });
      return;
    }
    if (!window.confirm(`Delete hospital charge #${idStr}?`)) return;
    setLoading(true);
    setFeedback(null);
    try {
      await api.delete(`/api/hospital-charges/delete/${idStr}`);
      setFeedback({ type: "success", text: `Hospital charge #${idStr} deleted.` });
      setDeleteId("");
      fetchList();
    } catch (err) {
      setFeedback({ type: "error", text: err?.response?.data?.message || "Error deleting charge." });
    } finally {
      setLoading(false);
    }
  };

  const showList = operationMode === "List Charges" || operationMode === "View Hospital Charges";
  const showAdd = canAddCharge && (operationMode === "Add Charge" || operationMode === "Create Charge");
  const showUpdate = canUpdateCharge && (operationMode === "Update Charge" || operationMode === "Edit Charge");
  const showDelete = canDeleteCharge && (operationMode === "Delete Charge" || operationMode === "Remove Charge");

  useEffect(() => {
    fetchList();
  }, [operationMode]);

  const tabs = [
    { key: "List Charges", icon: <List size={15} /> },
    ...(canAddCharge ? [{ key: "Add Charge", icon: <PlusCircle size={15} /> }] : []),
    ...(canUpdateCharge ? [{ key: "Update Charge", icon: <Pencil size={15} /> }] : []),
    ...(canDeleteCharge ? [{ key: "Delete Charge", icon: <Trash2 size={15} /> }] : []),
  ];

  return (
    <div className={`${styles.container} ${isEmbedded ? styles.embedded : ""}`}>
      <div className={styles.headerRow}>
        <div className={styles.titleBlock}>
          <h2>
            <IndianRupee size={24} color="#2563eb" />
            Hospital Tariffs &amp; Fee Schedules
          </h2>
          <p>Configure consultation rates, bed per-day tariffs, and standard hospital billing codes.</p>
        </div>

        <div className={styles.tabBar}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setOperationMode(tab.key)}
              className={`${styles.tabBtn} ${operationMode === tab.key ? styles.tabBtnActive : ""}`}
            >
              {tab.icon}
              {tab.key}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className={`${styles.alert} ${feedback.type === "success" ? styles.alertSuccess : styles.alertError}`}>
          {feedback.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {showList && (
        <div className={styles.section}>
          <div className={styles.cardHeader}>
            <div>
              <h3>All Fee Schedules</h3>
              <p>{charges.length} active tariff item{charges.length === 1 ? "" : "s"}</p>
            </div>
            <button type="button" onClick={fetchList} disabled={loading} className={styles.secondaryBtn}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
          {charges.length > 0 ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Charge Code / Name</th>
                    <th>Tariff Amount</th>
                    {(canUpdateCharge || canDeleteCharge) && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {charges.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 700, color: "#64748b" }}>#{c.id}</td>
                      <td>
                        <span className={styles.codePill}>{c.chargeName ?? c.name}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: "#059669" }}>
                        ₹{Number(c.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      {(canUpdateCharge || canDeleteCharge) && (
                        <td>
                          <div style={{ display: "flex", gap: 8 }}>
                            {canUpdateCharge && (
                              <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={() => {
                                  setChargeName(c.chargeName ?? c.name ?? "");
                                  setAmount(String(c.amount ?? ""));
                                  setOperationMode("Update Charge");
                                }}
                              >
                                <Pencil size={13} /> Edit
                              </button>
                            )}
                            {canDeleteCharge && (
                              <button
                                type="button"
                                className={styles.secondaryBtn}
                                style={{ color: "#dc2626", borderColor: "#fecaca" }}
                                onClick={() => handleDeleteById(c.id)}
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: "#64748b", margin: 0 }}>No hospital charges configured yet.</p>
          )}
        </div>
      )}

      {showAdd && (
        <div className={`${styles.section} ${styles.formCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h3>Add New Charge Schedule</h3>
              <p>Create a standardized billing code used by OPD, IPD, and Pharmacy invoices.</p>
            </div>
          </div>
          <form onSubmit={handleAdd}>
            <div className={styles.formGrid}>
              <div className={styles.fieldGroup}>
                <label>Charge Name / Code *</label>
                <input
                  type="text"
                  value={chargeName}
                  onChange={(e) => setChargeName(e.target.value)}
                  placeholder="e.g. ICU_PER_DAY"
                  disabled={loading}
                  required
                  className={styles.input}
                />
              </div>
              <div className={styles.fieldGroup}>
                <label>Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 1500.00"
                  disabled={loading}
                  required
                  className={styles.input}
                />
              </div>
            </div>
            <div className={styles.formFooter}>
              <button type="submit" disabled={loading} className={styles.primaryBtn}>
                <PlusCircle size={16} />
                {loading ? "Saving..." : "Add Charge"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showUpdate && (
        <div className={`${styles.section} ${styles.formCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h3>Update Existing Charge Schedule</h3>
              <p>Select an existing tariff code or type a code to update its rate.</p>
            </div>
          </div>
          <form onSubmit={handleUpdate}>
            <div className={styles.formGrid}>
              <div className={styles.fieldGroup}>
                <label>Charge Name / Code *</label>
                <input
                  type="text"
                  list="existing-charge-codes"
                  value={chargeName}
                  onChange={(e) => setChargeName(e.target.value)}
                  placeholder="GENERAL_CONSULTATION"
                  disabled={loading}
                  required
                  className={styles.input}
                />
                <datalist id="existing-charge-codes">
                  {charges.map((c) => (
                    <option key={c.id} value={c.chargeName ?? c.name} />
                  ))}
                </datalist>
              </div>
              <div className={styles.fieldGroup}>
                <label>New Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="500.00"
                  disabled={loading}
                  required
                  className={styles.input}
                />
              </div>
            </div>
            <div className={styles.formFooter}>
              <button type="submit" disabled={loading} className={styles.primaryBtn}>
                <Pencil size={16} />
                {loading ? "Updating..." : "Update Charge"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showDelete && (
        <div className={`${styles.section} ${styles.formCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h3>Delete Fee Schedule</h3>
              <p>Permanently remove a tariff schedule by its Charge ID.</p>
            </div>
          </div>
          <div className={styles.formGrid}>
            <div className={styles.fieldGroup}>
              <label>Charge ID *</label>
              <input
                type="text"
                value={deleteId}
                onChange={(e) => setDeleteId(e.target.value)}
                placeholder="Enter Charge ID (e.g. 1)"
                disabled={loading}
                className={styles.input}
              />
            </div>
          </div>
          <div className={styles.formFooter}>
            <button
              type="button"
              onClick={() => handleDeleteById(deleteId)}
              disabled={loading}
              className={styles.dangerBtn}
            >
              <Trash2 size={16} />
              {loading ? "Deleting..." : "Delete Charge"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalChargesPage;
