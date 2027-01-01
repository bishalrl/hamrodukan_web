-- Hamro Pasal — MySQL / MariaDB Schema & Seed Dump
-- Compatible with XAMPP phpMyAdmin, MySQL 8.x, and MariaDB 10.4+
-- Includes 9 categories and 40 loose items with multilingual titles & PNG image paths.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `hamropasal` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `hamropasal`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(255) NULL,
  `email_verified_at` TIMESTAMP NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(255) NOT NULL DEFAULT 'owner',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `remember_token` VARCHAR(100) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  UNIQUE KEY `users_phone_unique` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shops` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `owner_name` VARCHAR(255) NOT NULL DEFAULT '',
  `phone` VARCHAR(255) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NOT NULL DEFAULT '',
  `logo_path` VARCHAR(255) NULL,
  `language_code` VARCHAR(10) NOT NULL DEFAULT 'en',
  `currency_code` VARCHAR(10) NOT NULL DEFAULT 'NPR',
  `currency_symbol` VARCHAR(8) NOT NULL DEFAULT '₹',
  `plan` VARCHAR(20) NOT NULL DEFAULT 'free',
  `store_paused` TINYINT(1) NOT NULL DEFAULT 0,
  `onboarded` TINYINT(1) NOT NULL DEFAULT 1,
  `pan_number` VARCHAR(255) NOT NULL DEFAULT '',
  `vat_number` VARCHAR(255) NOT NULL DEFAULT '',
  `bill_prefix` VARCHAR(20) NOT NULL DEFAULT 'INV',
  `next_bill_number` INT UNSIGNED NOT NULL DEFAULT 1,
  `vat_percent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `shops_slug_unique` (`slug`),
  KEY `shops_user_id_plan_index` (`user_id`, `plan`),
  CONSTRAINT `shops_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `name_hi` VARCHAR(255) NULL,
  `name_ne` VARCHAR(255) NULL,
  `slug` VARCHAR(255) NOT NULL,
  `icon` VARCHAR(255) NULL,
  `color_hex` VARCHAR(16) NOT NULL DEFAULT '#0F5C4C',
  `image_path` VARCHAR(255) NULL,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `categories_slug_unique` (`slug`),
  KEY `categories_is_active_sort_order_index` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `loose_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` BIGINT UNSIGNED NULL,
  `name` VARCHAR(255) NOT NULL,
  `name_hi` VARCHAR(255) NULL,
  `name_ne` VARCHAR(255) NULL,
  `slug` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `default_unit` VARCHAR(20) NOT NULL DEFAULT 'kg',
  `available_units` JSON NULL,
  `suggested_buy_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `suggested_sell_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `image_path` VARCHAR(255) NULL,
  `search_keywords` VARCHAR(500) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `loose_items_slug_unique` (`slug`),
  KEY `loose_items_category_id_is_active_index` (`category_id`, `is_active`),
  KEY `loose_items_is_active_sort_order_index` (`is_active`, `sort_order`),
  KEY `loose_items_name_index` (`name`),
  CONSTRAINT `loose_items_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` BIGINT UNSIGNED NOT NULL,
  `loose_item_id` BIGINT UNSIGNED NULL,
  `client_id` VARCHAR(255) NULL,
  `name` VARCHAR(255) NOT NULL,
  `barcode` VARCHAR(255) NULL,
  `unit` VARCHAR(20) NOT NULL DEFAULT 'pcs',
  `buy_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `sell_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `stock_qty` DECIMAL(12,3) NOT NULL DEFAULT 0.000,
  `low_stock_level` DECIMAL(12,3) NULL,
  `category` VARCHAR(255) NULL,
  `image_path` VARCHAR(255) NULL,
  `is_loose` TINYINT(1) NOT NULL DEFAULT 0,
  `is_visible_online` TINYINT(1) NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `products_shop_id_client_id_unique` (`shop_id`, `client_id`),
  KEY `products_shop_id_is_active_index` (`shop_id`, `is_active`),
  KEY `products_shop_id_barcode_index` (`shop_id`, `barcode`),
  KEY `products_shop_id_is_loose_index` (`shop_id`, `is_loose`),
  CONSTRAINT `products_shop_id_foreign` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`) ON DELETE CASCADE,
  CONSTRAINT `products_loose_item_id_foreign` FOREIGN KEY (`loose_item_id`) REFERENCES `loose_items` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` BIGINT UNSIGNED NOT NULL,
  `client_id` VARCHAR(255) NULL,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(255) NOT NULL DEFAULT '',
  `balance` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `credit_limit` DECIMAL(12,2) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `customers_shop_id_client_id_unique` (`shop_id`, `client_id`),
  CONSTRAINT `customers_shop_id_foreign` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sales` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` BIGINT UNSIGNED NOT NULL,
  `customer_id` BIGINT UNSIGNED NULL,
  `client_id` VARCHAR(255) NULL,
  `sold_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `profit` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_type` VARCHAR(20) NOT NULL DEFAULT 'cash',
  `status` VARCHAR(20) NOT NULL DEFAULT 'done',
  `note` TEXT NULL,
  `bill_number` VARCHAR(255) NULL,
  `shop_name_snapshot` VARCHAR(255) NOT NULL DEFAULT '',
  `shop_address_snapshot` VARCHAR(255) NOT NULL DEFAULT '',
  `shop_phone_snapshot` VARCHAR(255) NOT NULL DEFAULT '',
  `pan_number_snapshot` VARCHAR(255) NOT NULL DEFAULT '',
  `vat_number_snapshot` VARCHAR(255) NOT NULL DEFAULT '',
  `vat_percent_snapshot` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sales_shop_id_client_id_unique` (`shop_id`, `client_id`),
  CONSTRAINT `sales_shop_id_foreign` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`) ON DELETE CASCADE,
  CONSTRAINT `sales_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sale_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sale_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NULL,
  `product_name` VARCHAR(255) NOT NULL,
  `qty` DECIMAL(12,3) NOT NULL,
  `sell_price` DECIMAL(12,2) NOT NULL,
  `buy_price` DECIMAL(12,2) NOT NULL,
  `unit` VARCHAR(20) NOT NULL DEFAULT 'pcs',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `sale_items_sale_id_foreign` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `sale_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `online_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` BIGINT UNSIGNED NOT NULL,
  `sale_id` BIGINT UNSIGNED NULL,
  `order_number` VARCHAR(255) NULL,
  `customer_name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(255) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NULL,
  `mode` VARCHAR(20) NOT NULL DEFAULT 'pickup',
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status` VARCHAR(20) NOT NULL DEFAULT 'new',
  `items_json` JSON NOT NULL,
  `note` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `online_orders_shop_id_foreign` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`) ON DELETE CASCADE,
  CONSTRAINT `online_orders_sale_id_foreign` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed: Categories (9)
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (1, 'Eggs & Dairy', 'अंडे और डेयरी', 'अण्डा र डेरी', 'eggs-dairy', 'egg', '#0F5C4C', 'categories/eggs-dairy.png', 1, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (2, 'Dal & Pulses', 'दाल और दलहन', 'दाल र गेडागुडी', 'dal-pulses', 'grain', '#C77D2A', 'categories/dal-pulses.png', 2, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (3, 'Rice & Grains', 'चावल और अनाज', 'चामल र अन्न', 'rice-grains', 'rice', '#1B7B68', 'categories/rice-grains.png', 3, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (4, 'Flour & Atta', 'आटा और मैदा', 'पीठो र मैदा', 'flour-atta', 'flour', '#A8763E', 'categories/flour-atta.png', 4, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (5, 'Sugar & Salt', 'चीनी और नमक', 'चिनी र नुन', 'sugar-salt', 'salt', '#2E7DA3', 'categories/sugar-salt.png', 5, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (6, 'Oils & Ghee', 'तेल और घी', 'तेल र घिउ', 'oils-ghee', 'oil', '#D4941A', 'categories/oils-ghee.png', 6, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (7, 'Spices & Masala', 'मसाले', 'मसला', 'spices-masala', 'spice', '#C93A2B', 'categories/spices-masala.png', 7, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (8, 'Tea & Dry Fruits', 'चाय और मेवे', 'चिया र बदाम', 'tea-dryfruits', 'tea', '#5C4030', 'categories/tea-dryfruits.png', 8, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);
INSERT INTO `categories` (`id`, `name`, `name_hi`, `name_ne`, `slug`, `icon`, `color_hex`, `image_path`, `sort_order`, `is_active`) VALUES (9, 'Daily Vegetables', 'सब्जियां', 'तरकारी', 'vegetables', 'veg', '#2D7D46', 'categories/vegetables.png', 9, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `image_path`=VALUES(`image_path`), `sort_order`=VALUES(`sort_order`);

-- Seed: Loose Items with Multilingual Titles & PNG Image Paths (40)
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (1, 1, 'White Egg', 'सफ़ेद अंडा', 'सेतो अण्डा', 'egg-white', 'pcs', '["pcs", "dozen", "tray"]', 14.00, 18.00, 'loose-items/egg-white.png', 'egg,anda,phul,dim,white egg,boiler egg', 1, 1, 1) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (2, 1, 'Brown Egg (Desi)', 'देसी अंडा', 'लोकल अण्डा', 'egg-brown', 'pcs', '["pcs", "dozen", "tray"]', 18.00, 25.00, 'loose-items/egg-brown.png', 'egg,brown egg,desi anda,local anda,phul', 1, 1, 2) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (3, 1, 'Egg Tray (30 pcs)', 'अंडा ट्रे (30 पीस)', 'अण्डा क्रेट (३० पिस)', 'egg-tray', 'tray', '["tray", "pcs"]', 420.00, 480.00, 'loose-items/egg-tray.png', 'egg tray,crate,anda crate,30 egg,caret', 1, 1, 3) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (4, 1, 'Fresh Milk', 'ताज़ा दूध', 'ताजा दुध', 'milk', 'litre', '["litre", "ml", "packet"]', 85.00, 100.00, 'loose-items/milk.png', 'milk,dudh,doodh,dairy', 1, 1, 4) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (5, 1, 'Fresh Paneer', 'पनीर', 'पनीर', 'paneer', 'kg', '["kg", "g"]', 560.00, 650.00, 'loose-items/paneer.png', 'paneer,cottage cheese,panir', 0, 1, 5) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (6, 1, 'Butter', 'मक्खन', 'मक्खन', 'butter', 'g', '["g", "kg", "packet"]', 480.00, 540.00, 'loose-items/butter.png', 'butter,makkhan,nauni', 0, 1, 6) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (7, 2, 'Toor / Rahar Dal', 'तूर दाल / अरहर दाल', 'रहर दाल', 'toor-dal', 'kg', '["kg", "g"]', 165.00, 190.00, 'loose-items/toor-dal.png', 'toor,tuvar,arhar,rahar,dal,dhal,yellow dal', 1, 1, 7) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (8, 2, 'Masoor Dal (Red)', 'मसूर दाल', 'मुसुरो दाल', 'masoor-dal', 'kg', '["kg", "g"]', 135.00, 160.00, 'loose-items/masoor-dal.png', 'masoor,musuro,red dal,pink dal,dal,dhal', 1, 1, 8) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (9, 2, 'Moong Dal (Yellow)', 'मूंग दाल (धुली)', 'मुंग दाल (पहेंलो)', 'moong-dal', 'kg', '["kg", "g"]', 155.00, 180.00, 'loose-items/moong-dal.png', 'moong,mung,yellow moong,dal,dhal', 1, 1, 9) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (10, 2, 'Green Moong Whole', 'हरा मूंग (साबुत)', 'हरियो मुंग', 'moong-green', 'kg', '["kg", "g"]', 145.00, 170.00, 'loose-items/moong-green.png', 'green moong,sabut moong,hariyo mung,gedagudi', 0, 1, 10) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (11, 2, 'Chana Dal', 'चना दाल', 'चना दाल', 'chana-dal', 'kg', '["kg", "g"]', 110.00, 130.00, 'loose-items/chana-dal.png', 'chana,channa,gram dal,dal,dhal', 1, 1, 11) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (12, 2, 'Urad / Maas Dal', 'उड़द दाल', 'मासको दाल', 'urad-dal', 'kg', '["kg", "g"]', 170.00, 200.00, 'loose-items/urad-dal.png', 'urad,udad,maas,mas,black gram,dal,dhal', 0, 1, 12) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (13, 2, 'Rajma (Red Kidney Beans)', 'राजमा', 'राजमा / सिमी', 'rajma', 'kg', '["kg", "g"]', 195.00, 230.00, 'loose-items/rajma.png', 'rajma,simi,beans,kidney beans,red beans', 0, 1, 13) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (14, 2, 'Kabuli Chana (White)', 'काबुली चना', 'सेतो चना', 'kabuli-chana', 'kg', '["kg", "g"]', 160.00, 190.00, 'loose-items/kabuli-chana.png', 'kabuli,white chana,chickpea,chole', 0, 1, 14) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (15, 2, 'Black Chana (Kala)', 'काला चना', 'कालो चना', 'black-chana', 'kg', '["kg", "g"]', 105.00, 125.00, 'loose-items/black-chana.png', 'black chana,kala chana,kalo chana,chana', 0, 1, 15) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (16, 3, 'Basmati Rice', 'बासमती चावल', 'बासमती चामल', 'basmati-rice', 'kg', '["kg", "g"]', 140.00, 165.00, 'loose-items/basmati-rice.png', 'rice,basmati,chawal,chamal,bhat,long grain', 1, 1, 16) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (17, 3, 'Sona Mansuli Rice', 'सोना मसूरी चावल', 'सोना मन्सुली चामल', 'sona-mansoori-rice', 'kg', '["kg", "g"]', 72.00, 85.00, 'loose-items/sona-mansoori-rice.png', 'rice,sona,mansoori,mansuli,chawal,chamal', 1, 1, 17) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (18, 3, 'Jeera Masino Rice', 'जीरा चावल', 'जिरा मसिनो चामल', 'jeera-masino-rice', 'kg', '["kg", "g"]', 90.00, 105.00, 'loose-items/jeera-masino-rice.png', 'jeera,masino,jira,rice,chawal,chamal', 1, 1, 18) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (19, 3, 'Beaten Rice (Chiura / Poha)', 'पोहा / चूड़ा', 'चिउरा', 'beaten-rice-poha', 'kg', '["kg", "g"]', 75.00, 95.00, 'loose-items/beaten-rice-poha.png', 'poha,chiura,chura,beaten rice,flaked rice', 0, 1, 19) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (20, 4, 'Wheat Flour (Atta)', 'गेहूं का आटा', 'गहुँको पीठो / आटा', 'wheat-flour-atta', 'kg', '["kg", "g"]', 56.00, 68.00, 'loose-items/wheat-flour-atta.png', 'atta,aata,wheat flour,pitho,chakki', 1, 1, 20) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (21, 4, 'Refined Flour (Maida)', 'मैदा', 'मैदा', 'maida-flour', 'kg', '["kg", "g"]', 62.00, 75.00, 'loose-items/maida-flour.png', 'maida,flour,all purpose flour,refined flour', 0, 1, 21) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (22, 4, 'Gram Flour (Besan)', 'बेसन', 'बेसन', 'besan-flour', 'kg', '["kg", "g"]', 115.00, 135.00, 'loose-items/besan-flour.png', 'besan,gram flour,chana flour', 0, 1, 22) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (23, 4, 'Semolina (Suji / Rava)', 'सूजी / रवा', 'सुजी', 'suji-rava', 'kg', '["kg", "g"]', 68.00, 82.00, 'loose-items/suji-rava.png', 'suji,sooji,rava,semolina', 0, 1, 23) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (24, 5, 'Sugar (Chini)', 'चीनी', 'चिनी', 'sugar', 'kg', '["kg", "g"]', 88.00, 100.00, 'loose-items/sugar.png', 'sugar,chini,cheeni,shakkar', 1, 1, 24) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (25, 5, 'Jaggery (Chaku / Gud)', 'गुड़', 'सखर / चाकु', 'jaggery-gud', 'kg', '["kg", "g"]', 120.00, 145.00, 'loose-items/jaggery-gud.png', 'jaggery,gud,gur,sakhar,chaku', 0, 1, 25) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (26, 5, 'Iodized Salt (Nun)', 'नमक', 'नुन', 'salt', 'kg', '["kg", "g", "packet"]', 22.00, 28.00, 'loose-items/salt.png', 'salt,namak,nun,noon', 1, 1, 26) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (27, 6, 'Mustard Oil (Tori Tel)', 'सरसों का तेल', 'तोरीको तेल', 'mustard-oil', 'litre', '["litre", "ml"]', 210.00, 240.00, 'loose-items/mustard-oil.png', 'mustard oil,tori tel,sarson,tel,oil', 1, 1, 27) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (28, 6, 'Sunflower Oil', 'सूरजमुखी तेल', 'सूर्यमुखी तेल', 'sunflower-oil', 'litre', '["litre", "ml"]', 195.00, 225.00, 'loose-items/sunflower-oil.png', 'sunflower oil,refined oil,tel,oil', 0, 1, 28) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (29, 6, 'Pure Ghee (Ghiu)', 'देसी घी', 'घिउ', 'ghee', 'kg', '["kg", "g", "litre"]', 980.00, 1150.00, 'loose-items/ghee.png', 'ghee,ghiu,desi ghee,clarified butter', 0, 1, 29) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (30, 7, 'Turmeric Powder (Besar)', 'हल्दी पाउडर', 'बेसार', 'turmeric-powder', 'g', '["g", "kg"]', 280.00, 340.00, 'loose-items/turmeric-powder.png', 'turmeric,haldi,besar,yellow spice', 1, 1, 30) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (31, 7, 'Red Chilli Powder (Khursani)', 'लाल मिर्च पाउडर', 'खुर्सानीको धुलो', 'red-chilli-powder', 'g', '["g", "kg"]', 380.00, 450.00, 'loose-items/red-chilli-powder.png', 'chilli,chili,mirch,lal mirch,khursani', 0, 1, 31) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (32, 7, 'Coriander Powder (Dhaniya)', 'धनिया पाउडर', 'धनिया धुलो', 'coriander-powder', 'g', '["g", "kg"]', 220.00, 270.00, 'loose-items/coriander-powder.png', 'coriander,dhaniya,dhania,masala', 0, 1, 32) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (33, 7, 'Cumin Seeds (Jeera)', 'जीरा', 'जिरा', 'cumin-jeera', 'g', '["g", "kg"]', 620.00, 720.00, 'loose-items/cumin-jeera.png', 'cumin,jeera,jira,zeera,masala', 0, 1, 33) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (34, 8, 'Loose Tea (Chiya Patti)', 'चाय पत्ती', 'चिया पत्ती', 'tea-leaves', 'g', '["g", "kg", "packet"]', 420.00, 500.00, 'loose-items/tea-leaves.png', 'tea,chai,chiya,patti,ctc tea', 1, 1, 34) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (35, 8, 'Peanuts (Badam / Mungfali)', 'मूंगफली', 'बदाम', 'peanuts', 'kg', '["kg", "g"]', 210.00, 250.00, 'loose-items/peanuts.png', 'peanut,peanuts,mungfali,badam,groundnut', 0, 1, 35) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (36, 9, 'Onion (Pyaj)', 'प्याज', 'प्याज', 'onion', 'kg', '["kg", "g"]', 65.00, 80.00, 'loose-items/onion.png', 'onion,pyaj,pyaz,kanda', 1, 1, 36) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (37, 9, 'Potato (Aloo)', 'आलू', 'आलु', 'potato', 'kg', '["kg", "g"]', 45.00, 60.00, 'loose-items/potato.png', 'potato,aloo,alu,batata', 1, 1, 37) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (38, 9, 'Tomato (Golbheda)', 'टमाटर', 'गोलभेडा', 'tomato', 'kg', '["kg", "g"]', 55.00, 75.00, 'loose-items/tomato.png', 'tomato,tamatar,golbheda', 0, 1, 38) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (39, 9, 'Garlic (Lasun)', 'लहसुन', 'लसुन', 'garlic', 'kg', '["kg", "g"]', 240.00, 290.00, 'loose-items/garlic.png', 'garlic,lasun,lahsun', 0, 1, 39) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);
INSERT INTO `loose_items` (`id`, `category_id`, `name`, `name_hi`, `name_ne`, `slug`, `default_unit`, `available_units`, `suggested_buy_price`, `suggested_sell_price`, `image_path`, `search_keywords`, `is_featured`, `is_active`, `sort_order`) VALUES (40, 9, 'Ginger (Aduwa)', 'अदरक', 'अदुवा', 'ginger', 'kg', '["kg", "g"]', 160.00, 200.00, 'loose-items/ginger.png', 'ginger,aduwa,adrak', 0, 1, 40) ON DUPLICATE KEY UPDATE `category_id`=VALUES(`category_id`), `name`=VALUES(`name`), `name_hi`=VALUES(`name_hi`), `name_ne`=VALUES(`name_ne`), `default_unit`=VALUES(`default_unit`), `available_units`=VALUES(`available_units`), `suggested_buy_price`=VALUES(`suggested_buy_price`), `suggested_sell_price`=VALUES(`suggested_sell_price`), `image_path`=VALUES(`image_path`), `search_keywords`=VALUES(`search_keywords`), `is_featured`=VALUES(`is_featured`);

SET FOREIGN_KEY_CHECKS = 1;
