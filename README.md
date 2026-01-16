# 📦 SmartStock Inventory Management System (Flask Version)

**Project**  
Developed by: Rayan Shaikmohammad

---

## 🎯 Project Overview

SmartStock is a full‑stack web-based inventory management system for small retail businesses. It provides real-time stock tracking, low‑stock email alerts, role‑based access control, and detailed transaction management, now powered by a **Flask + MySQL** backend and a **React (Vite)** frontend.

---

## ✨ Features

- ✅ **User Authentication**: JWT-based login using Flask‑JWT‑Extended (Admin & Employee roles)  
- ✅ **Inventory Management**: CRUD operations on products with live stock tracking  
- ✅ **Low‑Stock Alerts**: Automated Gmail email notifications when stock falls below threshold  
- ✅ **Transaction History**: Full audit trail for sales and restocks  
- ✅ **Role‑Based Access**: Admin-only management for products, users, and role changes  
- ✅ **CSV Export**: Export transaction history from the dashboard  
- ✅ **Promote/Demote Users**: Admins can change user roles (admin/employee)  
- ✅ **Real‑time Dashboard**: Overview with stats, low‑stock lists, and critical alerts  

---

## 🛠️ Tech Stack

### Frontend

- React.js (Vite)  
- React Router  
- CSS3 for styling  
- Fetch API for HTTP calls  

### Backend (Flask)

- Python 3  
- Flask  
- Flask‑SQLAlchemy  
- Flask‑CORS  
- Flask‑JWT‑Extended  
- MySQL (`mysql-connector-python`)  
- `smtplib` for Gmail email alerts  

---

## 📋 Prerequisites

- Node.js (v16 or higher)  
- Python 3.10+  
- MySQL Server 8+  
- Gmail account with **App Password** enabled (for email alerts)  

---

## 🚀 Setup Instructions

Assume project structure:

```text
smartstock/
├── client/          # React frontend
└── server/          # Flask backend (flask_app.py)

1️⃣ Clone / Open the Project
bash
cd smartstock
2️⃣ Backend Setup (Flask)
bash
cd server
2.1. Create virtual environment (optional but recommended)
bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/macOS
source venv/bin/activate
2.2. Install backend dependencies
bash
pip install flask flask-cors flask-sqlalchemy flask-jwt-extended python-dotenv mysql-connector-python
(Plus any extra libraries you added.)

2.3. Configure .env
Create server/.env:

text
# ========== EMAIL CONFIGURATION ==========
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_APP_PASSWORD=your_16_char_app_password
ADMIN_EMAIL=your_email@gmail.com

# ========== JWT SECRET ==========
JWT_SECRET=your_random_secret_key_here

# ========== DATABASE CONFIGURATION ==========
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smartstock_db
Gmail App Password

Go to https://myaccount.google.com/apppasswords

Enable 2‑Step Verification if needed

Create new app password for “SmartStock”

Copy the 16‑character password (no spaces) into EMAIL_APP_PASSWORD.

2.4. Create database and tables
bash
mysql -u root -p
Then in MySQL:

sql
CREATE DATABASE IF NOT EXISTS smartstock_db;
USE smartstock_db;

CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'employee',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  low_stock_limit INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  user_id INT NOT NULL,
  quantity_change INT NOT NULL,
  type ENUM('sale','restock') NOT NULL,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
2.5. Run Flask backend
From server/:

bash
python flask_app.py
Backend runs at:

text
http://localhost:5000
3️⃣ Frontend Setup (React)
Open another terminal:

bash
cd smartstock/client
npm install
Make sure the frontend uses the Flask API base URL (inside your config or Dashboard.jsx):

js
const API_URL = "http://localhost:5000";
Run frontend:

bash
npm run dev
Frontend runs at:

text
http://localhost:5173
👤 Default Login (Example)
Depending on how you seed data, you can either:

Insert an admin manually:

sql
INSERT INTO users (name, email, password, role)
VALUES ('Admin User', 'admin@example.com', '<bcrypt-hash>', 'admin');
or

Use the Signup page (/api/auth/signup), then update role to 'admin' in MySQL.

(You can recreate your previous test accounts like admin@example.com / admin123, zara@123 / zara123 if needed.)

📁 Project Structure
text
smartstock/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Dashboard, Login, etc.
│   │   ├── pages/
│   │   └── Dashboard.jsx   # Main dashboard logic
│   └── package.json
└── server/                 # Flask backend
    ├── flask_app.py        # Main server file (all routes)
    ├── .env                # Environment variables (not in git)
    └── requirements.txt    # (optional) pip dependencies
🔒 Security Notes
Never commit .env to Git (contains DB and email passwords).

Use a strong JWT_SECRET in production.

Use MySQL users with limited privileges in deployed environments.

Gmail App Password is scoped and safer than your real password.

📊 Database Schema (Flask Version)
users table
id (INT, PRIMARY KEY, AUTO_INCREMENT)

name (VARCHAR)

email (VARCHAR, UNIQUE)

password (VARCHAR, hashed with bcrypt)

role (VARCHAR: 'admin' or 'employee')

created_at (TIMESTAMP)

products table
id (INT, PRIMARY KEY, AUTO_INCREMENT)

name (VARCHAR)

quantity (INT)

price (DECIMAL)

low_stock_limit (INT)

created_at (TIMESTAMP)

transactions table
id (INT, PRIMARY KEY, AUTO_INCREMENT)

product_id (INT, FOREIGN KEY → products.id)

user_id (INT, FOREIGN KEY → users.id)

quantity_change (INT, negative for sales, positive for restock)

type (ENUM: 'sale', 'restock')

date (TIMESTAMP)

📧 Low‑Stock Email Alerts
Implemented inside create_transaction in flask_app.py.

After each sale or restock:

Product quantity is updated in products.

If quantity < low_stock_limit, Flask calls send_low_stock_email(product) using Gmail SMTP.

Emails are sent from EMAIL_USER to ADMIN_EMAIL with product name, current stock, minimum required, shortage, and stock percentage.

Email Troubleshooting
Check Flask console for "Failed to send low-stock email" messages.

Verify EMAIL_USER, EMAIL_APP_PASSWORD, and Gmail App Password in .env.

Confirm 2‑Step Verification and App Password are correctly configured.

🐛 General Troubleshooting
Email not sending?

Confirm .env email values are correct.

Check Flask logs for SMTP errors.

401 Unauthorized on protected routes?

Login must store JWT as:

js
localStorage.setItem("token", data.access_token);
Requests must include:

text
Authorization: Bearer <token>
CORS errors (“blocked by CORS policy”)?

Backend must be running on http://localhost:5000.

Flask‑CORS is configured for origins http://localhost:5173 and http://127.0.0.1:5173.

Database connection issues?

Verify MySQL is running and credentials in .env match.

Check that smartstock_db exists and tables are created.

📝 Features by Milestone
✅ Milestone 1: Authentication & Role Management (Flask + JWT)

✅ Milestone 2: Product & Inventory Management (Flask + MySQL)

✅ Milestone 3: Low‑Stock Alerts & Gmail Notifications (Flask email)

✅ Milestone 4: Transaction History, Filters & CSV Export

✅ Milestone 5: Reports, Alerts, and Admin User Management

📧 Contact
Rayan Shaikmohammad
Final Year BTech Student
Email: rayanshaikmohammad786@gmail.com

📄 License
This project is for academic purposes only.

🙏 Thank you for reviewing my project!