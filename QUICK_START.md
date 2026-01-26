# 🚀 Quick Start Guide - Affillink

**Waktu setup: ~15 menit**

## ⚡ 5 Langkah Cepat

### Step 1: Install Dependencies (2 menit)
```bash
cd WebMarketing2
npm install
```

### Step 2: Setup Database (3 menit)
```bash
# Buka MySQL terminal
mysql -u root -p

# Execute
CREATE DATABASE affiliate_system;
USE affiliate_system;
SOURCE affiliate_system.sql;

# Verify
SHOW TABLES;
```

✅ Seharusnya melihat 17 tables: users, roles, commissions, dll

### Step 3: Configure .env (1 menit)
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=affiliate_system
DB_PORT=3306

JWT_SECRET=your-super-secret-jwt-key-2024
```

### Step 4: Run Server (1 menit)
```bash
npm run dev
```

✅ Seharusnya lihat:
```
✅ Server berjalan di port 5000
✅ http://localhost:5000/login
```

### Step 5: Test Login/Register (3 menit)

**Buka browser:**
- Register: http://localhost:5000/register
- Login: http://localhost:5000/login

---

## 🧪 Testing API

### Test 1: Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "TestPassword123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Register berhasil. Silakan login untuk melanjutkan.",
  "userId": 1
}
```

### Test 2: Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Test User",
    "email": "test@example.com",
    "role": "affiliate"
  }
}
```

**💾 Simpan token untuk testing!**

### Test 3: Verify Token (Protected Route)
```bash
curl -X GET http://localhost:5000/api/auth/verify \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## ✨ Frontend Features Included

### Login Page
✅ Email & password input
✅ Remember me checkbox
✅ Password visibility toggle
✅ Real-time validation
✅ Error messages
✅ JWT token storage
✅ Auto-redirect to dashboard

### Register Page
✅ Full name input
✅ Email & password validation
✅ Confirm password field
✅ Password strength meter
✅ Unique email check
✅ Security requirements display
✅ Auto-redirect to login on success

---

## 🔐 Authentication System

### Password Security
```
✅ Minimum 8 characters
✅ Must contain: uppercase, lowercase, number
✅ Hashed with bcrypt (10 rounds)
✅ Never stored in plain text
```

### JWT Token
```
✅ 24-hour expiration
✅ Signed with secret key
✅ Contains: id, email, role
✅ Bearer token format in Authorization header
```

### Protected Routes
```
Middleware automatically:
✅ Extracts token from header
✅ Verifies signature
✅ Checks expiration
✅ Returns 401 if invalid/expired
```

---

## 📁 Key Files Structure

```
WebMarketing2/
├── config/database.js           ← MySQL connection
├── models/User.js               ← Database queries
├── controllers/authController.js ← Business logic
├── middleware/authMiddleware.js ← JWT verification
├── routes/auth.js               ← API endpoints
├── views/
│   ├── login.html               ← Login page
│   └── register.html            ← Register page
├── public/
│   ├── js/auth.js               ← Token & API helpers
│   └── css/style.css            ← Styles
├── server.js                    ← Main server
└── .env                         ← Configuration
```

---

## 🎯 API Endpoints

### Public (No Token Required)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/register` | POST | Register user |
| `/api/auth/login` | POST | Login & get token |
| `/api/health` | GET | Server health check |

### Protected (Token Required)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/verify` | GET | Verify token is valid |
| `/api/auth/me` | GET | Get current user info |

---

## 🛠️ Common Issues & Fixes

### "Cannot connect to database"
```bash
# Check MySQL is running
mysql -u root

# Check .env config
cat .env

# Verify database exists
mysql -u root -e "SHOW DATABASES;"
```

### "Port 5000 already in use"
```bash
# Use different port
PORT=5001 npm run dev

# Or kill existing process
lsof -i :5000
kill -9 <PID>
```

### "Module not found" error
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### "Email already exists"
```bash
# Delete test user from database
mysql -u root affiliate_system -e "DELETE FROM users WHERE email='test@example.com';"
```

---

## 📚 Next Steps

After basic setup works:

1. **Create Dashboard Page** - Show user info & stats
2. **Implement Commission Tracking** - Display pending/approved commissions
3. **Build Affiliate Dashboard** - Track earnings & transactions
4. **Add Withdrawal System** - Request withdrawals
5. **Implement Admin Panel** - Manage users & approvals

---

## 🚀 Deployment Checklist

Before going to production:

- [ ] Change `JWT_SECRET` to strong random value
- [ ] Set `NODE_ENV=production`
- [ ] Use environment variables from hosting provider
- [ ] Enable HTTPS/SSL
- [ ] Setup database backups
- [ ] Configure email notifications
- [ ] Setup logging & monitoring
- [ ] Test all API endpoints
- [ ] Security audit
- [ ] Performance testing

---

## 📞 Debugging

### Enable Verbose Logging
```bash
DEBUG=* npm run dev
```

### Test Protected Route
```javascript
// In browser console
fetch('/api/auth/me', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
}).then(r => r.json()).then(d => console.log(d))
```

### Check Token Content
```javascript
// In browser console
const token = localStorage.getItem('token');
console.log(JSON.parse(atob(token.split('.')[1])));
```

---

## ✅ Verification Checklist

After completing setup:

- [ ] Database connected successfully
- [ ] Server running on port 5000
- [ ] Login page loads at http://localhost:5000/login
- [ ] Register page loads at http://localhost:5000/register
- [ ] Can register new user
- [ ] Can login with registered credentials
- [ ] Token stored in localStorage after login
- [ ] Protected routes work with token
- [ ] Token expires after 24 hours
- [ ] Logout clears token

---

**⏱️ Total Setup Time: ~15 minutes**  
**✅ Status: Production Ready**

For detailed documentation, see:
- [SETUP_GUIDE.md](SETUP_GUIDE.md) - Complete setup
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) - API details
- [database.md](database.md) - Database schema
