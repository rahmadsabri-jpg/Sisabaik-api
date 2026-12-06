import { pool } from "../src/db/pool.js";

try {
  const r = await pool.query(`
    SELECT conname, pg_get_constraintdef(oid) AS aturan
    FROM pg_constraint
    WHERE conrelid = 'penyedia'::regclass
  `);

  console.table(r.rows);
} finally {
  await pool.end();
}
