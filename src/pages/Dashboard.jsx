import { useEffect, useState, useMemo } from "react";
import { db } from "../firebase/firebase";
import { collection, getDocs } from "firebase/firestore";
import { Wallet, TrendingDown, ArrowUpRight } from "lucide-react";
import ExpenseModal from "../components/expenses/ExpenseModal";
import "./Dashboard.css";

const Dashboard = () => {
  const [allocations, setAllocations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const allocSnap = await getDocs(collection(db, "allocations"));
      const expSnap = await getDocs(collection(db, "expenses"));

      setAllocations(allocSnap.docs.map((doc) => doc.data()));
      setExpenses(expSnap.docs.map((doc) => doc.data()));
    } catch (err) {
      console.error("Dashboard error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const balances = useMemo(() => {
    // Initialize ledger
    const ledger = {
      tithe: { totalIn: 0, totalOut: 0 },
      bills: { totalIn: 0, totalOut: 0 },
      churchFunds: { totalIn: 0, totalOut: 0 },
      workers: { totalIn: 0, totalOut: 0 },
      expenses: { totalIn: 0, totalOut: 0 },
    };

    // Aggregate Inflows (from allocations)
    allocations.forEach((alloc) => {
      if (alloc.entryType === "manual") {
        const manualBreakdown = alloc.manualBreakdown || {};
        if (manualBreakdown.bills)
          ledger.bills.totalIn += manualBreakdown.bills;
        if (manualBreakdown.churchFunds)
          ledger.churchFunds.totalIn += manualBreakdown.churchFunds;
        if (manualBreakdown.workers)
          ledger.workers.totalIn += manualBreakdown.workers;
        if (manualBreakdown.expenses)
          ledger.expenses.totalIn += manualBreakdown.expenses;
        return;
      }

      const b = alloc.breakdown || {};
      if (b.tithe) ledger.tithe.totalIn += b.tithe;
      if (b.bills) ledger.bills.totalIn += b.bills;
      if (b.churchFunds) ledger.churchFunds.totalIn += b.churchFunds;
      if (b.workers) ledger.workers.totalIn += b.workers;
      if (b.expenses) ledger.expenses.totalIn += b.expenses;
    });

    // Aggregate Outflows (from expenses)
    expenses.forEach((exp) => {
      const cat = exp.fundCategory;
      if (ledger[cat]) {
        ledger[cat].totalOut += exp.amount || 0;
      }
    });

    // Compute Balances
    return Object.keys(ledger).map((key) => ({
      key,
      totalIn: ledger[key].totalIn,
      totalOut: ledger[key].totalOut,
      balance: ledger[key].totalIn - ledger[key].totalOut,
    }));
  }, [allocations, expenses]);

  const getLabel = (key) => {
    const labels = {
      tithe: "Tithe",
      bills: "Bills / Ops",
      churchFunds: "Church Funds",
      workers: "Workers",
      expenses: "General Expenses",
    };
    return labels[key] || key;
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(val || 0);
  };

  if (loading) {
    return <div className="loading-state">Loading fund balances...</div>;
  }

  return (
    <div className="dashboard-container animate-up">
      <div className="dashboard-header">
        <div>
          <h2>Financial Dashboard</h2>
          <p>Live tracking of active fund balances and deductions.</p>
        </div>
        <button
          className="btn-primary flex-btn"
          onClick={() => setIsModalOpen(true)}
        >
          <TrendingDown size={20} />
          Log an Expense
        </button>
      </div>

      <div className="balances-grid mt-4">
        {balances.map((fund, idx) => (
          <div
            key={fund.key}
            className={`balance-card c-${fund.key} delay-1 animate-up`}
            style={{ animationDelay: `${idx * 0.1}s` }}
          >
            <div className="card-top">
              <span className="card-lbl">{getLabel(fund.key)}</span>
              <Wallet size={20} className="wallet-icon" />
            </div>

            <div className="main-balance">{formatCurrency(fund.balance)}</div>

            <div className="card-bottom">
              <div className="stat in">
                <ArrowUpRight size={14} />
                {formatCurrency(fund.totalIn)} In
              </div>
              <div className="stat out">
                <TrendingDown size={14} />
                {formatCurrency(fund.totalOut)} Out
              </div>
            </div>
          </div>
        ))}
      </div>

      <ExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onExpenseAdded={fetchData}
      />
    </div>
  );
};

export default Dashboard;
