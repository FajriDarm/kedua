*# 🚀 Prompting untuk Node.js OTP System dengan Gmail

## **🎯 PROMPT UTAMA (Copy & Paste Langsung)**

```markdown
Saya ingin membuat sistem OTP untuk reset password menggunakan Node.js yang GRATIS 100%. Fitur yang saya butuhkan:

1. Kirim OTP via email menggunakan Gmail SMTP (tanpa bayar)
2. Verifikasi OTP dengan expiry time (10 menit)
3. Rate limiting untuk keamanan
4. Database MongoDB gratis (Atlas)
5. Siap deploy ke hosting gratis (Railway/Render)
6. Template email yang profesional
7. API endpoints yang RESTful

Teknologi yang harus digunakan:
- Node.js + Express
- Nodemailer untuk email
- MongoDB + Mongoose
- Bcryptjs untuk security
- Express-rate-limit
- Dotenv untuk environment variables

Tolong buatkan:
1. Struktur folder lengkap
2. Semua file kode dengan komentar
3. Instruksi setup step-by-step
4. Cara dapatkan App Password Gmail gratis
5. Cara deploy gratis ke Railway/Render
6. Testing dengan Postman/curl
```

---

## **📁 PROMPT UNTUK SETIAP BAGIAN**

### **1. Prompt Setup Awal**

```markdown
Buatkan instruksi lengkap untuk setup project Node.js OTP dari nol, termasuk:
- Inisialisasi npm project
- Install semua dependencies yang diperlukan
- Struktur folder yang terorganisir
- File .env dengan contoh konfigurasi
- Script di package.json untuk dev dan production
```

### **2. Prompt Konfigurasi Gmail GRATIS**

```markdown
Jelaskan cara mendapatkan App Password Gmail secara gratis untuk SMTP, dengan:
- Step-by-step dengan screenshot (jika perlu deskripsi)
- Cara aktifkan 2-Step Verification
- Dimana menemukan App Passwords
- Bagian apa yang dipilih (Mail, Other, dll)
- Cara menambahkan ke environment variables
- Troubleshooting jika gagal
```

### **3. Prompt Database MongoDB**

```markdown
Buatkan model Mongoose untuk OTP dengan fitur:
- Schema dengan email, otpCode, expiresAt, isUsed, attempts
- Auto delete OTP expired setelah 1 jam
- Method untuk validate OTP
- Method untuk mark OTP as used
- Indexing untuk performance
- Rate limiting di schema level
```

### **4. Prompt Email Service**

```markdown
Buatkan email service dengan Nodemailer yang:
- Menggunakan Gmail SMTP gratis
- Template HTML yang responsive dan profesional
- Menampilkan OTP dengan design yang menarik
- Warning message untuk keamanan
- Support nama user personalization
- Error handling dan logging
- Testing dengan email dummy
```

### **5. Prompt API Controllers**

```markdown
Buatkan controllers untuk:
1. requestOtp: Generate dan kirim OTP
2. verifyOtp: Validasi OTP dari user
3. resetPassword: Reset password setelah OTP valid

Dengan:
- Validasi input
- Rate limiting per endpoint
- Error handling yang baik
- Response format yang konsisten
- Security best practices
- Logging untuk monitoring
```

### **6. Prompt API Routes**

```markdown
Buatkan Express routes dengan:
- RESTful endpoints
- Rate limiting middleware
- Clean URL structure
- Swagger/OpenAPI documentation style
- CORS configuration
- Health check endpoint
- 404 error handler
```

### **7. Prompt Testing**

```markdown
Buatkan testing instructions untuk:
1. Testing dengan curl commands
2. Testing dengan Postman collection
3. Testing dengan Thunder Client
4. Unit test contoh dengan Jest
5. Integration test flow
6. Load testing dengan Apache Bench

Sertakan contoh payload dan expected response.
```

### **8. Prompt Deployment GRATIS**

```markdown
Jelaskan cara deploy GRATIS ke:
1. Railway.app dengan CLI
2. Render.com dengan GitHub
3. MongoDB Atlas setup
4. Environment variables setup
5. Custom domain (opsional)
6. SSL/HTTPS setup

Dengan estimasi biaya: $0/month
```

---

## **🔧 PROMPT TROUBLESHOOTING**

### **1. Gmail SMTP Issues**

```markdown
Buatkan troubleshooting guide untuk error Gmail:
1. "Invalid login: 535-5.7.8 Username and Password not accepted"
2. "Message rejected: Please log in via your web browser"
3. Email masuk ke spam folder
4. Delay pengiriman email
5. Daily sending limit reached

Dengan solusi step-by-step untuk setiap masalah.
```

### **2. MongoDB Connection Issues**

```markdown
Buatkan solusi untuk:
1. MongoDB Atlas connection timeout
2. Authentication failed
3. Network issues
4. Database not found
5. Schema validation errors

Sertakan command untuk test koneksi.
```

### **3. Rate Limiting Issues**

```markdown
Handle error:
1. "Too many requests" response
2. Rate limit terlalu ketat
3. Whitelist IP tertentu
4. Different limits per endpoint
5. Reset rate limit counter
```

---

## **🎨 PROMPT EMAIL TEMPLATE**

```markdown
Desain template email OTP yang:
1. Responsive (mobile-friendly)
2. Branding dengan logo/warna
3. OTP display yang jelas (large font)
4. Security warnings
5. Expiry time countdown
6. Support contact information
7. Unsubscribe link (optional)
8. Dark mode compatible

Dengan HTML + CSS inline yang compatible dengan semua email clients.
```

---

## **📊 PROMPT MONITORING & ANALYTICS**

```markdown
Buatkan fitur monitoring untuk:
1. Track OTP success/failure rate
2. Email delivery rate
3. User behavior analytics
4. Performance metrics
5. Error logging dengan Winston
6. Alert system untuk failures

Dengan dashboard sederhana atau log format.
```

---

## **🔐 PROMPT SECURITY ENHANCEMENT**

```markdown
Tambahkan security features:
1. IP-based throttling
2. OTP attempts counter
3. Blacklist suspicious emails
4. OTP format randomization
5. Time-based OTP (TOTP) option
6. Encrypted OTP storage
7. Audit logging
8. GDPR compliance features
```

---

## **🌐 PROMPT FRONTEND INTEGRATION**

```markdown
Buatkan contoh frontend untuk:
1. Request OTP form (HTML/React)
2. Verify OTP form
3. Reset password form
4. Countdown timer untuk OTP expiry
5. Loading states
6. Error messages display
7. Success confirmation

Dengan fetch/axios API calls.
```

---

## **🧪 PROMPT TESTING SCENARIOS**

```markdown
Buatkan test cases untuk:
1. Happy path: Successful OTP flow
2. Invalid email format
3. OTP expired scenario
4. Wrong OTP attempts
5. Rate limiting trigger
6. Database connection loss
7. Email service down
8. Concurrent requests
```

---

## **📈 PROMPT SCALING**

```markdown
Bagaimana scale system ini jika:
1. 1000 users per day
2. 10,000 users per day
3. 100,000 users per day

Dengan optimasi:
- Connection pooling
- Caching dengan Redis
- Queue system untuk emails
- Load balancing
- Database sharding
- CDN for static assets
```

---

## **💡 PROMPT UNTUK CHATGPT/COPILOT**

### **Untuk generate kode spesifik:**

```javascript
/*
BUATKAN: Email service dengan Nodemailer untuk OTP
REQUIREMENTS:
1. Gmail SMTP dengan App Password
2. HTML template yang profesional
3. Error handling dengan retry logic
4. Support dynamic data (OTP, username, expiry)
5. Logging untuk monitoring
6. Rate limiting per recipient

CONSTRAINTS:
- GRATIS tier only
- No external dependencies selain nodemailer
- Support ES6 modules
*/

// Your code here...
```

### **Untuk debugging:**

```markdown
DEBUG THIS: Error "535 Invalid Credentials" dengan Gmail SMTP

CONTEXT:
- Sudah aktifkan 2-Step Verification
- Sudah buat App Password
- Environment variables sudah set
- Port 587 digunakan
- secure: false

ERROR LOG:
{ code: 'EAUTH', command: 'AUTH PLAIN' }

Tolong berikan checklist untuk troubleshooting.
```

### **Untuk optimization:**

```markdown
OPTIMIZE THIS: OTP validation function

CURRENT ISSUES:
1. Multiple database queries
2. No caching
3. Blocking operations
4. No connection pooling

REQUIREMENTS:
1. Reduce database calls
2. Implement Redis caching
3. Use async/await properly
4. Add connection pooling
5. Implement circuit breaker

Current code: [paste code here]
```

---

## **🚀 PROMPT ALL-IN-ONE (Lengkap)**

```markdown
Saya butuh sistem OTP lengkap dengan spesifikasi:

🎯 CORE REQUIREMENTS:
1. 100% GRATIS untuk development dan production
2. Menggunakan Gmail SMTP tanpa biaya
3. MongoDB Atlas database gratis
4. Hosting gratis di Railway/Render
5. Open source dan bisa dikustomisasi

🛠️ TECH STACK:
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Email: Nodemailer + Gmail SMTP
- Security: Bcrypt, rate-limiter, helmet
- Validation: Joi atau express-validator

📁 PROJECT STRUCTURE:
otp-system/
├── src/
│   ├── config/         # Konfigurasi
│   ├── controllers/    # Logic handler
│   ├── models/         # Database models
│   ├── routes/         # API routes
│   ├── middleware/     # Custom middleware
│   ├── services/       # Business logic
│   ├── utils/          # Helper functions
│   └── app.js         # App entry
├── tests/             # Test files
├── docs/              # Documentation
└── server.js          # Server entry

🔐 SECURITY FEATURES:
1. Rate limiting: 5 requests/15min per IP
2. OTP expiry: 10 minutes
3. Max attempts: 3 kali
4. Input sanitization
5. HTTPS enforcement
6. CORS configuration

📧 EMAIL FEATURES:
1. Professional HTML template
2. Mobile responsive
3. Multi-language support (ID, EN)
4. Retry mechanism
5. Delivery tracking
6. Spam prevention

🚀 DEPLOYMENT:
1. One-click deploy to Railway
2. GitHub Actions for CI/CD
3. Auto SSL certificates
4. Health checks
5. Log monitoring
6. Backup strategy

📚 DOCUMENTATION:
1. API documentation (Postman/Swagger)
2. Setup guide dengan screenshots
3. Troubleshooting guide
4. FAQ section
5. Video tutorial link

🎯 DELIVERABLES:
1. Semua source code dengan komentar
2. Environment variables template
3. Database schema dan migration
4. Postman collection
5. Deployment scripts
6. README.md lengkap

Buatkan dalam format yang mudah diikuti, step-by-step, dengan penjelasan setiap bagian!
```

---

## **📝 PROMPT UNTUK MODIFIKASI**

### **Menambahkan fitur:**

```markdown
TAMBAHKAN FITUR: WhatsApp OTP selain email

REQUIREMENTS:
1. Gunakan Twilio WhatsApp API (free trial)
2. Fallback ke email jika WhatsApp gagal
3. Pilihan user: email atau WhatsApp
4. Rate limiting terpisah
5. Template message untuk WhatsApp

MODIFIKASI file yang diperlukan tanpa menghapus fitur email.
```

### **Mengubah provider:**

```markdown
GANTI PROVIDER: Dari Gmail ke Zoho Mail

ALASAN: Batasan daily limit Gmail

REQUIREMENTS:
1. Setup Zoho Mail gratis
2. SMTP configuration
3. Update semua kode yang terkait
4. Migration guide
5. Performance comparison
```

### **Menambah database:**

```markdown
TAMBAH DATABASE: PostgreSQL sebagai alternatif

REQUIREMENTS:
1. Dual database support (MongoDB + PostgreSQL)
2. Environment switch untuk pilih database
3. Same API interface
4. Migration script
5. Performance benchmark

Gunakan Sequelize untuk PostgreSQL.
```

---

## **💬 PROMPT UNTUK TANYA JAWAB**

### **Jika stuck:**

```markdown
Saya stuck di [bagian mana]. Error yang saya dapat: [paste error]

Sudah mencoba:
1. [Solusi 1 yang dicoba]
2. [Solusi 2 yang dicoba]
3. [Solusi 3 yang dicoba]

Environment saya:
- OS: [Windows/Mac/Linux]
- Node version: [x.x.x]
- NPM version: [x.x.x]
- Database: [MongoDB version]

Tolong berikan step-by-step debugging guide.
```

### **Untuk penjelasan konsep:**

```markdown
Jelaskan konsep [nama konsep] dalam konteks OTP system:
1. Bagaimana cara kerjanya?
2. Mengapa penting untuk OTP?
3. Implementasi praktis di Node.js
4. Best practices
5. Common mistakes
6. Contoh kode sederhana

Contoh: "JWT vs Session untuk OTP verification"
```

---

## **🎨 PROMPT UNTUK VISUALIZATION**

```markdown
Buatkan diagram untuk:
1. System architecture
2. API flow sequence
3. Database schema
4. Deployment pipeline
5. Security layers

Format: Mermaid.js atau ASCII diagram untuk copy-paste ke README.
```

---

**Gunakan prompt di atas sesuai kebutuhan spesifik Anda!** Setiap prompt dirancang untuk mendapatkan output yang terstruktur dan lengkap dari AI assistant.*
