
<script setup>
import { computed, ref } from "vue";
import {
  login,
  registrasiPembeli,
  registrasiPenyedia,
} from "../lib/api.js";

const emit = defineEmits(["berhasil"]);

const mode = ref("login");
const jenisAkun = ref("pembeli");
const sedangDiproses = ref(false);
const pesanError = ref("");
const pesanSukses = ref("");

const form = ref({
  namaLengkap: "",
  email: "",
  kataSandi: "",
  namaUsaha: "",
  alamat: "",
  nomorTelepon: "",
});

const judul = computed(() => {
  if (mode.value === "login") return "Selamat datang kembali";
  return jenisAkun.value === "pembeli"
    ? "Daftar sebagai pembeli"
    : "Daftar sebagai penyedia";
});

function ubahMode(nilai) {
  mode.value = nilai;
  pesanError.value = "";
  pesanSukses.value = "";
}

function validasi() {
  if (mode.value === "login") {
    if (!form.value.email.trim() || !form.value.kataSandi) {
      return "Email dan kata sandi wajib diisi.";
    }
    return "";
  }

  if (form.value.namaLengkap.trim().length < 2) {
    return "Nama lengkap minimal 2 karakter.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email.trim())) {
    return "Format email tidak valid.";
  }

  if ([...form.value.kataSandi].length < 15) {
    return "Kata sandi minimal 15 karakter.";
  }

  if (new TextEncoder().encode(form.value.kataSandi).length > 72) {
    return "Kata sandi maksimal 72 byte.";
  }

  if (jenisAkun.value === "penyedia") {
    if (form.value.namaUsaha.trim().length < 2) {
      return "Nama usaha minimal 2 karakter.";
    }

    if (form.value.alamat.trim().length < 5) {
      return "Alamat minimal 5 karakter.";
    }

    const nomor = form.value.nomorTelepon.replace(/[\s()-]/g, "");
    if (!/^\+?[0-9]{8,15}$/.test(nomor)) {
      return "Nomor telepon harus berisi 8–15 digit.";
    }
  }

  return "";
}

async function kirimForm() {
  pesanError.value = "";
  pesanSukses.value = "";

  const kesalahan = validasi();

  if (kesalahan) {
    pesanError.value = kesalahan;
    return;
  }

  sedangDiproses.value = true;

  try {
    if (mode.value === "login") {
      const pengguna = await login({
        email: form.value.email.trim(),
        kataSandi: form.value.kataSandi,
      });

      emit("berhasil", pengguna);
      return;
    }

    const data = {
      namaLengkap: form.value.namaLengkap.trim(),
      email: form.value.email.trim(),
      kataSandi: form.value.kataSandi,
    };

    if (jenisAkun.value === "pembeli") {
      await registrasiPembeli(data);
    } else {
      await registrasiPenyedia({
        ...data,
        namaUsaha: form.value.namaUsaha.trim(),
        alamat: form.value.alamat.trim(),
        nomorTelepon: form.value.nomorTelepon.replace(/[\s()-]/g, ""),
      });
    }

    pesanSukses.value =
      "Pendaftaran berhasil. Silakan login menggunakan akun Anda.";

    form.value.kataSandi = "";
    mode.value = "login";
  } catch (error) {
    pesanError.value = error.message || "Permintaan tidak berhasil.";
  } finally {
    sedangDiproses.value = false;
  }
}
</script>

<template>
  <section class="panel auth-panel" aria-labelledby="judul-auth">
    <p class="eyebrow">Akun SisaBaik</p>
    <h2 id="judul-auth">{{ judul }}</h2>

    <p class="muted">
      Masuk atau buat akun untuk menggunakan layanan SisaBaik.
    </p>

    <div class="auth-tabs" aria-label="Jenis akun">
      <button
        type="button"
        :class="{ aktif: jenisAkun === 'pembeli' }"
        @click="jenisAkun = 'pembeli'"
      >
        Pembeli
      </button>
      <button
        type="button"
        :class="{ aktif: jenisAkun === 'penyedia' }"
        @click="jenisAkun = 'penyedia'"
      >
        Penyedia
      </button>
    </div>

    <form class="form-penawaran" novalidate @submit.prevent="kirimForm">
      <div v-if="mode !== 'login'">
        <label for="auth-nama">Nama lengkap</label>
        <input
          id="auth-nama"
          v-model.trim="form.namaLengkap"
          required
          minlength="2"
          maxlength="100"
          autocomplete="name"
        />
      </div>

      <div>
        <label for="auth-email">Email</label>
        <input
          id="auth-email"
          v-model.trim="form.email"
          type="email"
          required
          maxlength="254"
          autocomplete="email"
        />
      </div>

      <div>
        <label for="auth-password">Kata sandi</label>
        <input
          id="auth-password"
          v-model="form.kataSandi"
          type="password"
          required
          :minlength="mode === 'login' ? 1 : 15"
          maxlength="72"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
        />
        <p v-if="mode !== 'login'" class="muted">
          Minimal 15 karakter.
        </p>
      </div>

      <template v-if="mode !== 'login' && jenisAkun === 'penyedia'">
        <div>
          <label for="auth-usaha">Nama usaha</label>
          <input
            id="auth-usaha"
            v-model.trim="form.namaUsaha"
            required
            minlength="2"
            maxlength="120"
          />
        </div>

        <div>
          <label for="auth-alamat">Alamat usaha</label>
          <input
            id="auth-alamat"
            v-model.trim="form.alamat"
            required
            minlength="5"
            maxlength="1000"
            autocomplete="street-address"
          />
        </div>

        <div>
          <label for="auth-telepon">Nomor telepon</label>
          <input
            id="auth-telepon"
            v-model.trim="form.nomorTelepon"
            type="tel"
            required
            autocomplete="tel"
          />
        </div>
      </template>

      <p v-if="pesanError" class="error" role="alert">
        {{ pesanError }}
      </p>

      <p v-if="pesanSukses" class="notice" role="status">
        {{ pesanSukses }}
      </p>

      <button class="button-wide" type="submit" :disabled="sedangDiproses">
        {{
          sedangDiproses
            ? "Memproses..."
            : mode === "login"
              ? "Masuk"
              : "Daftar"
        }}
      </button>
    </form>

    <p v-if="mode === 'login'" class="auth-switch">
      Belum punya akun?
      <button type="button" @click="ubahMode('daftar')">
        Daftar sekarang
      </button>
    </p>

    <p v-else class="auth-switch">
      Sudah punya akun?
      <button type="button" @click="ubahMode('login')">
        Login di sini
      </button>
    </p>
  </section>
</template>
