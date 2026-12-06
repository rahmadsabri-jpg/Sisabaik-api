import { pool } from "../src/db/pool.js";

try {
  const kolom = await pool.query(`
    SELECT column_name, data_type, udt_name
    FROM information_schema.columns
    WHERE table_name = 'pengguna'
    ORDER BY ordinal_position
  `);

  console.log("\n=== KOLOM TABEL PENGGUNA ===");
  console.table(kolom.rows);

  const aturan = await pool.query(`
    SELECT conname, pg_get_constraintdef(oid) AS aturan
    FROM pg_constraint
    WHERE conrelid = 'pengguna'::regclass
      AND contype = 'c'
  `);

  console.log("\n=== ATURAN ROLE DAN CHECK ===");
  console.table(aturan.rows);
} finally {
  await pool.end();
}
