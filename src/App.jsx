import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Calculator from "./pages/Calculator";
import Breakdown from "./pages/Breakdown";
import WeeklyOfferings from "./pages/WeeklyOfferings";
import Dashboard from "./pages/Dashboard";
import Lobby from "./pages/Lobby";
import UserManagement from "./pages/UserManagement";
import Profile from "./pages/Profile";
import Landing from "./pages/Landing";
import "./index.css";

const AppRoutes = () => {
  const { currentUser } = useAuth();
  return (
    <Routes>
      {/* Landing page — skip to dashboard if already logged in */}
      <Route
        path="/welcome"
        element={currentUser ? <Navigate to="/" /> : <Landing />}
      />

      <Route
        path="/login"
        element={currentUser ? <Navigate to="/" /> : <Login />}
      />
      <Route
        path="/register"
        element={currentUser ? <Navigate to="/" /> : <Register />}
      />

      {/* Unprotected but authenticated fallback */}
      <Route
        path="/lobby"
        element={
          <ProtectedRoute allowPending={true}>
            <Lobby />
          </ProtectedRoute>
        }
      />

      {/* Protected Routes inside MainLayout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="calculator" element={<Calculator />} />
        <Route path="breakdown" element={<Breakdown />} />
        <Route path="history" element={<WeeklyOfferings />} />
        <Route path="profile" element={<Profile />} />
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <UserManagement />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Fallback — send unauthenticated users to landing, authenticated to dashboard */}
      <Route
        path="*"
        element={
          currentUser ? (
            <Navigate to="/" replace />
          ) : (
            <Navigate to="/welcome" replace />
          )
        }
      />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
