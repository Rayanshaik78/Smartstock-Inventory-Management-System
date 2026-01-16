import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !password) {
      setError("Please enter email and password");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed");
        setLoading(false);
        return;
      }

      // ✅ Use access_token (fallback to token if you later unify)
      const token = data.access_token || data.token;

      if (!token) {
        console.error("No token in login response:", data);
        setError("Login failed: no token returned from server.");
        setLoading(false);
        return;
      }

      // ✅ FIX 1: Store token in localStorage
      localStorage.setItem("token", data.access_token);
      
      // ✅ FIX 2: Store user info with proper format
      localStorage.setItem("userId", data.user.id);
      localStorage.setItem("userName", data.user.name);
      localStorage.setItem("userEmail", data.user.email);
      localStorage.setItem("userRole", data.user.role);
      localStorage.setItem("currentUser", JSON.stringify(data.user));

      console.log("✅ Login successful, token stored:", String(token).substring(0, 20) + "...");
      console.log("✅ User info stored:", data.user);
      console.log("✅ User role:", data.user.role);
      
      // ✅ FIX 3: Redirect based on user role
      if (data.user.role === "admin") {
        console.log("🔑 Redirecting to Admin Dashboard");
        navigate("/dashboard");
      } else if (data.user.role === "employee") {
        console.log("👤 Redirecting to Employee Dashboard");
        navigate("/employee-dashboard");
      } else {
        console.warn("⚠️ Unknown role:", data.user.role);
        navigate("/dashboard"); // Default to dashboard
      }
    } catch (err) {
      console.error("❌ Login error:", err);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-header">
          <h1>📦 SmartStock</h1>
        </div>

        <h2>Login</h2>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              disabled={loading}
              required
            />
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="divider">OR</div>

        <p className="signup-link">
          New here?{" "}
          <Link to="/signup" className="signup-link-btn">
            Create an account
          </Link>
        </p>

        {/* Demo credentials */}
        <div className="demo-section">
          <p className="demo-title">Demo Credentials:</p>
          <p className="demo-text">
            <strong>Admin:</strong><br />
            Email: admin@smartstock.com<br />
            Password: admin123
            <br /><br />
            <strong>Employee:</strong><br />
            Email: employee@smartstock.com<br />
            Password: emp123
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

