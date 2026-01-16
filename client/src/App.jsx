import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard";

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      
      {/* Admin Dashboard - Protected */}
      <Route
        path="/dashboard"
        element={<AdminRoute />}
      />

      {/* Employee Dashboard - Protected */}
      <Route
        path="/employee-dashboard"
        element={<EmployeeRoute />}
      />

      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
};

// Admin Route Component
const AdminRoute = () => {
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
  
  if (!currentUser || currentUser.role !== "admin") {
    return <Navigate to="/login" replace />;
  }
  
  return <Dashboard />;
};

// Employee Route Component
// Employee Route Component - Reads localStorage on EVERY render
const EmployeeRoute = () => {
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
  
  console.log("🔍 EmployeeRoute checking auth:");
  console.log("  - currentUser:", currentUser);
  console.log("  - role:", currentUser?.role);
  
  if (!currentUser) {
    console.log("❌ No user found, redirecting to login");
    return <Navigate to="/login" replace />;
  }
  
  if (currentUser.role !== "employee") {
    console.log(`❌ Wrong role: ${currentUser.role}, redirecting to login`);
    return <Navigate to="/login" replace />;
  }
  
  console.log("✅ Employee authenticated, loading dashboard");
  return <EmployeeDashboard />;
};


export default App;
