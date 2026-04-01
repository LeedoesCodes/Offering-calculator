import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  UserCircle, Mail, Shield, Calendar, LogOut, 
  Clock, CheckCircle2, XCircle 
} from 'lucide-react';
import ConfirmModal from '../components/ui/ConfirmModal';
import './Profile.css';

const Profile = () => {
  const { currentUser, userRole, userStatus, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/welcome');
    } catch (e) {
      console.error(e);
    }
  };

  const statusConfig = {
    approved: { label: 'Approved', icon: CheckCircle2, color: '#10b981' },
    pending:  { label: 'Pending Approval', icon: Clock, color: '#f59e0b' },
    rejected: { label: 'Declined', icon: XCircle, color: '#ef4444' },
  };
  const status = statusConfig[userStatus] || statusConfig.pending;
  const StatusIcon = status.icon;

  const joinedDate = currentUser?.metadata?.creationTime
    ? new Date(currentUser.metadata.creationTime).toLocaleDateString('en-PH', {
        year: 'numeric', month: 'long', day: 'numeric'
      })
    : 'Unknown';

  const initials = currentUser?.email
    ? currentUser.email.slice(0, 2).toUpperCase()
    : '??';

  return (
    <>
      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Sign Out?"
        message="You will be returned to the login screen. Any unsaved changes will be lost."
        confirmLabel="Yes, Sign Out"
        cancelLabel="Stay"
        variant="warning"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      <div className="profile-container animate-up">
        {/* Avatar Card */}
        <div className="profile-hero glass-panel">
          <div className="profile-avatar">
            <span className="avatar-initials">{initials}</span>
          </div>
          <div className="profile-hero-info">
            <h2 className="profile-name">{currentUser?.displayName || currentUser?.email?.split('@')[0]}</h2>
            <p className="profile-email">{currentUser?.email}</p>
            <div className="profile-badges">
              <span className={`profile-badge badge-role badge-${userRole}`}>
                <Shield size={13} /> {userRole}
              </span>
              <span className="profile-badge badge-status" style={{ color: status.color, borderColor: `${status.color}44`, background: `${status.color}18` }}>
                <StatusIcon size={13} /> {status.label}
              </span>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="profile-details-grid">
          <div className="profile-info-card glass-panel">
            <h3 className="info-card-title">Account Details</h3>
            <div className="info-row">
              <div className="info-label"><Mail size={16}/> Email Address</div>
              <div className="info-value">{currentUser?.email}</div>
            </div>
            <div className="info-row">
              <div className="info-label"><UserCircle size={16}/> UID</div>
              <div className="info-value info-mono">{currentUser?.uid?.slice(0, 16)}…</div>
            </div>
            <div className="info-row">
              <div className="info-label"><Calendar size={16}/> Member Since</div>
              <div className="info-value">{joinedDate}</div>
            </div>
            <div className="info-row">
              <div className="info-label"><Shield size={16}/> Role</div>
              <div className="info-value" style={{ textTransform: 'capitalize' }}>{userRole}</div>
            </div>
            <div className="info-row" style={{ border: 'none' }}>
              <div className="info-label"><StatusIcon size={16}/> Access Status</div>
              <div className="info-value" style={{ color: status.color }}>{status.label}</div>
            </div>
          </div>

          <div className="profile-actions-card glass-panel">
            <h3 className="info-card-title">Session</h3>
            <p className="session-desc">
              You are currently signed in as <strong>{currentUser?.email}</strong>.
              Signing out will return you to the login screen.
            </p>

            <button
              className="logout-full-btn"
              onClick={() => setShowLogoutConfirm(true)}
            >
              <LogOut size={20} />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Profile;
