-- 001_create_premix_temp_detail_transaction.sql
CREATE TABLE IF NOT EXISTS premix_temp_detail_transaction (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  transaction_id        CHAR(36)     NOT NULL,
  premix_temp_detail_id VARCHAR(64)  NOT NULL,
  t_mo_id               VARCHAR(64)  NOT NULL,
  product_nrm           VARCHAR(255) NOT NULL,
  qty                   DECIMAL(12,3) NOT NULL DEFAULT 0,
  sequence              INT          NOT NULL DEFAULT 0,
  createdate            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  isactive              TINYINT(1)   NOT NULL DEFAULT 1,
  INDEX idx_transaction_id (transaction_id),
  INDEX idx_t_mo_id (t_mo_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
