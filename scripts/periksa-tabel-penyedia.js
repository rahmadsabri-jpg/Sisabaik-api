import { pool } from "../src/db/pool.js";

try {
  const r = await pool.query(`
    SELECT column_name, data_type, column_default
    FROM information_schema.columns
    WHERE table_name = 'penyedia'
    ORDER BY ordinal_position
  `);

  console.table(r.rows);
} finally {
  await pool.end();
}
