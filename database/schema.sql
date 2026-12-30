-- KingPlus Custom E-Commerce Store — MySQL Schema (Hostinger Compatible)
-- Note: The Next.js app auto-runs CREATE TABLE IF NOT EXISTS on first boot too.
-- You can also import this file manually via phpMyAdmin in Hostinger hPanel.

CREATE TABLE IF NOT EXISTS kp_products (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  subtitle VARCHAR(200) NOT NULL DEFAULT '',
  collection_name VARCHAR(120) NOT NULL DEFAULT 'Thermal Fabric Henley',
  color_name VARCHAR(80) NOT NULL,
  color_hex VARCHAR(16) NOT NULL,
  price_pkr INT NOT NULL,
  compare_price_pkr INT NULL,
  fabric_gsm VARCHAR(64) NOT NULL DEFAULT 'Heavyweight Waffle Knit',
  composition VARCHAR(120) NOT NULL DEFAULT '100% Combed Cotton',
  fit_note VARCHAR(120) NOT NULL DEFAULT 'Tailored Regular Fit',
  description TEXT NOT NULL,
  front_image VARCHAR(500) NOT NULL,
  detail_image VARCHAR(500) NOT NULL,
  badge VARCHAR(40) NULL,
  stock_json JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kp_orders (
  id VARCHAR(64) PRIMARY KEY,
  order_code VARCHAR(32) NOT NULL UNIQUE,
  customer_name VARCHAR(140) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(160) NULL,
  city VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  notes TEXT NULL,
  payment_method VARCHAR(32) NOT NULL DEFAULT 'COD',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  tracking_code VARCHAR(100) NULL,
  courier_name VARCHAR(60) NULL,
  subtotal_pkr INT NOT NULL,
  shipping_pkr INT NOT NULL,
  total_pkr INT NOT NULL,
  items_json JSON NOT NULL,
  meta_event_id VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_kp_orders_created (created_at DESC),
  INDEX idx_kp_orders_status (status),
  INDEX idx_kp_orders_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kp_settings (
  id TINYINT PRIMARY KEY,
  brand_name VARCHAR(80) NOT NULL DEFAULT 'KingPlus',
  tagline VARCHAR(120) NOT NULL DEFAULT 'The Right Choice!',
  announcement_text VARCHAR(255) NOT NULL DEFAULT 'DELIVERY ALL OVER PAKISTAN · CASH ON DELIVERY · FREE DELIVERY ABOVE RS. 5,000 · NEW IRISH FABRIC SHIRTS · 7-DAY EASY EXCHANGE',
  currency VARCHAR(8) NOT NULL DEFAULT 'PKR',
  shipping_flat_pkr INT NOT NULL DEFAULT 250,
  free_shipping_threshold_pkr INT NOT NULL DEFAULT 5000,
  whatsapp_number VARCHAR(32) NOT NULL DEFAULT '',
  support_email VARCHAR(140) NOT NULL DEFAULT 'orders@kingplus.pk',
  meta_pixel_id VARCHAR(64) NOT NULL DEFAULT '',
  meta_capi_token VARCHAR(255) NOT NULL DEFAULT '',
  meta_test_event_code VARCHAR(64) NOT NULL DEFAULT '',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
