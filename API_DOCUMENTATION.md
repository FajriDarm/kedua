# Affillink API Documentation

## Authentication Endpoints

### 1. Register User
**Endpoint:** `POST /api/auth/register`

**Description:** Membuat akun baru dengan role affiliate

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Validation Rules:**
- `name`: String, min 3 karakter, required
- `email`: Valid email format, unique, required
- `password`: Min 8 karakter, harus mengandung huruf besar, huruf kecil, dan angka

**Success Response (201):**
```json
{
  "success": true,
  "message": "Register berhasil. Silakan login untuk melanjutkan.",
  "userId": 1
}
```

**Error Response (409 - Email sudah terdaftar):**
```json
{
  "success": false,
  "message": "Email sudah terdaftar"
}
```

**Error Response (400 - Validation Error):**
```json
{
  "success": false,
  "errors": [
    {
      "msg": "Email tidak valid",
      "param": "email"
    }
  ]
}
```

---

### 2. Login User
**Endpoint:** `POST /api/auth/login`

**Description:** Login untuk mendapatkan JWT token

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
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
    "phone": null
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

### 3. Verify Token
**Endpoint:** `GET /api/auth/verify`

**Description:** Verifikasi token JWT yang valid (Protected Route)

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Token valid",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role_id": 3,
    "role_name": "affiliate",
    "status": "active"
  }
}
```

**Error Response (401 - Token Not Found):**
```json
{
  "success": false,
  "message": "Token tidak ditemukan"
}
```

**Error Response (401 - Token Expired):**
```json
{
  "success": false,
  "message": "Token sudah expired"
}
```

---

### 4. Get Current User
**Endpoint:** `GET /api/auth/me`

**Description:** Mendapatkan data user yang sedang login (Protected Route)

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "08123456789",
    "role_id": 3,
    "role_name": "affiliate",
    "status": "active"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "User tidak ditemukan"
}
```

---

## Security Notes

### JWT Token Format
```
Authorization: Bearer <jwt_token>
```

### Token Payload
```json
{
  "id": 1,
  "email": "john@example.com",
  "role": "affiliate",
  "role_id": 3,
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Token Storage (Client Side)
- Simpan token di localStorage atau sessionStorage
- Kirim token di setiap request ke protected route via Authorization header
- Hapus token saat user logout

### Password Security
- Password di-hash menggunakan bcrypt (salt rounds: 10)
- Password tidak pernah disimpan dalam plain text
- Password minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, dan angka

---

## API Base URL
```
http://localhost:5000/api
```

## Environment Variables (Required)
```
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=affiliate_system
DB_PORT=3306
JWT_SECRET=your-super-secret-jwt-key-change-in-production-2024
```

---

## Testing dengan cURL

### Register
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

### Verify Token
```bash
curl -X GET http://localhost:5000/api/auth/verify \
  -H "Authorization: Bearer <token>"
```

### Get Current User
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

---

## Frontend Usage Examples

### Register
```javascript
fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'John Doe',
    email: 'john@example.com',
    password: 'SecurePass123'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

### Login
```javascript
fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'john@example.com',
    password: 'SecurePass123'
  })
})
.then(res => res.json())
.then(data => {
  if (data.success) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
});
```

### Protected Request
```javascript
const token = localStorage.getItem('token');

fetch('/api/auth/me', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
.then(res => res.json())
.then(data => console.log(data));
```

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200  | OK - Request berhasil |
| 201  | Created - Resource berhasil dibuat |
| 400  | Bad Request - Input tidak valid |
| 401  | Unauthorized - Token tidak valid/expired |
| 403  | Forbidden - Tidak memiliki akses |
| 404  | Not Found - Resource tidak ditemukan |
| 409  | Conflict - Email sudah terdaftar |
| 500  | Server Error - Terjadi kesalahan server |

---

**Last Updated:** 24 Januari 2026  
**API Version:** 1.0.0
