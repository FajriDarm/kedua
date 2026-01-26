# 🚀 Affillink - Complete Setup Guide

## Overview

**Affillink** adalah platform affiliate marketing dengan sistem authentication JWT, 3-tahap approval commission, dan role-based access control.

**Tech Stack:**
- Backend: Node.js + Express.js
- Database: MySQL
- Authentication: JWT (JSON Web Token)
- Frontend: HTML + Tailwind CSS
- Password Hashing: bcrypt

---

## 📋 Prerequisites

1. **Node.js** (v14+) - Download dari [nodejs.org](https://nodejs.org)
2. **MySQL** (v5.7+) - Download dari [mysql.com](https://www.mysql.com)
3. **Git** - Download dari [git-scm.com](https://git-scm.com)
4. **Text Editor/IDE** - VS Code, Sublime, etc.

---

## 🔧 Installation Steps

### 1. Install Dependencies

```bash
# Navigate ke project folder
cd WebMarketing2

# Install npm packages
npm install
```

### 2. Setup Database

```bash
# Buka MySQL command line atau MySQL Workbench
mysql -u root -p

# Atau jika tidak ada password
mysql -u root

# Create database
CREATE DATABASE affiliate_system;

# Use database
USE affiliate_system;

# Import SQL script
SOURCE affiliate_system.sql;

# Verifikasi tables sudah dibuat
SHOW TABLES;
```

**Atau gunakan file:** `affiliate_system.sql` sudah tersedia di root project.

### 3. Configure Environment Variables

Buat/update file `.env`:

```env
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=affiliate_system
DB_PORT=3306

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production-2024
```

⚠️ **IMPORTANT:** Ubah `JWT_SECRET` dengan nilai yang aman di production!

### 4. Seed Initial Data (Optional)

```bash
# Jalankan SQL seeding untuk roles dan commission stages
# Di MySQL:
USE affiliate_system;

INSERT INTO roles (name, display_name, description) VALUES 
('super_admin', 'Super Admin', 'Full control sistem'),
('sales', 'Sales', 'Review & approval transaksi'),
('affiliate', 'Affiliate', 'Promosi produk & tracking komisi'),
('finance', 'Finance', 'Verifikasi pembayaran & payout');

INSERT INTO commission_stages (stage_number, name, description, commission_percentage, created_by) VALUES 
(1, 'Chat Intent', 'Customer menunjukkan intent order', 5.00, 1),
(2, 'Down Payment Verified', 'DP sudah verified oleh Finance', 10.00, 1),
(3, 'Product Shipped', 'Produk sudah dikirim/diterima', 15.00, 1);
```

---

## ▶️ Running the Application

### Development Mode (dengan auto-reload)

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

### Expected Output

```
╔════════════════════════════════════════╗
║   🚀 Affillink Backend Server          ║
║   ✅ Server berjalan di port 5000       ║
║   📍 http://localhost:5000             ║
║                                        ║
║   📚 Routes:                           ║
║   • Login:    http://localhost:5000/login    ║
║   • Register: http://localhost:5000/register ║
║   • API:      http://localhost:5000/api      ║
╚════════════════════════════════════════╝
```

---

## 📁 Project Structure

```
WebMarketing2/
├── config/
│   └── database.js              # MySQL connection config
├── controllers/
│   └── authController.js        # Auth business logic
├── middleware/
│   └── authMiddleware.js        # JWT verification & role check
├── models/
│   └── User.js                  # User database model
├── routes/
│   ├── auth.js                  # Auth endpoints
│   └── loginregis.md            # Requirements
├── utils/
│   └── jwt.js                   # JWT helper functions
├── public/
│   ├── images/                  # Logo & assets
│   ├── css/                     # Stylesheets
│   └── js/                      # Frontend scripts
├── views/
│   ├── login.html               # Login page
│   └── register.html            # Register page
├── server.js                    # Main server file
├── package.json                 # Dependencies
├── .env                         # Environment variables
├── .gitignore                   # Git ignore
├── affiliate_system.sql         # Database schema
├── DATABASE_CORRECTIONS.md      # DB updates info
├── API_DOCUMENTATION.md         # API docs
└── README.md                    # This file
```

---

## 🔐 Authentication Flow

### Register Flow

```
User Submit Form (name, email, password)
         ↓
Validate Input
         ↓
Check Email Uniqueness
         ↓
Hash Password (bcrypt)
         ↓
Save to Database (role: affiliate)
         ↓
Return Success Message
         ↓
User Redirected to Login
```

### Login Flow

```
User Submit Credentials
         ↓
Find User by Email
         ↓
Compare Password (bcrypt)
         ↓
Generate JWT Token (24h expiry)
         ↓
Return Token + User Data
         ↓
Frontend Stores Token in localStorage
         ↓
Use Token for Protected Routes
```

### Protected Route Flow

```
Client sends request with Authorization header
         ↓
Middleware extracts Bearer token
         ↓
Verify JWT signature & expiry
         ↓
Attach user data to req.user
         ↓
Continue to route handler
```

---

## 🌐 API Endpoints

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/health` | Health check |

### Protected Endpoints (Require JWT Token)

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/api/auth/verify` | Verify JWT token | All |
| GET | `/api/auth/me` | Get current user | All |

---

## 📝 Usage Examples

### Register Endpoint

**Request:**
```bash
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Affiliate",
  "email": "john@example.com",
  "password": "MySecure123"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Register berhasil. Silakan login untuk melanjutkan.",
  "userId": 1
}
```

---

### Login Endpoint

**Request:**
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "MySecure123"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Login berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Affiliate",
    "email": "john@example.com",
    "role": "affiliate"
  }
}
```

---

### Protected Route with Token

**Request:**
```bash
GET /api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Affiliate",
    "email": "john@example.com",
    "role_id": 3,
    "role_name": "affiliate",
    "status": "active"
  }
}
```

---

## 🎨 Frontend Pages

### Login Page
- **URL:** `http://localhost:5000/login`
- **Features:**
  - Email & password input
  - Remember me checkbox
  - Forgot password link
  - Password visibility toggle
  - Real-time validation
  - JWT token storage
  - Redirect to dashboard

### Register Page
- **URL:** `http://localhost:5000/register`
- **Features:**
  - Full name input
  - Email & password input
  - Confirm password input
  - Password strength meter
  - Real-time validation
  - Unique email check
  - Success/error messages
  - Auto-redirect to login

---

## 🛡️ Security Features

✅ **Password Security:**
- bcrypt hashing (10 rounds)
- Min 8 karakter
- Kombinasi uppercase, lowercase, dan angka

✅ **JWT Security:**
- Signed tokens
- 24-hour expiration
- Bearer token format
- Stored in localStorage (client-side)

✅ **Input Validation:**
- Email format validation
- Password strength validation
- Required field validation
- CORS enabled

✅ **Database:**
- Prepared statements (prevent SQL injection)
- Foreign key constraints
- Unique email constraint
- Indexed columns for performance

---

## 🐛 Troubleshooting

### Error: "ECONNREFUSED - Cannot connect to database"

**Solution:**
1. Pastikan MySQL service running
2. Check `.env` database config
3. Verify database exists: `SHOW DATABASES;`

### Error: "Email sudah terdaftar"

**Solution:**
- Gunakan email yang berbeda
- Atau delete user dari database: `DELETE FROM users WHERE email='...';`

### Error: "Token invalid" atau "Token expired"

**Solution:**
- Login ulang untuk mendapatkan token baru
- Clear localStorage: `localStorage.clear()`
- Check JWT_SECRET di `.env`

### Error: "CORS policy blocked"

**Solution:**
- CORS sudah enabled di `server.js`
- Check Frontend URL matches CORS config
- Verify port number benar

---

## 📚 Additional Documentation

- **API Details:** Lihat [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
- **Database Schema:** Lihat [database.md](database.md)
- **Workflow Documentation:** Lihat [workflow.md](workflow.md)
- **DB Corrections:** Lihat [DATABASE_CORRECTIONS.md](DATABASE_CORRECTIONS.md)

---

## 🚀 Next Steps

1. ✅ Setup database & environment
2. ✅ Install dependencies
3. ✅ Run server
4. ✅ Test login/register pages
5. ⏳ Build dashboard page
6. ⏳ Implement commission tracking
7. ⏳ Build affiliate dashboard
8. ⏳ Implement withdrawal system

---

## 💡 Development Tips

### Run with Nodemon (Auto Restart)
```bash
npm run dev
```

### Test API with cURL
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"MySecure123"}'
```

### Check Database
```bash
mysql -u root -p affiliate_system -e "SELECT * FROM users;"
```

### View Server Logs
```bash
# Logs akan appear di console saat server running
# Semua request dan error akan ditampilkan
```

---

## 📞 Support

Untuk pertanyaan atau issue:
1. Check documentation files
2. Review error messages
3. Check console logs
4. Verify environment setup

---

## 📄 License

© 2024 Affillink. All rights reserved.

---

**Last Updated:** 24 Januari 2026  
**Status:** Production Ready ✅
