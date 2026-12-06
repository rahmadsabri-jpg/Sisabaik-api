BEGIN;

-- 1. Izinkan role admin pada tabel pengguna.
ALTER TABLE pengguna
DROP CONSTRAINT IF EXISTS pengguna_peran_check;

ALTER TABLE pengguna
ADD CONSTRAINT pengguna_peran_check
CHECK (peran IN ('pembeli', 'penyedia', 'admin'));

-- 2. Tambahkan kolom pencatatan verifikasi penyedia.
ALTER TABLE penyedia
ADD COLUMN IF NOT EXISTS catatan_verifikasi TEXT,
ADD COLUMN IF NOT EXISTS diverifikasi_oleh BIGINT,
ADD COLUMN IF NOT EXISTS diverifikasi_pada TIMESTAMPTZ;

-- 3. Hubungkan keputusan verifikasi dengan akun admin.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'penyedia_diverifikasi_oleh_fkey'
      AND conrelid = 'public.penyedia'::regclass
  ) THEN
    ALTER TABLE penyedia
    ADD CONSTRAINT penyedia_diverifikasi_oleh_fkey
    FOREIGN KEY (diverifikasi_oleh)
    REFERENCES pengguna(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;
  END IF;
END
$$;

COMMIT;
