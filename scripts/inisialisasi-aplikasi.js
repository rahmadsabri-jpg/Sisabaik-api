import { readFile } from "node:fs/promises";
import { pool } from "../src/db/pool.js";
import { transaksi } from "../src/db/transaksi.js";

try {
  if (!process.argv.includes("--cloud")) {
    throw new Error("Script ini khusus cloud. Gunakan argumen --cloud.");
  }

  const tujuan = process.env.CLOUD_CONFIRM_DATABASE;

  if (
    !(process.env.PGHOST ?? "").endsWith(".neon.tech") ||
    process.env.PGSSL !== "require" ||
    !tujuan ||
    process.env.PGDATABASE !== tujuan
  ) {
    throw new Error(
      "Konfigurasi Neon, PGSSL=require, dan CLOUD_CONFIRM_DATABASE harus sesuai dengan PGDATABASE.",
    );
  }

  const schema = await readFile(
    new URL("../database/11_schema_cloud.sql", import.meta.url),
    "utf8",
  );

  async function bacaMigrasi(nama) {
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

    return teks
      .replace(/^\s*BEGIN;\s*/i, "")
      .replace(/\s*COMMIT;\s*$/i, "");
  }

  const migrasiTransaksi = await bacaMigrasi("12_alur_transaksi.sql");
  const migrasiAdmin = await bacaMigrasi("13_admin_verifikasi.sql");

  await transaksi(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(74091211)");

    const koneksi = await client.query(`
      SELECT
        current_database() AS nama,
        (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS tls
    `);

    if (
      koneksi.rows[0].nama !== tujuan ||
      koneksi.rows[0].tls !== true
    ) {
      throw new Error("Database tujuan atau koneksi TLS tidak sesuai.");
    }

    const cekKosong = await client.query(`
      SELECT COUNT(*)::int AS jumlah
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
    `);

    if (cekKosong.rows[0].jumlah !== 0) {
      throw new Error(
        "Database sudah memiliki tabel. Inisialisasi dibatalkan; gunakan jalur migrasi.",
      );
    }

    await client.query("SET LOCAL search_path = public");

    await client.query(schema);
    await client.query(migrasiTransaksi);
    await client.query(migrasiAdmin);

    const hasil = await client.query(`
      SELECT COUNT(*)::int AS jumlah
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name IN (
          'pengguna',
          'penyedia',
          'penawaran',
          'pesanan',
          'detail_pesanan',
          'pengambilan'
        )
    `);

    if (hasil.rows[0].jumlah !== 6) {
      throw new Error("Pemeriksaan enam tabel utama gagal.");
    }

    const peran = await client.query(`
      SELECT pg_get_constraintdef(oid) AS definisi
      FROM pg_constraint
      WHERE conrelid = 'public.pengguna'::regclass
        AND conname = 'pengguna_peran_check'
    `);

    if (
      !peran.rows[0]?.definisi ||
      !peran.rows[0].definisi.includes("admin")
    ) {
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

  console.log(
    "Inisialisasi cloud berhasil. Enam tabel dan fitur admin telah diperiksa.",
  );
  console.log("Tidak ada akun contoh atau seed yang dibuat.");
} catch (error) {
  console.error(
    error.code
      ? "Inisialisasi gagal: " + error.code
      : "Inisialisasi gagal: " + error.message,
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
