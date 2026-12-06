import { pool } from "../src/db/pool.js";

try {
  console.log("\n=== KOLOM TABEL PENGGUNA ===");
  const pengguna = await pool.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'pengguna'
    ORDER BY ordinal_position
  `);
  console.table(pengguna.rows);

  console.log("\n=== KOLOM TABEL PENYEDIA ===");
  const penyedia = await pool.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'penyedia'
    ORDER BY ordinal_position
  `);
  console.table(penyedia.rows);

  console.log("\n=== CONSTRAINT PENGGUNA DAN PENYEDIA ===");
  const aturan = await pool.query(`
    SELECT
      t.relname AS nama_tabel,
      c.conname AS nama_constraint,
      pg_get_constraintdef(c.oid) AS aturan
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname IN ('pengguna', 'penyedia')
    ORDER BY t.relname, c.conname
  `);
  console.table(aturan.rows);
} finally {
  await pool.end();
}
