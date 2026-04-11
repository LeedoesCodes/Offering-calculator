import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Calculator,
  List,
  CodeSquare,
  Menu,
  LayoutDashboard,
  Users,
  BookOpen,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import "./Sidebar.css";

const Sidebar = ({ mobileMenuOpen, setMobileMenuOpen }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { userRole } = useAuth();

  const handleNavClick = () => {
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  return (
    <aside
      className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileMenuOpen ? "mobile-open" : ""}`}
    >
      <div className="sidebar-header">
        <div className="logo-section">
          <CodeSquare className="logo-icon" size={28} />
          {!collapsed && <span className="logo-text">Divina</span>}
        </div>
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
        >
          <Menu size={24} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
          onClick={handleNavClick}
        >
          <LayoutDashboard size={22} />
          {!collapsed && <span>Dashboard</span>}
          {collapsed && <div className="tooltip">Dashboard</div>}
        </NavLink>
        <NavLink
          to="/calculator"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
          onClick={handleNavClick}
        >
          <Calculator size={22} />
          {!collapsed && <span>Calculator</span>}
          {collapsed && <div className="tooltip">Calculator</div>}
        </NavLink>
        <NavLink
          to="/breakdown"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
          onClick={handleNavClick}
        >
          <BookOpen size={22} />
          {!collapsed && <span>Detailed Breakdown</span>}
          {collapsed && <div className="tooltip">Detailed Breakdown</div>}
        </NavLink>
        <NavLink
          to="/history"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
          onClick={handleNavClick}
        >
          <List size={22} />
          {!collapsed && <span>Weekly History</span>}
          {collapsed && <div className="tooltip">Weekly History</div>}
        </NavLink>
        {userRole === "admin" && (
          <NavLink
            to="/users"
            className={({ isActive }) =>
              isActive ? "nav-item active" : "nav-item"
            }
            onClick={handleNavClick}
          >
            <Users size={22} />
            {!collapsed && <span>User Management</span>}
            {collapsed && <div className="tooltip">User Management</div>}
          </NavLink>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
