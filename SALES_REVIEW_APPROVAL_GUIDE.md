# Sales Review & Approval System - Implementation Guide

## Overview
Sistem Review & Approval lengkap telah dibuat untuk role Sales sesuai workflow. Semua halaman terhubung dengan database dan berfungsi sepenuhnya.

## Pages Implemented

### 1. Dashboard (`/dashboard_sales`)
Halaman utama dengan statistik dan overview.

**Routes:**
- `GET /dashboard_sales`

**Features:**
- Stats cards (Pending Reviews, Approved Today, Reviewing Today, Monthly Approved)
- Pending Approvals by Stage breakdown
- Pending Reviews List dengan detail lengkap
- Top Performing Affiliates leaderboard
- Monthly Statistics

---

### 2. Review & Approval Tahapan (`/sales/review`)
Halaman utama untuk review dan approve komisi sesuai tahapan.

**Routes:**
- `GET /sales/review`

**Features:**
- **Stage Tabs**: Filter berdasarkan stage (Semua, Tahap 1, Tahap 2, Tahap 3)
- **Stats Summary**: Total Pending, Review Hari Ini, Approved Hari Ini, Rejected Hari Ini
- **Commissions Table** dengan kolom:
  - Transaction code & date
  - Affiliate info
  - Customer info
  - Stage badge
  - Commission amount
  - Days pending (dengan color coding)
  - Status indicator
  - Action buttons (Detail, Approve, Reject)

**Interactive Features:**
- Tab filtering berdasarkan stage
- Sorting (Terlama/Terbaru, Amount Terbesar/Terkecil)
- Detail modal untuk melihat full info komisi
- Approve/Reject modal dengan notes
- Batch approve untuk multiple commissions
- Auto-refresh setelah action
- DP verification check untuk Stage 2 (tombol terkunci jika belum verified)

**Data Ditampilkan:**
- Chat content (untuk Stage 1)
- DP verification status (untuk Stage 2)
- Delivery/shipping info (untuk Stage 3)
- Days pending dengan warning jika > 5 atau > 7 hari

---

### 3. Validasi Chat Customer (`/sales/chat-customer`)
Khusus untuk review Stage 1 - Customer Chat CS.

**Routes:**
- `GET /sales/chat-customer`

**Features:**
- Chat content display
- Order intent detection indicator
- Approve/Reject berdasarkan validitas chat
- Stats: Total Pending, Order Intent Detected, No Intent

**Workflow:**
- Review chat customer
- Cek apakah ada order intent
- Approve jika valid, reject jika tidak ada intent

---

### 4. Approval Komisi (`/sales/komisi`)
Overview semua komisi dengan berbagai status.

**Routes:**
- `GET /sales/komisi`

**Features:**
- Stats: Total Commissions, In Review, Approved, Rejected
- Full table dengan semua komisi
- Status badges:
  - Stage Status: waiting, in_review, approved, rejected
  - Commission Status: pending, approved, ready_for_withdraw, paid
- Reviewed by information

---

### 5. Daftar Affiliate & Performa (`/sales/affiliate`)
Monitoring performa semua affiliate.

**Routes:**
- `GET /sales/affiliate`

**Features:**
- Stats: Total Affiliates, Active This Month, Total Commission Earned
- Performance table per affiliate:
  - Contact info (name, email, phone)
  - Total transactions
  - Approved stages count
  - Pending reviews count
  - Rejected stages count
  - Total commission earned
  - Ready for withdraw amount
  - Status (active/inactive/suspended)
- Last activity tracking

---

### 6. Riwayat Approval/Reject (`/sales/riwayat`)
Audit trail semua tindakan yang dilakukan Sales.

**Routes:**
- `GET /sales/riwayat`

**Features:**
- Stats: Total Actions, Total Approved, Total Rejected
- History log dengan detail:
  - Action type (approve/reject)
  - Transaction info
  - Affiliate & customer
  - Amount
  - Notes
  - Action by & timestamp
  - Commission log audit trail

---

### 7. Notifikasi Pending Approval (`/sales/notifikasi`)
Alert system untuk komisi yang perlu perhatian.

**Routes:**
- `GET /sales/notifikasi`

**Features:**
- Stats: Total Alerts, Expired, Urgent, DP Not Verified
- Priority-based sorting:
  1. DP Belum Verified (highest priority)
  2. Expired (>7 hari)
  3. Urgent (>5 hari)
  4. Normal
- Color-coded alerts
- Quick action buttons

**Alert Types:**
- **DP Belum Verified**: Stage 2 yang belum divalidasi Finance
- **Expired (>7 hari)**: Lewat deadline review
- **Urgent (>5 hari)**: Mendekati deadline
- **Normal**: Masih dalam waktu aman

---

## API Endpoints

### Commission Details
```http
GET /api/sales/commissions/:id
```
Mendapatkan detail lengkap komisi untuk review.

**Response:**
```json
{
  "success": true,
  "data": {
    "commission_id": 1,
    "amount": 50000,
    "stage_number": 1,
    "stage_name": "Customer Chat CS",
    "transaction_code": "TRX-001",
    "affiliate_name": "John Doe",
    "customer_name": "Jane Smith",
    "chat_content": "...",
    "dp_verified": true,
    "days_pending": 2
  }
}
```

### Approve Commission
```http
POST /api/sales/commissions/:id/approve
Content-Type: application/json

{
  "notes": "Chat validated - customer shows clear order intent"
}
```

**Logic:**
- Update stage_status → `approved`
- Update commission_status → `approved`
- Jika semua stages approved → `ready_for_withdraw`
- Untuk Stage 2: Validasi DP verified dulu
- Create audit log

**Response:**
```json
{
  "success": true,
  "message": "Commission approved successfully",
  "data": {
    "commission_id": 1,
    "stage_status": "approved",
    "commission_status": "ready_for_withdraw"
  }
}
```

### Reject Commission
```http
POST /api/sales/commissions/:id/reject
Content-Type: application/json

{
  "notes": "No clear order intent detected",
  "reason": "Invalid chat"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Commission rejected successfully",
  "data": {
    "commission_id": 1,
    "stage_status": "rejected",
    "commission_status": "rejected"
  }
}
```

### Batch Approve
```http
POST /api/sales/commissions/batch-approve
Content-Type: application/json

{
  "commission_ids": [1, 2, 3],
  "notes": "Batch approval - all valid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Batch approval completed: 2 approved, 1 failed",
  "data": {
    "approved": [
      {"commission_id": 1, "status": "approved"},
      {"commission_id": 2, "status": "approved"}
    ],
    "failed": [
      {"commission_id": 3, "error": "DP not verified"}
    ]
  }
}
```

### Get Pending Commissions
```http
GET /api/sales/commissions/pending?stage=1&limit=50
```

**Query Parameters:**
- `stage`: Filter by stage number (optional)
- `limit`: Max results (default: 50)

### Get Commissions by Stage
```http
GET /api/sales/commissions/stage/:stageNumber?status=in_review
```

### Get Affiliate Performance
```http
GET /api/sales/affiliates/performance?limit=20&sortBy=total_commission&sortOrder=DESC
```

### Get Sales Statistics
```http
GET /api/sales/statistics?period=30
```

**Response:**
```json
{
  "success": true,
  "data": {
    "overall": {
      "total_approved": 150,
      "total_rejected": 10,
      "total_in_review": 25,
      "approved_amount": 5000000
    },
    "byStage": [...],
    "dailyTrend": [...]
  }
}
```

---

## Workflow Implementation

### Stage 1 - Customer Chat CS
1. Commission created with status `waiting`
2. System marks as `in_review`
3. Sales reviews chat content
4. **If valid intent**: Approve → `approved`
5. **If no intent**: Reject → `rejected`
6. **If >7 days**: Auto expire → `expired`

### Stage 2 - Down Payment (DP)
1. Customer pays DP
2. Finance verifies DP → `dp_verifications.verified = 1`
3. Commission marked as `in_review`
4. Sales **CANNOT approve** until DP verified
5. After DP verified: Sales approves → `approved`

**Validation:**
```javascript
if (stage_number === 2 && !dp_verified) {
  throw new Error('DP must be verified by Finance before approval');
}
```

### Stage 3 - Produk Dikirim/Diterima
1. Product shipped/delivered
2. Commission marked as `in_review`
3. Sales verifies delivery proof
4. Approve → `approved`

### Final Status - Ready for Withdraw
```
Jika semua stages (1, 2, 3) approved
→ commission_status = 'ready_for_withdraw'
→ Affiliate can withdraw
```

---

## Database Queries

### Key Tables Used:
- `commissions` - Main commission data
- `commission_stages` - Stage configuration
- `transactions` - Transaction details
- `users` - Affiliate info
- `customers` - Customer info
- `chat_histories` - Chat content (Stage 1)
- `dp_verifications` - DP verification (Stage 2)
- `commission_logs` - Audit trail

### Optimized Queries:
- Indexed joins on `stage_status`, `commission_status`
- Subqueries for DP verification status
- Conditional aggregation for stats
- Date filtering with `DATEDIFF()`

---

## Sidebar Navigation

Updated sidebar with correct paths:
- **Dashboard**: `/dashboard_sales`
- **Review & Approval**: `/sales/review`
- **Validasi Chat**: `/sales/chat-customer`
- **Approval Komisi**: `/sales/komisi`
- **Daftar Affiliate**: `/sales/affiliate`
- **Riwayat**: `/sales/riwayat`
- **Notifikasi**: `/sales/notifikasi`

---

## Security Features

1. **Authentication**: All routes use `requireAuth` middleware
2. **Authorization**: Role-based access control
3. **Transaction Safety**: Database transactions with rollback
4. **SQL Injection Prevention**: Prepared statements
5. **Audit Logging**: All actions logged to `commission_logs`
6. **Input Validation**: Notes and reasons sanitized

---

## Files Created/Modified

### New Files Created:
1. `views/sales/review.ejs` - Review & approval page (main)
2. `views/sales/chat_customer.ejs` - Chat validation page
3. `views/sales/komisi.ejs` - Commission overview page
4. `views/sales/affiliate.ejs` - Affiliate performance page
5. `views/sales/riwayat.ejs` - Approval history page
6. `views/sales/notifikasi.ejs` - Notifications page

### Modified Files:
1. `controllers/salesController.js` - Added SalesPageController class
2. `routes/sales.js` - Updated exports
3. `server.js` - Added all sales page routes
4. `views/sidebar/sales.ejs` - Fixed dashboard path

---

## Testing

### Server Status:
✅ Running on port 5000
✅ All routes responding
✅ Database connected
✅ Syntax validated

### Test Routes:
```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Test dashboard (should redirect to login if not authenticated)
curl http://localhost:5000/dashboard_sales

# Test review page
curl http://localhost:5000/sales/review

# Test API endpoints (need auth token)
curl http://localhost:5000/api/sales/commissions/pending
```

---

## Future Enhancements

1. **Real-time Updates**: WebSocket untuk live notifications
2. **Email Notifications**: Alert ke affiliate saat approve/reject
3. **Advanced Filters**: Date range, amount range, affiliate filter
4. **Export Features**: Excel/PDF export untuk reports
5. **Bulk Actions**: More batch operations
6. **Analytics Dashboard**: Charts dan graphs
7. **Mobile Responsive**: PWA version untuk mobile
8. **Comments System**: Threaded comments untuk approvals

---

## Usage

### Access Sales Dashboard:
1. Login sebagai user dengan role "sales"
2. Redirect otomatis ke `/dashboard_sales`
3. Navigasi menggunakan sidebar
4. Lakukan review dan approval sesuai workflow

### Typical Workflow:
1. Cek **Notifikasi** untuk alerts
2. Review **Chat Customer** (Stage 1)
3. Tunggu Finance verify **DP** (Stage 2)
4. Approve Stage 2 setelah DP verified
5. Review **Pengiriman** (Stage 3)
6. Approve final stage
7. Cek **Riwayat** untuk audit trail
8. Monitor **Performa Affiliate** secara berkala

---

## Notes

- Semua data real-time dari database
- Auto-refresh setelah action
- Responsive design dengan Tailwind CSS
- Indonesian language untuk semua UI
- Error handling dengan user-friendly messages
- Loading states untuk better UX
- Modal dialogs untuk confirmations
- Color-coded status badges
- Priority-based sorting di notifikasi

**Status**: ✅ Fully functional and connected to database
