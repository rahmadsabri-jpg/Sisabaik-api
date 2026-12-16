import { readFile } from "node:fs/promises";
import { pool } from "../src/db/pool.js";
import { transaksi } from "../src/db/transaksi.js";

try {
  const cloud = process.argv.includes("--cloud");
 const tujuan = cloud
  ? process.env.CLOUD_CONFIRM_DATABASE
  : "sisabaik_dev";

if (cloud) {
  if (
    !(process.env.PGHOST ?? "").endsWith(".neon.tech") ||
    process.env.PGSSL !== "require" ||
    !tujuan ||
    process.env.PGDATABASE !== tujuan
  )
    throw new Error(
      "Peninjauan cloud memerlukan Neon, TLS, dan konfirmasi nama database yang sesuai.",
    );
    if (
      !(process.env.PGHOST ?? "").endsWith(".neon.tech") ||
      process.env.PGSSL !== "require" ||
      !tujuan ||
      process.env.PGDATABASE !== tujuan
    ) {
      throw new Error("Konfigurasi Neon dan konfirmasi database tidak sesuai.");
    }
  } else if (
    !["localhost", "127.0.0.1"].includes(process.env.PGHOST) ||
    process.env.PGDATABASE !== tujuan ||
    (process.env.PGSSL ?? "disable") !== "disable"
  ) {
    throw new Error("Migrasi lokal hanya diizinkan untuk sisabaik_dev.");
  }

  const namaFile = [
    "07_auth.sql",
    "12_alur_transaksi.sql",
    "13_admin_verifikasi.sql",
  ];

  const daftarSQL = [];

  for (const nama of namaFile) {
    const teks = await readFile(
      new URL("../database/" + nama, import.meta.url),
      "utf8",
    );

    if (
      !/^\s*BEGIN;\s*/i.test(teks) ||
      !/COMMIT;\s*$/i.test(teks)
    ) {
      throw new Error("Batas transaksi tidak sesuai: " + nama);
    }

    daftarSQL.push(
      teks
        .replace(/^\s*BEGIN;\s*/i, "")
        .replace(/\s*COMMIT;\s*$/i, ""),
    );
  }

  await transaksi(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(74091211)");

    const cek = await client.query(`
      SELECT
        current_database() AS nama,
        (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS tls,
        to_regclass('public.pengguna') AS pengguna,
        to_regclass('public.penyedia') AS penyedia,
        to_regclass('public.penawaran') AS penawaran,
        to_regclass('public.pesanan') AS pesanan,
        to_regclass('public.detail_pesanan') AS detail_pesanan,
        to_regclass('public.pengambilan') AS pengambilan
    `);

    const db = cek.rows[0];

    if (
      db.nama !== tujuan ||
      !db.pengguna ||
      !db.penyedia ||
      !db.penawaran ||
      !db.pesanan ||
      !db.detail_pesanan ||
      !db.pengambilan ||
      (cloud && db.tls !== true)
    ) {
      throw new Error(
        "Database tujuan, tabel utama, atau TLS tidak sesuai. Migrasi dibatalkan.",
      );
    }

    for (const sql of daftarSQL) {
      await client.query(sql);
    }

    const peran = await client.query(`
      SELECT pg_get_constraintdef(oid) AS definisi
      FROM pg_constraint
      WHERE conrelid = 'public.pengguna'::regclass
        AND conname = 'pengguna_peran_check'
    `);

    if (!peran.rows[0]?.definisi?.includes("admin")) {
      throw new Error("Pemeriksaan peran admin gagal.");
    }

    const fk = await client.query(`
      SELECT 1
      FROM pg_constraint
      WHERE conrelid = 'public.penyedia'::regclass
        AND conname = 'penyedia_diverifikasi_oleh_fkey'
    `);

    if (fk.rowCount !== 1) {
      throw new Error("Foreign key verifikasi penyedia belum tersedia.");
    }
  });

  console.log("Migrasi autentikasi, transaksi, dan verifikasi admin berhasil.");
  console.log("Data dan akun lama dipertahankan.");
} catch (error) {
  console.error(
    error.code ? "Migrasi gagal: " + error.code : error.message,
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
