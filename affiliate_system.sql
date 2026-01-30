-- ============================================================================
-- AFFILIATE SYSTEM DATABASE - COMPLETE SQL SCRIPT
-- Compatible: MySQL 5.7+, MariaDB 10.2+
-- Node.js + Express.js Backend
-- ============================================================================

-- Drop existing tables (jika update schema)
-- SET FOREIGN_KEY_CHECKS=0;
-- DROP TABLE IF EXISTS payout_batch_items;
-- DROP TABLE IF EXISTS payout_batches;
-- DROP TABLE IF EXISTS withdraw_items;
-- DROP TABLE IF EXISTS withdraw_requests;
-- DROP TABLE IF EXISTS commission_logs;
-- DROP TABLE IF EXISTS commissions;
-- DROP TABLE IF EXISTS dp_verifications;
-- DROP TABLE IF EXISTS chat_histories;
-- DROP TABLE IF EXISTS transactions;
-- DROP TABLE IF EXISTS customers;
-- DROP TABLE IF EXISTS affiliate_links;
-- DROP TABLE IF EXISTS products;
-- DROP TABLE IF EXISTS commission_stages;
-- DROP TABLE IF EXISTS model_has_roles;
-- DROP TABLE IF EXISTS role_has_permissions;
-- DROP TABLE IF EXISTS permissions;
-- DROP TABLE IF EXISTS users;
-- DROP TABLE IF EXISTS roles;
-- DROP TABLE IF EXISTS audit_logs;
-- DROP TABLE IF EXISTS notifications;
-- SET FOREIGN_KEY_CHECKS=1;

-- ============================================================================
-- SECTION 1: ROLES & PERMISSIONS
-- ============================================================================

CREATE TABLE `roles` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(50) NOT NULL UNIQUE COMMENT 'super_admin, sales, affiliate, finance',
    `display_name` varchar(100) NOT NULL,
    `description` text NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master roles untuk sistem';

CREATE TABLE `permissions` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(100) NOT NULL UNIQUE,
    `guard_name` varchar(100) DEFAULT 'web',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `role_has_permissions` (
    `permission_id` bigint(20) UNSIGNED NOT NULL,
    `role_id` bigint(20) UNSIGNED NOT NULL,
    PRIMARY KEY (`permission_id`, `role_id`),
    FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `model_has_roles` (
    `role_id` bigint(20) UNSIGNED NOT NULL,
    `model_type` varchar(255) NOT NULL,
    `model_id` bigint(20) UNSIGNED NOT NULL,
    PRIMARY KEY (`role_id`, `model_id`, `model_type`),
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SECTION 2: USERS
-- ============================================================================

CREATE TABLE `users` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `email` varchar(255) NOT NULL UNIQUE,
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
    `total_commission` decimal(12,2) DEFAULT 0.00 COMMENT 'Total komisi yang diperoleh',
    `total_withdrawn` decimal(12,2) DEFAULT 0.00 COMMENT 'Total komisi yang sudah dicairkan',
    `last_withdraw_date` date NULL,
    `remember_token` varchar(100) NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`),
    FOREIGN KEY (`sales_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX idx_email (`email`),
    INDEX idx_role_id (`role_id`),
    INDEX idx_sales_id (`sales_id`),
    INDEX idx_status (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master users dengan role berbeda';

-- ============================================================================
-- SECTION 3: PRODUCTS & CUSTOMERS
-- ============================================================================

CREATE TABLE `products` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `description` text NULL,
    `price` decimal(12,2) NOT NULL,
    `image_url` varchar(500) NULL,
    `status` enum('active','inactive') DEFAULT 'active',
    `created_by` bigint(20) UNSIGNED NOT NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
    INDEX idx_status (`status`),
    INDEX idx_created_by (`created_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `customers` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `email` varchar(255) NOT NULL UNIQUE,
    `phone` varchar(20) NULL,
    `address` text NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SECTION 4: AFFILIATE LINKS
-- ============================================================================

CREATE TABLE `affiliate_links` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,
    `product_id` bigint(20) UNSIGNED NOT NULL,
    `unique_code` varchar(100) NOT NULL UNIQUE COMMENT 'Kode unik untuk tracking',
    `short_url` varchar(255) NULL,
    `total_clicks` int DEFAULT 0,
    `total_conversions` int DEFAULT 0,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
    INDEX idx_affiliate_id (`affiliate_id`),
    INDEX idx_product_id (`product_id`),
    INDEX idx_unique_code (`unique_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SECTION 5: TRANSACTIONS
-- ============================================================================

CREATE TABLE `transactions` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_code` varchar(50) NOT NULL UNIQUE,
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
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT,
    FOREIGN KEY (`sales_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX idx_transaction_code (`transaction_code`),
    INDEX idx_customer_id (`customer_id`),
    INDEX idx_affiliate_id (`affiliate_id`),
    INDEX idx_sales_id (`sales_id`),
    INDEX idx_status (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master transaksi/pesanan';

-- ============================================================================
-- SECTION 6: CHAT HISTORY
-- ============================================================================

CREATE TABLE `chat_histories` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL,
    `customer_id` bigint(20) UNSIGNED NOT NULL,
    `sales_id` bigint(20) UNSIGNED NULL COMMENT 'Sales yang menangani chat',
    `message` text NOT NULL,
    `sender_type` enum('customer','sales','system') NOT NULL,
    `is_order_intent` boolean DEFAULT FALSE COMMENT 'Flag untuk intent order pada chat',
    `read_at` timestamp NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT,
    FOREIGN KEY (`sales_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX idx_transaction_id (`transaction_id`),
    INDEX idx_is_order_intent (`is_order_intent`),
    INDEX idx_sender_type (`sender_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SECTION 7: DP VERIFICATION (Finance Verify)
-- ============================================================================

CREATE TABLE `dp_verifications` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL UNIQUE,
    `dp_proof_url` varchar(500) NOT NULL COMMENT 'Bukti transfer DP',
    `dp_amount` decimal(12,2) NOT NULL,
    `status` enum('pending','verified','rejected') DEFAULT 'pending' COMMENT 'Status verifikasi DP oleh Finance',
    `verified_by` bigint(20) UNSIGNED NULL COMMENT 'Finance user yang verifikasi',
    `verified_at` timestamp NULL,
    `rejection_reason` text NULL COMMENT 'Alasan reject jika tidak valid',
    `notes` text NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`verified_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX idx_status (`status`),
    INDEX idx_verified_by (`verified_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Verifikasi DP oleh Finance sebelum Sales approve Tahap 2';

-- ============================================================================
-- SECTION 8: COMMISSION STAGES & COMMISSIONS
-- ============================================================================

CREATE TABLE `commission_stages` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `stage_number` tinyint(1) NOT NULL UNIQUE COMMENT '1=Chat, 2=DP, 3=Shipped',
    `name` varchar(100) NOT NULL,
    `description` text NULL,
    `commission_percentage` decimal(5,2) NOT NULL COMMENT 'Persentase dari total transaksi',
    `min_amount` decimal(12,2) NULL,
    `max_amount` decimal(12,2) NULL,
    `is_active` boolean DEFAULT TRUE,
    `created_by` bigint(20) UNSIGNED NOT NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
    INDEX idx_stage_number (`stage_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Konfigurasi 3 tahap komisi';

CREATE TABLE `commissions` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `transaction_id` bigint(20) UNSIGNED NOT NULL,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,
    `stage_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL COMMENT 'Besarnya komisi untuk tahap ini',
    
    -- Status Tahap (workflow approval per stage)
    `stage_status` enum('waiting','in_review','approved','rejected','expired') DEFAULT 'waiting' COMMENT 'Status approval tahap ini: waiting/in_review/approved/rejected/expired',
    
    -- Status Komisi (untuk payout)
    `commission_status` enum('pending','approved','ready_for_withdraw','paid','rejected') DEFAULT 'pending' COMMENT 'Status komisi untuk payout: pending/approved/ready_for_withdraw/paid/rejected',
    
    -- Review dari Sales
    `reviewed_by` bigint(20) UNSIGNED NULL COMMENT 'Sales yang review tahap ini',
    `reviewed_at` timestamp NULL,
    `review_deadline` timestamp NULL COMMENT 'Deadline review (7 hari dari created_at untuk tahap 1)',
    `rejection_reason` text NULL COMMENT 'Alasan ditolak jika rejected',
    
    -- Approval untuk payout
    `approved_by` bigint(20) UNSIGNED NULL COMMENT 'Sales/Super Admin yang approve untuk payout',
    `approved_at` timestamp NULL,
    
    -- Untuk tahap 2, harus tunggu DP verification
    `requires_dp_verification` boolean DEFAULT FALSE COMMENT 'Flag jika stage 2 perlu tunggu DP verified',
    `dp_verification_id` bigint(20) UNSIGNED NULL COMMENT 'Referensi ke DP verification (untuk tahap 2)',
    
    `notes` text NULL,
    `payout_date` date NULL COMMENT 'Tanggal payout di akhir bulan',
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`stage_id`) REFERENCES `commission_stages`(`id`) ON DELETE RESTRICT,
    FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`dp_verification_id`) REFERENCES `dp_verifications`(`id`) ON DELETE SET NULL,
    
    -- Unique constraint: 1 transaksi hanya bisa punya 1 komisi per stage
    UNIQUE KEY `unique_transaction_stage` (`transaction_id`, `stage_id`),
    
    -- Indexes untuk performance
    INDEX idx_affiliate_id (`affiliate_id`),
    INDEX idx_transaction_id (`transaction_id`),
    INDEX idx_stage_status (`stage_status`),
    INDEX idx_commission_status (`commission_status`),
    INDEX idx_affiliate_stage_status (`affiliate_id`, `stage_status`),
    INDEX idx_review_deadline (`review_deadline`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detail komisi per transaksi per tahap dengan dual status tracking';

-- ============================================================================
-- SECTION 9: COMMISSION LOGS (Audit Trail)
-- ============================================================================

CREATE TABLE `commission_logs` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `commission_id` bigint(20) UNSIGNED NOT NULL,
    `old_stage_status` varchar(50) NULL,
    `new_stage_status` varchar(50) NULL,
    `old_commission_status` varchar(50) NULL,
    `new_commission_status` varchar(50) NULL,
    `changed_by` bigint(20) UNSIGNED NOT NULL COMMENT 'User yang melakukan perubahan',
    `notes` text NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`commission_id`) REFERENCES `commissions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
    INDEX idx_commission_id (`commission_id`),
    INDEX idx_changed_by (`changed_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='History perubahan status komisi untuk audit trail';

-- ============================================================================
-- SECTION 10: WITHDRAWAL & PAYOUTS
-- ============================================================================

CREATE TABLE `withdraw_requests` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `code` varchar(50) NOT NULL UNIQUE,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    `status` enum('pending','processing','completed','rejected') DEFAULT 'pending',
    `payment_method` enum('bank_transfer','ewallet','cash') DEFAULT 'bank_transfer',
    `finance_id` bigint(20) UNSIGNED NULL COMMENT 'Finance yang proses',
    `processed_at` timestamp NULL,
    `completed_at` timestamp NULL,
    `rejection_reason` text NULL,
    `notes` text NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`finance_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX idx_affiliate_status (`affiliate_id`, `status`),
    INDEX idx_status (`status`),
    INDEX idx_code (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Request withdraw dari affiliate';

CREATE TABLE `withdraw_items` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `withdraw_request_id` bigint(20) UNSIGNED NOT NULL,
    `commission_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`withdraw_request_id`) REFERENCES `withdraw_requests`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`commission_id`) REFERENCES `commissions`(`id`) ON DELETE RESTRICT,
    INDEX idx_withdraw_request_id (`withdraw_request_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detail komisi dalam withdraw request';

CREATE TABLE `payout_batches` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `batch_code` varchar(50) NOT NULL UNIQUE,
    `month` tinyint(2) NOT NULL,
    `year` year NOT NULL,
    `total_amount` decimal(12,2) NOT NULL,
    `total_affiliates` int NOT NULL,
    `status` enum('draft','processing','completed','cancelled') DEFAULT 'draft',
    `finance_id` bigint(20) UNSIGNED NOT NULL,
    `processed_at` timestamp NULL,
    `completed_at` timestamp NULL,
    `notes` text NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`finance_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
    INDEX idx_status (`status`),
    INDEX idx_month_year (`month`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Batch payout akhir bulan';

CREATE TABLE `payout_batch_items` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `payout_batch_id` bigint(20) UNSIGNED NOT NULL,
    `withdraw_request_id` bigint(20) UNSIGNED NOT NULL,
    `amount` decimal(12,2) NOT NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`payout_batch_id`) REFERENCES `payout_batches`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`withdraw_request_id`) REFERENCES `withdraw_requests`(`id`) ON DELETE RESTRICT,
    INDEX idx_payout_batch_id (`payout_batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detail withdraw request dalam payout batch';

-- ============================================================================
-- SECTION 11: AUDIT & NOTIFICATIONS
-- ============================================================================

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
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    INDEX idx_user_id (`user_id`),
    INDEX idx_action (`action`),
    INDEX idx_model_type_id (`model_type`, `model_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Audit log untuk semua aktivitas sistem';

CREATE TABLE `notifications` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `user_id` bigint(20) UNSIGNED NOT NULL,
    `type` varchar(100) NOT NULL,
    `title` varchar(255) NOT NULL,
    `message` text NOT NULL,
    `data` json NULL,
    `read_at` timestamp NULL,
    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX idx_user_read (`user_id`, `read_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Notifikasi untuk setiap user';

CREATE TABLE `events` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    `slug` varchar(255) NOT NULL UNIQUE,
    `description` text NULL,

    -- Harga promo
    `price_original` decimal(12,2) NOT NULL COMMENT 'Harga coret',
    `price_discount` decimal(12,2) NOT NULL COMMENT 'Harga promo',

    -- Periode event
    `start_date` datetime NOT NULL,
    `end_date` datetime NOT NULL,

    `status` enum('draft','active','expired') DEFAULT 'draft',
    `created_by` bigint(20) UNSIGNED NOT NULL,

    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
    INDEX idx_status (`status`),
    INDEX idx_date (`start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Event promo untuk affiliate';

CREATE TABLE `event_affiliate_links` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    `event_id` bigint(20) UNSIGNED NOT NULL,
    `affiliate_id` bigint(20) UNSIGNED NOT NULL,

    `ref_code` varchar(100) NOT NULL UNIQUE,
    `total_clicks` int DEFAULT 0,
    `total_conversions` int DEFAULT 0,

    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,

    INDEX idx_event_affiliate (`event_id`, `affiliate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Link affiliate berbasis event';

CREATE TABLE `lp_leads` (
    `id` bigint(20) UNSIGNED PRIMARY KEY AUTO_INCREMENT,

    `event_id` bigint(20) UNSIGNED NOT NULL,
    `affiliate_id` bigint(20) UNSIGNED NULL,

    -- Data customer dari LP
    `name` varchar(255) NOT NULL,
    `email` varchar(255) NOT NULL,
    `phone` varchar(20) NULL,

    -- Pembayaran
    `payment_method` enum('transfer','payment_gateway') NOT NULL,
    `payment_status` enum('pending','paid','failed') DEFAULT 'pending',
    `payment_proof_url` varchar(500) NULL,

    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`affiliate_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,

    INDEX idx_event (`event_id`),
    INDEX idx_affiliate (`affiliate_id`),
    INDEX idx_payment_status (`payment_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Data customer yang submit form di landing page';

ALTER TABLE `transactions`
ADD COLUMN `event_id` bigint(20) UNSIGNED NULL AFTER `product_id`,
ADD CONSTRAINT fk_transactions_event
FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE SET NULL;

-- ============================================================================
-- SEEDER DATA (OPTIONAL - Uncomment untuk jalankan)
-- ============================================================================

-- Insert Roles
-- INSERT INTO roles (name, display_name, description) VALUES 
-- ('super_admin', 'Super Admin', 'Full control sistem'),
-- ('sales', 'Sales', 'Review & approval transaksi'),
-- ('affiliate', 'Affiliate', 'Promosi produk & tracking komisi'),
-- ('finance', 'Finance', 'Verifikasi pembayaran & payout');

-- Insert Commission Stages
-- INSERT INTO commission_stages (stage_number, name, description, commission_percentage, created_by) VALUES 
-- (1, 'Chat Intent', 'Customer menunjukkan intent order', 5.00, 1),
-- (2, 'Down Payment Verified', 'DP sudah verified oleh Finance', 10.00, 1),
-- (3, 'Product Shipped', 'Produk sudah dikirim/diterima', 15.00, 1);

-- ============================================================================
-- END OF SQL SCRIPT
-- ============================================================================
-- Status: Ready untuk production
-- Compatibility: MySQL 5.7+, MariaDB 10.2+
-- Created: 24 Januari 2026
-- Workflow: 3-Tahap Approval dengan Role-Based Access
