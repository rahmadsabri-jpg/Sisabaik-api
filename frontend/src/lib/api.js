
export async function ambilPenawaran() {
  const respons = await fetch("/api/penawaran");
  const hasil = await respons.json().catch(() => ({}));

  if (!respons.ok || hasil.success !== true) {
    throw new Error(
      hasil.error?.message || "Gagal mengambil daftar penawaran.",
    );
  }

  if (!Array.isArray(hasil.data)) {
    throw new Error("Format data katalog dari server tidak valid.");
  }

  return hasil.data;
}

// Token hanya disimpan selama aplikasi berjalan.
let accessToken = null;

export function simpanAccessToken(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("Token akses tidak valid.");
  }

  accessToken = token;
}

export function hapusAccessToken() {
  accessToken = null;
}

export function adaSesiLogin() {
  return Boolean(accessToken);
}

async function permintaanAuth(endpoint, data, token = null) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respons = await fetch(`/api/auth/${endpoint}`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });

  if (respons.status === 204) {
    return null;
  }

  const hasil = await respons.json().catch(() => ({}));

  if (!respons.ok || hasil.success !== true) {
    throw new Error(
      hasil.error?.message || "Permintaan autentikasi gagal.",
    );
  }

  return hasil.data;
}

export async function login(data) {
  const hasil = await permintaanAuth("login", data);

  simpanAccessToken(hasil.accessToken);

  return hasil.pengguna;
}

export async function registrasiPembeli(data) {
  return permintaanAuth("registrasi", data);
}

export async function registrasiPenyedia(data) {
  return permintaanAuth("registrasi-penyedia", data);
}

export async function ambilProfil() {
  if (!accessToken) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  const respons = await fetch("/api/auth/saya", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const hasil = await respons.json().catch(() => ({}));

  if (!respons.ok || hasil.success !== true) {
    if (respons.status === 401) {
      hapusAccessToken();
    }

    throw new Error(
      hasil.error?.message || "Gagal mengambil profil pengguna.",
    );
  }

  return hasil.data;
}

export async function logout() {
  if (!accessToken) return;

  try {
    await permintaanAuth("logout", {}, accessToken);
  } finally {
    hapusAccessToken();
  }
}


export async function ambilDaftarPenyediaAdmin(
  status = "menunggu",
  page = 1,
  limit = 10,
) {
  if (!accessToken) {
    throw new Error("Silakan login sebagai admin.");
  }

  const parameter = new URLSearchParams({
    status,
    page: String(page),
    limit: String(limit),
  });

  const respons = await fetch(
    `/api/admin/penyedia?${parameter.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  const hasil = await respons.json().catch(() => ({}));

  if (!respons.ok || hasil.success !== true) {
    throw new Error(
      hasil.error?.message || "Gagal mengambil daftar penyedia.",
    );
  }

  return hasil;
}

export async function verifikasiPenyediaAdmin(id) {
  if (!accessToken) {
    throw new Error("Silakan login sebagai admin.");
  }

  const respons = await fetch(
    `/api/admin/penyedia/${encodeURIComponent(id)}/verifikasi`,
    {
      method: "PATCH",
      headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${accessToken}`,
},
      body: "{}",
    },
  );

  const hasil = await respons.json().catch(() => ({}));

  if (!respons.ok || hasil.success !== true) {
    throw new Error(
      hasil.error?.message || "Gagal menyetujui penyedia.",
    );
  }

  return hasil.data;
}

export async function tolakPenyediaAdmin(id, alasan) {
  if (!accessToken) {
    throw new Error("Silakan login sebagai admin.");
  }

  const respons = await fetch(
    `/api/admin/penyedia/${encodeURIComponent(id)}/tolak`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ alasan }),
    },
  );

  const hasil = await respons.json().catch(() => ({}));

  if (!respons.ok || hasil.success !== true) {
    throw new Error(
      hasil.error?.message || "Gagal menolak penyedia.",
    );
  }

  return hasil.data;
}
