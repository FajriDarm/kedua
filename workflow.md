# Workflow Sistem Affiliate dengan 4 Role (Super Admin, Sales, Affiliate, Finance)

Dokumen ini merupakan **versi final & dibenarkan** dari workflow sistem affiliate dengan **3 tahap approval**, siap diimplementasikan pada **Node.js + Express.js** (backend API).

---

## 1. Role & Tanggung Jawab

### Super Admin

* Full control sistem
* Konfigurasi komisi & rules
* Monitoring seluruh transaksi
* Approval batch payout

### Sales

* Review & approval semua tahapan
* Validasi chat customer
* Approval komisi tahap 1, 2, dan 3
* Monitoring performa affiliate

### Affiliate

* Promosi produk
* Tracking komisi per tahap
* Melihat status pending / approved
* Mengajukan withdraw

### Finance

* Verifikasi pembayaran DP
* Proses payout akhir bulan
* Rekonsiliasi keuangan

---

## 2. Status & Terminologi (PENTING)

### Status Tahap (`stage_status`)

Digunakan untuk setiap tahap komisi:

```
waiting      → event belum terjadi
in_review    → sedang dicek Sales
approved     → tahap disetujui
rejected     → ditolak Sales
expired      → waktu habis / customer tidak lanjut
```

### Status Komisi (`commission_status`)

Digunakan untuk payout:

```
pending
approved
ready_for_withdraw
paid
rejected
```

---

## 3. Workflow 3 Tahap Approval

### Tahap 1 – Customer Chat CS

```
Affiliate refer customer
        ↓
Customer chat CS
        ↓
Sales review chat (maks. 7 hari)
        ├─ Tidak ada intent order → EXPIRED
        └─ Ada intent order → APPROVED
        ↓
Komisi Tahap 1 tercatat (status: pending)
```

Rule tambahan:

* Jika tidak di-approve dalam 7 hari → `stage_status = expired`

---

### Tahap 2 – Down Payment (DP)

```
Customer bayar DP
        ↓
Finance verifikasi DP
        ├─ Tidak valid → STOP
        └─ Valid → lanjut
        ↓
Sales approve Tahap 2
        ↓
Komisi Tahap 2 tercatat (status: pending)
```

Catatan:

* Sales **tidak bisa approve** sebelum Finance memverifikasi DP

---

### Tahap 3 – Produk Dikirim / Diterima

```
Produk dikirim / diterima customer
        ↓
Sales verifikasi bukti pengiriman
        ↓
Sales approve Tahap 3
```

Trigger penting:

* `transactions.status = completed`

---

## 4. Rule Final Komisi

### Kondisi Komisi

| Tahap Tercapai  | Status Komisi           |
| --------------- | ----------------------- |
| Tahap 1 saja    | Pending / Review Manual |
| Tahap 1 + 2     | Pending / Review Sales  |
| Tahap 1 + 2 + 3 | Ready for Withdraw      |

### Rule Atomic

```
Jika semua tahap APPROVED
→ semua komisi = READY FOR WITHDRAW
```

---

## 5. Dashboard Affiliate

### Section 1 – Pending

```
Tahap 1 Pending: Rp xxx
Tahap 2 Pending: Rp xxx
Tahap 3 Pending: Rp xxx
Total Pending : Rp xxx
```

### Section 2 – Approved

```
Ready for Withdraw: Rp xxx
Locked (akhir bulan): Rp xxx
```

### Section 3 – Detail Transaksi

```
TRX-001 | Customer A | Status: ✅✅⏳
Tahap 1: Rp 50.000 [APPROVED]
Tahap 2: Rp 100.000 [APPROVED]
Tahap 3: Rp 150.000 [PENDING]
```

### Section 4 – Withdraw

```
Saldo bisa ditarik : Rp xxx
Minimal withdraw  : Rp 100.000
Payout berikutnya : Akhir bulan
```

---

## 6. Workflow Payout Akhir Bulan

```
Tanggal 25
- Finance generate laporan READY FOR WITHDRAW
- Cross-check Sales

Tanggal 28–30
- Super Admin approve batch
- Finance proses payout
- Status komisi → PAID
```

---

## 7. Complete Flow Diagram

```
Affiliate → Customer
        ↓
[Chat CS]
        ↓
Sales Review
        ↓
[DP Payment]
        ↓
Finance Verify
        ↓
Sales Approve
        ↓
[Delivery]
        ↓
Sales Final Approve
        ↓
READY FOR WITHDRAW
        ↓
END OF MONTH PAYOUT
```

---

## 8. Kesimpulan

* Workflow **aman untuk produksi**
* Transparan untuk affiliate
* Sales sebagai quality gate
* Finance fokus ke cashflow
* Cocok untuk Node.js + Express.js + REST API

---

**Dokumen ini dapat langsung digunakan sebagai:**

* Dokumentasi backend
* Acuan API design
* Pegangan frontend dashboard
* SOP internal perusahaan
