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

# Workflow Sistem Affiliate + Event Promo

Dokumen ini menjelaskan **alur lengkap sistem affiliate berbasis event promo** yang terintegrasi dengan **workflow 3 tahap verifikasi (Sales & Finance)**. Dokumen ini siap dijadikan **dokumentasi backend, acuan frontend, dan SOP internal**.

---

## 1. Gambaran Umum Sistem

Sistem ini memungkinkan:

* Super Admin membuat **event promosi** dengan harga coret & harga promo
* Affiliate mempromosikan event melalui **link unik**
* Sistem melakukan **tracking klik, transaksi, dan komisi**
* Verifikasi dilakukan melalui **3 tahap approval**
* Payout dilakukan secara **batch di akhir bulan**

---

## 2. Role & Tanggung Jawab

### Super Admin

* Membuat & mengatur event promosi
* Menentukan harga awal (coret) dan harga promo
* Mengelola produk & aturan komisi
* Approval batch payout akhir bulan

### Sales

* Review intent customer (Tahap 1)
* Approval komisi Tahap 1, 2, dan 3
* Monitoring performa affiliate

### Affiliate

* Mempromosikan event melalui link unik
* Melihat data klik & transaksi
* Tracking status komisi
* Mengajukan withdraw

### Finance

* Verifikasi pembayaran / bukti transfer
* Proses payout affiliate
* Rekonsiliasi keuangan

---

## 3. Alur Event Promo (Pricing & Landing Page)

### 3.1 Pembuatan Event Promo

Dilakukan oleh **Super Admin**:

* Nama event
* Produk
* Harga awal (harga coret)
* Harga promo (harga aktif)
* Periode event
* Status event (active / inactive)

**Efek ke Landing Page (LP):**

* Harga awal ditampilkan sebagai **harga coret**
* Harga promo menjadi **harga utama**
* Perubahan event langsung memengaruhi tampilan LP

---

## 4. Alur Affiliate Link & Tracking

```
Super Admin membuat Event
        ↓
Generate Affiliate Link
        ↓
Affiliate membagikan link
        ↓
Customer klik link
        ↓
Landing Page (Event Promo)
```

Data yang dicatat sistem:

* Affiliate ID
* Event / Product ID
* Timestamp klik

---

## 5. Alur Customer Membeli / Berlangganan

### 5.1 Proses di Landing Page

Customer:

* Melihat harga promo
* Mengisi data (nama, email, no HP, dll)
* Melakukan pembelian / berlangganan

Sistem akan:

* Menyimpan data ke tabel customer
* Membuat transaksi baru
* Mengaitkan transaksi ke affiliate

Status awal transaksi:

```
status = pending
```

---

## 6. Status Pembayaran Customer

### 6.1 Transfer Manual

```
Customer transfer
        ↓
Upload bukti transfer
        ↓
Status transaksi: pending
```

### 6.2 Belum Upload Bukti

```
Tidak ada bukti transfer
→ Status tetap pending
```

Komisi **belum bisa lanjut ke Tahap 2** sebelum diverifikasi Finance.

---

## 7. Workflow Verifikasi 3 Tahap

### 7.1 Tahap 1 – Intent Customer (Chat / Form)

```
Customer menunjukkan intent
        ↓
Sales review (maks. 7 hari)
        ├─ Tidak valid → EXPIRED
        └─ Valid → APPROVED
```

Komisi Tahap 1:

* stage_status = approved
* commission_status = pending

---

### 7.2 Tahap 2 – Pembayaran / DP

```
Customer bayar / upload bukti
        ↓
Finance verifikasi
        ├─ Tidak valid → REJECTED
        └─ Valid → VERIFIED
        ↓
Sales approve Tahap 2
```

Catatan:

* Sales **tidak bisa approve** sebelum Finance verifikasi
* Komisi Tahap 2 tetap pending

---

### 7.3 Tahap 3 – Produk Aktif / Berlangganan Aktif

```
Produk aktif / layanan berjalan
        ↓
Sales final approve
        ↓
Transaksi = completed
```

Jika semua tahap approved:

```
commission_status → READY FOR WITHDRAW
```

---

## 8. Dashboard Affiliate

### 8.1 Tracking Klik & Transaksi

* Data customer yang klik link
* Status transaksi:

  * pending
  * verified
  * completed

### 8.2 Komisi

```
Tahap 1: Approved
Tahap 2: Approved
Tahap 3: Approved
Total: Ready for Withdraw
```

---

## 9. Withdraw & Payout Akhir Bulan

```
Affiliate request withdraw
        ↓
Finance kumpulkan data
        ↓
Sales cross-check
        ↓
Super Admin approve batch
        ↓
PAYOUT
```

Status akhir komisi:

```
PAID
```

---

## 10. Kesimpulan

* Sistem **transparan & aman**
* Affiliate dapat tracking real-time
* Sales sebagai quality gate
* Finance fokus ke cashflow
* Cocok untuk **Node.js + Express.js + REST API**

Dokumen ini siap digunakan sebagai:

* Dokumentasi backend
* Acuan frontend
* SOP internal perusahaan
