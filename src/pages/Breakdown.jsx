import { useMemo, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Calculator, ArrowRight, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase/firebase";
import { computeAllocation } from "../utils/calculator";
import "../App.css";
import "./Breakdown.css";

const CATEGORY_FIELDS = [
  { key: "bills", label: "Bills", colorClass: "c-bills" },
  { key: "churchFunds", label: "Church Funds", colorClass: "c-church" },
  { key: "workers", label: "Workers", colorClass: "c-workers" },
  { key: "expenses", label: "Church Expenses", colorClass: "c-expenses" },
];

function Breakdown() {
  const { currentUser } = useAuth();
  const [baseAmountInput, setBaseAmountInput] = useState("2130");
  const [manualInputs, setManualInputs] = useState({
    bills: "",
    churchFunds: "",
    workers: "",
    expenses: "",
  });
  const [note, setNote] = useState("Manual fund addition");
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const baseAmount = parseFloat(baseAmountInput) || 0;
  const allocation = useMemo(() => computeAllocation(baseAmount), [baseAmount]);

  const manualBreakdown = useMemo(() => {
    return CATEGORY_FIELDS.reduce((acc, field) => {
      acc[field.key] = parseFloat(manualInputs[field.key]) || 0;
      return acc;
    }, {});
  }, [manualInputs]);

  const manualTotal = useMemo(() => {
    return Object.values(manualBreakdown).reduce(
      (sum, amount) => sum + amount,
      0,
    );
  }, [manualBreakdown]);

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
    }).format(value || 0);

  const formatPlain = (value) => Number.parseFloat(value || 0).toFixed(2);

  const detailedSteps = useMemo(() => {
    if (!allocation) return [];

    const remainingAfterTithe = allocation.intermediates.remaining;
    const operationsBucket = allocation.intermediates.fortyBranch;
    const ministryBucket = allocation.intermediates.sixtyBranch;
    const remainderAfterPastor = allocation.intermediates.leftover;
    const pastorHousehold = allocation.pastor + allocation.expenses;

    return [
      {
        title: "Start",
        formula: "Opening amount",
        amount: baseAmount,
        detail: "Beginning of the breakdown",
      },
      {
        title: "1. Tithes of tithes",
        formula: "10% × start amount",
        amount: allocation.tithe,
        detail: `${formatPlain(baseAmount)} × 0.10 = ${formatPlain(allocation.tithe)}`,
      },
      {
        title: "Remaining 90%",
        formula: `${formatPlain(baseAmount)} - ${formatPlain(allocation.tithe)}`,
        amount: remainingAfterTithe,
        detail: "This is the base used for the rest of the split",
      },
      {
        title: "2. 40% of the remaining 90%",
        formula: "40% × remaining 90%",
        amount: operationsBucket,
        detail: "This bucket is later split into bills and church funds",
      },
      {
        title: "Bills",
        formula: `${formatPlain(operationsBucket)} × 0.80`,
        amount: allocation.bills,
        detail: "80% of the 40% bucket",
      },
      {
        title: "Church Funds",
        formula: `${formatPlain(operationsBucket)} × 0.20`,
        amount: allocation.churchFunds,
        detail: "20% of the 40% bucket",
      },
      {
        title: "3. Remaining 60% of the 90%",
        formula: "60% × remaining 90%",
        amount: ministryBucket,
        detail: "This is split between pastor and the worker/expense branch",
      },
      {
        title: "Pastor",
        formula: `${formatPlain(ministryBucket)} × 0.30`,
        amount: allocation.pastor,
        detail: "30% of the 60% bucket",
      },
      {
        title: "Workers and Expenses Branch",
        formula: `${formatPlain(ministryBucket)} × 0.70`,
        amount: remainderAfterPastor,
        detail: "This branch is split again into workers and expenses",
      },
      {
        title: "Workers",
        formula: `${formatPlain(remainderAfterPastor)} × 0.60`,
        amount: allocation.workers,
        detail: "60% of the 70% branch",
      },
      {
        title: "Church Expenses",
        formula: `${formatPlain(remainderAfterPastor)} × 0.40`,
        amount: allocation.expenses,
        detail: "40% of the 70% branch",
      },
      {
        title: "Pastor + Church Expenses",
        formula: `${formatPlain(allocation.pastor)} + ${formatPlain(allocation.expenses)}`,
        amount: pastorHousehold,
        detail: "Combined total for manual writing",
      },
    ];
  }, [allocation, baseAmount]);

  const handleManualChange = (field, value) => {
    setManualInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveManual = async () => {
    if (manualTotal <= 0) {
      setStatus({
        type: "error",
        message: "Enter at least one manual amount before saving.",
      });
      return;
    }

    setIsSaving(true);
    setStatus({ type: "", message: "" });

    try {
      await addDoc(collection(db, "allocations"), {
        entryType: "manual",
        originalAmount: manualTotal,
        manualBreakdown,
        note: note.trim() || "Manual fund addition",
        savedBy: currentUser?.email,
        timestamp: serverTimestamp(),
        source: "breakdown-page",
      });

      setStatus({
        type: "success",
        message: "Manual entry saved and added to history.",
      });
      setManualInputs({
        bills: "",
        churchFunds: "",
        workers: "",
        expenses: "",
      });
    } catch (error) {
      console.error("Error saving manual entry:", error);
      setStatus({
        type: "error",
        message: "Could not save the manual entry. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="breakdown-page animate-up">
      <section className="breakdown-hero glass-panel">
        <div>
          <div className="breakdown-kicker">
            <Calculator size={18} />
            Detailed Paper Breakdown
          </div>
          <h2>
            Write the allocation step by step, then store manual additions
            separately.
          </h2>
          <p>
            Use this page for the long-form breakdown you write on paper and for
            any manual additions to bills, church funds, workers, or expenses.
          </p>
        </div>
        <div className="breakdown-hero-card">
          <span>Current example</span>
          <strong>{formatCurrency(baseAmount)}</strong>
          <small>Editable amount used for the full breakdown preview</small>
        </div>
      </section>

      <div className="breakdown-layout">
        <section className="glass-panel breakdown-panel">
          <div className="input-group">
            <label>Breakdown Amount</label>
            <div className="input-wrapper">
              <span className="currency-symbol">₱</span>
              <input
                type="number"
                className="amount-input"
                placeholder="0.00"
                value={baseAmountInput}
                onChange={(e) => setBaseAmountInput(e.target.value)}
              />
            </div>
          </div>

          <div className="breakdown-summary-grid">
            <div className="summary-tile">
              <span>Start</span>
              <strong>{formatCurrency(baseAmount)}</strong>
            </div>
            <div className="summary-tile accent-tile">
              <span>Pastor + Expenses</span>
              <strong>
                {formatCurrency(
                  (allocation?.pastor || 0) + (allocation?.expenses || 0),
                )}
              </strong>
            </div>
            <div className="summary-tile">
              <span>Manual total</span>
              <strong>{formatCurrency(manualTotal)}</strong>
            </div>
          </div>

          <div className="step-list">
            {detailedSteps.map((step) => (
              <article
                key={step.title}
                className={`step-card ${step.title === "Pastor + Church Expenses" ? "final-step" : ""}`}
              >
                <div className="step-card-top">
                  <h3>{step.title}</h3>
                  <span>{formatCurrency(step.amount)}</span>
                </div>
                <p>{step.formula}</p>
                <small>{step.detail}</small>
              </article>
            ))}
          </div>
        </section>

        <section className="glass-panel breakdown-panel manual-panel">
          <div className="manual-panel-header">
            <div>
              <h3>Manual additions</h3>
              <p>
                Add amounts individually so they appear in history as a separate
                record type.
              </p>
            </div>
            <div className="manual-total-chip">
              <span>Total</span>
              <strong>{formatCurrency(manualTotal)}</strong>
            </div>
          </div>

          <div className="manual-input-grid">
            {CATEGORY_FIELDS.map((field) => (
              <label
                key={field.key}
                className={`manual-input-card ${field.colorClass}`}
              >
                <span>{field.label}</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={manualInputs[field.key]}
                  onChange={(e) =>
                    handleManualChange(field.key, e.target.value)
                  }
                />
              </label>
            ))}
          </div>

          <label className="note-field">
            <span>Note</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note for this manual entry"
            />
          </label>

          <div className="manual-preview">
            {CATEGORY_FIELDS.map((field) => (
              <div key={field.key} className="manual-preview-row">
                <span>{field.label}</span>
                <strong>{formatCurrency(manualBreakdown[field.key])}</strong>
              </div>
            ))}
          </div>

          <button
            className="btn-primary manual-save-btn"
            onClick={handleSaveManual}
            disabled={manualTotal <= 0 || isSaving}
          >
            {isSaving ? (
              "Saving..."
            ) : (
              <>
                <Save size={18} /> Save Manual Entry
              </>
            )}
          </button>

          {status.message && (
            <div className={`status-message status-${status.type}`}>
              {status.message}
            </div>
          )}

          <div className="manual-hint">
            <ArrowRight size={16} />
            Saved manual entries are tagged separately from weekly allocation
            records.
          </div>
        </section>
      </div>
    </div>
  );
}

export default Breakdown;
