import { useEffect, useState, useMemo } from 'react';
import { db } from '../firebase/firebase';
import { collection, query, orderBy, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { ChevronDown, ChevronUp, Calendar, Search, Edit2, Trash2, Check, X as CloseIcon } from 'lucide-react';
import { computeAllocation } from '../utils/calculator';
import ConfirmModal from '../components/ui/ConfirmModal';
import './WeeklyOfferings.css';

const WeeklyOfferings = () => {
  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState(null);
  
  // Edit State
  const [editingRow, setEditingRow] = useState(null);
  const [editAmount, setEditAmount] = useState('');

  // Filter & Sort State
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('dateDesc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Confirm Modal State
  const [confirmState, setConfirmState] = useState({ open: false, id: null });

  const fetchOfferings = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'allocations'), orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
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

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(off => 
        (off.savedBy || '').toLowerCase().includes(term)
      );
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === 'dateDesc') return b.timestamp - a.timestamp;
      if (sortBy === 'dateAsc') return a.timestamp - b.timestamp;
      if (sortBy === 'amountDesc') return b.originalAmount - a.originalAmount;
      if (sortBy === 'amountAsc') return a.originalAmount - b.originalAmount;
      return 0;
    });

    return result;
  }, [offerings, searchTerm, sortBy]);

  // Pagination Logic
  const totalPages = Math.ceil(processedOfferings.length / itemsPerPage);
  const currentData = processedOfferings.slice(
    (currentPage - 1) * itemsPerPage, 
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1); // reset to page 1 on filter/sort change
  }, [searchTerm, sortBy]);

  // Actions
  const handleDelete = (id) => {
    setConfirmState({ open: true, id });
  };

  const handleDeleteConfirmed = async () => {
    const id = confirmState.id;
    setConfirmState({ open: false, id: null });
    try {
      await deleteDoc(doc(db, 'allocations', id));
      setOfferings(offerings.filter(o => o.id !== id));
      if (expandedRow === id) setExpandedRow(null);
    } catch (err) {
      console.error("Error deleting:", err);
    }
  };

  const handleEditInit = (offering) => {
    setEditingRow(offering.id);
    setEditAmount(offering.originalAmount);
    setExpandedRow(offering.id); // auto-expand to see changes
  };

  const handleEditSave = async (id) => {
    const amountVal = parseFloat(editAmount);
    if (!amountVal || amountVal <= 0) return alert("Enter a valid positive number.");
    
    try {
      const newBreakdown = computeAllocation(amountVal);
      
      await updateDoc(doc(db, 'allocations', id), {
        originalAmount: amountVal,
        breakdown: {
          tithe: newBreakdown.tithe,
          bills: newBreakdown.bills,
          churchFunds: newBreakdown.churchFunds,
          pastor: newBreakdown.pastor,
          workers: newBreakdown.workers,
          expenses: newBreakdown.expenses
        }
      });

      setOfferings(offerings.map(o => {
        if (o.id === id) {
          return {
            ...o,
            originalAmount: amountVal,
            breakdown: newBreakdown
          };
        }
        return o;
      }));

      setEditingRow(null);
    } catch (err) {
      console.error("Error saving edit:", err);
      alert('Could not save changes. Please try again.');
    }
  };

  // Formatters
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-PH', { 
      style: 'currency', 
      currency: 'PHP',
      minimumFractionDigits: 2
    }).format(val || 0);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown Date';
    return new Date(timestamp.toMillis()).toLocaleDateString('en-PH', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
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
          <p>Review, edit, and track past allocations securely.</p>
        </div>

      <div className="history-toolbar">
        <div className="search-box">
          <Search size={18} className="search-icon"/>
          <input 
            type="text" 
            placeholder="Search by user email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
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
          <div className="empty-state">No offerings match your search.</div>
        ) : (
          currentData.map((offering, idx) => {
            const isExpanded = expandedRow === offering.id;
            const isEditing = editingRow === offering.id;
            const currentBreakdown = isEditing && editAmount 
              ? computeAllocation(parseFloat(editAmount) || 0) 
              : offering.breakdown;
            
            return (
              <div key={offering.id} className="history-item glass-panel delay-1 animate-up" style={{ animationDelay: `${idx * 0.05}s` }}>
                <div className="history-item-summary" onClick={() => toggleRow(offering.id)}>
                  <div className="history-info">
                    <Calendar size={20} className="calendar-icon" />
                    <div>
                      <div className="history-date">{formatDate(offering.timestamp)}</div>
                      <div className="history-user">Saved by: {offering.savedBy || 'Unknown'}</div>
                    </div>
                  </div>
                  
                  <div className="history-actions" onClick={e => e.stopPropagation()}>
                    {isEditing ? (
                      <div className="edit-amount-wrapper">
                        <span className="currency-symbol">₱</span>
                        <input 
                          type="number" 
                          className="edit-amount-input"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          autoFocus
                        />
                        <button className="action-btn save" onClick={() => handleEditSave(offering.id)} title="Save"><Check size={18} /></button>
                        <button className="action-btn cancel" onClick={() => setEditingRow(null)} title="Cancel"><CloseIcon size={18} /></button>
                      </div>
                    ) : (
                      <>
                        <div className="history-total">
                          {formatCurrency(offering.originalAmount)}
                        </div>
                        <div className="history-tools">
                          <button className="tool-btn edit" onClick={() => handleEditInit(offering)} title="Edit"><Edit2 size={16} /></button>
                          <button className="tool-btn delete" onClick={() => handleDelete(offering.id)} title="Delete"><Trash2 size={16} /></button>
                          <button className="tool-btn expand" onClick={() => toggleRow(offering.id)}>
                            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="history-breakdown slide-down">
                    <div className="breakdown-grid">
                      <BreakdownCard label="Tithe" amount={currentBreakdown.tithe} color="var(--color-tithe)" />
                      <BreakdownCard label="Bills / Ops" amount={currentBreakdown.bills} color="var(--color-bills)" />
                      <BreakdownCard label="Church Funds" amount={currentBreakdown.churchFunds} color="var(--color-church)" />
                      <BreakdownCard label="Pastor" amount={currentBreakdown.pastor} color="var(--color-pastor)" />
                      <BreakdownCard label="Workers" amount={currentBreakdown.workers} color="var(--color-workers)" />
                      <BreakdownCard label="Expenses" amount={currentBreakdown.expenses} color="var(--color-expenses)" />
                    </div>
                    {isEditing && (
                      <div className="breakdown-preview-badge">
                        ✨ Live Preview Mode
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
            onClick={() => setCurrentPage(p => p - 1)}
            className="page-btn"
          >
            Previous
          </button>
          <span className="page-indicator">
            Page {currentPage} of {totalPages}
          </span>
          <button 
            disabled={currentPage === totalPages} 
            onClick={() => setCurrentPage(p => p + 1)}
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
    return new Intl.NumberFormat('en-PH', { 
      style: 'currency', 
      currency: 'PHP' 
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
