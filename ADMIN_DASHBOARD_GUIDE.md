# Admin Dashboard Documentation

## Overview
Super Admin Dashboard telah berhasil dibuat dan terhubung dengan database. Dashboard ini memberikan monitoring lengkap untuk seluruh sistem affiliate.

## Features

### 1. Dashboard Statistics
- **Total Users**: Menampilkan jumlah user berdasarkan role (Admin, Sales, Affiliate, Finance)
- **Total Transactions**: Statistik transaksi lengkap (Pending, DP Paid, Shipped, Completed)
- **Total Revenue**: Total pendapatan dari transaksi dan conversion rate
- **Pending Payout**: Jumlah payout yang pending dan siap untuk withdraw

### 2. Commission Management
- **Status Komisi**: Monitoring komisi berdasarkan status
  - Total Komisi: Semua komisi dalam sistem
  - Siap Withdraw: Komisi yang siap dicairkan
  - Dalam Review: Komisi yang sedang direview oleh Sales
  - Sudah Dibayar: Komisi yang sudah dicairkan

### 3. Transaction Monitoring
- **Status Transaksi**: Visualisasi status transaksi
  - Total: Semua transaksi
  - Pending: Menunggu pembayaran
  - DP Paid: DP sudah dibayar
  - Shipped: Produk dikirim
  - Completed: Transaksi selesai

### 4. Recent Activities
- **Transaksi Terbaru**: 10 transaksi terakhir dengan detail customer dan affiliate
- **Komisi Pending Review**: Daftar komisi yang menunggu review dari Sales

### 5. System Alerts
- **Expired Reviews**: Alert untuk komisi tahap 1 yang belum direview > 7 hari
- **Ready for Withdraw**: Alert untuk komisi yang siap dicairkan
- **Pending Payouts**: Alert untuk payout requests yang pending

## API Endpoints

Semua endpoint membutuhkan authentication (JWT token) dan role Super Admin.

### Statistics
- `GET /api/admin/stats` - Get dashboard statistics

### Commission Stages
- `GET /api/admin/commission-stages` - Get all commission stages
- `POST /api/admin/commission-stages` - Create new commission stage
- `PUT /api/admin/commission-stages/:id` - Update commission stage

### Reviews & Transactions
- `GET /api/admin/pending-reviews` - Get commissions pending review
- `GET /api/admin/recent-transactions` - Get recent transactions

### Users
- `GET /api/admin/users` - Get all users with filtering
- `PUT /api/admin/users/:id/status` - Update user status

### Payouts
- `GET /api/admin/payout-batches` - Get payout batches
- `POST /api/admin/payout-batches/:id/approve` - Approve payout batch

### System
- `GET /api/admin/system-alerts` - Get system alerts

## Accessing the Dashboard

1. **Start the server**:
   ```bash
   npm start
   ```

2. **Login as Super Admin**:
   - URL: `http://localhost:5000/login`
   - Use credentials for a user with `super_admin` role

3. **Access Dashboard**:
   - URL: `http://localhost:5000/dashboard_admin`
   - Dashboard akan otomatis load data dari database

## Database Connection

Dashboard terhubung dengan database `affiliate_system` menggunakan koneksi pool MySQL:

- **Host**: localhost
- **Port**: 3306
- **Database**: affiliate_system
- **Connection Pool**: 10 connections

## Files Created/Modified

### Created:
1. `routes/admin.js` - Admin API routes (451 lines)
2. `ADMIN_DASHBOARD_GUIDE.md` - This documentation

### Modified:
1. `controllers/dashboardController.js` - Added `superAdminDashboard()` method
2. `views/dashboard/dashboard_superadmin.ejs` - Updated with dynamic data
3. `server.js` - Added admin routes integration

## Testing the Dashboard

### Test 1: Server Status
```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2026-01-27T..."
}
```

### Test 2: Admin Dashboard (requires auth)
```bash
# First login to get token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}'

# Then use token to access admin stats
curl http://localhost:5000/api/admin/stats \
  -H "Cookie: token=<your_token>"
```

### Test 3: View Dashboard
1. Open browser: `http://localhost:5000/login`
2. Login with super admin credentials
3. Redirect to: `http://localhost:5000/dashboard_admin`

## Data Displayed

Dashboard menampilkan data real-time dari database:

1. **Users Data**: Query dari tabel `users` dan `roles`
2. **Transactions**: Query dari tabel `transactions`
3. **Commissions**: Query dari tabel `commissions` dan `commission_stages`
4. **Payouts**: Query dari tabel `withdraw_requests`
5. **Alerts**: Query dengan condition untuk expired reviews, pending payouts, dll.

## Performance Optimization

- Database queries menggunakan indexes yang sudah ada
- Data diambil secara parallel untuk performance
- Limit results untuk recent transactions (10 items)
- Efisiensi query dengan agregasi di database level

## Error Handling

- Jika database connection gagal: Dashboard menampilkan error message
- Jika query error: Dashboard menampilkan "Gagal memuat data dashboard"
- API endpoints return proper error codes dan messages

## Security

- Semua admin routes membutuhkan authentication
- Role checking untuk memastikan hanya super admin yang bisa access
- SQL injection prevention dengan parameterized queries
- Input validation dengan express-validator

## Future Enhancements

- Export data ke CSV/Excel
- Advanced filtering dan search
- Real-time updates dengan WebSocket
- Charts dan graphs dengan Chart.js
- Email notifications untuk alerts

## Status

✅ **Production Ready**

Dashboard admin telah:
- Terhubung dengan database
- Menampilkan data real-time
- Memiliki error handling
- Security measures in place
- API endpoints lengkap
- Documentation lengkap

---

**Created**: 27 Januari 2026
**Status**: Completed & Tested
**Server**: Running on port 5000
**Database**: Connected & Working
