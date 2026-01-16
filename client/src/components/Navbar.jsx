import React from "react";
import { Link, useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    navigate("/login");
  };

  return (
    <nav
      style={{
        padding: "10px 20px",
        backgroundColor: "#1e293b",
        color: "#fff",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <span style={{ fontWeight: "bold" }}>SmartStock Auth</span>
      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
        <Link to="/login" style={{ color: "#e5e7eb", textDecoration: "none" }}>
          Login
        </Link>
        <Link to="/signup" style={{ color: "#e5e7eb", textDecoration: "none" }}>
          Signup
        </Link>
        {currentUser && (
          <>
            <span style={{ fontSize: "0.85rem" }}>
              {currentUser.name} ({currentUser.role})
            </span>
            <button onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
