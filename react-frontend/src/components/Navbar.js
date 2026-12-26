import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaGraduationCap,
  FaHome,
  FaUser,
  FaClipboardList,
  FaBookOpen,
  FaSignOutAlt
} from "react-icons/fa";
import "./Navbar.css";

const NAV_ITEMS = [
  { to: "/home", label: "Home", icon: FaHome },
  { to: "/profile", label: "Profile", icon: FaUser },
  { to: "/results", label: "Grades", icon: FaClipboardList },
  { to: "/recommendations", label: "Recommended", icon: FaBookOpen }
];

function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const username = localStorage.getItem("username") || "Student";

  const handleLogout = () => {
    localStorage.removeItem("user_id");
    localStorage.removeItem("username");
    navigate("/");
  };

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/home" className="nav-brand">
          <FaGraduationCap aria-hidden="true" />
          <span>EduPath Academic</span>
        </Link>

        <nav className="nav-links" aria-label="Main">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="nav-item" aria-current={pathname === to ? "page" : undefined}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="nav-user">
          <span className="nav-username">{username}</span>
          <button type="button" className="nav-logout" onClick={handleLogout}>
            <FaSignOutAlt aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
