import { pool } from "../src/db/pool.js";

try {
  const hasil = await pool.query(`
    SELECT
      c.table_name,
      c.column_name,
      c.data_type
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND (
        (c.table_name = 'pengguna' AND c.column_name = 'peran')
        OR
        (c.table_name = 'penyedia' AND c.column_name IN (
          'catatan_verifikasi',
          'diverifikasi_oleh',
          'diverifikasi_pada'
        ))
      )
    ORDER BY c.table_name, c.ordinal_position
  `);

  console.table(hasil.rows);

  const aturan = await pool.query(`
    SELECT pg_get_constraintdef(oid) AS aturan
    FROM pg_constraint
    WHERE conname = 'pengguna_peran_check'
  `);

  console.log("\n=== ATURAN ROLE ===");
  console.table(aturan.rows);
} finally {
  await pool.end();
}
