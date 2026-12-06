import { pool } from "../db/pool.js";
import { transaksi } from "../db/transaksi.js";
import { HttpError, metaHalaman } from "../lib/api.js";

const penyediaSql = `
  SELECT
    py.id,
    py.pengguna_id,
    py.nama_usaha,
    py.alamat,
    py.nomor_telepon,
    py.status_verifikasi,
    py.catatan_verifikasi,
    py.diverifikasi_oleh,
    py.diverifikasi_pada,
    py.dibuat_pada,
    u.nama_lengkap,
    u.email,
    u.aktif
  FROM penyedia py
  JOIN pengguna u ON u.id = py.pengguna_id
`;

function kePenyedia(row) {
  return {
    id: String(row.id),
    penggunaId: String(row.pengguna_id),
    namaLengkap: row.nama_lengkap,
    email: row.email,
    akunAktif: row.aktif,
    namaUsaha: row.nama_usaha,
    alamat: row.alamat,
    nomorTelepon: row.nomor_telepon,
    statusVerifikasi: row.status_verifikasi,
    catatanVerifikasi: row.catatan_verifikasi,
    diverifikasiOleh:
      row.diverifikasi_oleh == null
        ? null
        : String(row.diverifikasi_oleh),
    diverifikasiPada: row.diverifikasi_pada
      ? new Date(row.diverifikasi_pada).toISOString()
      : null,
    dibuatPada: new Date(row.dibuat_pada).toISOString(),
  };
}

export async function daftarPenyediaAdmin(status, paging) {
  return transaksi(async (client) => {
    const kondisi = status ? "WHERE py.status_verifikasi = $1" : "";
    const parameter = status ? [status] : [];

    const jumlah = await client.query(
      `SELECT COUNT(*)::int AS jumlah
       FROM penyedia py
       ${kondisi}`,
      parameter,
    );

    const hasil = await client.query(
      `${penyediaSql}
       ${kondisi}
       ORDER BY
         CASE py.status_verifikasi
           WHEN 'menunggu' THEN 1
           WHEN 'ditolak' THEN 2
           ELSE 3
         END,
         py.id DESC
       LIMIT $${parameter.length + 1}
       OFFSET $${parameter.length + 2}`,
      [...parameter, paging.limit, paging.offset],
    );

    return {
      data: hasil.rows.map(kePenyedia),
      meta: metaHalaman(jumlah.rows[0].jumlah, paging),
    };
  }, true);
}

export async function detailPenyediaAdmin(id) {
  const hasil = await pool.query(
    `${penyediaSql}
     WHERE py.id = $1`,
    [id],
  );

  if (!hasil.rowCount) {
    throw new HttpError(
      404,
      "PROVIDER_NOT_FOUND",
      "Data penyedia tidak ditemukan.",
    );
  }

  return kePenyedia(hasil.rows[0]);
}

export async function prosesVerifikasiPenyedia(
  id,
  adminId,
  keputusan,
  catatan,
) {
  return transaksi(async (client) => {
    const kunci = await client.query(
      `SELECT id, status_verifikasi
       FROM penyedia
       WHERE id = $1
       FOR UPDATE`,
      [id],
    );

    if (!kunci.rowCount) {
      throw new HttpError(
        404,
        "PROVIDER_NOT_FOUND",
        "Data penyedia tidak ditemukan.",
      );
    }

    if (kunci.rows[0].status_verifikasi !== "menunggu") {
      throw new HttpError(
        409,
        "PROVIDER_ALREADY_REVIEWED",
        "Penyedia sudah diproses. Muat data terbaru.",
      );
    }

    await client.query(
      `UPDATE penyedia
       SET status_verifikasi = $1,
           catatan_verifikasi = $2,
           diverifikasi_oleh = $3,
           diverifikasi_pada = clock_timestamp()
       WHERE id = $4`,
      [keputusan, catatan, adminId, id],
    );

    const hasil = await client.query(
      `${penyediaSql}
       WHERE py.id = $1`,
      [id],
    );

    return kePenyedia(hasil.rows[0]);
  });
}
