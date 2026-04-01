import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles, allowPending = false }) => {
  const { currentUser, userRole, userStatus } = useAuth();

  if (!currentUser) {
    // If not logged in, go to landing page
    return <Navigate to="/welcome" replace />;
  }

  // If user is logged in, but their account hasn't been approved yet:
  if (!allowPending && userStatus !== 'approved') {
    return <Navigate to="/lobby" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // If user doesn't have the needed role, maybe go to a fallback like dashboard
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
