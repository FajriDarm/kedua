# Sales Dashboard - Implementation Guide

## Overview
Sales Dashboard telah berhasil dibuat dan terhubung dengan database. Dashboard ini menyediakan fitur lengkap untuk role Sales sesuai workflow yang didefinisikan dalam `workflow.md`.

## Features Implemented

### 1. Dashboard Sales (`/dashboard_sales`)
#### Stats Cards
- **Pending Reviews**: Jumlah komisi yang menunggu review
- **Approved Today**: Jumlah komisi yang di-approved hari ini
- **Reviewing Today**: Jumlah komisi yang sedang direview hari ini
- **Monthly Approved**: Total komisi yang di-approved bulan ini

#### Pending Approvals by Stage
Menampilkan breakdown approval pending per tahap:
- Stage 1: Customer Chat CS
- Stage 2: Down Payment (DP)
- Stage 3: Produk Dikirim/Diterima

#### Pending Reviews List
Daftar lengkap komisi yang menunggu review dengan informasi:
- Transaction code & date
- Affiliate name & email
- Customer name & phone
- Stage information
- Commission amount
- Days pending (dengan indikator warna)
- Tombol Review untuk setiap komisi

#### Top Performing Affiliates
Leaderboard 10 affiliate teratas berdasarkan:
- Total transactions
- Approved stages
- Pending reviews
- Total commission earned

#### Monthly Statistics
Statistik 30 hari terakhir:
- Total Approved
- Total Rejected
- Approved Amount
- Rejected Amount

### 2. Sales API Endpoints

#### Get Commission Details
```
GET /api/sales/commissions/:id
```
Mendapatkan detail lengkap komisi untuk review.

#### Approve Commission
```
POST /api/sales/commissions/:id/approve
Body: { notes: string }
```
Menyetujui komisi. Untuk Stage 2, akan memverifikasi bahwa DP sudah diverifikasi oleh Finance.

#### Reject Commission
```
POST /api/sales/commissions/:id/reject
Body: { notes: string, reason: string }
```
Menolak komisi dengan alasan.

#### Get Pending Commissions
```
GET /api/sales/commissions/pending?stage=1&limit=50
```
Mendapatkan daftar komisi yang menunggu review.

#### Get Commissions by Stage
```
GET /api/sales/commissions/stage/:stageNumber?status=in_review
```
Filter komisi berdasarkan stage number.

#### Get Affiliate Performance
```
GET /api/sales/affiliates/performance?limit=20&sortBy=total_commission&sortOrder=DESC
```
Mendapatkan performa affiliate dengan sorting.

#### Get Sales Statistics
```
GET /api/sales/statistics?period=30
```
Statistik lengkap dengan breakdown per stage dan daily trend.

#### Batch Approve Commissions
```
POST /api/sales/commissions/batch-approve
Body: { commission_ids: number[], notes: string }
```
Approval multiple komisi sekaligus.

## Database Connection

Dashboard menggunakan koneksi pool ke MySQL database:
- **Host**: localhost
- **Database**: affiliate_system
- **Connection Pool**: 10 connections
- **Queries**: Optimized dengan proper JOIN dan indexes

## Workflow Implementation

### Stage 1 - Customer Chat CS
- Sales review chat customer (maksimal 7 hari)
- Jika tidak ada intent order → status `expired`
- Jika ada intent order → status `approved`

### Stage 2 - Down Payment (DP)
- Finance verifikasi DP terlebih dahulu
- Sales hanya bisa approve setelah DP verified
- Validasi otomatis di endpoint approval

### Stage 3 - Produk Dikirim/Diterima
- Sales verifikasi bukti pengiriman
- Approve final stage

### Commission Status Flow
```
waiting → in_review → approved → ready_for_withdraw → paid
                  ↓
               rejected
```

## Files Created/Modified

### New Files
1. **routes/sales.js** - API routes untuk Sales
2. **controllers/salesController.js** - Controller dengan semua business logic

### Modified Files
1. **views/dashboard/dashboard_sales.ejs** - Update dengan data real dari database
2. **controllers/dashboardController.js** - Tambah method `salesDashboard()`
3. **server.js** - Register Sales routes dan update dashboard route

## Testing

### Server Status
Server berjalan di port 5000:
```bash
# Check server running
netstat -ano | findstr :5000

# Test health endpoint
curl http://localhost:5000/api/health
```

### Access Dashboard
1. Login sebagai user dengan role "sales"
2. Redirect otomatis ke `/dashboard_sales`
3. Semua data ditampilkan real-time dari database

## Security

- Semua endpoint menggunakan `requireAuth` middleware
- User hanya bisa mengakses dashboard sesuai role
- Transaction handling untuk approval/rejection dengan rollback jika error
- Input validation pada semua endpoints

## Future Enhancements

Fitur yang bisa ditambahkan:
1. Modal/Popup untuk review commission details
2. Real-time notifications untuk pending approvals
3. Export data ke Excel/PDF
4. Chart/Graph untuk visualisasi trend
5. Filter & search yang lebih advanced
6. Email notifications ke affiliate saat approval/rejection

## Database Schema Used

Tables yang di-query:
- `users` - Data affiliate
- `transactions` - Data transaksi
- `commissions` - Data komisi
- `commission_stages` - Konfigurasi tahap komisi
- `customers` - Data customer
- `chat_histories` - History chat customer
- `dp_verifications` - Verifikasi DP oleh Finance
- `commission_logs` - Log aktivitas approval

## Notes

- Semua queries menggunakan prepared statements untuk mencegah SQL injection
- Error handling dengan try-catch dan transaction rollback
- Logging error untuk debugging
- Responsive design dengan Tailwind CSS
- Indonesian language untuk semua labels dan messages
