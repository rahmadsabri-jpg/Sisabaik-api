import * as data from "../repositories/admin.js";
import { idValid, halamanValid, salah, teksValid } from "../lib/api.js";
import { objekValid } from "../lib/api.js";

const STATUS = ["menunggu", "terverifikasi", "ditolak"];

function statusValid(query) {
  const status = query.status ?? "menunggu";

  if (typeof status !== "string" || !STATUS.includes(status)) {
    salah("status harus menunggu, terverifikasi, atau ditolak.");
  }

  return status;
}

function alasanPenolakanValid(body) {
  objekValid(body, ["alasan"]);

  return teksValid(body.alasan, "alasan", 3, 500);
}

export async function daftarPenyedia(req, res) {
  const hasil = await data.daftarPenyediaAdmin(
    statusValid(req.query),
    halamanValid(req.query),
  );

  return res.json({ success: true, ...hasil });
}

export async function detailPenyedia(req, res) {
  const hasil = await data.detailPenyediaAdmin(
    idValid(req.params.id),
  );

  return res.json({ success: true, data: hasil });
}

export async function verifikasiPenyedia(req, res) {
  objekValid(req.body, []);

  const hasil = await data.prosesVerifikasiPenyedia(
    idValid(req.params.id),
    idValid(req.pengguna.id),
    "terverifikasi",
    null,
  );

  return res.json({ success: true, data: hasil });
}

export async function tolakPenyedia(req, res) {
  const alasan = alasanPenolakanValid(req.body);

  const hasil = await data.prosesVerifikasiPenyedia(
    idValid(req.params.id),
    idValid(req.pengguna.id),
    "ditolak",
    alasan,
  );

  return res.json({ success: true, data: hasil });
}
