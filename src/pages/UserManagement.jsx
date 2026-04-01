import { useEffect, useState } from 'react';
import { db } from '../firebase/firebase';
import { collection, updateDoc, doc, onSnapshot } from 'firebase/firestore';
import { UserCheck, UserX, Clock, Shield } from 'lucide-react';
import ConfirmModal from '../components/ui/ConfirmModal';
import './UserManagement.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Confirm modal state
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    variant: 'warning',
    confirmLabel: 'Confirm',
    onConfirm: null,
  });

  const closeConfirm = () => setConfirmState(s => ({ ...s, open: false }));

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsers(data);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching users snapshot: ", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = (userId, newStatus) => {
    const isApprove = newStatus === 'approved';
    setConfirmState({
      open: true,
      title: isApprove ? 'Approve User?' : 'Decline / Block User?',
      message: isApprove
        ? 'This will grant the user full access to the application.'
        : 'This will block the user from accessing the application.',
      variant: isApprove ? 'info' : 'danger',
      confirmLabel: isApprove ? 'Approve' : 'Block',
      onConfirm: async () => {
        closeConfirm();
        try {
          await updateDoc(doc(db, 'users', userId), { status: newStatus });
        } catch (err) {
          console.error("Error updating user status:", err);
        }
      },
    });
  };

  const handleUpdateRole = (userId, newRole) => {
    setConfirmState({
      open: true,
      title: `Change role to "${newRole}"?`,
      message: newRole === 'admin'
        ? 'This will grant the user full administrative privileges.'
        : 'This will revoke admin privileges and set the user to Employee.',
      variant: 'warning',
      confirmLabel: 'Change Role',
      onConfirm: async () => {
        closeConfirm();
        try {
          await updateDoc(doc(db, 'users', userId), { role: newRole });
        } catch (err) {
          console.error("Error updating user role:", err);
        }
      },
    });
  };

  if (loading) {
    return <div className="loading-state">Loading members...</div>;
  }

  // Count pending for stats
  const pendingCount = users.filter(u => u.status === 'pending').length;

  return (
    <>
      <ConfirmModal
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        variant={confirmState.variant}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.onConfirm}
        onCancel={closeConfirm}
      />

      <div className="users-container animate-up">
      <div className="history-header">
        <h2>User Management</h2>
        <p>Control access, approve new registrations, and manage roles.</p>
        
        {pendingCount > 0 && (
          <div className="pending-alert">
            <Clock size={16} /> {pendingCount} user(s) awaiting your approval
          </div>
        )}
      </div>

      <div className="users-grid">
        {users.map((user, idx) => (
          <div key={user.id} className="user-card glass-panel delay-1 animate-up" style={{ animationDelay: `${idx * 0.05}s` }}>
            <div className="user-identity">
              <div className="user-icon">
                {user.role === 'admin' ? <Shield size={24} color="var(--accent-base)" /> : <UserCheck size={24} />}
              </div>
              <div className="user-details">
                <span className="user-email">{user.email}</span>
                <span className="user-date">Registered: {new Date(user.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="user-stats-row">
              <div className="status-badge">
                Status: 
                <span className={`badge s-${user.status || 'approved'}`}>
                  {user.status || 'approved'}
                </span>
              </div>
              <div className="role-dropdown">
                Role: 
                <select 
                  value={user.role || 'employee'} 
                  onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="user-actions">
              {(user.status === 'pending' || user.status === 'rejected') && (
                <button className="action-btn approve-btn" onClick={() => handleUpdateStatus(user.id, 'approved')}>
                  <UserCheck size={18} /> Approve
                </button>
              )}
              
              {(user.status === 'pending' || user.status === 'approved') && (
                <button className="action-btn reject-btn" onClick={() => handleUpdateStatus(user.id, 'rejected')}>
                  <UserX size={18} /> Decline / Block
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
    </>
  );
};

export default UserManagement;
