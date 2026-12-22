-- 002_create_scale_state.sql
-- Satu baris per timbangan. last_cycle = counter BC terakhir yang sudah diklaim (dedupe lintas restart).
-- Kolom MO = MO aktif yang didaftarkan frontend.
CREATE TABLE IF NOT EXISTS scale_state (
  variant               VARCHAR(16)  NOT NULL PRIMARY KEY,
  last_cycle            BIGINT       NULL,
  t_mo_id               VARCHAR(64)  NULL,
  mo_number             VARCHAR(64)  NULL,
  product_nrm           VARCHAR(255) NULL,
  premix_temp_detail_id VARCHAR(64)  NULL,
  updated_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO scale_state (variant) VALUES ('kapur'), ('semen');
