import bcrypt from "bcryptjs";
import { pool } from "../src/db/pool.js";

const nama = (process.env.ADMIN_NAME ?? "").trim();
const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "";

try {
  if (nama.length < 2 || nama.length > 100) {
    throw new Error("Nama admin harus 2–100 karakter.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Format email admin tidak valid.");
  }

  if ([...password].length < 15 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Kata sandi harus minimal 15 karakter dan maksimal 72 byte UTF-8.");
  }

  const jumlah = await pool.query(
    "SELECT COUNT(*)::int AS jumlah FROM pengguna WHERE peran = 'admin'"
  );

  if (jumlah.rows[0].jumlah > 0) {
    throw new Error("Akun admin sudah ada. Pembuatan admin pertama dibatalkan.");
  }

  const hash = await bcrypt.hash(password, 12);

  const hasil = await pool.query(
    `INSERT INTO pengguna
      (nama_lengkap, email, peran, kata_sandi_hash)
     VALUES ($1, $2, 'admin', $3)
     RETURNING id, nama_lengkap, email, peran, aktif`,
    [nama, email, hash]
  );

  console.log("Akun admin berhasil dibuat:");
  console.table(hasil.rows);
} catch (error) {
  console.error("Pembuatan admin gagal:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
