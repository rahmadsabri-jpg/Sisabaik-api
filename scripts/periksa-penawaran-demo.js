import { pool } from "../src/db/pool.js";

try {
  const hasil = await pool.query(`
    SELECT
      p.id,
      p.nama,
      p.penyedia_id,
      py.nama_usaha,
      p.status,
      p.stok,
      p.harga_normal,
      p.harga_penawaran,
      p.berakhir_pada,
      CURRENT_TIMESTAMP AS sekarang
    FROM penawaran AS p
    JOIN penyedia AS py ON py.id = p.penyedia_id
    WHERE p.id IN (1, 2, 3)
    ORDER BY p.id
  `);

  console.table(hasil.rows);
} catch (error) {
  console.error(error.message);
} finally {
  await pool.end();
}