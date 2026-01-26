Buatkan sistem authentication Login dan Register menggunakan JWT
dengan Node.js dan Express.js.

Tech Stack:
- Node.js
- Express.js
- MySQL / PostgreSQL (bebas, tapi relasional)
- bcrypt untuk hashing password
- jsonwebtoken (JWT)
- dotenv
- express-validator (optional)

Fitur REGISTER:
- Endpoint: POST /api/register
- Input:
  - full_name
  - email
  - password
- Validasi:
  - Email wajib & unik
  - Password minimal 8 karakter
- Password di-hash menggunakan bcrypt
- Simpan user ke database dengan role default = "affiliate"
- Response sukses:
  {
    message: "Register berhasil"
  }

Fitur LOGIN:
- Endpoint: POST /api/login
- Input:
  - email
  - password
- Verifikasi email & password
- Generate JWT (payload: id, email, role)
- JWT expired 1 hari
- Response sukses:
  {
    token: "jwt_token",
    user: {
      id,
      full_name,
      email,
      role
    }
  }

SECURITY:
- JWT disimpan di Authorization Header (Bearer Token)
- Gunakan JWT_SECRET dari file .env

MIDDLEWARE:
- Buat middleware authJWT:
  - Ambil token dari header Authorization
  - Verifikasi token
  - Simpan data user ke req.user
  - Return 401 jika token invalid / tidak ada

STRUKTUR FOLDER:
- routes/auth.js
- controllers/authController.js
- middleware/authMiddleware.js
- config/database.js

Tambahan:
- Gunakan async/await
- Handle error dengan status code yang sesuai
- Kode rapi, clean, dan production-ready



Buatkan halaman Login dan Register untuk platform bernama "Affillink".

Teknologi:
- Frontend: HTML + Tailwind CSS (atau CSS modern)
- Responsive (mobile & desktop)

Branding & Design System:
- Primary color: #1E3A5F (biru tua)
- Secondary color: #4CAF50 (hijau)
- Background: gradient biru ke hijau
- Font: Poppins / Inter / Sans-serif
- Style: modern, clean, rounded, soft shadow

LOGIN PAGE:
Komponen:
- Logo Affillink di atas
- Input Email
- Input Password
- Checkbox Remember Me
- Link Forgot Password
- Button "Log In" (warna hijau, text putih, hover lebih gelap)
- Link "Sign Up"

Validasi:
- Email wajib & format valid
- Password minimal 8 karakter
- Error message tampil di bawah input

Layout:
- Card di tengah halaman
- Rounded corner
- Soft shadow
- Background gradient

REGISTER PAGE:
Komponen:
- Full Name
- Email
- Password
- Confirm Password
- Button "Sign Up"
- Link "Already have an account? Log In"

Validasi:
- Email valid
- Password minimal 8 karakter
- Password & confirm password harus sama

Tambahan:
- Konsistensi warna & font
- Gunakan class Tailwind yang rapi
- Struktur kode bersih dan mudah dikembangkan
