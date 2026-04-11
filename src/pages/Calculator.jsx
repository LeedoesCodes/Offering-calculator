import { useState, useMemo } from "react";
import { computeAllocation } from "../utils/calculator";
import { db } from "../firebase/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import "../App.css";

function Calculator() {
  const [offeringInput, setOfferingInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState({ type: "", message: "" });

  const { currentUser } = useAuth(); // Can easily attach user if we wanted

  const offeringAmount = parseFloat(offeringInput) || 0;

  const allocation = useMemo(() => {
    return computeAllocation(offeringAmount);
  }, [offeringAmount]);

  const handleSave = async () => {
    if (!allocation || offeringAmount <= 0) return;

    setIsSaving(true);
    setSaveStatus({ type: "", message: "" });
    try {
      await addDoc(collection(db, "allocations"), {
        entryType: "weekly",
        originalAmount: offeringAmount,
        breakdown: {
          tithe: allocation.tithe,
          bills: allocation.bills,
          churchFunds: allocation.churchFunds,
          pastor: allocation.pastor,
          workers: allocation.workers,
          expenses: allocation.expenses,
        },
        savedBy: currentUser?.email,
        timestamp: serverTimestamp(),
      });
      setSaveStatus({
        type: "success",
        message:
          "✓ Offering recorded successfully! Dashboard has been updated.",
      });
      setOfferingInput("");
    } catch (error) {
      console.error("Error saving document: ", error);
      setSaveStatus({
        type: "error",
        message:
          "Something went wrong. Please check your connection and try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Helper formatter
  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
    }).format(val || 0);
  };

  return (
    <div className="calculator-wrapper">
      <div
        className="content-wrapper"
        style={{ zIndex: 2, position: "relative" }}
      >
        <aside className="glass-panel input-section animate-up delay-1">
          <div className="input-group">
            <label>Total Offering Amount</label>
            <div className="input-wrapper">
              <span className="currency-symbol">₱</span>
              <input
                type="number"
                className="amount-input"
                placeholder="0.00"
                value={offeringInput}
                onChange={(e) => setOfferingInput(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="summary-details">
            <div className="summary-row total">
              <span>Total Offering</span>
              <span>{formatCurrency(offeringAmount)}</span>
            </div>
            <div className="summary-row">
              <span style={{ color: "var(--color-tithe)" }}>Tithe (10%)</span>
              <span>{formatCurrency(allocation?.tithe)}</span>
            </div>
            <div className="summary-row">
              <span>Remaining (90%)</span>
              <span>
                {formatCurrency(allocation?.intermediates?.remaining)}
              </span>
            </div>
          </div>

          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={offeringAmount <= 0 || isSaving}
          >
            {isSaving ? "Saving..." : "Record Offering"}
          </button>

          {saveStatus.message && (
            <div className={`status-message status-${saveStatus.type}`}>
              {saveStatus.message}
            </div>
          )}
        </aside>

        <main className="results-grid animate-up delay-2">
          <Card
            title="Tithe"
            percentage="10%"
            amount={allocation?.tithe}
            type="tithe"
          />
          <Card
            title="Bills / Ops"
            percentage="28.8%"
            amount={allocation?.bills}
            type="bills"
          />
          <Card
            title="Church Funds"
            percentage="7.2%"
            amount={allocation?.churchFunds}
            type="church"
          />
          <Card
            title="Pastor"
            percentage="16.2%"
            amount={allocation?.pastor}
            type="pastor"
          />
          <Card
            title="Workers"
            percentage="22.68%"
            amount={allocation?.workers}
            type="workers"
          />
          <Card
            title="Expenses"
            percentage="15.12%"
            amount={allocation?.expenses}
            type="expenses"
          />
        </main>
      </div>
    </div>
  );
}

function Card({ title, percentage, amount, type }) {
  const formatValue = (val) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(val || 0);
  };

  return (
    <div className={`allocation-card c-${type}`}>
      <div className="card-title">
        {title}
        <span className="percentage" style={{ color: `var(--color-${type})` }}>
          {percentage}
        </span>
      </div>
      <div className="card-amount">{formatValue(amount)}</div>
    </div>
  );
}

export default Calculator;
