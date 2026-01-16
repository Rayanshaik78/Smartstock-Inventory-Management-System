from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required,
    get_jwt_identity, get_jwt
)
from dotenv import load_dotenv
from urllib.parse import quote_plus
from sqlalchemy import text
from flask_jwt_extended import create_access_token
from flask_jwt_extended import get_jwt_identity, jwt_required
import bcrypt
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart


# ===== LOAD ENV =====
load_dotenv()

app = Flask(__name__)
CORS(
    app,
    resources={r"/api/*": {
        "origins": ["http://localhost:5173", "http://127.0.0.1:5173"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
    }},
    supports_credentials=True,
)

# ===== EMAIL CONFIG (GMAIL) =====
EMAIL_SERVICE = os.getenv("EMAIL_SERVICE", "gmail")
EMAIL_USER = os.getenv("EMAIL_USER")
EMAIL_APP_PASSWORD = os.getenv("EMAIL_APP_PASSWORD")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", EMAIL_USER)

print("📧 Email config:")
print("  User:", EMAIL_USER)
print("  Admin:", ADMIN_EMAIL)

def send_low_stock_email(product):
    """
    product = dict with keys: id, name, quantity, low_stock_limit, price
    """
    if not EMAIL_USER or not EMAIL_APP_PASSWORD or not ADMIN_EMAIL:
        print("⚠️ Email not configured; skipping low-stock alert")
        return False

    subject = f"⚠️ Low Stock Alert - {product['name']}"
    shortage = product["low_stock_limit"] - product["quantity"]
    stock_percentage = round(
        (product["quantity"] / product["low_stock_limit"]) * 100, 2
    ) if product["low_stock_limit"] else 0

    html = f"""
    <html>
      <body>
        <h2>Low Stock Alert</h2>
        <p>The following product is below its minimum stock level:</p>
        <ul>
          <li><strong>Product:</strong> {product['name']} (ID: {product['id']})</li>
          <li><strong>Current stock:</strong> {product['quantity']}</li>
          <li><strong>Minimum required:</strong> {product['low_stock_limit']}</li>
          <li><strong>Shortage:</strong> {shortage}</li>
          <li><strong>Stock level:</strong> {stock_percentage}%</li>
        </ul>
        <p>Please reorder soon to avoid stockout.</p>
      </body>
    </html>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = EMAIL_USER
    msg["To"] = ADMIN_EMAIL
    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login(EMAIL_USER, EMAIL_APP_PASSWORD)
            server.sendmail(EMAIL_USER, ADMIN_EMAIL, msg.as_string())
        print(f"✅ Low-stock email sent for product {product['name']} to {ADMIN_EMAIL}")
        return True
    except Exception as e:
        print("❌ Failed to send low-stock email:", str(e))
        return False


# ===== DB CONFIG (MySQL) =====
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "smartstock_db")

encoded_password = quote_plus(DB_PASSWORD)

app.config["SQLALCHEMY_DATABASE_URI"] = (
    f"mysql+mysqlconnector://{DB_USER}:{encoded_password}@{DB_HOST}/{DB_NAME}"
)
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False



# ===== JWT CONFIG =====
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET", "your_secret_key_change_this")

db = SQLAlchemy(app)
jwt = JWTManager(app)

# ===== MODELS =====
class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(50), default="employee")

# ===== HEALTH =====
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"}), 200

# ===== AUTH: SIGNUP =====
@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json() or {}
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    role = data.get("role") or "employee"

    if not name or not email or not password:
        return jsonify({"message": "Missing required fields"}), 400

    existing = User.query.filter_by(email=email).first()
    if existing:
        return jsonify({"message": "User already exists"}), 400

    hashed_pw = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


    user = User(name=name, email=email, password=hashed_pw, role=role)
    db.session.add(user)
    db.session.commit()

    from flask_jwt_extended import create_access_token

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "name": user.name,
            "email": user.email,
            "role": user.role,
        },
    )

    return jsonify({
        "status": "success",
        "message": "User created successfully",
        "token": access_token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
        },
    }), 200



# ===== AUTH: LOGIN =====
@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"message": "Email and password required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "Invalid email or password"}), 401

    if not bcrypt.checkpw(password.encode("utf-8"), user.password.encode("utf-8")):
        return jsonify({"message": "Invalid email or password"}), 401


    additional_claims = {
        "role": user.role,
        "email": user.email,
        "name": user.name,
    }

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims=additional_claims,
    )

    return jsonify({
        "access_token": access_token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
        },
    }), 200

# ===== PRODUCT ROUTES =====

# Get all products (no auth required)
@app.route("/api/products", methods=["GET"])
def get_products():
    try:
        sql = text("SELECT * FROM products ORDER BY id DESC")
        result = db.session.execute(sql)
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to fetch products:", str(e))
        return jsonify({"message": "Failed to fetch products"}), 500


# Get single product by ID
@app.route("/api/products/<int:id>", methods=["GET"])
def get_product(id):
    try:
        sql = text("SELECT * FROM products WHERE id = :id")
        result = db.session.execute(sql, {"id": id}).fetchone()
        if result is None:
            return jsonify({"message": "Product not found"}), 404
        return jsonify(dict(result._mapping)), 200
    except Exception as e:
        print("❌ Failed to fetch product:", str(e))
        return jsonify({"message": "Failed to fetch product"}), 500

# Create a new product (auth required)
@app.route("/api/products", methods=["POST"])
@jwt_required()
def create_product():
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    data = request.get_json() or {}
    print("📦 Incoming product data:", data)

    name = data.get("name")
    quantity = data.get("quantity")
    unit_price = data.get("unit_price")
    low_stock_limit = data.get("low_stock_limit")

    if not name or quantity is None or unit_price is None or low_stock_limit is None:
        return jsonify({"message": "Missing required fields"}), 400

    try:
        quantity = int(quantity)
        unit_price = float(unit_price)
        low_stock_limit = int(low_stock_limit)
    except (TypeError, ValueError) as conv_err:
        print("❌ Invalid numeric value in product data:", conv_err)
        return jsonify({"message": "Invalid numeric value"}), 400

    try:
        sql = text("""
            INSERT INTO products (name, quantity, price, low_stock_limit)
            VALUES (:name, :quantity, :price, :low_stock_limit)
        """)
        db.session.execute(sql, {
            "name": name,
            "quantity": quantity,
            "price": unit_price,
            "low_stock_limit": low_stock_limit,
        })
        db.session.commit()
        return jsonify({"message": "Product created successfully"}), 201
    except Exception as e:
        db.session.rollback()
        print("❌ Failed to create product:", str(e))
        return jsonify({"message": "Failed to create product"}), 500


# Update an existing product (auth required)
@app.route("/api/products/<int:product_id>", methods=["PUT"])
@jwt_required()
def update_product(product_id):
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    data = request.get_json() or {}
    name = data.get("name")
    quantity = data.get("quantity")
    unit_price = data.get("unit_price")
    low_stock_limit = data.get("low_stock_limit")

    if not name or quantity is None or unit_price is None or low_stock_limit is None:
        return jsonify({"message": "Missing required fields"}), 400

    try:
        sql = text("""
            UPDATE products
            SET name = :name,
                quantity = :quantity,
                price = :price,
                low_stock_limit = :low_stock_limit
            WHERE id = :id
        """)
        db.session.execute(sql, {
            "id": product_id,
            "name": name,
            "quantity": int(quantity),
            "price": float(unit_price),       # unit_price from frontend → price column
            "low_stock_limit": int(low_stock_limit),
        })
        db.session.commit()
        return jsonify({"message": "Product updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        print("❌ Failed to update product:", str(e))
        return jsonify({"message": "Failed to update product"}), 500

# Delete product (auth required)
@app.route("/api/products/<int:product_id>", methods=["DELETE"])
@jwt_required()
def delete_product(product_id):
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    try:
        sql = text("DELETE FROM products WHERE id = :id")
        result = db.session.execute(sql, {"id": product_id})
        db.session.commit()

        if result.rowcount == 0:
            return jsonify({"message": "Product not found"}), 404

        return jsonify({"message": "Product deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        print("❌ Failed to delete product:", str(e))
        return jsonify({"message": "Failed to delete product"}), 500

# ===== TRANSACTION ROUTES =====

# Get all transactions (no auth required, same as old Node code)
@app.route("/api/transactions", methods=["GET"])
def get_transactions():
    try:
        sql = text("""
            SELECT 
                t.id,
                t.product_id AS productid,
                t.user_id AS userid,
                t.quantity_change AS quantitychange,
                t.type,
                t.date,
                p.name AS productName,
                u.name AS userName
            FROM transactions t
            LEFT JOIN products p ON t.product_id = p.id
            LEFT JOIN users u ON t.user_id = u.id
            ORDER BY t.date DESC
        """)
        result = db.session.execute(sql)
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to fetch transactions:", str(e))
        return jsonify({"message": "Failed to fetch transactions"}), 500

# Create a new transaction (auth required)
@app.route("/api/transactions", methods=["POST"])
@jwt_required()
def create_transaction():
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    data = request.get_json() or {}
    product_id = data.get("productid")
    quantity_change = data.get("quantitychange")
    tx_type = data.get("type")

    if not product_id or not quantity_change or tx_type not in ("sale", "restock"):
        return jsonify({"message": "Missing or invalid fields"}), 400

    try:
        # Insert transaction
        insert_sql = text("""
            INSERT INTO transactions (product_id, user_id, quantity_change, type, date)
            VALUES (:product_id, :user_id, :quantity_change, :type, NOW())
        """)
        db.session.execute(insert_sql, {
            "product_id": product_id,
            "user_id": int(user_id),
            "quantity_change": quantity_change,
            "type": tx_type,
        })

        # Update product quantity
        if tx_type == "sale":
            update_sql = text("""
                UPDATE products
                SET quantity = quantity - :qty
                WHERE id = :product_id
            """)
        else:  # restock
            update_sql = text("""
                UPDATE products
                SET quantity = quantity + :qty
                WHERE id = :product_id
            """)

        db.session.execute(update_sql, {
            "qty": quantity_change,
            "product_id": product_id,
        })

        # ===== LOW-STOCK CHECK AFTER UPDATE =====
        product_sql = text("""
            SELECT id, name, quantity, low_stock_limit, price
            FROM products
            WHERE id = :product_id
        """)
        product_row = db.session.execute(product_sql, {"product_id": product_id}).fetchone()

        if product_row:
            product = dict(product_row._mapping)
            q = product["quantity"]
            limit = product["low_stock_limit"]
            if limit and q < limit:
                print(f"⚠️ Low stock detected: {product['name']} ({q}/{limit})")
                send_low_stock_email(product)
            else:
                print(f"✅ Stock level OK: {product['name']} ({q}/{limit})")

        db.session.commit()
        return jsonify({"message": "Transaction recorded successfully"}), 201
    except Exception as e:
        db.session.rollback()
        print("❌ Failed to create transaction:", str(e))
        return jsonify({"message": "Failed to create transaction"}), 500


# Filter transactions (auth required)
@app.route("/api/transactions/filter", methods=["GET"])
@jwt_required()
def filter_transactions():
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    # Read query params
    start_date = request.args.get("startDate")
    end_date = request.args.get("endDate")
    tx_type = request.args.get("type")
    product_name = request.args.get("productName")

    try:
        conditions = []
        params = {}

        if start_date:
            conditions.append("t.date >= :start_date")
            params["start_date"] = start_date

        if end_date:
            conditions.append("t.date <= :end_date")
            params["end_date"] = end_date

        if tx_type and tx_type != "all":
            conditions.append("t.type = :tx_type")
            params["tx_type"] = tx_type

        if product_name:
            conditions.append("p.name LIKE :product_name")
            params["product_name"] = f"%{product_name}%"

        where_clause = ""
        if conditions:
            where_clause = "WHERE " + " AND ".join(conditions)

        sql = text(f"""
            SELECT 
                t.id,
                t.product_id AS productid,
                t.user_id AS userid,
                t.quantity_change AS quantitychange,
                t.type,
                t.date,
                p.name AS productName,
                u.name AS userName
            FROM transactions t
            LEFT JOIN products p ON t.product_id = p.id
            LEFT JOIN users u ON t.user_id = u.id
            {where_clause}
            ORDER BY t.date DESC
        """)

        result = db.session.execute(sql, params)
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to filter transactions:", str(e))
        return jsonify({"message": "Failed to filter transactions"}), 500

@app.route("/api/my-transactions", methods=["GET"])
@jwt_required()
def my_transactions():
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    try:
        sql = text("""
            SELECT 
                t.id,
                t.product_id AS productid,
                t.user_id AS userid,
                t.quantity_change AS quantitychange,
                t.type,
                t.date,
                p.name AS productName,
                u.name AS userName      -- ✅ note the comma above and correct line
            FROM transactions t
            LEFT JOIN products p ON t.product_id = p.id
            LEFT JOIN users u ON t.user_id = u.id
            WHERE t.user_id = :user_id
            ORDER BY t.date DESC
        """)
        result = db.session.execute(sql, {"user_id": int(user_id)})
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to fetch my transactions:", str(e))
        return jsonify({"message": "Failed to fetch transactions"}), 500

# Get all users (ADMIN only)
from flask_jwt_extended import get_jwt
@app.route("/api/admin/users", methods=["GET"])
@jwt_required()
def get_all_users():
    user_id = get_jwt_identity()   # string
    claims = get_jwt()             # dict with role, email, name

    if not user_id or claims.get("role") != "admin":
        return jsonify({"message": "Only admins can manage users"}), 403


    try:
        sql = text("""
            SELECT id, name, email, role, created_at
            FROM users
            ORDER BY id ASC
        """)
        result = db.session.execute(sql)
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to fetch users:", str(e))
        return jsonify({"message": "Failed to fetch users"}), 500

# Delete user (ADMIN only)
@app.route("/api/admin/users/<int:user_id>", methods=["DELETE"])
@jwt_required()
def delete_user(user_id):
    current_user_id = get_jwt_identity()
    claims = get_jwt()

    # Only admins can delete, and cannot delete themselves
    if not current_user_id or claims.get("role") != "admin":
        return jsonify({"message": "Only admins can manage users"}), 403

    if int(current_user_id) == user_id:
        return jsonify({"message": "You cannot delete your own account"}), 400

    try:
        sql = text("DELETE FROM users WHERE id = :user_id")
        result = db.session.execute(sql, {"user_id": user_id})
        db.session.commit()

        if result.rowcount == 0:
            return jsonify({"message": "User not found"}), 404

        return jsonify({"message": "User deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        print("❌ Failed to delete user:", str(e))
        return jsonify({"message": "Failed to delete user"}), 500


@app.route("/api/admin/users/<int:user_id>/role", methods=["PUT"])
@jwt_required()
def update_user_role(user_id):
    current_user_id = get_jwt_identity()
    claims = get_jwt()

    if not current_user_id or claims.get("role") != "admin":
        return jsonify({"message": "Only admins can update user roles"}), 403

    try:
        data = request.get_json() or {}
        new_role = data.get("role")             # ✅ expect object: { "role": "admin" }

        if new_role not in ["admin", "employee"]:
            return jsonify({"message": "Invalid role"}), 400

        sql = text("""
            UPDATE users
            SET role = :role
            WHERE id = :user_id
        """)
        db.session.execute(sql, {"role": new_role, "user_id": user_id})
        db.session.commit()
        return jsonify({"message": "Role updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        print("❌ Failed to update user role:", str(e))
        return jsonify({"message": "Failed to update user role"}), 500

# ===== ALERT ROUTES =====

@app.route("/api/alerts", methods=["GET"])
@jwt_required()
def get_alerts():
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    try:
        sql = text("""
            SELECT 
                id,
                name,
                quantity,
                low_stock_limit AS low_stock_limit,
                price,
                (low_stock_limit - quantity) AS shortage_qty,
                ROUND((quantity / low_stock_limit) * 100, 2) AS stock_percentage
            FROM products
            WHERE quantity < low_stock_limit
            ORDER BY shortage_qty DESC
        """)
        result = db.session.execute(sql)
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to fetch alerts:", str(e))
        return jsonify({"message": "Failed to fetch alerts"}), 500


@app.route("/api/critical-alerts", methods=["GET"])
@jwt_required()
def get_critical_alerts():
    user_id = get_jwt_identity()
    if not user_id:
        return jsonify({"message": "Unauthorized"}), 401

    try:
        sql = text("""
            SELECT 
                id,
                name,
                quantity,
                low_stock_limit AS low_stock_limit,
                price,
                (low_stock_limit - quantity) AS shortage_qty
            FROM products
            WHERE quantity < (low_stock_limit * 0.25)
            ORDER BY shortage_qty DESC
        """)
        result = db.session.execute(sql)
        rows = [dict(row._mapping) for row in result]
        return jsonify(rows), 200
    except Exception as e:
        print("❌ Failed to fetch critical alerts:", str(e))
        return jsonify({"message": "Failed to fetch critical alerts"}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
