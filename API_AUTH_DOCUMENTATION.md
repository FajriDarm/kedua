# Authentication API Documentation

## Overview
Sistem autentikasi menggunakan JWT (JSON Web Token) untuk secure API access.

## Base URL
```
http://localhost:5000/api/auth
```

---

## Endpoints

### 1. Register (Pendaftaran)
**Endpoint:** `POST /api/auth/register`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

**Validation Rules:**
- `name`: Required, minimal 3 karakter
- `email`: Required, format valid, unique
- `password`: Required, minimal 8 karakter
- `confirmPassword`: Required, harus sama dengan password

**Success Response (201):**
```json
{
  "success": true,
  "message": "Register berhasil! Silakan login",
  "userId": 1
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Email sudah terdaftar"
}
```

---

### 2. Login (Masuk)
**Endpoint:** `POST /api/auth/login`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "affiliate",
    "roleId": 3
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "message": "Email atau password salah"
}
```

**Token Expiry:** 24 jam

---

### 3. Get Profile (Protected)
**Endpoint:** `GET /api/auth/profile`

**Header Required:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "affiliate",
    "status": "active"
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "message": "Token tidak ditemukan"
}
```

---

## How to Use Token

### 1. Store Token di Frontend
```javascript
// Setelah login berhasil
localStorage.setItem('token', response.token);
```

### 2. Send Request dengan Token
```javascript
const token = localStorage.getItem('token');

fetch('http://localhost:5000/api/auth/profile', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
})
.then(res => res.json())
.then(data => console.log(data));
```

### 3. Headers Format
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJqb2huQGV4YW1wbGUuY29tIiwicm9sZSI6ImFmZmlsaWF0ZSIsImlhdCI6MTcwNjA3MjAwMCwiZXhwIjoxNzA2MTU4NDAwfQ.L9X...
```

---

## Error Codes

| Code | Message | Explanation |
|------|---------|------------|
| 400 | Semua field harus diisi | Input tidak lengkap |
| 400 | Email sudah terdaftar | Email sudah digunakan |
| 400 | Format email tidak valid | Email tidak sesuai format |
| 400 | Password minimal 8 karakter | Password terlalu pendek |
| 401 | Email atau password salah | Credentials tidak valid |
| 401 | Token tidak ditemukan | Authorization header kosong |
| 401 | Token sudah kadaluarsa | Token expired (>24jam) |
| 403 | Akun Anda tidak aktif | User status bukan 'active' |
| 500 | Terjadi kesalahan di server | Error umum server |

---

## Testing dengan cURL

### Register
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "confirmPassword": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Get Profile
```bash
curl -X GET http://localhost:5000/api/auth/profile \
  -H "Authorization: Bearer <token>"
```

---

## Frontend Pages

### Login Page
- URL: `http://localhost:5000/login`
- File: `views/login.html`
- Features:
  - Email & Password input
  - Remember me checkbox
  - Forgot password link (coming soon)
  - Eye icon untuk show/hide password
  - Real-time validation
  - Responsive design dengan Tailwind CSS

### Register Page
- URL: `http://localhost:5000/register`
- File: `views/register.html`
- Features:
  - Full Name, Email, Password, Confirm Password input
  - Password strength indicator
  - Validation errors
  - Link ke login page
  - Responsive design dengan Tailwind CSS

---

## Database Schema (Users)

```
users
├── id: bigint (PK)
├── name: varchar(255)
├── email: varchar(255) UNIQUE
├── password: varchar(255) [hashed with bcryptjs]
├── role_id: bigint (FK roles)
├── status: enum('active','inactive','suspended')
├── created_at: timestamp
└── updated_at: timestamp
```

---

## Security Notes

1. **Password:** Di-hash menggunakan bcryptjs dengan salt rounds 10
2. **JWT Secret:** Disimpan di file .env (jangan hardcode)
3. **CORS:** Enabled untuk development (configure untuk production)
4. **Token Expiry:** 24 jam (bisa dikustomisasi)
5. **Database Queries:** Menggunakan prepared statements (mysql2/promise)

---

## Next Steps

1. Setup database dengan script `affiliate_system.sql`
2. Install dependencies: `npm install`
3. Configure `.env` dengan database credentials
4. Run server: `npm run dev`
5. Test endpoints dengan Postman atau cURL
6. Integrate dengan frontend aplikasi Anda

---

**Created:** 24 Januari 2026  
**Version:** 1.0.0  
**Status:** Production Ready
