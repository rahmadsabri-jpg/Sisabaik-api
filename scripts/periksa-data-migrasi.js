import { pool } from "../src/db/pool.js";

try {
  console.log("\n=== JUMLAH AKUN BERDASARKAN ROLE ===");
  const akun = await pool.query(`
    SELECT peran, COUNT(*)::int AS jumlah
    FROM pengguna
    GROUP BY peran
    ORDER BY peran
  `);
  console.table(akun.rows);

  console.log("\n=== STATUS VERIFIKASI PENYEDIA ===");
  const status = await pool.query(`
    SELECT status_verifikasi, COUNT(*)::int AS jumlah
    FROM penyedia
    GROUP BY status_verifikasi
    ORDER BY status_verifikasi
  `);
  console.table(status.rows);

  console.log("\n=== AKUN ADMIN YANG SUDAH ADA ===");
  const admin = await pool.query(`
    SELECT COUNT(*)::int AS jumlah
    FROM pengguna
    WHERE peran = 'admin'
  `);
  console.table(admin.rows);
} finally {
  await pool.end();
}
