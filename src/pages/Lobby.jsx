import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { UserCheck, LogOut } from 'lucide-react';
import './Auth.css'; // Reuse auth styling

const Lobby = () => {
  const { logout, userStatus } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/welcome');
  };

  // If they somehow hit lobby while approved, bump them to home
  if (userStatus === 'approved') {
    navigate('/');
    return null;
  }

  return (
    <div className="auth-container">
      <div className="auth-card animate-up" style={{ textAlign: 'center' }}>
        <div className="auth-header" style={{ marginBottom: '1.5rem' }}>
          <UserCheck size={48} className="auth-logo" style={{ color: '#f59e0b' }} />
          <h2 style={{ marginTop: '1rem' }}>Awaiting Approval</h2>
        </div>
        
        <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', marginBottom: '2rem' }}>
          Your account has been created successfully, but an Administrator must approve 
          it before you can access the platform.<br/><br/>
          Please check back later or contact your organization admin for faster processing.
        </p>

        {userStatus === 'rejected' && (
          <div className="status-message status-error" style={{ marginBottom: '2rem' }}>
            Unfortunately, your account application has been declined.
          </div>
        )}

        <button onClick={handleLogout} className="btn-secondary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );
};

export default Lobby;
