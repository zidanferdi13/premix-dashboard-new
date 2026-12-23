-- 003_add_nomor_lot.sql
-- IF NOT EXISTS (MariaDB): aman di DB yang kolomnya sudah ditambah manual.
ALTER TABLE premix_temp_detail_transaction ADD COLUMN IF NOT EXISTS nomor_lot VARCHAR(64) NULL;
