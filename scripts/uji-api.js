
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { pool } from "../src/db/pool.js";
import { verifikasiPenyedia } from "./verifikasi-penyedia.js";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const tujuan = new URL(base);

if (
  tujuan.protocol !== "http:" ||
  !["localhost", "127.0.0.1"].includes(tujuan.hostname) ||
  !["localhost", "127.0.0.1"].includes(process.env.PGHOST) ||
  process.env.PGDATABASE !== "sisabaik_dev"
) {
  throw new Error("Uji hanya untuk HTTP dan database praktikum lokal.");
}

const password = randomBytes(18).toString("hex");
const suffix = randomBytes(6).toString("hex");
const marker = `Uji C7 ${Date.now()}-${suffix}`;

const emailPenyedia = `c7.penyedia.${suffix}@example.test`;
const emailPenyediaKedua = `c7.penyedia.kedua.${suffix}@example.test`;
const emailPembeli = `c7.pembeli.${suffix}@example.test`;

const namaUsaha = `Dapur C7 ${suffix}`;
const namaUsahaKedua = `Dapur C7 Kedua ${suffix}`;

let checks = 0;
let tokenPenyedia;
let tokenPenyediaKedua;
let tokenPembeli;
let idPenawaran;
let idPenawaranKedua;

async function request(method, path, payload, expected, token) {
  const headers = {};

  if (payload !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(new URL(path, base), {
    method,
    headers,
    body: payload === undefined ? undefined : JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });

  const body = response.status === 204 ? null : await response.json();

  assert.equal(
    response.status,
    expected,
    `HTTP ${response.status}; diharapkan ${expected}; ` +
      `code=${body?.error?.code ?? "-"}; path=${path}`,
  );

  checks++;
  console.log(`PASS ${method} ${path} -> ${expected}`);

  return {
    body,
    location: response.headers.get("location"),
  };
}

async function login(email) {
  const result = await request(
    "POST",
    "/api/auth/login",
    { email, kataSandi: password },
    200,
  );

  return result.body.data.accessToken;
}

async function siapkanAkun() {
  const penyedia = await request(
    "POST",
    "/api/auth/registrasi-penyedia",
    {
      namaLengkap: "Penyedia Uji Chapter 7",
      email: emailPenyedia,
      kataSandi: password,
      namaUsaha,
      alamat: "Jl. Kampus No. 8, Padang",
      nomorTelepon: "+6281234567890",
    },
    201,
  );

  assert.equal(penyedia.body.data.peran, "penyedia");
  assert.equal(penyedia.body.data.statusVerifikasi, "menunggu");

  await verifikasiPenyedia(pool, emailPenyedia);
  tokenPenyedia = await login(emailPenyedia);
const penyediaKedua = await request(
  "POST",
  "/api/auth/registrasi-penyedia",
  {
    namaLengkap: "Penyedia Kedua Uji Chapter 7",
    email: emailPenyediaKedua,
    kataSandi: password,
    namaUsaha: namaUsahaKedua,
    alamat: "Jl. Kampus No. 9, Padang",
    nomorTelepon: "+6281234567890",
  },
  201,
);

assert.equal(penyediaKedua.body.data.peran, "penyedia");
assert.equal(penyediaKedua.body.data.statusVerifikasi, "menunggu");

await verifikasiPenyedia(pool, emailPenyediaKedua);
tokenPenyediaKedua = await login(emailPenyediaKedua);

  const pembeli = await request(
    "POST",
    "/api/auth/registrasi",
    {
      namaLengkap: "Pembeli Uji Chapter 7",
      email: emailPembeli,
      kataSandi: password,
    },
    201,
  );

  assert.equal(pembeli.body.data.peran, "pembeli");
  tokenPembeli = await login(emailPembeli);

  console.log("PASS akun penyedia dan pembeli siap.");
}

const payload = {
  nama: marker,
  kategori: "roti",
  hargaNormal: 10000,
  hargaPenawaran: 5000,
  stok: 2,
  satuan: "paket",
  status: "aktif",
  berakhirPada: new Date(Date.now() + 86400000).toISOString(),
};

async function main() {
  assert.equal(
    (await pool.query("SELECT current_database() AS nama")).rows[0].nama,
    "sisabaik_dev",
  );

  await request("GET", "/api/health", undefined, 200);
  await request("GET", "/api/penawaran?page=0", undefined, 400);
  await request("GET", "/api/penawaran?limit=51", undefined, 400);
  await request("GET", "/api/penawaran?q=roti&q=nasi", undefined, 400);
  await request("GET", "/api/penawaran/abc", undefined, 400);
  await request(
    "GET",
    "/api/penawaran/9223372036854775807",
    undefined,
    404,
  );

  await siapkanAkun();

  await request(
    "POST",
    "/api/penawaran",
    { ...payload, hargaPenawaran: 20000 },
    400,
    tokenPenyedia,
  );

  const dibuat = await request(
    "POST",
    "/api/penawaran",
    payload,
    201,
    tokenPenyedia,
  );

  idPenawaran = dibuat.body.data.id;

  assert.equal(dibuat.location, `/api/penawaran/${idPenawaran}`);
  assert.equal(typeof idPenawaran, "string");

  const path = `/api/penawaran/${idPenawaran}`;
  const updated = {
  ...payload,
  versi: dibuat.body.data.versi,
  nama: `${marker} diperbarui`,
};
  const diubah = (
    await request("PUT", path, updated, 200, tokenPenyedia)
  ).body.data;

  assert.equal(diubah.id, idPenawaran);
  assert.equal(diubah.penyediaId, dibuat.body.data.penyediaId);
  assert.equal(diubah.dibuatPada, dibuat.body.data.dibuatPada);

  await request(
    "PUT",
    path,
    { nama: "Tidak lengkap" },
    400,
    tokenPenyedia,
  );

  const cari = await request(
    "GET",
    `/api/penawaran?q=${encodeURIComponent(marker)}&limit=1&page=1`,
    undefined,
    200,
  );

  assert.equal(cari.body.meta.jumlah, 1);
  assert.equal(cari.body.data.length, 1);

  const gabungan = await request(
    "GET",
    `/api/penawaran?q=${encodeURIComponent(marker)}` +
      "&kategori=roti&status=aktif&tersedia=true",
    undefined,
    200,
  );

  assert.equal(gabungan.body.meta.jumlah, 1);
  assert.equal(gabungan.body.data[0].id, idPenawaran);

  const kosong = await request(
    "GET",
    `/api/penawaran?q=${encodeURIComponent(marker)}&limit=1&page=2`,
    undefined,
    200,
  );

  assert.equal(kosong.body.meta.jumlah, 1);
  assert.equal(kosong.body.data.length, 0);

  const injeksi = await request(
    "GET",
    `/api/penawaran?q=${encodeURIComponent("' OR 1=1 --")}`,
    undefined,
    200,
  );

  assert.equal(injeksi.body.meta.jumlah, 0);

  await request("DELETE", path, undefined, 204, tokenPenyedia);
  await request("GET", path, undefined, 404);

  const a = (
    await request(
      "POST",
      "/api/penawaran",
      payload,
      201,
      tokenPenyedia,
    )
  ).body.data;

  idPenawaran = a.id;

  const b = (
    await request(
      "POST",
      "/api/penawaran",
      { ...payload, nama: `${marker} kedua` },
      201,
      tokenPenyediaKedua,
    )
  ).body.data;

  idPenawaranKedua = b.id;

  const pesan = (items) => ({ items });

  const awalPesanan = (
    await request(
      "GET",
      "/api/pesanan?limit=1",
      undefined,
      200,
      tokenPembeli,
    )
  ).body.meta.jumlah;

  const lintas = await request(
    "POST",
    "/api/pesanan",
    pesan([
      { penawaranId: a.id, kuantitas: 1 },
      { penawaranId: b.id, kuantitas: 1 },
    ]),
    409,
    tokenPembeli,
  );

  assert.equal(lintas.body.error.code, "MIXED_PROVIDER");

  const kurang = await request(
    "POST",
    "/api/pesanan",
    pesan([{ penawaranId: a.id, kuantitas: 999 }]),
    409,
    tokenPembeli,
  );

  assert.equal(kurang.body.error.code, "INSUFFICIENT_STOCK");

  const setelahGagal = await request(
    "GET",
    "/api/pesanan?limit=1",
    undefined,
    200,
    tokenPembeli,
  );

  assert.equal(setelahGagal.body.meta.jumlah, awalPesanan);

  const tetap = (
    await request("GET", `/api/penawaran/${a.id}`, undefined, 200)
  ).body;

  assert.equal(tetap.data.stok, 2);

  const order = await request(
    "POST",
    "/api/pesanan",
    pesan([{ penawaranId: a.id, kuantitas: 2 }]),
    201,
    tokenPembeli,
  );

  assert.equal(order.body.data.total, 10000);
  assert.equal(order.body.data.nilaiStokTerselamatkan, 20000);

  const orderId = order.body.data.id;

  assert.equal(order.location, `/api/pesanan/${orderId}`);

  const setelahBerhasil = await request(
    "GET",
    "/api/pesanan?limit=1",
    undefined,
    200,
    tokenPembeli,
  );

  assert.equal(setelahBerhasil.body.meta.jumlah, awalPesanan + 1);

  await request(
    "DELETE",
    `/api/penawaran/${a.id}`,
    undefined,
    409,
    tokenPenyedia,
  );

const milikSaya = (
  await request(
    "GET",
    "/api/penawaran/milik-saya?limit=50",
    undefined,
    200,
    tokenPenyedia,
  )
).body;

const habis = milikSaya.data.find(
  (item) => item.id === a.id,
);

assert.ok(habis, "Penawaran yang sudah habis harus tetap tercatat.");
assert.equal(habis.stok, 0);
assert.equal(habis.status, "habis");

  await request(
    "PUT",
    `/api/penawaran/${a.id}`,
       {
      ...payload,
      versi: habis.versi,
      hargaNormal: 20000,
      hargaPenawaran: 8000,
      stok: 0,
      status: "habis",
    },
    200,
    tokenPenyedia,
  );

  const snapshot = (
    await request(
      "GET",
      `/api/pesanan/${orderId}`,
      undefined,
      200,
      tokenPembeli,
    )
  ).body;

  assert.equal(snapshot.data.items[0].hargaSatuan, 5000);
  assert.equal(snapshot.data.total, 10000);

  await request(
    "DELETE",
    `/api/penawaran/${b.id}`,
    undefined,
    204,
    tokenPenyediaKedua,
  );

  console.log(
    `SELESAI: pesanan ${orderId}; penawaran ${a.id} dan ${b.id} diuji.`,
  );
  console.log(`PASS: ${checks} pemeriksaan HTTP dan assertion Chapter 7.`);
  console.log("Data fixture lama tidak dihapus.");
}

try {
  await main();
} catch (error) {
  console.error("FAIL:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
