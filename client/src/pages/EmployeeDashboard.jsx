import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./employee-dashboard.css";


const EmployeeDashboard = () => {
  const API_URL = "http://localhost:5000";
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [transactionForm, setTransactionForm] = useState({
    product_id: "",
    quantity_change: "",
    type: "sale",
  });
  const [transactionError, setTransactionError] = useState("");
  const [transactionSuccess, setTransactionSuccess] = useState("");
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [criticalAlerts, setCriticalAlerts] = useState([]);


  // Fetch user info
  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("currentUser");

    if (!token || !user) {
      navigate("/login");
      return;
    }

    const userData = JSON.parse(user);
    if (userData.role !== "employee") {
      navigate("/dashboard");
      return;
    }

    setCurrentUser(userData);
  }, [navigate]);

  // Fetch products and transactions
  useEffect(() => {
    if (!currentUser) return;

    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");

        // Fetch products
        const productsRes = await fetch(`${API_URL}/api/products`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const productsData = await productsRes.json();
        if (Array.isArray(productsData)) {
          setProducts(productsData);
          console.log("✅ Fetched", productsData.length, "products");
        }

        // Fetch transactions
        const transactionsRes = await fetch(`${API_URL}/api/my-transactions`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const transactionsData = await transactionsRes.json();
        if (Array.isArray(transactionsData)) {
          setTransactions(transactionsData);
          console.log("✅ Fetched", transactionsData.length, "transactions");
        }
              // ✅ Fetch low-stock alerts
      try {
        const alertsRes = await fetch(`${API_URL}/api/alerts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const alertsData = await alertsRes.json();
        if (Array.isArray(alertsData)) {
          setLowStockAlerts(alertsData);
          console.log("✅ Fetched", alertsData.length, "low-stock alerts");
        }
      } catch (alertsErr) {
        console.warn("⚠️ Alerts fetch warning:", alertsErr.message);
        setLowStockAlerts([]);
      }

      // ✅ Fetch critical alerts
      try {
        const criticalRes = await fetch(`${API_URL}/api/critical-alerts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const criticalData = await criticalRes.json();
        if (Array.isArray(criticalData)) {
          setCriticalAlerts(criticalData);
          console.log("🚨 Found", criticalData.length, "critical alerts");
        }
      } catch (criticalErr) {
        console.warn("⚠️ Critical alerts fetch warning:", criticalErr.message);
        setCriticalAlerts([]);
      }

        setLoading(false);
      } catch (err) {
        console.error("❌ Error fetching data:", err);
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUser]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const filteredProducts = products.filter((p) =>
    (p.name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleTransactionFormChange = (e) => {
    const { name, value } = e.target;
    setTransactionForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    setTransactionError("");
    setTransactionSuccess("");

    const { product_id, quantity_change, type } = transactionForm;

    if (!product_id || !quantity_change || !type) {
      setTransactionError("Please fill in all fields");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/api/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          // ✅ use same keys as backend expects
          productid: parseInt(product_id, 10),
          quantitychange: parseInt(quantity_change, 10),
          type,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setTransactionError(data.message || "Failed to add transaction");
        return;
      }

      setTransactionSuccess("✅ Transaction logged successfully!");
      setTransactionForm({ product_id: "", quantity_change: "", type: "sale" });

      // Refresh employee's transactions (or all, if you prefer)
      const transactionsRes = await fetch(`${API_URL}/api/my-transactions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const transactionsData = await transactionsRes.json();
      if (Array.isArray(transactionsData)) setTransactions(transactionsData);

      const productsRes = await fetch(`${API_URL}/api/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const productsData = await productsRes.json();
      if (Array.isArray(productsData)) setProducts(productsData);

      setTimeout(() => {
        setShowTransactionForm(false);
      }, 1500);
    } catch (err) {
      console.error("❌ Failed to add transaction:", err);
      setTransactionError("Error logging transaction");
    }
  };


  const getStockStatus = (quantity, limit) => {
    if (quantity < limit) return { text: "⚠ Low Stock", class: "low-stock" };
    return { text: "✅ In Stock", class: "in-stock" };
  };

  const lowStockProducts = products.filter(
    (p) => p.quantity < p.low_stock_limit
  );

  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + p.quantity * p.price, 0);

  if (!currentUser) return null;
  // Helper function to determine alert severity
  const getAlertColor = (stockPercentage) => {
    if (stockPercentage < 25) return "#ff4444"; // Red - Critical
    if (stockPercentage < 50) return "#ff9800"; // Orange - Warning
    return "#ffb300"; // Yellow - Caution
  };

  const getAlertText = (stockPercentage) => {
    if (stockPercentage < 25) return "🚨 CRITICAL";
    if (stockPercentage < 50) return "⚠️ WARNING";
    return "⚡ LOW STOCK";
  };
  // Export transactions to CSV
  const handleExportTransactions = () => {
    if (!transactions || transactions.length === 0) {
      alert("No transactions to export");
      return;
    }

    // Define CSV header
    const header = "ID,Product Name,Employee Name,Quantity,Type,Date";

    // Build rows from transactions
    const rows = transactions.map((t) => {
      const productName = t.productName || t.productname || "Unknown";
      const userName = t.userName || t.username || "Unknown";
      const quantity = Math.abs(t.quantity_change || t.quantitychange || 0);
      const type = t.type === "sale" ? "Sale" : "Restock";
      const date = t.date || t.created_at || "";

      return `${t.id},"${productName}","${userName}",${quantity},${type},${date}`;
    });

    // Combine header and rows
    const csvContent = [header, ...rows].join("\n");

    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    // Generate filename with timestamp
    const now = new Date();
    const timestamp = now.toISOString().slice(0, 19).replace(/T/g, "_").replace(/:/g, "-");
    link.download = `employee_transactions_${timestamp}.csv`;

    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    console.log("✅ Exported", transactions.length, "transactions to CSV");
  };

  return (
    <div className="employee-container">
      {/* HEADER */}
      <header className="employee-header">
        <div className="header-content">
          <div className="header-left">
            <h1>📊 Employee Dashboard</h1>
            <p className="header-subtitle">Inventory Management System</p>
          </div>
          <div className="header-right">
            <div className="user-info">
              <span>👤 {currentUser.name}</span>
              <span className="role-badge employee-badge">EMPLOYEE</span>
            </div>
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="employee-main">
        {/* TABS */}
        <div className="tab-buttons">
          <button
            className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            📈 Overview
          </button>
          <button
            className={`tab-btn ${activeTab === "products" ? "active" : ""}`}
            onClick={() => setActiveTab("products")}
          >
            📦 Products
          </button>
          <button
            className={`tab-btn ${activeTab === "transactions" ? "active" : ""}`}
            onClick={() => setActiveTab("transactions")}
          >
            📝 Log Transaction
          </button>
          <button
            className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            📋 History
          </button>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="tab-content">
            <section className="overview-section">
              <h2>📊 Quick Overview</h2>

              {/* STATS */}
              <div className="stats-section">
                <div className="stat-card">
                  <div className="stat-icon">📦</div>
                  <div className="stat-content">
                    <h4>Total Products</h4>
                    <p className="stat-value">{totalProducts}</p>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">💰</div>
                  <div className="stat-content">
                    <h4>Total Inventory Value</h4>
                    <p className="stat-value">₹{totalValue.toFixed(2)}</p>
                  </div>
                </div>

                <div className="stat-card warning">
                  <div className="stat-icon">⚠️</div>
                  <div className="stat-content">
                    <h4>Low Stock Items</h4>
                    <p className="stat-value">{lowStockProducts.length}</p>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">📊</div>
                  <div className="stat-content">
                    <h4>Total Transactions</h4>
                    <p className="stat-value">{transactions.length}</p>
                  </div>
                </div>
              </div>

                    {/* ✅ CRITICAL ALERTS BANNER */}
                    {criticalAlerts.length > 0 && (
                      <div style={{
                        background: "linear-gradient(135deg, #ff4444 0%, #cc0000 100%)",
                        border: "3px solid #990000",
                        borderRadius: "12px",
                        padding: "24px",
                        marginBottom: "40px",
                        boxShadow: "0 4px 16px rgba(255, 68, 68, 0.3)"
                      }}>
                        <h3 style={{ color: "white", margin: "0 0 8px 0", fontSize: "20px" }}>
                          🚨 URGENT: {criticalAlerts.length} Product(s) Require Immediate Reordering
                        </h3>
                        <p style={{ color: "#ffcccc", margin: "0 0 16px 0", fontSize: "14px" }}>
                          Stock level below 25% - Action needed immediately
                        </p>
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          {criticalAlerts.map((item) => (
                            <div
                              key={item.id}
                              style={{
                                background: "rgba(255, 255, 255, 0.15)",
                                padding: "12px 16px",
                                borderRadius: "8px",
                                border: "1px solid rgba(255, 255, 255, 0.3)",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <div>
                                <span style={{ color: "white", fontWeight: "600", fontSize: "16px" }}>
                                  {item.name}
                                </span>
                                <span style={{
                                  color: "#ffcccc",
                                  marginLeft: "16px",
                                  fontSize: "13px",
                                }}>
                                  Current: {item.quantity} | Minimum: {item.low_stock_limit}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

      {/* ✅ LOW STOCK ALERTS TABLE */}
      {lowStockAlerts.length > 0 && (
        <div style={{
          background: "white",
          padding: "32px",
          borderRadius: "12px",
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.1)",
          marginBottom: "40px"
        }}>
          <h2 style={{
            margin: "0 0 24px 0",
            color: "#333",
            fontSize: "24px",
            borderBottom: "3px solid #667eea",
            paddingBottom: "12px"
          }}>
            📋 Low Stock Items ({lowStockAlerts.length})
          </h2>

          <div style={{ overflowX: "auto", borderRadius: "8px", border: "1px solid #e0e0e0" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "14px"
            }}>
              <thead>
                <tr style={{
                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  color: "white"
                }}>
                  <th style={{ padding: "16px", textAlign: "left", fontWeight: "600" }}>Product</th>
                  <th style={{ padding: "16px", textAlign: "left", fontWeight: "600" }}>Current Stock</th>
                  <th style={{ padding: "16px", textAlign: "left", fontWeight: "600" }}>Minimum Limit</th>
                  <th style={{ padding: "16px", textAlign: "left", fontWeight: "600" }}>Shortage</th>
                  <th style={{ padding: "16px", textAlign: "center", fontWeight: "600" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {lowStockAlerts.map((item) => {
                  const percentage = item.low_stock_limit > 0
                    ? Math.round((item.quantity / item.low_stock_limit) * 100)
                    : 0;
                  const shortage = Math.max(0, item.low_stock_limit - item.quantity);
                  const alertColor = getAlertColor(percentage);
                  const alertText = getAlertText(percentage);

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid #e0e0e0",
                        background: percentage < 25 ? "#ffebee" : "#fff9c4"
                      }}
                    >
                      <td style={{ padding: "14px 16px", fontWeight: "500", color: "#333" }}>
                        {item.name || "N/A"}
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: "600", color: "#667eea" }}>
                        {item.quantity || 0}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#ff9800", fontWeight: "600" }}>
                        {item.low_stock_limit || 0}
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: "600", color: "#c62828" }}>
                        -{shortage}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "center" }}>
                        <span style={{
                          display: "inline-block",
                          background: alertColor,
                          color: "white",
                          padding: "6px 14px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: "600"
                        }}>
                          {alertText} ({percentage}%)
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}


              {/* LOW STOCK ALERT */}
              {lowStockProducts.length > 0 && (
                <div className="alert-section">
                  <div className="alert-box">
                    <h3>⚠️ Low Stock Alert</h3>
                    <p className="alert-subtitle">
                      {lowStockProducts.length} product(s) need reordering
                    </p>
                    <div className="alert-list">
                      {lowStockProducts.map((p) => (
                        <div key={p.id} className="alert-item">
                          <span className="alert-product">{p.name}</span>
                          <span className="alert-quantity">
                            {p.quantity} / {p.low_stock_limit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <div className="tab-content">
            <section className="products-section">
              <h2>📦 View Products</h2>

              <div className="section-header">
                <input
                  type="text"
                  placeholder="🔍 Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              {loading ? (
                <div className="loading">Loading products...</div>
              ) : filteredProducts.length === 0 ? (
                <div className="empty-state">No products found</div>
              ) : (
                <div className="table-wrapper">
                  <table className="products-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Product Name</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Low Stock Limit</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => {
                        const statusInfo = getStockStatus(
                          p.quantity,
                          p.low_stock_limit
                        );
                        const rowClass =
                          p.quantity < p.low_stock_limit ? "low-stock" : "";

                        return (
                          <tr key={p.id} className={rowClass}>
                            <td className="cell-id">{p.id}</td>
                            <td className="cell-name">{p.name}</td>
                            <td className="cell-quantity">{p.quantity}</td>
                            <td className="cell-price">
                              ₹{parseFloat(p.price).toFixed(2)}
                            </td>
                            <td className="cell-limit">{p.low_stock_limit}</td>
                            <td className="cell-status">
                              <span
                                className={`status-badge ${statusInfo.class}`}
                              >
                                {statusInfo.text}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* LOG TRANSACTION TAB */}
        {activeTab === "transactions" && (
          <div className="tab-content">
            <section className="transaction-section">
              <h2>📝 Log Transaction</h2>

              <div className="permission-notice">
                ℹ️ As an employee, you can only log stock movements (sales and
                restocks). Admins will review all transactions.
              </div>

              {!showTransactionForm ? (
                <button
                  className="toggle-form-btn"
                  onClick={() => setShowTransactionForm(true)}
                >
                  + Log New Transaction
                </button>
              ) : (
                <form className="transaction-form" onSubmit={handleAddTransaction}>
                  <h3>Log Stock Movement</h3>

                  {transactionError && (
                    <div className="form-error">{transactionError}</div>
                  )}
                  {transactionSuccess && (
                    <div className="form-success">{transactionSuccess}</div>
                  )}

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="product_id">Product *</label>
                      <select
                        id="product_id"
                        name="product_id"
                        value={transactionForm.product_id}
                        onChange={handleTransactionFormChange}
                        required
                      >
                        <option value="">Select a product</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.quantity})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="quantity_change">Quantity *</label>
                      <input
                        id="quantity_change"
                        name="quantity_change"
                        type="number"
                        min="1"
                        value={transactionForm.quantity_change}
                        onChange={handleTransactionFormChange}
                        placeholder="Enter quantity"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="type">Transaction Type *</label>
                      <select
                        id="type"
                        name="type"
                        value={transactionForm.type}
                        onChange={handleTransactionFormChange}
                      >
                        <option value="sale">Sale (Out)</option>
                        <option value="restock">Restock (In)</option>
                      </select>
                    </div>
                  </div>

                  <div className="transaction-form-actions">
                                        <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setShowTransactionForm(false)}
                    >
                      ✕ Cancel
                    </button>
                    <button type="submit" className="submit-btn">
                      ✅ Log Transaction
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}

        {/* TRANSACTION HISTORY TAB */}
        {/* TRANSACTION HISTORY TAB */}
        {activeTab === "history" && (
          <div className="tab-content">
            <section className="history-section">
              <div className="transactions-header-row">
                <h2>📋 Transaction History</h2>
                <button className="export-btn" onClick={handleExportTransactions}>
                  📥 Export CSV
                </button>
              </div>

              {loading ? (
                <div className="loading">Loading history...</div>
              ) : transactions.length === 0 ? (
                <div className="empty-state">No transactions yet</div>
              ) : (
                <div className="table-wrapper">
                  <table className="transactions-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>PRODUCT NAME</th>
                        <th>EMPLOYEE NAME</th>
                        <th>QUANTITY</th>
                        <th>TYPE</th>
                        <th>DATE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((t) => {
                        // Get product and user names from backend response
                        const productName = t.productName || t.productname || "Unknown Product";
                        const userName = t.userName || t.username || "Unknown User";
                        const quantity = Math.abs(t.quantity_change || t.quantitychange || 0);
                        
                        return (
                          <tr
                            key={t.id}
                            className={t.type === "sale" ? "tx-sale" : "tx-restock"}
                          >
                            <td className="cell-id">{t.id}</td>
                            <td className="cell-product-name">{productName}</td>
                            <td className="cell-employee-name">{userName}</td>
                            <td className="cell-quantity">
                              <span className={`quantity-badge ${t.type}`}>
                                {t.type === "sale" ? "-" : "+"}
                                {quantity}
                              </span>
                            </td>
                            <td className="cell-type">
                              <span className={`type-badge ${t.type}`}>
                                {t.type === "sale" ? "🛒 Sale" : "📥 Restock"}
                              </span>
                            </td>
                            <td className="cell-date">
                              {new Date(t.date || t.created_at).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

      </main>
    </div>
  );
};

export default EmployeeDashboard;

