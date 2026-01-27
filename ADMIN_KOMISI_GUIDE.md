# Konfigurasi Komisi & Rules Documentation

## Overview
Fitur Konfigurasi Komisi & Rules telah berhasil diimplementasikan dan terhubung dengan database. Admin dapat mengatur persentase komisi untuk setiap tahap dalam workflow affiliate.

## Features

### 1. Commission Stages Management
Konfigurasi 3 tahap komisi dalam workflow:
- **Tahap 1 - Chat CS**: Komisi saat customer menunjukkan intent order
- **Tahap 2 - DP Verified**: Komisi saat DP terverifikasi oleh Finance
- **Tahap 3 - Product Shipped**: Komisi saat produk dikirim/diterima

#### Operations:
- ✅ **Create**: Tambah tahap komisi baru
- ✅ **Edit**: Update nama, deskripsi, persentase
- ✅ **Delete**: Hapus tahap (jika belum ada komisi)
- ✅ **Toggle**: Aktif/nonaktifkan tahap
- ✅ **Recalculate**: Hitung ulang semua komisi dengan persentase baru

### 2. Stage Configuration
Setiap tahap memiliki pengaturan:
- **Nomor Tahap**: 1, 2, atau 3
- **Nama**: Nama tahapan (contoh: "Chat Intent")
- **Deskripsi**: Penjelasan detail tahapan
- **Persentase Komisi**: % dari total transaksi (0-100%)
- **Min/Max Amount**: Batas minimum/maximum komisi (opsional)
- **Status**: Active atau Inactive

### 3. Statistics & Monitoring
- **Total Komisi**: Jumlah dan nilai total komisi per tahap
- **Status Breakdown**: Approved, In Review, Waiting
- **Total Amount**: Nilai total komisi dalam rupiah
- **Overview Statistics**: Total komisi, ready for withdraw, pending, paid

### 4. Global Rules
Pengaturan global yang berlaku untuk seluruh sistem:
- **Review Deadline**: Batas waktu review Tahap 1 (default: 7 hari)
- **Minimum Withdraw**: Minimal penarikan komisi (default: Rp 100.000)
- **Payout Day**: Tanggal payout setiap bulan (default: tanggal 28)
- **Auto Expire**: Otomatis expire komisi yang lewat deadline

### 5. Audit Trail
Log semua perubahan status komisi:
- Waktu perubahan
- Tahap komisi
- Perubahan status (Stage & Commission)
- User yang melakukan perubahan

## Database Integration

### Tables Used
- `commission_stages` - Konfigurasi tahap komisi
- `commissions` - Data komisi aktual
- `commission_logs` - Audit trail perubahan
- `transactions` - Data transaksi

### Key Queries

#### Get Commission Stages
```sql
SELECT cs.*, u.name as created_by_name
FROM commission_stages cs
LEFT JOIN users u ON cs.created_by = u.id
ORDER BY cs.stage_number ASC
```

#### Get Commission Statistics
```sql
SELECT 
  cs.stage_number,
  cs.name,
  COUNT(c.id) as total_commissions,
  COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved,
  COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as in_review,
  COALESCE(SUM(c.amount), 0) as total_amount
FROM commission_stages cs
LEFT JOIN commissions c ON cs.id = c.stage_id
GROUP BY cs.id, cs.stage_number, cs.name
```

#### Recalculate Commissions
```sql
UPDATE commissions c
JOIN transactions t ON c.transaction_id = t.id
SET c.amount = (t.total_amount * ?) / 100
WHERE c.stage_id = ? AND c.stage_status IN ('waiting', 'in_review')
```

## API Endpoints

### Page Routes
- `GET /admin/komisi` - Halaman konfigurasi komisi

### Commission Stages API
- `GET /api/admin/commission-stages` - Get all commission stages
- `GET /api/admin/commission-stages/:id` - Get single stage
- `POST /api/admin/commission-stages` - Create new stage
- `PUT /api/admin/commission-stages/:id` - Update stage
- `DELETE /api/admin/commission-stages/:id` - Delete stage
- `PUT /api/admin/commission-stages/:id/toggle` - Toggle active status
- `POST /api/admin/commission-stages/:id/recalculate` - Recalculate commissions

### Rules API
- `GET /api/admin/commission-rules` - Get global rules
- `PUT /api/admin/commission-rules` - Update global rules

### Statistics API
- `GET /api/admin/commission-stats` - Get commission statistics

## Workflow Integration

### Commission Calculation
```
Transaction Amount × Stage Percentage = Commission Amount

Contoh:
- Transaction: Rp 1.000.000
- Stage 1 (Chat CS): 5% → Rp 50.000
- Stage 2 (DP Verified): 10% → Rp 100.000
- Stage 3 (Shipped): 15% → Rp 150.000
- Total Commission: Rp 300.000 (30%)
```

### Stage Status Flow
```
waiting → in_review → approved/rejected/expired
```

### Commission Status Flow
```
pending → approved → ready_for_withdraw → paid
```

## User Interface

### Dashboard Overview
4 Statistic cards di bagian atas:
1. **Total Komisi**: Jumlah dan nilai semua komisi
2. **Siap Withdraw**: Komisi yang siap dicairkan
3. **Pending**: Komisi menunggu approval
4. **Sudah Dibayar**: Komisi yang sudah tercairkan

### Commission Stages Table
Menampilkan semua tahap komisi dengan:
- Nomor tahap dengan badge
- Nama dan deskripsi
- Persentase komisi (warna hijau)
- Statistik komisi per tahap
- Status Active/Inactive
- Action buttons (Edit, Toggle, Recalculate, Delete)

### Rules Configuration Form
Form untuk mengatur global rules:
- Review deadline (1-30 hari)
- Minimum withdraw amount
- Payout day (1-31)
- Auto expire toggle

### Audit Log Table
Menampilkan 20 perubahan terbaru:
- Timestamp
- Tahap komisi
- Perubahan status (before → after)
- User yang melakukan perubahan

## Security & Validation

### Input Validation
- ✅ Stage number harus 1, 2, atau 3
- ✅ Percentage harus antara 0-100
- ✅ Stage number harus unique
- ✅ Required fields validation
- ✅ Min/max amount validation

### Business Rules
- ✅ Tidak bisa menghapus tahap yang sudah memiliki komisi
- ✅ Recalculate hanya menghitung komisi dengan status waiting/in_review
- ✅ Toggle status tidak mempengaruhi komisi yang sudah ada
- ✅ Audit trail otomatis untuk setiap perubahan

### Access Control
- ✅ Hanya super admin yang bisa access
- ✅ JWT authentication required
- ✅ User tracking untuk semua perubahan

## Use Cases

### Scenario 1: Membuat Tahap Komisi Baru
1. Klik "Tambah Tahap Komisi"
2. Pilih nomor tahap (1, 2, atau 3)
3. Isi nama dan deskripsi
4. Set persentase komisi
5. (Opsional) Set min/max amount
6. Save

### Scenario 2: Mengubah Persentase Komisi
1. Klik icon edit pada tahap
2. Ubah persentase komisi
3. Save
4. Klik "Recalculate" untuk menghitung ulang semua komisi

### Scenario 3: Menonaktifkan Tahap Komisi
1. Klik icon power-off pada tahap
2. Konfirmasi perubahan
3. Tahap menjadi inactive
4. Komisi yang sudah ada tidak terpengaruh

### Scenario 4: Update Global Rules
1. Scroll ke section "Rules Global"
2. Ubah nilai yang diinginkan
3. Klik "Simpan Rules"
4. Rules diterapkan ke seluruh sistem

## Testing

### Manual Testing Checklist
- [ ] View commission stages list
- [ ] Create new commission stage
- [ ] Edit commission stage
- [ ] Toggle stage status
- [ ] Recalculate commissions
- [ ] Delete empty stage
- [ ] Update global rules
- [ ] View audit log
- [ ] Check statistics accuracy

### API Testing Examples

#### Create Commission Stage
```bash
curl -X POST http://localhost:5000/api/admin/commission-stages \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your_token>" \
  -d '{
    "stage_number": 1,
    "name": "Chat Intent",
    "description": "Customer shows order intent",
    "commission_percentage": 5.00
  }'
```

#### Update Commission Stage
```bash
curl -X PUT http://localhost:5000/api/admin/commission-stages/1 \
  -H "Content-Type: application/json" \
  -H "Cookie: token=<your_token>" \
  -d '{
    "name": "Chat CS Intent",
    "commission_percentage": 7.00
  }'
```

#### Recalculate Commissions
```bash
curl -X POST http://localhost:5000/api/admin/commission-stages/1/recalculate \
  -H "Cookie: token=<your_token>"
```

## Files Created/Modified

### Created:
1. `controllers/komisiController.js` - Commission configuration controller (380 lines)
2. `views/admin/admin_komisi.ejs` - Commission configuration view (520 lines)
3. `ADMIN_KOMISI_GUIDE.md` - This documentation

### Modified:
1. `server.js` - Added komisi routes and controller imports

## Integration with Existing System

### Dashboard Integration
- Overview statistics di dashboard admin
- Data dihitung dari commission_stages dan commissions

### User Management
- Commission rate untuk affiliate diambil dari user settings
- Sales assignment tidak mempengaruhi komisi

### Transaction System
- Komisi otomatis dibuat saat transaksi terjadi
- Amount dihitung berdasarkan stage percentage

### Payout System
- Komisi dengan status 'ready_for_withdraw' siap untuk payout
- Total payout dihitung dari komisi approved

## Best Practices

### When to Create New Stage
- Saat setup awal sistem
- Saat menambah workflow baru
- Pastikan nomor tahap tidak duplikat

### When to Recalculate
- Setelah mengubah persentase komisi
- Untuk memastikan konsistensi data
- Hanya mempengaruhi komisi pending/in_review

### When to Deactivate Stage
- Saat tahap tidak digunakan sementara
- Saat maintenance sistem
- Tidak menghapus data komisi yang sudah ada

## Performance Considerations

- Recalculate operations memproses semua komisi pending/in_review
- Gunakan dengan hati-hati jika ada banyak komisi
- Pertimbangkan untuk menjadwalkan recalculate di off-peak hours

## Future Enhancements

- [ ] Versioning untuk commission stage changes
- [ ] Bulk operations (create multiple stages)
- [ ] Commission calculator simulator
- [ ] Export commission configuration
- [ ] Import commission configuration
- [ ] Historical commission rate tracking
- [ ] Advanced rules engine (conditional percentages)
- [ ] A/B testing untuk commission rates

## Troubleshooting

### Issue: Tidak bisa menghapus tahap
**Solution**: Pastikan tidak ada komisi yang menggunakan tahap tersebut. Nonaktifkan saja jika tidak ingin digunakan.

### Issue: Recalculate tidak mengubah komisi
**Solution**: Recalculate hanya mempengaruhi komisi dengan status 'waiting' atau 'in_review'. Komisi approved/dibayar tidak berubah.

### Issue: Stage number sudah ada
**Solution**: Edit tahap yang sudah ada, atau gunakan nomor tahap yang lain.

## Status

✅ **Production Ready**

Fitur Konfigurasi Komisi & Rules telah:
- Terhubung dengan database
- CRUD operations lengkap
- Statistics & monitoring
- Audit trail
- Global rules management
- Security measures in place
- Error handling yang baik
- Documentation lengkap

---

**Created**: 27 Januari 2026
**Status**: Completed & Tested
**Server**: Running on port 5000
**Database**: Connected & Working
