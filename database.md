# Database Structure untuk Sistem Affiliate dengan 4 Role (Node.js + Express.js)

## **PENTING: 3-TAHAP APPROVAL WORKFLOW**

Sistem ini mengimplementasikan **3 tahap komisi** dengan approval terpisah:

### Tahap 1: Chat Intent (Sales Review 7 hari)
```
- Stage Status: waiting → in_review → approved/rejected/expired
- Commission Status: pending
- Komisi 5% dari total jika approved
```

### Tahap 2: Down Payment Verified (Finance + Sales Approval)
```
- Stage Status: waiting → in_review → approved/rejected
- Requires DP Verification sebelum Sales bisa approve
- Commission Status: pending
- Komisi 10% dari total jika approved
```

### Tahap 3: Product Shipped (Sales Final Approval)
```
- Stage Status: waiting → in_review → approved/rejected
- Commission Status: pending → approved → ready_for_withdraw
- Komisi 15% dari total jika approved
- JIKA semua 3 tahap approved → siap untuk withdraw
```

---

## **TABEL UTAMA**

### **1. Users & Roles**
```sql
-- Tabel Users (Extended dari Laravel default)
CREATE TABLE `users` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `email` varchar(255) UNIQUE NOT NULL,
    `email_verified_at` timestamp NULL,
    `password` varchar(255) NOT NULL,
    `phone` varchar(20) NULL,
    `bank_name` varchar(100) NULL,
    `bank_account` varchar(50) NULL,
    `bank_account_name` varchar(100) NULL,
    `role_id` bigint(20) UNSIGNED NOT NULL,
    `sales_id` bigint(20) UNSIGNED NULL COMMENT 'Referensi ke Sales jika user adalah affiliate',
    `status` enum('active','inactive','suspended') DEFAULT 'active',
    `commission_rate` decimal(5,2) DEFAULT 0.00 COMMENT 'Persentase komisi untuk affiliate',
    `total_commission` decimal(12,2) DEFAULT 0.00,
    `total_withdrawn` decimal(12,2) DEFAULT 0.00,
    `last_withdraw_date` date NULL,
    `remember_token` varchar(100) NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`),
    FOREIGN KEY (`sales_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
);

-- Tabel Roles
CREATE TABLE `roles` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(50) NOT NULL UNIQUE COMMENT 'super_admin, sales, affiliate, finance',
    `display_name` varchar(100) NOT NULL,
    `description` text NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL
);

-- Tabel Permissions (Opsional untuk complex authorization)
CREATE TABLE `permissions` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(100) NOT NULL UNIQUE,
    `guard_name` varchar(100) DEFAULT 'web',
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL
);

-- Role Has Permissions
CREATE TABLE `role_has_permissions` (
    `permission_id` bigint(20) UNSIGNED NOT NULL,
    `role_id` bigint(20) UNSIGNED NOT NULL,
    PRIMARY KEY (`permission_id`, `role_id`),
    FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE
);

-- Model Has Roles
CREATE TABLE `model_has_roles` (
    `role_id` bigint(20) UNSIGNED NOT NULL,
    `model_type` varchar(255) NOT NULL,
    `model_id` bigint(20) UNSIGNED NOT NULL,
    PRIMARY KEY (`role_id`, `model_id`, `model_type`),
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE
);
```

### **2. Products & Promo**
```sql
-- Tabel Products
CREATE TABLE `products` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `description` text NULL,
    `price` decimal(12,2) NOT NULL,
    `image_url` varchar(500) NULL,
    `status` enum('active','inactive') DEFAULT 'active',
    `created_by` bigint(20) UNSIGNED NOT NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

-- Tabel Affiliate Links (Unique untuk setiap affiliate)
CREATE TABLE `affiliate_links` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,
    `product_id` bigint(20) UNSIGNED NOT NULL,
    `unique_code` varchar(100) UNIQUE NOT NULL COMMENT 'Kode unik untuk tracking',
    `short_url` varchar(255) NULL,
    `total_clicks` int DEFAULT 0,
    `total_conversions` int DEFAULT 0,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
);
```

### **3. Customer & Transactions**
```sql
-- Tabel Customers
CREATE TABLE `customers` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `email` varchar(255) UNIQUE NOT NULL,
    `phone` varchar(20) NULL,
    `address` text NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL
);

-- Tabel Transactions (Pesanan)
CREATE TABLE `transactions` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_code` varchar(50) UNIQUE NOT NULL,
    `customer_id` bigint(20) UNSIGNED NOT NULL,
    `affiliate_id` bigint(20) UNSIGNED NULL COMMENT 'Referral dari affiliate',
    `product_id` bigint(20) UNSIGNED NOT NULL,
    `sales_id` bigint(20) UNSIGNED NULL COMMENT 'Sales yang handle',
    `total_amount` decimal(12,2) NOT NULL,
    `dp_amount` decimal(12,2) NULL,
    `dp_paid_at` timestamp NULL,
    `dp_proof_url` varchar(500) NULL,
    `status` enum('pending','dp_paid','shipped','completed','cancelled') DEFAULT 'pending',
    `shipping_proof_url` varchar(500) NULL,
    `shipped_at` timestamp NULL,
    `completed_at` timestamp NULL,
    `notes` text NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`),
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`),
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`),
    FOREIGN KEY (`sales_id`) REFERENCES `users`(`id`)
);

-- Tabel Chat History (untuk tahap 1 approval)
CREATE TABLE `chat_histories` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL,
    `customer_id` bigint(20) UNSIGNED NOT NULL,
    `sales_id` bigint(20) UNSIGNED NULL COMMENT 'Sales yang menangani chat',
    `message` text NOT NULL,
    `sender_type` enum('customer','sales','system') NOT NULL,
    `is_order_intent` boolean DEFAULT FALSE COMMENT 'Flag untuk intent order',
    `read_at` timestamp NULL,
    `created_at` timestamp NULL,
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`),
    FOREIGN KEY (`sales_id`) REFERENCES `users`(`id`)
);

-- Tabel DP Verification (untuk tahap 2 - Finance verifikasi DP)
CREATE TABLE `dp_verifications` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL UNIQUE,
    `dp_proof_url` varchar(500) NOT NULL COMMENT 'Bukti transfer DP',
    `dp_amount` decimal(12,2) NOT NULL,
    `status` enum('pending','verified','rejected') DEFAULT 'pending',
    `verified_by` bigint(20) UNSIGNED NULL COMMENT 'Finance user yang verifikasi',
    `verified_at` timestamp NULL,
    `rejection_reason` text NULL COMMENT 'Alasan reject jika tidak valid',
    `notes` text NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`verified_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
);
```

### **4. Commission System**
```sql
-- Tabel Commission Stages (Konfigurasi tahap)
CREATE TABLE `commission_stages` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `stage_number` tinyint(1) NOT NULL UNIQUE COMMENT '1, 2, atau 3',
    `name` varchar(100) NOT NULL COMMENT 'Chat, DP, Shipped',
    `description` text NULL,
    `commission_percentage` decimal(5,2) NOT NULL COMMENT 'Persentase dari total',
    `min_amount` decimal(12,2) NULL,
    `max_amount` decimal(12,2) NULL,
    `is_active` boolean DEFAULT TRUE,
    `created_by` bigint(20) UNSIGNED NOT NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

-- Tabel Commissions (Detail komisi per transaksi per tahap)
CREATE TABLE `commissions` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,
    `stage_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    
    -- Status tahap (workflow per stage: waiting -> in_review -> approved/rejected/expired)
    `stage_status` enum('waiting','in_review','approved','rejected','expired') DEFAULT 'waiting' COMMENT 'Status approval tahap ini',
    
    -- Status komisi untuk payout (pending -> approved -> ready_for_withdraw -> paid)
    `commission_status` enum('pending','approved','ready_for_withdraw','paid','rejected') DEFAULT 'pending' COMMENT 'Status komisi untuk payout',
    
    -- Review dari Sales
    `reviewed_by` bigint(20) UNSIGNED NULL COMMENT 'Sales yang review tahap ini',
    `reviewed_at` timestamp NULL,
    `review_deadline` timestamp NULL COMMENT 'Deadline review (7 hari dari created_at)',
    `rejection_reason` text NULL,
    
    -- Approval untuk payout
    `approved_by` bigint(20) UNSIGNED NULL COMMENT 'Sales/Super Admin yang approve untuk payout',
    `approved_at` timestamp NULL,
    
    -- Untuk tahap 2, harus tunggu DP verification
    `requires_dp_verification` boolean DEFAULT FALSE COMMENT 'Jika stage 2, tunggu DP verified',
    `dp_verification_id` bigint(20) UNSIGNED NULL COMMENT 'Referensi ke DP verification',
    
    `notes` text NULL,
    `payout_date` date NULL COMMENT 'Tanggal payout di akhir bulan',
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`),
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`),
    FOREIGN KEY (`stage_id`) REFERENCES `commission_stages`(`id`),
    FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`),
    FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`),
    FOREIGN KEY (`dp_verification_id`) REFERENCES `dp_verifications`(`id`) ON DELETE SET NULL,
    
    -- Unique constraint: 1 transaksi hanya bisa punya 1 komisi per stage
    UNIQUE KEY `unique_transaction_stage` (`transaction_id`, `stage_id`)
);

-- Tabel Commission Logs (History perubahan status)
CREATE TABLE `commission_logs` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `commission_id` bigint(20) UNSIGNED NOT NULL,
    `old_stage_status` varchar(50) NULL,
    `new_stage_status` varchar(50) NULL,
    `old_commission_status` varchar(50) NULL,
    `new_commission_status` varchar(50) NULL,
    `changed_by` bigint(20) UNSIGNED NOT NULL,
    `notes` text NULL,
    `created_at` timestamp NULL,
    FOREIGN KEY (`commission_id`) REFERENCES `commissions`(`id`),
    FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`)
);
```

### **5. Withdrawal & Payments**
```sql
-- Tabel Withdraw Requests
CREATE TABLE `withdraw_requests` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `code` varchar(50) UNIQUE NOT NULL,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    `status` enum('pending','processing','completed','rejected') DEFAULT 'pending',
    `payment_method` enum('bank_transfer','ewallet','cash') DEFAULT 'bank_transfer',
    `finance_id` bigint(20) UNSIGNED NULL COMMENT 'Finance yang proses',
    `processed_at` timestamp NULL,
    `completed_at` timestamp NULL,
    `rejection_reason` text NULL,
    `notes` text NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`),
    FOREIGN KEY (`finance_id`) REFERENCES `users`(`id`)
);

-- Tabel Withdraw Items (Detail komisi yang ditarik)
CREATE TABLE `withdraw_items` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `withdraw_request_id` bigint(20) UNSIGNED NOT NULL,
    `commission_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    `created_at` timestamp NULL,
    FOREIGN KEY (`withdraw_request_id`) REFERENCES `withdraw_requests`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`commission_id`) REFERENCES `commissions`(`id`)
);

-- Tabel Payout Batches (Batch akhir bulan)
CREATE TABLE `payout_batches` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `batch_code` varchar(50) UNIQUE NOT NULL,
    `month` tinyint(2) NOT NULL,
    `year` year NOT NULL,
    `total_amount` decimal(12,2) NOT NULL,
    `total_affiliates` int NOT NULL,
    `status` enum('draft','processing','completed','cancelled') DEFAULT 'draft',
    `finance_id` bigint(20) UNSIGNED NOT NULL,
    `processed_at` timestamp NULL,
    `completed_at` timestamp NULL,
    `notes` text NULL,
    `created_at` timestamp NULL,
    `updated_at` timestamp NULL,
    FOREIGN KEY (`finance_id`) REFERENCES `users`(`id`)
);

-- Tabel Payout Batch Items
CREATE TABLE `payout_batch_items` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `payout_batch_id` bigint(20) UNSIGNED NOT NULL,
    `withdraw_request_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    `created_at` timestamp NULL,
    FOREIGN KEY (`payout_batch_id`) REFERENCES `payout_batches`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`withdraw_request_id`) REFERENCES `withdraw_requests`(`id`)
);
```

### **6. Audit & Notifications**
```sql
-- Tabel Audit Logs
CREATE TABLE `audit_logs` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NULL,
    `action` varchar(100) NOT NULL,
    `model_type` varchar(255) NULL,
    `model_id` bigint(20) UNSIGNED NULL,
    `old_values` json NULL,
    `new_values` json NULL,
    `ip_address` varchar(45) NULL,
    `user_agent` text NULL,
    `created_at` timestamp NULL,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
);

-- Tabel Notifications
CREATE TABLE `notifications` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `type` varchar(100) NOT NULL,
    `title` varchar(255) NOT NULL,
    `message` text NOT NULL,
    `data` json NULL,
    `read_at` timestamp NULL,
    `created_at` timestamp NULL,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
```

---

## **RELATIONSHIP DIAGRAM**

```
Users (Role: super_admin, sales, affiliate, finance)
    ├── has many AffiliateLinks (affiliate_id)
    ├── has many Transactions (affiliate_id, sales_id)
    ├── has many Commissions (affiliate_id, approved_by, rejected_by)
    ├── has many WithdrawRequests (affiliate_id, finance_id)
    └── has many ChatHistories (sales_id)

Transactions
    ├── belongs to Customer
    ├── belongs to Affiliate (User)
    ├── belongs to Sales (User)
    ├── belongs to Product
    ├── has many ChatHistories
    └── has many Commissions

Commissions
    ├── belongs to Transaction
    ├── belongs to Affiliate (User)
    ├── belongs to CommissionStage
    ├── belongs to Sales (approved_by, rejected_by)
    └── has one WithdrawItem

CommissionStages
    └── has many Commissions

WithdrawRequests
    ├── belongs to Affiliate (User)
    ├── belongs to Finance (User)
    ├── has many WithdrawItems
    └── has one PayoutBatchItem

PayoutBatches
    ├── belongs to Finance (User)
    └── has many PayoutBatchItems
```

---

## **MIGRATION LARAVEL STRUCTURE**

**Directory: database/migrations/**

```
2024_01_01_000001_create_roles_table.php
2024_01_01_000002_create_users_table.php
2024_01_01_000003_create_permissions_tables.php
2024_01_01_000004_create_products_table.php
2024_01_01_000005_create_customers_table.php
2024_01_01_000006_create_affiliate_links_table.php
2024_01_01_000007_create_transactions_table.php
2024_01_01_000008_create_chat_histories_table.php
2024_01_01_000009_create_commission_stages_table.php
2024_01_01_000010_create_commissions_table.php
2024_01_01_000011_create_commission_logs_table.php
2024_01_01_000012_create_withdraw_requests_table.php
2024_01_01_000013_create_withdraw_items_table.php
2024_01_01_000014_create_payout_batches_table.php
2024_01_01_000015_create_payout_batch_items_table.php
2024_01_01_000016_create_audit_logs_table.php
2024_01_01_000017_create_notifications_table.php
```

---

## **SEEDER DATA AWAL**

```php
// database/seeders/DatabaseSeeder.php
public function run()
{
    // 1. Seed Roles
    $roles = [
        ['name' => 'super_admin', 'display_name' => 'Super Admin'],
        ['name' => 'sales', 'display_name' => 'Sales'],
        ['name' => 'affiliate', 'display_name' => 'Affiliate'],
        ['name' => 'finance', 'display_name' => 'Finance'],
    ];
    
    // 2. Seed Admin User
    User::create([
        'name' => 'Super Admin',
        'email' => 'admin@affiliate.com',
        'password' => Hash::make('password'),
        'role_id' => 1, // super_admin
    ]);
    
    // 3. Seed Commission Stages
    $stages = [
        [
            'stage_number' => 1,
            'name' => 'Chat Intent',
            'commission_percentage' => 5.00, // 5% dari total
            'created_by' => 1,
        ],
        [
            'stage_number' => 2,
            'name' => 'DP Paid',
            'commission_percentage' => 10.00, // 10% dari total
            'created_by' => 1,
        ],
        [
            'stage_number' => 3,
            'name' => 'Product Shipped',
            'commission_percentage' => 15.00, // 15% dari total
            'created_by' => 1,
        ],
    ];
}
```

---

## **MODEL RELATIONSHIPS**

```php
// app/Models/User.php
class User extends Authenticatable
{
    public function role()
    {
        return $this->belongsTo(Role::class);
    }
    
    public function sales()
    {
        return $this->belongsTo(User::class, 'sales_id');
    }
    
    public function affiliates()
    {
        return $this->hasMany(User::class, 'sales_id');
    }
    
    public function affiliateLinks()
    {
        return $this->hasMany(AffiliateLink::class, 'affiliate_id');
    }
    
    public function commissions()
    {
        return $this->hasMany(Commission::class, 'affiliate_id');
    }
    
    public function approvedCommissions()
    {
        return $this->hasMany(Commission::class, 'approved_by');
    }
    
    public function withdrawRequests()
    {
        return $this->hasMany(WithdrawRequest::class, 'affiliate_id');
    }
    
    public function chatHistories()
    {
        return $this->hasMany(ChatHistory::class, 'sales_id');
    }
}

// app/Models/Commission.php
class Commission extends Model
{
    public function transaction()
    {
        return $this->belongsTo(Transaction::class);
    }
    
    public function affiliate()
    {
        return $this->belongsTo(User::class, 'affiliate_id');
    }
    
    public function stage()
    {
        return $this->belongsTo(CommissionStage::class, 'stage_id');
    }
    
    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
    
    public function statusLogs()
    {
        return $this->hasMany(CommissionLog::class);
    }
    
    // Scope untuk dashboard affiliate
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }
    
    public function scopeReadyForWithdraw($query)
    {
        return $query->where('status', 'ready_for_withdraw');
    }
    
    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }
}
```

---

## **QUERY UNTUK DASHBOARD AFFILIATE**

### Query 1: Pending Commission per Tahap
```sql
SELECT 
    cs.stage_number,
    cs.name as stage_name,
    COUNT(c.id) as total_pending,
    SUM(c.amount) as total_amount
FROM commissions c
JOIN commission_stages cs ON c.stage_id = cs.id
WHERE c.affiliate_id = :affiliate_id 
AND c.stage_status IN ('waiting', 'in_review')
GROUP BY cs.stage_number, cs.name
ORDER BY cs.stage_number;
```

### Query 2: Ready for Withdraw (Semua 3 tahap approved)
```sql
SELECT 
    COUNT(DISTINCT c.transaction_id) as total_transactions,
    SUM(c.amount) as total_amount
FROM commissions c
WHERE c.affiliate_id = :affiliate_id 
AND c.commission_status = 'ready_for_withdraw';
```

### Query 3: Detail Transaksi dengan Status Semua Tahap
```sql
SELECT 
    t.transaction_code,
    c.name as customer_name,
    GROUP_CONCAT(
        CONCAT(
            'Tahap ', cs.stage_number, ': ', 
            cs.name, ' - Rp', FORMAT(comm.amount, 0), 
            ' [', comm.stage_status, ']'
        ) SEPARATOR ' | '
    ) as commission_details,
    CASE 
        WHEN COUNT(CASE WHEN comm.stage_status = 'approved' THEN 1 END) = 3 THEN '✅✅✅ Siap Tarik'
        WHEN COUNT(CASE WHEN comm.stage_status = 'approved' THEN 1 END) = 2 THEN '✅✅⏳ Tahap 3 Pending'
        WHEN COUNT(CASE WHEN comm.stage_status = 'approved' THEN 1 END) = 1 THEN '✅⏳⏳ Tahap 2-3 Pending'
        ELSE '⏳⏳⏳ Menunggu Review'
    END as status_summary,
    MAX(comm.updated_at) as last_update
FROM transactions t
JOIN customers c ON t.customer_id = c.id
JOIN commissions comm ON t.id = comm.transaction_id
JOIN commission_stages cs ON comm.stage_id = cs.id
WHERE t.affiliate_id = :affiliate_id
GROUP BY t.id, t.transaction_code, c.name
ORDER BY MAX(comm.updated_at) DESC;
```

### Query 4: Tracking Expired/Rejected
```sql
SELECT 
    t.transaction_code,
    c.name as customer_name,
    cs.stage_number,
    cs.name as stage_name,
    comm.amount,
    comm.stage_status,
    comm.rejection_reason,
    comm.review_deadline,
    comm.created_at
FROM transactions t
JOIN customers c ON t.customer_id = c.id
JOIN commissions comm ON t.id = comm.transaction_id
JOIN commission_stages cs ON comm.stage_id = cs.id
WHERE t.affiliate_id = :affiliate_id 
AND comm.stage_status IN ('rejected', 'expired')
ORDER BY comm.updated_at DESC;
```

### Query 5: Saldo Withdraw - Total Ready + Pending Lock
```sql
SELECT 
    SUM(CASE WHEN comm.commission_status = 'ready_for_withdraw' THEN comm.amount ELSE 0 END) as saldo_bisa_tarik,
    SUM(CASE WHEN comm.commission_status IN ('pending', 'approved') AND MONTH(comm.payout_date) = MONTH(NOW()) THEN comm.amount ELSE 0 END) as saldo_locked_bulan_ini,
    SUM(comm.amount) as total_semua_komisi
FROM commissions comm
WHERE comm.affiliate_id = :affiliate_id;
```

---

## **INDEXES UNTUK PERFORMANCE**

```sql
-- Indexes penting
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_sales_id ON users(sales_id);
CREATE INDEX idx_transactions_affiliate_id ON transactions(affiliate_id);
CREATE INDEX idx_transactions_sales_id ON transactions(sales_id);
CREATE INDEX idx_transactions_status ON transactions(status);

-- Indexes untuk Commission tracking
CREATE INDEX idx_commissions_affiliate_id ON commissions(affiliate_id);
CREATE INDEX idx_commissions_transaction_id ON commissions(transaction_id);
CREATE INDEX idx_commissions_stage_status ON commissions(stage_status);
CREATE INDEX idx_commissions_commission_status ON commissions(commission_status);
CREATE INDEX idx_commissions_affiliate_stage_status ON commissions(affiliate_id, stage_status);
CREATE INDEX idx_commissions_review_deadline ON commissions(review_deadline);

-- Indexes untuk DP Verification
CREATE INDEX idx_dp_verifications_status ON dp_verifications(status);
CREATE INDEX idx_dp_verifications_verified_by ON dp_verifications(verified_by);

-- Indexes untuk Chat
CREATE INDEX idx_chat_histories_transaction_id ON chat_histories(transaction_id);
CREATE INDEX idx_chat_histories_is_order_intent ON chat_histories(is_order_intent);

-- Indexes untuk Withdraw
CREATE INDEX idx_withdraw_requests_affiliate_status ON withdraw_requests(affiliate_id, status);
```

Struktur ini sudah mencakup semua kebutuhan untuk sistem affiliate dengan 3 tahap approval dan 4 role. Anda bisa menyesuaikan field-field tambahan sesuai kebutuhan spesifik bisnis Anda. 