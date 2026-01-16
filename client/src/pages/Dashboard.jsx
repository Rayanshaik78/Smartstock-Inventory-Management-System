import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [formData, setFormData] = useState({
    product_id: "",
    quantity_change: "",
    type: "sale",
  });
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("overview"); // overview | products | transactions
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null); // null = add mode
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    quantity: "",
    unit_price: "",
    low_stock_limit: "",
  });
  const [productFormError, setProductFormError] = useState("");
  const [productFormSuccess, setProductFormSuccess] = useState("");
  // Add these new state variables
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [criticalAlerts, setCriticalAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  // Transaction filters
  const [transactionFilters, setTransactionFilters] = useState({
    startDate: "",
    endDate: "",
    type: "all",
    productName: ""
  });




  const API_URL = "http://localhost:5000";

  useEffect(() => {
    // ✅ FIX 1: Check token instead of currentUser
    const token = localStorage.getItem("token");
    if (!token) {
      console.log("❌ No token found, redirecting to login");
      navigate("/login");
      return;
    }

    // ✅ FIX 2: Get user info from localStorage
    const userName = localStorage.getItem("userName");
    const userEmail = localStorage.getItem("userEmail");
    const userRole = localStorage.getItem("userRole");
    const userId = localStorage.getItem("userId");

    setCurrentUser({
      id: userId,
      name: userName,
      email: userEmail,
      role: userRole,
    });

    console.log("✅ User authenticated:", { name: userName, role: userRole });

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        // Fetch products (no token needed)
        const productsRes = await fetch(`${API_URL}/api/products`);
        if (!productsRes.ok) {
          throw new Error(`Products API error: ${productsRes.status}`);
        }

        const productsData = await productsRes.json();
        if (Array.isArray(productsData)) {
          setProducts(productsData);
          console.log(`✅ Fetched ${productsData.length} products`);
        } else {
          setProducts([]);
          console.error("Products data is not an array");
        }

        // Fetch transactions (no token needed)
        try {
          const transactionsRes = await fetch(`${API_URL}/api/transactions`);
          if (transactionsRes.ok) {
            const transactionsData = await transactionsRes.json();
            if (Array.isArray(transactionsData)) {
              setTransactions(transactionsData);
              console.log(`✅ Fetched ${transactionsData.length} transactions`);
            }
          }
        } catch (txErr) {
          console.warn("⚠️ Transactions fetch warning:", txErr.message);
          setTransactions([]);
        }
        // Fetch users for name mapping
        // Fetch users for name mapping in transactions
        try {
          const token = localStorage.getItem('token');
          if (token) {
            const usersRes = await fetch(`${API_URL}/api/admin/users`, {
              headers: { 
                'Authorization': `Bearer ${token}` 
              }
            });
            
            if (usersRes.ok) {
              const usersData = await usersRes.json();
              console.log('📊 Raw users response:', usersData); // DEBUG: Log the actual response
              
              if (Array.isArray(usersData) && usersData.length > 0) {
                setUsers(usersData);
                console.log(`✅ Loaded ${usersData.length} users for transaction display`);
                console.log('Sample user:', usersData[0]); // DEBUG: Check user structure (id, name fields)
              } else {
                console.warn('⚠️ Users data is empty or not an array');
                setUsers([]);
              }
            } else {
              console.error('❌ Users API error:', usersRes.status, usersRes.statusText);
              setUsers([]);
            }
          } else {
            console.warn('⚠️ No token found in localStorage');
            setUsers([]);
          }
        } catch (userErr) {
          console.error('❌ Failed to fetch users:', userErr);
          setUsers([]);
        }



        // ✅ NEW: Fetch low-stock alerts
        try {
          const token = localStorage.getItem("token");
          const alertsRes = await fetch(`${API_URL}/api/alerts`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (alertsRes.ok) {
            const alertsData = await alertsRes.json();
            if (Array.isArray(alertsData)) {
              setLowStockAlerts(alertsData);
              console.log(`✅ Fetched ${alertsData.length} low-stock alerts`);
            }
          }
        } catch (alertsErr) {
          console.warn("⚠️ Alerts fetch warning:", alertsErr.message);
          setLowStockAlerts([]);
        }

        // ✅ NEW: Fetch critical alerts
        try {
          const token = localStorage.getItem("token");
          const criticalRes = await fetch(`${API_URL}/api/critical-alerts`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (criticalRes.ok) {
            const criticalData = await criticalRes.json();
            if (Array.isArray(criticalData)) {
              setCriticalAlerts(criticalData);
              console.log(`🚨 Found ${criticalData.length} critical alerts`);
            }
          }
        } catch (criticalErr) {
          console.warn("⚠️ Critical alerts fetch warning:", criticalErr.message);
          setCriticalAlerts([]);
        }

      } catch (err) {
        console.error("❌ Failed to fetch products:", err);
        setError(`Error loading products: ${err.message}`);
        setProducts([]);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  const handleLogout = () => {
    // ✅ FIX 3: Clear all stored user data
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userRole");
    localStorage.removeItem("currentUser");
    console.log("✅ Logged out successfully");
    navigate("/login");
  };

  const handleFormChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!formData.product_id || !formData.quantity_change) {
      setFormError("Please fill in all fields");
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
          productid: parseInt(formData.product_id, 10),
          quantitychange: parseInt(formData.quantity_change, 10),
          type: formData.type,
        }),
      });

      const responseData = await res.json();

      if (res.ok) {
        setFormSuccess("✅ Transaction recorded successfully!");
        setFormData({ product_id: "", quantity_change: "", type: "sale" });
        setTimeout(() => setFormSuccess(""), 3000);

        // refresh products & transactions as you already do
      } else {
        setFormError(responseData.message || "Failed to record transaction");
      }
    } catch (err) {
      console.error("❌ Failed to add transaction:", err);
      setFormError(`Error: ${err.message}`);
    }
  };


    const handleDeleteProduct = async (productId) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/api/products/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to delete product");
        return;
      }

      // Remove from UI
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err) {
      console.error("❌ Failed to delete product:", err);
      alert("Error deleting product");
    }
  };
  const openAddProductForm = () => {
    setEditingProduct(null);
    setProductForm({
      name: "",
      category: "",
      quantity: "",
      unit_price: "",
      low_stock_limit: "",
    });
    setProductFormError("");
    setProductFormSuccess("");
    setShowProductForm(true);
  };

  const openEditProductForm = (p) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name || "",
      quantity: String(p.quantity || ""),
      unit_price: String(p.unit_price || p.price || ""),
      low_stock_limit: String(p.low_stock_limit || ""),
    });
    setProductFormError("");
    setProductFormSuccess("");
    setShowProductForm(true);
  };

  const handleProductFormChange = (e) => {
    const { name, value } = e.target;
    setProductForm((prev) => ({ ...prev, [name]: value, }));
  };

  const handleSaveProduct = async (e) => {
  e.preventDefault();
  setProductFormError("");
  setProductFormSuccess("");

  const { name, quantity, unit_price, low_stock_limit, category } = productForm;

  if (!name || !quantity || !unit_price || !low_stock_limit) {
    setProductFormError("Please fill in all required fields");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const method = editingProduct ? "PUT" : "POST";
    const url = editingProduct
      ? `${API_URL}/api/products/${editingProduct.id}`
      : `${API_URL}/api/products`;

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: name.trim(),
        quantity: parseInt(quantity, 10),
        unit_price: parseFloat(unit_price),
        low_stock_limit: parseInt(low_stock_limit, 10),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setProductFormError(data.message || "Failed to save product");
      console.error("API Error:", data);
      return;
    }

    setProductFormSuccess(editingProduct ? "Product updated!" : "Product added!");
    
    // Refresh products list
    const productsRes = await fetch(`${API_URL}/api/products`);
    const productsData = await productsRes.json();
    if (Array.isArray(productsData)) setProducts(productsData);

    setTimeout(() => {
      setShowProductForm(false);
      setEditingProduct(null);
    }, 1500);
  } catch (err) {
    console.error("❌ Failed to save product:", err);
    setProductFormError("Error saving product: " + err.message);
  }
};




    const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      setUsersError("");
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/api/admin/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to load users");
      }

      if (Array.isArray(data)) {
        setUsers(data);
      } else {
        setUsers([]);
      }
    } catch (err) {
      console.error("❌ Failed to fetch users:", err);
      setUsersError(err.message);
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to remove this user?")) return;

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/api/admin/users/${userId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to remove user");
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      console.error("❌ Failed to delete user:", err);
      alert("Error deleting user");
    }
  };

  // Add this function after handleDeleteUser
  const handlePromoteUser = async (userId, currentRole) => {
    const newRole = currentRole === "admin" ? "employee" : "admin";
    const action = newRole === "admin" ? "promote to Admin" : "demote to Employee";
    if (!window.confirm(`Are you sure you want to ${action}?`)) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/users/${userId}/role`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),   // ✅ send object, not raw string
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to update user role");
        return;
      }

      // Update state
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      alert(`User successfully ${newRole === "admin" ? "promoted" : "demoted"}!`);
    } catch (err) {
      console.error("Failed to update user role:", err);
      alert("Error updating user role");
    }
  };

    const getCategoryNumber = (name) => {
    const n = (name || "").toLowerCase();

    if (n === "clothing") return 1;
    if (n === "electronics") return 2;
    if (n === "furniture") return 3;
    if (n === "groceries") return 4;
    if (n === "rice 5kg") return 5;
    if (n === "toys") return 6;

    return "-";
  };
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

  const handleExportTransactions = () => {
  if (!transactions || transactions.length === 0) {
    alert('No transactions to export');
    return;
  }

  // Define CSV header as an ARRAY
  const header = ['ID', 'Product Name', 'Employee Name', 'Quantity', 'Type', 'Date'];
  
  // Build rows with mapped product and user names
  const rows = transactions.map(t => {
    // Get product name from products array
    const product = products.find(p => String(p.id) === String(t.productid));
    const productName = product ? product.name : 'Unknown Product';
    
    // Get user name from users array
    const user = users.find(u => String(u.id) === String(t.userid));
    const userName = user ? user.name : 'Unknown User';
    
    // Get the quantity with proper sign
    const quantity = t.type === 'sale' ? `-${Math.abs(t.quantitychange || 0)}` : `+${Math.abs(t.quantitychange || 0)}`;
    
    // Format date
    const dateValue = t.date || t.createdAt || t.createdat || '';
    const dateStr = dateValue ? new Date(dateValue).toLocaleString('en-IN') : 'N/A';
    
    // Return array with all values
    return [
      String(t.id),
      productName,
      userName,
      quantity,
      t.type || 'N/A',
      dateStr
    ];
  });
  
  // Create CSV content - now both header and rows are arrays
  const csvContent = [header, ...rows]
    .map(row => 
      row.map(value => {
        // Convert to string and escape quotes
        const stringValue = String(value ?? '');
        // If value contains comma, newline, or quote, wrap in quotes
        if (stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('"')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')
    )
    .join('\n');
  
  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  
  // Create filename with timestamp
  const now = new Date();
  const timestamp = now.toISOString().slice(0, 19).replace(/T/g, '_').replace(/:/g, '-');
  link.download = `transactions-${timestamp}.csv`;
  
  // Trigger download
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  console.log('CSV export completed successfully!');
};



  // ============= HELPER FUNCTIONS FOR TRANSACTION DISPLAY =============
  
  // Get product name from product ID
  const getProductName = (productId) => {
    const product = products.find(p => p.id === productId);
    return product ? product.name : 'Unknown Product';
  };

  // Get user name from user ID
  const getUserName = (userId) => {
  if (!userId) return 'No user ID';
  
  const user = users.find(u => {
    return String(u.id) === String(userId); // Convert both to string
  });
  
  if (user) {
    // Try multiple field names
    return user.name || user.username || user.fullName || 'Unknown User';
  }
  
  return 'No user';
};


  // Format date properly
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return '—';
    }
  };

  // ============= END HELPER FUNCTIONS =============

  if (!currentUser) return null;

  // ===== DEBUG: Log state data =====
  console.log('=== Dashboard State Debug ===');
  console.log('Products count:', products.length);
  console.log('Transactions count:', transactions.length);
  console.log('Users count:', users.length);
  console.log('First product:', products[0]);
  console.log('First transaction:', transactions[0]);
  console.log('First user:', users[0]);
  console.log('===========================');


  const lowStockProducts = products.filter(
    (p) => p.quantity < p.low_stock_limit
  );

  const totalProducts = products.length;
  const lowStockCount = lowStockProducts.length;
  const totalInventoryValue = products.reduce((sum, p) => {
    const price = parseFloat(p.unit_price || p.price || 0);
    const quantity = parseInt(p.quantity || 0);
    return sum + price * quantity;
  }, 0);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const handleApplyTransactionFilters = async () => {
  try {
    const token = localStorage.getItem("token");
    
    // Check if any filter is applied
    const hasFilters = 
      transactionFilters.startDate ||
      transactionFilters.endDate ||
      (transactionFilters.type && transactionFilters.type !== "all") ||
      transactionFilters.productName;

    console.log("🔍 Applying filters:", {
      startDate: transactionFilters.startDate,
      endDate: transactionFilters.endDate,
      type: transactionFilters.type,
      productName: transactionFilters.productName,
      hasFilters
    });

    if (!hasFilters) {
      alert("Please select at least one filter!");
      return;
    }

    const params = new URLSearchParams();
    
    if (transactionFilters.startDate) {
      params.append("startDate", transactionFilters.startDate);
    }
    if (transactionFilters.endDate) {
      params.append("endDate", transactionFilters.endDate);
    }
    if (transactionFilters.type && transactionFilters.type !== "all") {
      params.append("type", transactionFilters.type);
    }
    if (transactionFilters.productName) {
      params.append("productName", transactionFilters.productName);
    }

    const url = `${API_URL}/api/transactions/filter?${params}`;
    console.log("📡 Fetching from:", url);

    const res = await fetch(url, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });

    console.log("📊 Response status:", res.status);

    if (!res.ok) {
      throw new Error(`Server returned ${res.status}`);
    }

    const data = await res.json();
    console.log("📦 Filtered data received:", data);
    
    if (Array.isArray(data)) {
      setTransactions(data);
      console.log("✅ Filtered:", data.length, "transactions");
      
      if (data.length === 0) {
        alert("No transactions found matching your filters.");
      }
    } else {
      console.error("❌ Data is not an array:", data);
    }
  } catch (err) {
    console.error("❌ Failed to filter transactions:", err);
    alert("Error filtering transactions. Please try again.");
  }
};

const handleResetFilters = async () => {
  // Reset filter state
  setTransactionFilters({
    startDate: "",
    endDate: "",
    type: "all",
    productName: ""
  });

  console.log("🔄 Resetting filters and fetching all transactions");

  // Refetch all transactions
  try {
    const res = await fetch(`${API_URL}/api/transactions`);
    
    if (!res.ok) {
      throw new Error(`Server returned ${res.status}`);
    }
    
    const data = await res.json();
    
    if (Array.isArray(data)) {
      setTransactions(data);
      console.log("✅ Reset complete. Loaded", data.length, "transactions");
    }
  } catch (err) {
    console.error("❌ Failed to reset filters:", err);
    alert("Error loading transactions. Please refresh the page.");
  }
};




  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>📦 SmartStock Dashboard</h1>
          <div className="header-right">
            <span className="user-info">
              👤 {currentUser.name || "User"}{" "}
              <span className="role-badge">
                {(currentUser.role || "employee").toUpperCase()}
              </span>
            </span>
            <button className="logout-btn" onClick={handleLogout}>
              🚪 Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
  {/* Tab buttons */}
  <div className="tab-buttons">
    <button
      className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
      onClick={() => setActiveTab("overview")}
    >
      Overview
    </button>
    <button
      className={`tab-btn ${activeTab === "products" ? "active" : ""}`}
      onClick={() => setActiveTab("products")}
    >
      Products
    </button>
    <button
      className={`tab-btn ${activeTab === "transactions" ? "active" : ""}`}
      onClick={() => setActiveTab("transactions")}
    >
      Transactions
    </button>
    {currentUser.role === "admin" && (
    <button
      className={`tab-btn ${activeTab === "users" ? "active" : ""}`}
      onClick={() => {
        setActiveTab("users");
        fetchUsers();   // function you added earlier
      }}
    >
      Manage Users
    </button>
  )}
  </div>

  {error && (
    <div className="error-banner">
      <p>❌ {error}</p>
    </div>
  )}

        {activeTab === "overview" && (
          <div className="tab-content">
            <section className="stats-section">
              <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h4>Total Products</h4>
                <p className="stat-value">{totalProducts}</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">⚠️</div>
              <div className="stat-content">
                <h4>Low Stock Items</h4>
                <p className="stat-value">{lowStockCount}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">💰</div>
              <div className="stat-content">
                <h4>Inventory Value</h4>
                <p className="stat-value">₹{totalInventoryValue.toFixed(2)}</p>
              </div>
            </div>

            <div className="stat-card">
                <div className="stat-icon">📝</div>
                <div className="stat-content">
                  <h4>Total Transactions</h4>
                  <p className="stat-value">{transactions.length}</p>
                </div>
              </div>
            </section>

            {/* ===================== CRITICAL ALERTS BANNER ===================== */}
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
                        <button
                          style={{
                            background: "#fff",
                            color: "#ff4444",
                            border: "none",
                            padding: "8px 16px",
                            borderRadius: "6px",
                            fontWeight: "600",
                            cursor: "pointer",
                            fontSize: "12px"
                          }}
                          onClick={() => {
                            // TODO: Implement reorder functionality
                            alert(`Reorder for ${item.name} - Contact Supplier`);
                          }}
                        >
                          📦 Reorder Now
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ===================== LOW STOCK ALERTS TABLE ===================== */}
              {lowStockAlerts && lowStockAlerts.length > 0 && (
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
                          <th style={{ padding: "16px", textAlign: "center", fontWeight: "600" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lowStockAlerts.map((item) => {
                          // ✅ Calculate percentage safely
                          const percentage = item.low_stock_limit > 0 
                            ? Math.round((item.quantity / item.low_stock_limit) * 100)
                            : 0;
                          
                          // ✅ Calculate shortage safely
                          const shortage = Math.max(0, item.low_stock_limit - item.quantity);
                          
                          // ✅ Determine alert color & text
                          let alertColor = "#ffb300";
                          let alertText = "⚡ LOW STOCK";
                          
                          if (percentage < 25) {
                            alertColor = "#ff4444";
                            alertText = "🚨 CRITICAL";
                          } else if (percentage < 50) {
                            alertColor = "#ff9800";
                            alertText = "⚠️ WARNING";
                          }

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
                              <td style={{ padding: "14px 16px", textAlign: "center" }}>
                                <button
                                  style={{
                                    background: "#4caf50",
                                    color: "white",
                                    border: "none",
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                    fontWeight: "600"
                                  }}
                                  onClick={() => alert(`Reorder ${item.name}`)}
                                >
                                  📦 Reorder
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
        
           {lowStockProducts.length > 0 && (
             <section className="alert-section">
               <div className="alert-box">
                 <h3>⚠️ Low Stock Alert</h3>
                 <p className="alert-subtitle">
                   {lowStockCount} product(s) below minimum stock level
                 </p>
                 <div className="alert-list">
                   {lowStockProducts.slice(0, 5).map((p) => (
                   <div key={p.id} className="alert-item">
                     <span className="alert-product">{p.name}</span>
                     <span className="alert-quantity">
                       {p.quantity}/{p.low_stock_limit} units
                     </span>
                   </div>
                 ))}
                 {lowStockProducts.length > 5 && (
                   <p className="alert-more">
                     +{lowStockProducts.length - 5} more items need restocking
                   </p>
                 )}
               </div>
              </div>
            </section>
          )}
        </div>
        )}
       {activeTab === "products" && (
        <div className="tab-content">
        <section className="products-section">
          <h2>📦 Products Inventory</h2>
          <div className="section-header products-header-row">
            <input
              type="text"
              placeholder="🔍 Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {currentUser.role === "admin" && (
              <button className="add-product-btn" onClick={openAddProductForm}>
                + Add Product
              </button>
            )}
          </div>

          {/* ✅ FORM APPEARS FIRST (BEFORE TABLE) */}
          {showProductForm && currentUser.role === "admin" && (
            <div className="product-form-wrapper">
              <form className="product-form" onSubmit={handleSaveProduct}>
                <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>

                {productFormError && (
                  <div className="form-error">{productFormError}</div>
                )}
                {productFormSuccess && (
                  <div className="form-success">{productFormSuccess}</div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="name">Product Name *</label>
                    <input
                      id="name"
                      name="name"
                      value={productForm.name}
                      onChange={handleProductFormChange}
                      placeholder="Enter product name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="category">Category</label>
                    <input
                      id="category"
                      name="category"
                      value={productForm.category}
                      onChange={handleProductFormChange}
                      placeholder="Enter category"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="quantity">Quantity *</label>
                    <input
                      id="quantity"
                      name="quantity"
                      type="number"
                      min="0"
                      value={productForm.quantity}
                      onChange={handleProductFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="unit_price">Price (₹) *</label>
                    <input
                      id="unit_price"
                      name="unit_price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={productForm.unit_price}
                      onChange={handleProductFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="low_stock_limit">Low Stock Limit *</label>
                    <input
                      id="low_stock_limit"
                      name="low_stock_limit"
                      type="number"
                      min="0"
                      value={productForm.low_stock_limit}
                      onChange={handleProductFormChange}
                      required
                    />
                  </div>
                </div>

                <div className="product-form-actions">
                  <button
                    type="button"
                    className="cancel-product-btn"
                    onClick={() => {
                      setShowProductForm(false);
                      setEditingProduct(null);
                    }}
                  >
                    ✕ Cancel
                  </button>
                  <button type="submit" className="save-product-btn">
                    ✅ Save
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ✅ TABLE APPEARS SECOND */}
          {loading ? (
            <div className="loading">⏳ Loading products...</div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <p>❌ No products found</p>
              <p className="empty-hint">
                Check if CSV is imported: http://localhost:5000/api/products
              </p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="products-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Low Stock Limit</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const isLowStock = p.quantity < p.low_stock_limit;
                    const statusClass = isLowStock ? "low-stock" : "in-stock";
                    const statusText = isLowStock ? "⚠️ Low Stock" : "✓ In Stock";
                    const price = parseFloat(p.unit_price || p.price || 0);

                    return (
                      <tr key={p.id} className={statusClass}>
                        <td className="cell-id">{p.id}</td>
                        <td className="cell-name">{p.name}</td>
                        <td className="cell-category">{getCategoryNumber(p.name)}</td>
                        <td className="cell-quantity">{p.quantity}</td>
                        <td className="cell-price">₹{price.toFixed(2)}</td>
                        <td className="cell-limit">{p.low_stock_limit}</td>
                        <td className="cell-status">
                          <span className={`status-badge ${statusClass}`}>
                            {statusText}
                          </span>
                        </td>
                        <td>
                          {currentUser.role === "admin" && (
                            <div className="product-actions">
                              <button
                                className="edit-product-btn"
                                onClick={() => openEditProductForm(p)}
                              >
                                ✏ Edit
                              </button>
                              <button
                                className="delete-product-btn"
                                onClick={() => handleDeleteProduct(p.id)}
                              >
                                🗑 Remove
                              </button>
                            </div>
                          )}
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

       {activeTab === "transactions" && (
          <div className="tab-content">
            <section className="transactions-section">
              <div className="transactions-header-row">
                <h2>📝 Transaction Management</h2>
                <button
                  className="export-btn"
                  onClick={handleExportTransactions}
                >
                  ⬇ Export CSV
                </button>
              </div>

              {/* ===================== FILTERS SECTION ===================== */}
              <div style={{
                background: "#f5f7fa",
                padding: "20px",
                borderRadius: "12px",
                marginBottom: "24px",
                border: "2px solid #667eea"
              }}>
                <h3 style={{ margin: "0 0 16px 0", color: "#333" }}>🔍 Filter Transactions</h3>
                
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "16px",
                  marginBottom: "16px"
                }}>
                  {/* Date From */}
                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#333" }}>
                      From Date
                    </label>
                    <input
                      type="date"
                      value={transactionFilters.startDate}
                      onChange={(e) => setTransactionFilters({...transactionFilters, startDate: e.target.value})}
                      style={{
                        width: "100%",
                        padding: "10px",
                        border: "2px solid #e0e0e0",
                        borderRadius: "6px",
                        fontSize: "14px"
                      }}
                    />
                  </div>

                  {/* Date To */}
                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#333" }}>
                      To Date
                    </label>
                    <input
                      type="date"
                      value={transactionFilters.endDate}
                      onChange={(e) => setTransactionFilters({...transactionFilters, endDate: e.target.value})}
                      style={{
                        width: "100%",
                        padding: "10px",
                        border: "2px solid #e0e0e0",
                        borderRadius: "6px",
                        fontSize: "14px"
                      }}
                    />
                  </div>

                  {/* Transaction Type */}
                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#333" }}>
                      Transaction Type
                    </label>
                    <select
                      value={transactionFilters.type}
                      onChange={(e) => setTransactionFilters({...transactionFilters, type: e.target.value})}
                      style={{
                        width: "100%",
                        padding: "10px",
                        border: "2px solid #e0e0e0",
                        borderRadius: "6px",
                        fontSize: "14px",
                        color: "#000",
                        backgroundColor: "#fff"
                      }}
                    >
                      <option value="all">All Types</option>
                      <option value="sale">📤 Sale</option>
                      <option value="restock">📥 Restock</option>
                    </select>
                  </div>

                  {/* Product Name */}
                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#333" }}>
                      Product Name
                    </label>
                    <input
                      type="text"
                      placeholder="Search product..."
                      value={transactionFilters.productName}
                      onChange={(e) => setTransactionFilters({...transactionFilters, productName: e.target.value})}
                      style={{
                        width: "100%",
                        padding: "10px",
                        border: "2px solid #e0e0e0",
                        borderRadius: "6px",
                        fontSize: "14px"
                      }}
                    />
                  </div>
                </div>

                {/* Filter Buttons */}
                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    onClick={handleApplyTransactionFilters}
                    style={{
                      background: "#667eea",
                      color: "white",
                      border: "none",
                      padding: "10px 24px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontWeight: "600",
                      fontSize: "14px"
                    }}
                  >
                    🔍 Apply Filters
                  </button>
                  <button
                    onClick={handleResetFilters}
                    style={{
                      background: "#e5e7eb",
                      color: "#374151",
                      border: "none",
                      padding: "10px 24px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontWeight: "600",
                      fontSize: "14px"
                    }}
                  >
                    ✕ Reset Filters
                  </button>
                </div>
              </div>

              {currentUser.role === "admin" && (
                <div className="transaction-form-container">
                  <button
                    className="toggle-form-btn"
                    onClick={() => {
                      setShowTransactionForm(!showTransactionForm);
                      setFormError("");
                      setFormSuccess("");
                    }}
                  >
                    {showTransactionForm ? "✕ Cancel" : "+ New Transaction"}
                  </button>

                  {showTransactionForm && (
                    <form className="transaction-form" onSubmit={handleAddTransaction}>
                      <h3>Record Inventory Transaction</h3>

                      {formError && <div className="form-error">{formError}</div>}
                      {formSuccess && (
                        <div className="form-success">{formSuccess}</div>
                      )}

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="product_id">Product *</label>
                          <select
                            id="product_id"
                            name="product_id"
                            value={formData.product_id}
                            onChange={handleFormChange}
                            required
                          >
                            <option value="">-- Select Product --</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} (Current: {p.quantity})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label htmlFor="type">Transaction Type *</label>
                          <select
                            id="type"
                            name="type"
                            value={formData.type}
                            onChange={handleFormChange}
                          >
                            <option value="sale">📤 Sale</option>
                            <option value="restock">📥 Restock</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <label htmlFor="quantity_change">Quantity *</label>
                          <input
                            id="quantity_change"
                            type="number"
                            name="quantity_change"
                            value={formData.quantity_change}
                            onChange={handleFormChange}
                            placeholder="Enter quantity"
                            min="1"
                            required
                          />
                        </div>
                      </div>

                      <button type="submit" className="submit-btn">
                        ✓ Record Transaction
                      </button>
                    </form>
                  )}
                </div>
              )}

              {currentUser.role === "employee" && (
                <div className="permission-notice">
                  <p>👤 Only administrators can record transactions</p>
                </div>
              )}

              {/* ===================== ENHANCED TRANSACTION TABLE ===================== */}
              <div className="transaction-history">
                <h3>📋 Transaction History ({transactions.length})</h3>
                {transactions.length === 0 ? (
                  <div className="empty-state">
                    <p>No transactions found</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table className="transactions-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Product Name</th>
                          <th>Employee Name</th>
                          <th>Quantity</th>
                          <th>Type</th>
                          <th>Date & Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map(t => {
                          // Backend already provides productName and userName - use them directly!
                        const productName = t.productName || t.product_name || `Product #${t.productid}`;
                        const userName = t.userName || t.user_name || `User #${t.userid}`;

                        // Get the actual quantity_change value (already has +/- from backend)
                        const quantityChange = t.quantitychange || 0;

                        // Format date
                        const transactionDate = t.date || t.createdAt
                          ? new Date(t.date || t.createdAt).toLocaleString("en-IN", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true
                            })
                          : "N/A";
                        // Determine row background based on transaction type
                        const rowBgClass = t.type === 'restock' 
                          ? 'bg-green-50 border-l-4 border-green-500' 
                          : 'bg-red-50 border-l-4 border-red-500';
                        return (
                          <tr key={t.id} className={`tx-${t.type} ${rowBgClass}`}>
                            <td className="cell-transaction-id">{t.id}</td>
                            <td className="cell-product-name">{productName}</td>
                            <td className="cell-employee-name">{userName}</td>
                            <td className="cell-quantity-change">
                              <span style={{
                                color: t.type === 'sale' ? '#d32f2f' : '#2e7d32',
                                fontWeight: 600,
                                fontSize: '14px'
                              }}>
                                {t.type === 'sale' ? '-' : '+'}
                                {Math.abs(quantityChange)}
                              </span>
                            </td>
                            <td className="cell-transaction-type">
                              <span className={`transaction-type-badge ${t.type}`}>
                                {t.type === "sale" ? "🛒 Sale" : "📦 Restock"}
                              </span>
                            </td>
                            <td className="cell-transaction-date">{transactionDate}</td>
                          </tr>
                        );
                        })}
                      </tbody>

                    </table>
                  </div>
                  )}
                </div>
              </section>
            </div>
          )}
                                               

        {activeTab === "users" && currentUser.role === "admin" && (
        <div className="tab-content">
          <section className="users-section">
            <h2>👥 Manage Users</h2>

            {usersError && (
              <div className="error-banner">
                <p>❌ {usersError}</p>
              </div>
            )}

            {usersLoading ? (
              <div className="loading">⏳ Loading users...</div>
            ) : users.length === 0 ? (
              <div className="empty-state">
                <p>No users found</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.id}</td>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`role-chip ${u.role}`}>
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          {u.created_at 
                            ? new Date(u.created_at).toLocaleString("en-IN", { 
                                year: 'numeric', 
                                month: 'short', 
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : "—"}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button 
                              className="promote-user-btn" 
                              onClick={() => handlePromoteUser(u.id, u.role)}
                              style={{
                                background: u.role === 'employee' ? '#4caf50' : '#ff9800',
                                color: 'white',
                                border: 'none',
                                padding: '6px 12px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '600'
                              }}
                            >
                              {u.role === 'employee' ? '↑ Promote' : '↓ Demote'}
                            </button>
                            <button 
                              className="remove-user-btn" 
                              onClick={() => handleDeleteUser(u.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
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

export default Dashboard;

