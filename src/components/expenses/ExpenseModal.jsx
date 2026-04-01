import { useState } from 'react';
import { db } from '../../firebase/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { X } from 'lucide-react';
import './ExpenseModal.css';

const ExpenseModal = ({ isOpen, onClose, onExpenseAdded }) => {
  const { currentUser } = useAuth();
  const [fundCategory, setFundCategory] = useState('bills');
  const [amountInput, setAmountInput] = useState('');
  const [reason, setReason] = useState('');
  const [evidence, setEvidence] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = parseFloat(amountInput);
    if (!amount || amount <= 0) {
      return setError('Please enter a valid amount.');
    }
    if (!reason.trim()) {
      return setError('A reason is required.');
    }

    setLoading(true);
    setError('');

    try {
      await addDoc(collection(db, 'expenses'), {
        fundCategory,
        amount,
        reason,
        evidence: evidence || 'None provided',
        deductedBy: currentUser?.email,
        timestamp: serverTimestamp()
      });
      
      // Reset form
      setAmountInput('');
      setReason('');
      setEvidence('');
      if (onExpenseAdded) onExpenseAdded();
      onClose();
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content animate-up">
        <div className="modal-header">
          <h3>New Fund Expense</h3>
          <button className="close-btn" onClick={onClose}><X size={24} /></button>
        </div>
        
        {error && <div className="status-message status-error">{error}</div>}

        <form onSubmit={handleSubmit} className="expense-form">
          <div className="input-group">
            <label>Deduct From</label>
            <select 
              className="modal-input" 
              value={fundCategory} 
              onChange={(e) => setFundCategory(e.target.value)}
            >
              <option value="bills">Bills / Ops</option>
              <option value="churchFunds">Church Funds</option>
              <option value="workers">Workers</option>
              <option value="expenses">General Expenses</option>
              <option value="tithe">Tithe</option>
            </select>
          </div>

          <div className="input-group">
            <label>Amount</label>
            <div className="input-wrapper">
              <span className="currency-symbol">₱</span>
              <input 
                type="number" 
                className="modal-input has-icon"
                placeholder="0.00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
              />
            </div>
          </div>

          <div className="input-group">
            <label>Purpose / Reason</label>
            <textarea 
              className="modal-input"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Electricity Bill"
            />
          </div>

          <div className="input-group">
            <label>Supporting Notes or Reference</label>
            <textarea 
              className="modal-input"
              rows={2}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="e.g. Receipt #12345 or Link to document"
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary modal-btn" disabled={loading}>
              {loading ? 'Saving...' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExpenseModal;
