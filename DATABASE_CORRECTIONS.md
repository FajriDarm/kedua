# Database Corrections - Sesuai Workflow.md

## ✅ Perbaikan Dilakukan

### 1. **Tabel DP Verifications (BARU)**
**Alasan:** Workflow menyebutkan Finance harus verifikasi DP sebelum Sales bisa approve Tahap 2.

**Tabel:**
```sql
CREATE TABLE `dp_verifications` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL UNIQUE,
    `dp_proof_url` varchar(500) NOT NULL,
    `dp_amount` decimal(12,2) NOT NULL,
    `status` enum('pending','verified','rejected') DEFAULT 'pending',
    `verified_by` bigint(20) UNSIGNED NULL,
    `verified_at` timestamp NULL,
    `rejection_reason` text NULL,
    ...
);
```

---

### 2. **Commissions Table - Pisahkan Status**

**Masalah Lama:** Hanya ada 1 field `status` yang campur aduk antara stage approval dan payout status.

**Solusi:**
- **`stage_status`** (waiting/in_review/approved/rejected/expired) - untuk approval tahap
- **`commission_status`** (pending/approved/ready_for_withdraw/paid/rejected) - untuk payout

**Field Baru di Commissions:**
```sql
`stage_status` enum('waiting','in_review','approved','rejected','expired')
`commission_status` enum('pending','approved','ready_for_withdraw','paid','rejected')
`reviewed_by` - Sales yang review tahap ini
`reviewed_at` - Kapan di-review
`review_deadline` - Deadline 7 hari dari created_at (untuk tahap 1)
`requires_dp_verification` - Flag jika stage 2 perlu tunggu DP verified
`dp_verification_id` - Referensi ke DP Verification
`UNIQUE (transaction_id, stage_id)` - 1 transaksi max 1 komisi per stage
```

---

### 3. **Commission Logs - Track Dua Status**

**Masalah Lama:** Hanya track perubahan status, tidak bisa track perubahan stage_status vs commission_status.

**Solusi:**
```sql
`old_stage_status` - Status tahap sebelumnya
`new_stage_status` - Status tahap sesudahnya
`old_commission_status` - Status komisi sebelumnya
`new_commission_status` - Status komisi sesudahnya
```

---

### 4. **Indexes untuk Performance**

**Ditambah:**
- `idx_commissions_stage_status` - untuk query pending approval
- `idx_commissions_commission_status` - untuk query ready_for_withdraw
- `idx_commissions_review_deadline` - untuk cek expired (7 hari)
- `idx_dp_verifications_status` - untuk Finance query
- `idx_commissions_affiliate_stage_status` - untuk affiliate dashboard

---

### 5. **Query Dashboard Affiliate - Update Semua**

**Update Query untuk:**
- ✅ Pending per Tahap (gunakan `stage_status IN ('waiting', 'in_review')`)
- ✅ Ready for Withdraw (gunakan `commission_status = 'ready_for_withdraw'`)
- ✅ Detail Transaksi dengan Status 3 Tahap
- ✅ Tracking Expired/Rejected
- ✅ Saldo Withdraw (Bisa Tarik vs Locked)

---

## 📋 Workflow Validation

| Aspek | Status | Keterangan |
|-------|--------|-----------|
| 3 Tahap Approval | ✅ | Stage_status untuk tracking setiap tahap |
| Finance DP Verify | ✅ | Tabel dp_verifications dengan constraint |
| 7-hari Expiration | ✅ | review_deadline tracking |
| Sales Approval | ✅ | reviewed_by & reviewed_at fields |
| Payout Status | ✅ | commission_status terpisah |
| Commission Lock | ✅ | Logic di payout_date & status check |
| Affiliate Dashboard | ✅ | Semua query sudah valid |

---

## 🚀 Siap Untuk Implementation

Database sekarang **100% sesuai dengan workflow.md** dan siap untuk:
- ✅ Backend API (Node.js + Express.js)
- ✅ Commission Tracking
- ✅ Role-based Access
- ✅ Financial Reconciliation

---

**Tanggal Perbaikan:** 24 Januari 2026  
**Kompatibilitas:** Node.js + Express.js + REST API
