
import { pool } from "../src/db/pool.js";

const client = await pool.connect();

try {
  await client.query("BEGIN");

  // Kunci dan periksa ulang data sebelum diperbarui.
  const pemeriksaan = await client.query(
    `
      SELECT id, nama, penyedia_id, status, stok,
             harga_normal, harga_penawaran
      FROM penawaran
      WHERE id IN (1, 2, 3)
      ORDER BY id
      FOR UPDATE
    `,
  );

  const harapan = [
    ["1", "Paket Roti Sore", "2", "aktif", 5, "30000", "15000"],
    ["2", "Nasi Padang Hemat", "1", "aktif", 4, "25000", "12000"],
    ["3", "Sayur Layak Olah", "1", "aktif", 5, "18000", "0"],
  ];

  const aktual = pemeriksaan.rows.map((p) => [
    String(p.id),
    p.nama,
    String(p.penyedia_id),
    p.status,
    p.stok,
    String(p.harga_normal),
    String(p.harga_penawaran),
  ]);

  if (JSON.stringify(aktual) !== JSON.stringify(harapan)) {
    throw new Error(
      "Data tidak sesuai dengan hasil pemeriksaan sebelumnya. Pembaruan dibatalkan.",
    );
  }

  const hasil = await client.query(
    `
      UPDATE penawaran
      SET berakhir_pada = $1::timestamptz
      WHERE id IN (1, 2, 3)
      RETURNING id, nama, berakhir_pada
    `,
    ["2026-12-31T23:59:00+07:00"],
  );

  if (hasil.rowCount !== 3) {
    throw new Error("Jumlah data berubah. Transaksi dibatalkan.");
  }

  await client.query("COMMIT");

  console.log("Masa berlaku berhasil diperbarui:");
  console.table(hasil.rows);
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Pembaruan dibatalkan:", error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}

