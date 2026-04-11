import { useEffect, useState, useMemo } from "react";
import { db } from "../firebase/firebase";
import {
  collection,
  query,
  orderBy,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import {
  ChevronDown,
  ChevronUp,
  Calendar,
  Search,
  Edit2,
  Trash2,
  Check,
  X as CloseIcon,
} from "lucide-react";
import { computeAllocation } from "../utils/calculator";
import ConfirmModal from "../components/ui/ConfirmModal";
import "./WeeklyOfferings.css";

const WeeklyOfferings = () => {
  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState(null);

  // Edit State
  const [editingRow, setEditingRow] = useState(null);
  const [editAmount, setEditAmount] = useState("");
  const [editManualBreakdown, setEditManualBreakdown] = useState({
    bills: "",
    churchFunds: "",
    workers: "",
    expenses: "",
  });
  const [editNote, setEditNote] = useState("");

  // Filter & Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("dateDesc");
  const [currentPage, setCurrentPage] = useState(1);
  const [recordFilter, setRecordFilter] = useState("all");
  const itemsPerPage = 5;

  // Confirm Modal State
  const [confirmState, setConfirmState] = useState({ open: false, id: null });

  const fetchOfferings = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, "allocations"),
        orderBy("timestamp", "desc"),
      );
      const querySnapshot = await getDocs(q);

      const data = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setOfferings(data);
    } catch (err) {
      console.error("Error fetching offerings: ", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOfferings();
  }, []);

  // Compute Processed List
  const processedOfferings = useMemo(() => {
    let result = [...offerings];

    const getEntryType = (offering) => offering.entryType || "weekly";
    const getAmount = (offering) => {
      if (getEntryType(offering) === "manual") {
        return offering.originalAmount || 0;
      }
      return offering.originalAmount || 0;
    };

    if (recordFilter !== "all") {
      result = result.filter((off) => getEntryType(off) === recordFilter);
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (off) =>
          (off.savedBy || "").toLowerCase().includes(term) ||
          (off.note || "").toLowerCase().includes(term) ||
          (getEntryType(off) === "manual" ? "manual" : "weekly").includes(term),
      );
    }

    // Sort
    result.sort((a, b) => {
      const getTime = (value) => (value?.toMillis ? value.toMillis() : 0);
      const getRecordAmount = (offering) => getAmount(offering);

      if (sortBy === "dateDesc")
        return getTime(b.timestamp) - getTime(a.timestamp);
      if (sortBy === "dateAsc")
        return getTime(a.timestamp) - getTime(b.timestamp);
      if (sortBy === "amountDesc")
        return getRecordAmount(b) - getRecordAmount(a);
      if (sortBy === "amountAsc")
        return getRecordAmount(a) - getRecordAmount(b);
      return 0;
    });

    return result;
  }, [offerings, searchTerm, sortBy, recordFilter]);

  // Pagination Logic
  const totalPages = Math.ceil(processedOfferings.length / itemsPerPage);
  const currentData = processedOfferings.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  useEffect(() => {
    setCurrentPage(1); // reset to page 1 on filter/sort change
  }, [searchTerm, sortBy, recordFilter]);

  // Actions
  const handleDelete = (id) => {
    setConfirmState({ open: true, id });
  };

  const handleDeleteConfirmed = async () => {
    const id = confirmState.id;
    setConfirmState({ open: false, id: null });
    try {
      await deleteDoc(doc(db, "allocations", id));
      setOfferings(offerings.filter((o) => o.id !== id));
      if (expandedRow === id) setExpandedRow(null);
    } catch (err) {
      console.error("Error deleting:", err);
    }
  };

  const handleEditInit = (offering) => {
    setEditingRow(offering.id);
    setEditAmount(offering.originalAmount);
    setEditNote(offering.note || "");
    setEditManualBreakdown({
      bills: offering.manualBreakdown?.bills ?? "",
      churchFunds: offering.manualBreakdown?.churchFunds ?? "",
      workers: offering.manualBreakdown?.workers ?? "",
      expenses: offering.manualBreakdown?.expenses ?? "",
    });
    setExpandedRow(offering.id); // auto-expand to see changes
  };

  const handleEditSave = async (id) => {
    const targetOffering = offerings.find((o) => o.id === id);
    if (!targetOffering) return;

    const isManual = getEntryType(targetOffering) === "manual";

    if (isManual) {
      const updatedBreakdown = {
        bills: parseFloat(editManualBreakdown.bills) || 0,
        churchFunds: parseFloat(editManualBreakdown.churchFunds) || 0,
        workers: parseFloat(editManualBreakdown.workers) || 0,
        expenses: parseFloat(editManualBreakdown.expenses) || 0,
      };
      const amountVal = Object.values(updatedBreakdown).reduce(
        (sum, amount) => sum + amount,
        0,
      );

      if (!amountVal || amountVal <= 0)
        return alert("Enter at least one valid manual amount.");

      try {
        await updateDoc(doc(db, "allocations", id), {
          originalAmount: amountVal,
          manualBreakdown: updatedBreakdown,
          note: editNote.trim(),
          entryType: "manual",
        });

        setOfferings(
          offerings.map((o) => {
            if (o.id === id) {
              return {
                ...o,
                originalAmount: amountVal,
                manualBreakdown: updatedBreakdown,
                note: editNote.trim(),
                entryType: "manual",
              };
            }
            return o;
          }),
        );

        setEditingRow(null);
      } catch (err) {
        console.error("Error saving manual edit:", err);
        alert("Could not save changes. Please try again.");
      }
      return;
    }

    const amountVal = parseFloat(editAmount);
    if (!amountVal || amountVal <= 0)
      return alert("Enter a valid positive number.");

    try {
      const newBreakdown = computeAllocation(amountVal);

      await updateDoc(doc(db, "allocations", id), {
        originalAmount: amountVal,
        breakdown: {
          tithe: newBreakdown.tithe,
          bills: newBreakdown.bills,
          churchFunds: newBreakdown.churchFunds,
          pastor: newBreakdown.pastor,
          workers: newBreakdown.workers,
          expenses: newBreakdown.expenses,
        },
      });

      setOfferings(
        offerings.map((o) => {
          if (o.id === id) {
            return {
              ...o,
              originalAmount: amountVal,
              breakdown: newBreakdown,
            };
          }
          return o;
        }),
      );

      setEditingRow(null);
    } catch (err) {
      console.error("Error saving edit:", err);
      alert("Could not save changes. Please try again.");
    }
  };

  // Formatters
  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
    }).format(val || 0);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "Unknown Date";
    return new Date(timestamp.toMillis()).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getEntryType = (offering) => offering.entryType || "weekly";

  const getRecordAmount = (offering) => {
    if (getEntryType(offering) === "manual") {
      return offering.originalAmount || 0;
    }
    return offering.originalAmount || 0;
  };

  const getManualBreakdown = (offering) => offering.manualBreakdown || {};

  const formatManualField = (value) => {
    return Number.isFinite(parseFloat(value)) ? parseFloat(value) : "";
  };

  const getBreakdownItems = (offering) => {
    if (getEntryType(offering) === "manual") {
      const manualBreakdown = getManualBreakdown(offering);
      return [
        {
          label: "Bills",
          amount: manualBreakdown.bills || 0,
          color: "var(--color-bills)",
        },
        {
          label: "Church Funds",
          amount: manualBreakdown.churchFunds || 0,
          color: "var(--color-church)",
        },
        {
          label: "Workers",
          amount: manualBreakdown.workers || 0,
          color: "var(--color-workers)",
        },
        {
          label: "Expenses",
          amount: manualBreakdown.expenses || 0,
          color: "var(--color-expenses)",
        },
      ].filter((item) => item.amount > 0);
    }

    const breakdown = offering.breakdown || {};
    return [
      {
        label: "Tithe",
        amount: breakdown.tithe || 0,
        color: "var(--color-tithe)",
      },
      {
        label: "Bills / Ops",
        amount: breakdown.bills || 0,
        color: "var(--color-bills)",
      },
      {
        label: "Church Funds",
        amount: breakdown.churchFunds || 0,
        color: "var(--color-church)",
      },
      {
        label: "Pastor",
        amount: breakdown.pastor || 0,
        color: "var(--color-pastor)",
      },
      {
        label: "Workers",
        amount: breakdown.workers || 0,
        color: "var(--color-workers)",
      },
      {
        label: "Expenses",
        amount: breakdown.expenses || 0,
        color: "var(--color-expenses)",
      },
    ];
  };

  const toggleRow = (id) => {
    if (editingRow === id) return; // Disallow collapse if currently editing
    setExpandedRow(expandedRow === id ? null : id);
  };

  if (loading) {
    return <div className="loading-state">Loading offering records...</div>;
  }

  return (
    <>
      <ConfirmModal
        isOpen={confirmState.open}
        title="Delete Offering Record"
        message="Are you sure you want to permanently delete this offering? The dashboard totals will update accordingly."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        variant="danger"
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setConfirmState({ open: false, id: null })}
      />

      <div className="history-container animate-up">
        <div className="history-header">
          <h2>Weekly Offerings History</h2>
          <p>
            Review, edit, and track past allocations securely. Manual fund
            additions are grouped separately.
          </p>
        </div>

        <div className="history-toolbar">
          <div className="search-box">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search by user email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-box">
            <button
              className={
                recordFilter === "all" ? "filter-btn active" : "filter-btn"
              }
              onClick={() => setRecordFilter("all")}
            >
              All
            </button>
            <button
              className={
                recordFilter === "weekly" ? "filter-btn active" : "filter-btn"
              }
              onClick={() => setRecordFilter("weekly")}
            >
              Weekly
            </button>
            <button
              className={
                recordFilter === "manual" ? "filter-btn active" : "filter-btn"
              }
              onClick={() => setRecordFilter("manual")}
            >
              Manual
            </button>
          </div>
          <div className="sort-box">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="dateDesc">Newest First</option>
              <option value="dateAsc">Oldest First</option>
              <option value="amountDesc">Highest Amount</option>
              <option value="amountAsc">Lowest Amount</option>
            </select>
          </div>
        </div>

        <div className="history-list">
          {currentData.length === 0 ? (
            <div className="empty-state">No records match your filters.</div>
          ) : (
            currentData.map((offering, idx) => {
              const isExpanded = expandedRow === offering.id;
              const isEditing = editingRow === offering.id;
              const isManual = getEntryType(offering) === "manual";
              const currentBreakdown = isManual
                ? getManualBreakdown(offering)
                : isEditing && editAmount
                  ? computeAllocation(parseFloat(editAmount) || 0)
                  : offering.breakdown;

              return (
                <div
                  key={offering.id}
                  className={`history-item glass-panel delay-1 animate-up ${isManual ? "manual-entry" : "weekly-entry"}`}
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <div
                    className="history-item-summary"
                    onClick={() => toggleRow(offering.id)}
                  >
                    <div className="history-info">
                      <Calendar size={20} className="calendar-icon" />
                      <div>
                        <div
                          className={`history-badge ${isManual ? "manual" : "weekly"}`}
                        >
                          {isManual ? "Manual Addition" : "Weekly Offering"}
                        </div>
                        <div className="history-date">
                          {formatDate(offering.timestamp)}
                        </div>
                        <div className="history-user">
                          Saved by: {offering.savedBy || "Unknown"}
                        </div>
                        {offering.note && (
                          <div className="history-note">{offering.note}</div>
                        )}
                      </div>
                    </div>

                    <div
                      className="history-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isEditing && !isManual ? (
                        <div className="edit-amount-wrapper">
                          <span className="currency-symbol">₱</span>
                          <input
                            type="number"
                            className="edit-amount-input"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            autoFocus
                          />
                          <button
                            className="action-btn save"
                            onClick={() => handleEditSave(offering.id)}
                            title="Save"
                          >
                            <Check size={18} />
                          </button>
                          <button
                            className="action-btn cancel"
                            onClick={() => setEditingRow(null)}
                            title="Cancel"
                          >
                            <CloseIcon size={18} />
                          </button>
                        </div>
                      ) : isEditing && isManual ? (
                        <div className="edit-manual-wrapper">
                          <div className="edit-manual-grid">
                            <label>
                              <span>Bills</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editManualBreakdown.bills}
                                onChange={(e) =>
                                  setEditManualBreakdown((prev) => ({
                                    ...prev,
                                    bills: e.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label>
                              <span>Church Funds</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editManualBreakdown.churchFunds}
                                onChange={(e) =>
                                  setEditManualBreakdown((prev) => ({
                                    ...prev,
                                    churchFunds: e.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label>
                              <span>Workers</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editManualBreakdown.workers}
                                onChange={(e) =>
                                  setEditManualBreakdown((prev) => ({
                                    ...prev,
                                    workers: e.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label>
                              <span>Expenses</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editManualBreakdown.expenses}
                                onChange={(e) =>
                                  setEditManualBreakdown((prev) => ({
                                    ...prev,
                                    expenses: e.target.value,
                                  }))
                                }
                              />
                            </label>
                          </div>
                          <label className="edit-manual-note">
                            <span>Note</span>
                            <input
                              type="text"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                            />
                          </label>
                          <div className="edit-manual-total">
                            {formatCurrency(
                              (parseFloat(editManualBreakdown.bills) || 0) +
                                (parseFloat(editManualBreakdown.churchFunds) ||
                                  0) +
                                (parseFloat(editManualBreakdown.workers) || 0) +
                                (parseFloat(editManualBreakdown.expenses) || 0),
                            )}
                          </div>
                          <div className="edit-manual-actions">
                            <button
                              className="action-btn save"
                              onClick={() => handleEditSave(offering.id)}
                              title="Save"
                            >
                              <Check size={18} />
                            </button>
                            <button
                              className="action-btn cancel"
                              onClick={() => setEditingRow(null)}
                              title="Cancel"
                            >
                              <CloseIcon size={18} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="history-total">
                            {formatCurrency(getRecordAmount(offering))}
                          </div>
                          <div className="history-tools">
                            {!isManual && (
                              <button
                                className="tool-btn edit"
                                onClick={() => handleEditInit(offering)}
                                title="Edit"
                              >
                                <Edit2 size={16} />
                              </button>
                            )}
                            <button
                              className="tool-btn delete"
                              onClick={() => handleDelete(offering.id)}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                            <button
                              className="tool-btn expand"
                              onClick={() => toggleRow(offering.id)}
                            >
                              {isExpanded ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="history-breakdown slide-down">
                      <div className="breakdown-grid">
                        {getBreakdownItems(offering).map((item) => (
                          <BreakdownCard
                            key={item.label}
                            label={item.label}
                            amount={item.amount}
                            color={item.color}
                          />
                        ))}
                      </div>
                      {isEditing && !isManual && (
                        <div className="breakdown-preview-badge">
                          ✨ Live Preview Mode
                        </div>
                      )}
                      {isManual && (
                        <div className="breakdown-preview-badge manual-preview-badge">
                          Manual additions are kept separate from weekly
                          allocations.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {totalPages > 1 && (
          <div className="pagination">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="page-btn"
            >
              Previous
            </button>
            <span className="page-indicator">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="page-btn"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </>
  );
};

function BreakdownCard({ label, amount, color }) {
  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(val || 0);
  };

  return (
    <div className="breakdown-card" style={{ borderLeftColor: color }}>
      <span className="bd-label">{label}</span>
      <span className="bd-amount">{formatCurrency(amount)}</span>
    </div>
  );
}

export default WeeklyOfferings;
