# 🎉 Event Setting - Panduan Lengkap Implementasi

Dokumen ini menjelaskan cara menggunakan fitur **Event Setting** untuk Super Admin sesuai workflow.md.

---

## ✅ APA YANG SUDAH DIIMPLEMENTASIKAN

### 1. **Database Models** (Mongoose)
- ✅ `models/Event.js` - Model untuk event promosi
- ✅ `models/EventProduct.js` - Model untuk produk dalam event

### 2. **Backend API**
- ✅ `controllers/eventController.js` - Controller untuk semua operasi event
- ✅ `routes/events.js` - API routes untuk event management

### 3. **Dashboard Super Admin**
- ✅ `views/dashboard/admin_events.ejs` - Halaman manajemen event
- ✅ CRUD Events (Create, Read, Update, Delete)
- ✅ Statistics cards (Total Events, Active, Scheduled, Products)
- ✅ Filter events by status
- ✅ Pagination
- ✅ Modal untuk create/edit event
- ✅ Modal untuk view event details & products

### 4. **Authentication & Authorization**
- ✅ Middleware `protect` dan `authorize` untuk Super Admin only
- ✅ Token-based authentication (Bearer & Cookie)

---

## 📋 FITUR YANG TERSEDIA

### **Event Management**

#### 1. **Create Event**
- Nama event
- Deskripsi event
- Tanggal mulai & selesai
- Status: scheduled, active, inactive, completed

#### 2. **Update Event**
- Edit semua field event
- Validasi tanggal (end date harus setelah start date)

#### 3. **Delete Event**
- Soft delete dengan konfirmasi
- Menghapus semua produk dalam event

#### 4. **View Event Details**
- Detail event lengkap
- Daftar produk dalam event
- Informasi harga (original price, promo price, discount percentage)

### **Event Product Management**

#### 1. **Add Product to Event**
- Product name & description
- Original price (harga coret)
- Promo price (harga aktif)
- Discount percentage (auto-calculated)
- Commission rate & stages (optional)
- Image URL (optional)

#### 2. **Update Product**
- Edit semua field product
- Validasi harga (promo price ≤ original price)

#### 3. **Delete Product**
- Hapus produk dari event

---

## 🚀 CARA MENGGUNAKAN

### **Step 1: Login sebagai Super Admin**

1. Buka `http://localhost:3000/login`
2. Login dengan akun Super Admin
3. Setelah login, akan redirect ke `/dashboard_admin`

### **Step 2: Akses Halaman Event Management**

1. Di sidebar admin, klik menu **"Events"**
2. Atau buka langsung: `http://localhost:3000/admin/events`

### **Step 3: Membuat Event Baru**

1. Klik tombol **"Buat Event Baru"**
2. Isi form:
   - **Nama Event**: "Promo Tahun Baru 2026"
   - **Deskripsi**: "Diskon spesial tahun baru"
   - **Tanggal Mulai**: 2026-01-01 00:00
   - **Tanggal Selesai**: 2026-01-31 23:59
   - **Status**: "Scheduled" atau "Active"
3. Klik **"Simpan"**

### **Step 4: Menambahkan Produk ke Event**

1. Di tabel events, klik tombol **Eye (View)** pada event yang dipilih
2. Di modal event details, klik **"Add Product"**
3. Isi form:
   - **Product Name**: "Paket Premium"
   - **Description**: "Paket lengkap affiliate marketing"
   - **Original Price**: 1000000
   - **Promo Price**: 750000
   - **Commission Rate**: 10 (opsional)
   - **Commission Stages** (opsional):
     - Stage 1: 30%
     - Stage 2: 40%
     - Stage 3: 30%
4. Klik **"Add Product"**

### **Step 5: Mengatur Status Event**

- **Scheduled**: Event belum aktif (masa tunggu)
- **Active**: Event sedang berlangsung (muncul di landing page)
- **Inactive**: Event dinonaktifkan sementara
- **Completed**: Event sudah selesai

### **Step 6: Edit & Delete Event**

- **Edit**: Klik tombol "Edit" (ikon pensil) pada event
- **Delete**: Klik tombol "Delete" (ikon sampah), konfirmasi akan muncul

---

## 📡 API ENDPOINTS

### **Public Routes (Tanpa Authentication)**

```
GET /api/events/active
- Get semua active events untuk landing page
- Response: Array of events with products

GET /api/events/active/:eventId
- Get detail single active event
- Response: Event detail dengan products
```

### **Protected Routes (Super Admin Only)**

#### **Event Management**

```
POST /api/events
- Create new event
- Body: { event_name, description, start_date, end_date, status }

GET /api/events
- Get all events
- Query: ?status=active&page=1&limit=10

GET /api/events/:id
- Get event by ID
- Response: Event detail with products

PUT /api/events/:id
- Update event
- Body: { event_name, description, start_date, end_date, status }

DELETE /api/events/:id
- Delete event
- Akan menghapus semua produk dalam event
```

#### **Event Product Management**

```
POST /api/events/:event_id/products
- Add product to event
- Body: { product_name, product_description, original_price, promo_price, commission_rate, commission_stages, image_url }

GET /api/events/:event_id/products
- Get all products in event
- Query: ?status=active

PUT /api/events/products/:product_id
- Update product
- Body: { product_name, product_description, original_price, promo_price, commission_rate, commission_stages, image_url, status }

DELETE /api/events/products/:product_id
- Delete product from event
```

---

## 🎨 STRUKTUR DATABASE

### **Events Collection**

```javascript
{
  _id: ObjectId,
  event_name: String (required),
  description: String,
  start_date: Date (required),
  end_date: Date (required),
  status: String (enum: ['active', 'inactive', 'scheduled', 'completed']),
  created_by: ObjectId (ref: User),
  created_at: Date,
  updated_at: Date
}
```

### **Event Products Collection**

```javascript
{
  _id: ObjectId,
  event_id: ObjectId (ref: Event, required),
  product_name: String (required),
  product_description: String,
  original_price: Number (required),
  promo_price: Number (required),
  discount_percentage: Number (auto-calculated),
  commission_rate: Number,
  commission_stages: {
    stage1_rate: Number,
    stage2_rate: Number,
    stage3_rate: Number
  },
  image_url: String,
  status: String (enum: ['active', 'inactive']),
  created_at: Date,
  updated_at: Date
}
```

---

## 📝 CONTOH PENGGUNAAN

### **Contoh 1: Membuat Event Promo Tahun Baru**

**Request:**
```bash
POST /api/events
Authorization: Bearer <token>
Content-Type: application/json

{
  "event_name": "Promo Tahun Baru 2026",
  "description": "Diskon spesial menyambut tahun baru",
  "start_date": "2026-01-01T00:00:00Z",
  "end_date": "2026-01-31T23:59:59Z",
  "status": "active"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "_id": "67890abcdef12345",
    "event_name": "Promo Tahun Baru 2026",
    "description": "Diskon spesial menyambut tahun baru",
    "start_date": "2026-01-01T00:00:00Z",
    "end_date": "2026-01-31T23:59:59Z",
    "status": "active",
    "created_by": "1234567890abcdef",
    "created_at": "2026-01-29T10:00:00Z"
  }
}
```

### **Contoh 2: Menambahkan Produk ke Event**

**Request:**
```bash
POST /api/events/67890abcdef12345/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "product_name": "Paket Premium Affiliate",
  "product_description": "Paket lengkap untuk affiliate marketer",
  "original_price": 1500000,
  "promo_price": 999000,
  "commission_rate": 10,
  "commission_stages": {
    "stage1_rate": 30,
    "stage2_rate": 40,
    "stage3_rate": 30
  },
  "image_url": "https://example.com/image.jpg"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product added to event successfully",
  "data": {
    "_id": "abcdef1234567890",
    "event_id": "67890abcdef12345",
    "product_name": "Paket Premium Affiliate",
    "product_description": "Paket lengkap untuk affiliate marketer",
    "original_price": 1500000,
    "promo_price": 999000,
    "discount_percentage": 33,
    "commission_rate": 10,
    "commission_stages": {
      "stage1_rate": 30,
      "stage2_rate": 40,
      "stage3_rate": 30
    },
    "image_url": "https://example.com/image.jpg",
    "status": "active"
  }
}
```

### **Contoh 3: Get Active Events untuk Landing Page**

**Request:**
```bash
GET /api/events/active
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "67890abcdef12345",
      "event_name": "Promo Tahun Baru 2026",
      "description": "Diskon spesial menyambut tahun baru",
      "start_date": "2026-01-01T00:00:00Z",
      "end_date": "2026-01-31T23:59:59Z",
      "status": "active",
      "products": [
        {
          "_id": "abcdef1234567890",
          "product_name": "Paket Premium Affiliate",
          "original_price": 1500000,
          "promo_price": 999000,
          "discount_percentage": 33
        }
      ]
    }
  ]
}
```

---

## 🔒 KEAMANAN

1. **Authentication**: Semua route kecuali public routes memerlukan token
2. **Authorization**: Hanya Super Admin yang bisa mengakses `/api/events` (kecuali `/api/events/active`)
3. **Validation**: Input divalidasi sebelum disimpan ke database
4. **Date Validation**: End date harus setelah start date
5. **Price Validation**: Promo price tidak boleh lebih tinggi dari original price

---

## 🐛 TROUBLESHOOTING

### **Error: "Token tidak ditemukan"**
- Pastikan Anda sudah login
- Cek token di cookie atau Authorization header

### **Error: "Anda tidak memiliki akses untuk resource ini"**
- Pastikan Anda login sebagai Super Admin
- Cek role user di database

### **Error: "End date must be after start date"**
- Pastikan tanggal selesai setelah tanggal mulai

### **Error: "Promo price cannot be higher than original price"**
- Pastikan harga promo ≤ harga asli

---

## ✨ FITUR YANG AKAN DATANG (OPSIONAL)

1. **Bulk Upload Products** - Upload banyak produk sekaligus via CSV
2. **Event Analytics** - Statistik performa event (klik, konversi, revenue)
3. **Event Templates** - Template event yang bisa digunakan kembali
4. **Email Notifications** - Notifikasi ke affiliate saat event baru dibuat
5. **Event Cloning** - Clone event dengan produk-produknya
6. **Image Upload** - Upload gambar produk langsung dari dashboard
7. **Advanced Filter** - Filter event berdasarkan tanggal range, produk, dll
8. **Export to Excel** - Export data event ke Excel

---

## 📚 INTEGRASI DENGAN WORKFLOW.MD

Fitur Event Setting ini sudah sesuai dengan **workflow.md**:

### **Workflow Event Promo (lines 284-329)**
✅ Membuat event promosi dengan harga coret & harga promo
✅ Mengatur periode event
✅ Mengatur status event (active/inactive)
✅ Efek ke landing page (harga coret & harga promo)

### **Role Super Admin**
✅ Full control event management
✅ Create, Read, Update, Delete events
✅ Add products to events
✅ Atur komisi per produk/event

---

## 🎯 CHECKLIST IMPLEMENTASI

Sebelum menggunakan fitur ini, pastikan:

- [x] MongoDB sudah running
- [x] Server Express sudah berjalan di port 3000
- [x] Super Admin user sudah ada di database
- [x] Login berhasil dan token tersimpan
- [x] Bisa akses `/admin/events` setelah login
- [x] Tombol "Buat Event Baru" berfungsi
- [x] Create, Update, Delete event berfungsi
- [x] Add, Update, Delete product berfungsi
- [ ] Landing page menampilkan active events (PERLU DIBUAT)
- [ ] Affiliate link terhubung ke events (PERLU DIBUAT)

---

## 📞 SUPPORT

Jika ada masalah atau pertanyaan, hubungi:
- **Developer Team**
- **Documentation**: Lihat file `workflow.md` untuk referensi workflow

---

**Selamat menggunakan fitur Event Setting! 🎉**
