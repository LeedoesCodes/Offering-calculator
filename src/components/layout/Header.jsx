import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { UserCircle, Menu } from "lucide-react";
import "./Header.css";

const Header = ({ mobileMenuOpen, setMobileMenuOpen }) => {
  const { currentUser, userRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitles = {
    "/": "Financial Dashboard",
    "/calculator": "Offering Calculator",
    "/breakdown": "Manual Breakdown",
    "/history": "Weekly History",
    "/users": "User Management",
    "/profile": "My Profile",
  };

  const currentPage = pageTitles[location.pathname] || "";

  return (
    <header className="main-header">
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <Menu size={24} />
        </button>
        <h2 className="page-title">{currentPage}</h2>
      </div>
      <div className="header-right">
        <div
          className="user-profile"
          onClick={() => navigate("/profile")}
          title="View Profile"
        >
          <div className="user-info">
            <span className="user-email">{currentUser?.email}</span>
            <span className="user-role badge">{userRole}</span>
          </div>
          <UserCircle size={36} className="profile-icon" />
        </div>
      </div>
    </header>
  );
};

export default Header;
