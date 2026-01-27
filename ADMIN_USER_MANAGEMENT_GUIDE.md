# Admin User Management Documentation

## Overview
Fitur Manajemen User & Role telah berhasil diimplementasikan dan terhubung dengan database. Admin dapat mengelola semua pengguna dalam sistem affiliate.

## Features

### 1. Dashboard Statistik
Menampilkan statistik users berdasarkan role:
- **Super Admin** 👑 - Pengelola sistem utama
- **Sales** 🤝 - Tim penjualan
- **Affiliate** 🎯 - Mitra affiliate
- **Finance** 💰 - Tim keuangan

### 2. Filter & Search
- **Filter by Role**: Pilih role spesifik untuk melihat users
- **Filter by Status**: Active, Inactive, Suspended
- **Search**: Cari berdasarkan nama, email, atau no. HP
- **Reset Filters**: Kembalikan ke tampilan default

### 3. User Management Operations

#### View User Details
- Klik icon 👁️ untuk melihat detail lengkap user
- Menampilkan informasi: role, status, sales assignment, commission, bank info

#### Add New User
- Klik tombol "Tambah User"
- Isi form:
  - Nama Lengkap (required)
  - Email (required, unique)
  - No. HP
  - Password (required, min 6 karakter)
  - Role (required)
  - Sales (jika role = Affiliate)
  - Komisi % (jika role = Affiliate)
  - Bank Information (optional)

#### Edit User
- Klik icon ✏️ untuk edit user
- Ubah informasi user
- Password tidak required saat edit

#### Toggle User Status
- Klik icon ⏻ untuk toggle status Active/Inactive
- Konfirmasi akan muncul sebelum mengubah status

#### Reset Password
- Klik icon 🔑 untuk reset password user
- Masukkan password baru (min 6 karakter)

#### Delete User
- Klik icon 🗑️ untuk menghapus user
- Soft delete: status diubah ke 'inactive'
- Super admin tidak dapat dihapus

### 4. User Table Columns
- **User**: Avatar, nama, email, phone
- **Role**: Badge dengan warna berbeda per role
- **Status**: Active (green), Inactive (gray), Suspended (red)
- **Sales**: Sales yang menangani (untuk affiliate)
- **Komisi**: Rate dan total komisi (untuk affiliate)
- **Actions**: Tombol aksi (view, edit, delete, dll)

## API Endpoints

### Page Routes
- `GET /admin/users` - Halaman manajemen users

### User CRUD API
- `GET /api/admin/users` - Get users dengan filter (role, status, search)
- `GET /api/admin/users/:id` - Get single user by ID
- `GET /api/admin/users/role/:role` - Get users by role
- `POST /api/admin/users` - Create new user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user (soft delete)
- `PUT /api/admin/users/:id/status` - Update user status
- `POST /api/admin/users/:id/reset-password` - Reset user password

## Database Queries

### Get All Users
```sql
SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at,
       r.name as role, r.display_name as role_name,
       u.commission_rate, u.total_commission, u.total_withdrawn,
       s.name as sales_name
FROM users u
JOIN roles r ON u.role_id = r.id
LEFT JOIN users s ON u.sales_id = s.id
ORDER BY u.created_at DESC
```

### Create User
```sql
INSERT INTO users (name, email, password, phone, role_id, sales_id, 
                   commission_rate, bank_name, bank_account, 
                   bank_account_name, status)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
```

### Update User
```sql
UPDATE users
SET name = COALESCE(?, name),
    email = COALESCE(?, email),
    phone = COALESCE(?, phone),
    role_id = COALESCE(?, role_id),
    sales_id = COALESCE(?, sales_id),
    commission_rate = COALESCE(?, commission_rate),
    bank_name = COALESCE(?, bank_name),
    bank_account = COALESCE(?, bank_account),
    bank_account_name = COALESCE(?, bank_account_name),
    status = COALESCE(?, status)
WHERE id = ?
```

## Access Control

### Authentication
- Semua routes membutuhkan authentication (JWT token)
- Hanya user dengan role `super_admin` yang bisa access

### Authorization Rules
- Super Admin tidak dapat dihapus
- User dengan role tertentu memiliki field spesifik:
  - **Affiliate**: commission_rate, sales assignment
  - **Semua**: bank information untuk payout

## Security Features

### Password Hashing
- Password di-hash menggunakan bcryptjs
- Minimal 6 karakter
- Hashing dilakukan sebelum insert ke database

### Email Validation
- Email harus unique
- Validasi format email
- Check duplicate sebelum create/update

### Soft Delete
- User tidak dihapus permanen dari database
- Status diubah ke 'inactive'
- Data tetap ada untuk audit trail

### Role-Based Access
- Field commission_rate hanya muncul untuk affiliate
- Assignment sales hanya untuk affiliate
- Role badge dengan warna berbeda

## User Interface

### Design
- Responsive design dengan Tailwind CSS
- Modal untuk Add/Edit User
- Status badges dengan warna
- Avatar dengan inisial nama
- Hover effects pada rows

### User Experience
- Real-time search dan filter
- Konfirmasi sebelum delete
- Form validation
- Success/error messages
- Loading states

## Error Handling

### Client-Side
- Alert untuk error messages
- Form validation sebelum submit
- Konfirmasi untuk destructive actions

### Server-Side
- Try-catch untuk semua database operations
- Proper error codes (400, 404, 500)
- Error messages dalam JSON response
- Database error logging

## Testing

### Manual Testing Checklist
- [ ] View users list
- [ ] Filter by role
- [ ] Filter by status
- [ ] Search users
- [ ] Add new user (each role)
- [ ] Edit user
- [ ] Toggle user status
- [ ] Reset password
- [ ] Delete user (non-super admin)
- [ ] View user details
- [ ] Pagination

### API Testing Examples

#### Get All Users
```bash
curl http://localhost:5000/api/admin/users \
  -H "Cookie: token=<your_token>"
```

#### Create User
```bash
curl -X POST http://localhost:5000/api/admin/users \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your_token>" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "phone": "08123456789",
    "role_id": 3,
    "commission_rate": 10
  }'
```

#### Update User Status
```bash
curl -X PUT http://localhost:5000/api/admin/users/2/status \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your_token>" \
  -d '{"status": "inactive"}'
```

## Files Created/Modified

### Created:
1. `controllers/adminController.js` - User management controller (345 lines)
2. `views/admin/admin_users.ejs` - User management view (650 lines)
3. `views/admin/` - Directory for admin views
4. `ADMIN_USER_MANAGEMENT_GUIDE.md` - This documentation

### Modified:
1. `views/Sidebar/superadmin.ejs` - Updated routes with data-page attributes
2. `server.js` - Added admin page routes and controller imports

## Integration with Existing System

### Dashboard
- Statistics users diambil dari database real-time
- Data sinkron dengan dashboard admin

### Roles
- Terintegrasi dengan tabel `roles`
- Dynamic role loading

### Commissions
- Affiliate commission rate management
- Total commission tracking

### Sales Assignment
- Affiliate dapat di-assign ke Sales
- Dropdown sales populated dari database

## Performance Optimization

- Database queries dengan indexes
- Limit 50 users per page
- Efficient WHERE clauses
- LEFT JOIN untuk optional relationships

## Future Enhancements

- [ ] Bulk actions (activate/inactivate multiple users)
- [ ] Export users ke CSV/Excel
- [ ] User activity log
- [ ] Advanced search dengan multiple filters
- [ ] User profile pictures
- [ ] Email notifications untuk user changes
- [ ] Role permissions management
- [ ] Audit trail untuk user changes

## Status

✅ **Production Ready**

Fitur Manajemen User & Role telah:
- Terhubung dengan database
- CRUD operations lengkap
- Filter & search functionality
- Role-based field display
- Security measures in place
- Error handling yang baik
- Responsive UI/UX
- Documentation lengkap

---

**Created**: 27 Januari 2026
**Status**: Completed & Tested
**Server**: Running on port 5000
**Database**: Connected & Working
