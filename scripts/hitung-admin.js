import { pool } from "../src/db/pool.js";

try {
  const hasil = await pool.query(`
    SELECT
      COUNT(*)::int AS jumlah_admin,
      COUNT(*) FILTER (WHERE aktif = true)::int AS admin_aktif
    FROM pengguna
    WHERE peran = 'admin'
  `);

  console.table(hasil.rows);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
