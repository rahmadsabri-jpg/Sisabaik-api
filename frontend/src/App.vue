
<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";

import FilterPenawaran from "./components/FilterPenawaran.vue";
import KartuPenawaran from "./components/KartuPenawaran.vue";
import FormPenawaran from "./components/FormPenawaran.vue";
import FormAuth from "./components/FormAuth.vue";
import Ikon from "./components/Ikon.vue";
import DashboardAdmin from "./components/DashboardAdmin.vue";

import logo from "./assets/brand-mark.svg";
import makanan from "./assets/food-bowl.svg";
import roti from "./assets/food-bread.svg";

import {
  buatDataLatihan,
  penyediaLatihan,
} from "./data/penawaran-latihan.js";

import { formatRupiah, tersedia } from "./lib/tampilan.js";

import {
  ambilPenawaran,
  adaSesiLogin,
  ambilProfil,
  logout,
} from "./lib/api.js";

// ========================================
// STATE APLIKASI
// ========================================

const penawaran = ref([]);
const penawaranLatihan = ref(buatDataLatihan());

const sedangMemuat = ref(false);
const errorKatalog = ref("");

const modeTampilan = ref("pembeli");
const pencarian = ref("");
const kategori = ref("");
const pesan = ref("");

const pilihanId = ref(null);
const waktuSekarang = ref(Date.now());

const konten = ref(null);
const ringkasanPilihan = ref(null);

// Autentikasi
const pengguna = ref(null);
const authTerbuka = ref(false);
const sedangKeluar = ref(false);

let timer;
let idBerikutnya = 7;

// ========================================
// KATALOG DARI API
// ========================================

async function muatPenawaran() {
  sedangMemuat.value = true;
  errorKatalog.value = "";

  try {
    penawaran.value = await ambilPenawaran();
  } catch (error) {
    errorKatalog.value =
      error.message || "Gagal memuat katalog.";
  } finally {
    sedangMemuat.value = false;
  }
}

const penawaranTersedia = computed(() =>
  penawaran.value.filter((item) =>
    tersedia(item, waktuSekarang.value),
  ),
);

// ID penawaran demonstrasi yang ditampilkan di katalog.
const idPenawaranDemo = ["1", "2", "3"];

const penawaranDemo = computed(() =>
  penawaranTersedia.value.filter((item) =>
    idPenawaranDemo.includes(String(item.id)),
  ),
);

const daftarKategori = computed(() =>
  [...new Set(
    penawaranDemo.value.map((item) => item.kategori),
  )].sort(),
);

const katalog = computed(() => {
  const kataKunci = pencarian.value.trim().toLowerCase();

  return penawaranDemo.value.filter((item) => {
    const sesuaiKategori =
      !kategori.value || item.kategori === kategori.value;

    const sesuaiPencarian =
      `${item.nama} ${item.penyedia}`
        .toLowerCase()
        .includes(kataKunci);

    return sesuaiKategori && sesuaiPencarian;
  });
});

// ========================================
// RINGKASAN KATALOG
// ========================================

const pilihan = computed(() =>
  penawaranDemo.value.find(
    (item) => String(item.id) === String(pilihanId.value),
  ) ?? null,
);

const jumlahUnit = computed(() =>
  penawaranDemo.value.reduce(
    (jumlah, item) => jumlah + item.stok,
    0,
  ),
);

const jumlahPenyedia = computed(() =>
  new Set(
    penawaranDemo.value.map((item) => item.penyediaId),
  ).size,
);

// ========================================
// AUTENTIKASI
// ========================================

async function pulihkanSesi() {
  if (!adaSesiLogin()) return;

  try {
    pengguna.value = await ambilProfil();
    modeTampilan.value =
      pengguna.value.peran === "admin" ? "admin" : "pembeli";
  } catch {
    pengguna.value = null;
  }
}

function setelahLogin(data) {
  pengguna.value = data;
  authTerbuka.value = false;
  modeTampilan.value =
    data.peran === "admin" ? "admin" : "pembeli";

  pesan.value =
    `Berhasil masuk sebagai ${data.namaLengkap}.`;
}

async function keluarAkun() {
  if (sedangKeluar.value) return;

  sedangKeluar.value = true;

  try {
    await logout();

    pesan.value = "Anda berhasil keluar dari akun.";
  } catch (error) {
    pesan.value =
      error.message || "Terjadi kesalahan saat keluar.";
  } finally {
    pengguna.value = null;
    authTerbuka.value = false;
    modeTampilan.value = "pembeli";
    sedangKeluar.value = false;
  }
}

// ========================================
// NAVIGASI DAN FILTER
// ========================================

function ubahMode(nilai) {
  modeTampilan.value = nilai;
  pesan.value = "";
}

function resetFilter() {
  pencarian.value = "";
  kategori.value = "";
}

function bukaAuth() {
  authTerbuka.value = !authTerbuka.value;
}

// ========================================
// PEMILIHAN PENAWARAN
// ========================================

async function pilihPenawaran(id) {
  const ditemukan = penawaranDemo.value.some(
    (item) => String(item.id) === String(id),
  );

  if (!ditemukan) return;

  pilihanId.value = String(id);
  pesan.value = "Pilihan Anda diperbarui.";

  await nextTick();
  ringkasanPilihan.value?.focus();
}

// ========================================
// MODE PENYEDIA DEMONSTRASI
// ========================================

const milikRina = computed(() =>
  penawaranLatihan.value.filter(
    (item) => item.penyediaId === penyediaLatihan.id,
  ),
);

const milikTersedia = computed(() =>
  milikRina.value.filter((item) =>
    tersedia(item, waktuSekarang.value),
  ),
);

const jumlahUnitMilik = computed(() =>
  milikTersedia.value.reduce(
    (jumlah, item) => jumlah + item.stok,
    0,
  ),
);

function tambahPenawaran(data) {
  penawaranLatihan.value.unshift({
    ...data,
    id: String(idBerikutnya++),
    penyediaId: penyediaLatihan.id,
    penyedia: penyediaLatihan.nama,
    dibuatPada: new Date().toISOString(),
  });

  pesan.value =
    "Penawaran ditambahkan ke daftar demonstrasi.";
}

// ========================================
// SIKLUS APLIKASI
// ========================================

onMounted(() => {
  void muatPenawaran();
  void pulihkanSesi();

  timer = setInterval(() => {
    waktuSekarang.value = Date.now();
  }, 1000);
});

onUnmounted(() => {
  clearInterval(timer);
});
</script>

<template>
  <a
    class="lewati"
    href="#konten"
    @click.prevent="konten?.focus()"
  >
    Lewati ke konten
  </a>

  <!-- HEADER -->
  <header class="site-header">
    <div class="container header-inner">
      <a
        class="brand"
        href="#konten"
        @click="ubahMode('pembeli')"
      >
        <img
          :src="logo"
          width="42"
          height="42"
          alt=""
        />

        <span>
          Sisa<span class="brand-accent">Baik</span>
          <small>kesempatan kedua, kebaikan baru</small>
        </span>
      </a>

      <div class="mode-control">
        <label for="mode">Tampilan</label>

        <select
          id="mode"
          v-model="modeTampilan"
          @change="pesan = ''"
        >
          <option value="pembeli">Pembeli</option>
          <option value="penyedia">
            Penyedia Rina (Demo)
          </option>
          <option v-if="pengguna?.peran === 'admin'" value="admin">
            Admin
          </option>
        </select>

        <button
          v-if="!pengguna"
          type="button"
          class="button-secondary"
          @click="bukaAuth"
        >
          {{ authTerbuka ? "Tutup" : "Masuk / Daftar" }}
        </button>

        <template v-else>
          <span>{{ pengguna.namaLengkap }}</span>

          <button
            type="button"
            class="button-secondary"
            :disabled="sedangKeluar"
            @click="keluarAkun"
          >
            {{ sedangKeluar ? "Memproses..." : "Keluar" }}
          </button>
        </template>
      </div>
    </div>
  </header>

  <!-- KONTEN UTAMA -->
  <main
    id="konten"
    ref="konten"
    tabindex="-1"
  >
    <!-- PESAN APLIKASI -->
    <p
      v-if="pesan"
      class="container session-message"
      role="status"
      aria-live="polite"
    >
      <Ikon nama="cek" />
      {{ pesan }}
    </p>

    <!-- FORM LOGIN DAN REGISTRASI -->
    <section
      v-if="authTerbuka && !pengguna"
      class="section container"
    >
      <div class="panel auth-panel">
        <h2>Akun SisaBaik</h2>
        <p class="muted">
          Masuk atau daftarkan akun untuk menggunakan layanan SisaBaik.
        </p>

        <FormAuth @berhasil="setelahLogin" />
      </div>
    </section>

    <!-- ================================= -->
    <!-- HALAMAN PEMBELI -->
    <!-- ================================= -->

        <DashboardAdmin
      v-if="modeTampilan === 'admin' && pengguna?.peran === 'admin'"
    />

    <template v-else-if="modeTampilan === 'pembeli'">
      <!-- HERO -->
      <section
        class="hero"
        aria-labelledby="judul-utama"
      >
        <div class="container hero-layout">
          <div class="hero-copy">
            <p class="eyebrow">
              <span class="eyebrow-dot"></span>
              Setiap porsi punya kesempatan kedua
            </p>

            <h1 id="judul-utama">
              TAK ADA YANG TERBUANG .<br />
              <span>SEMUANYA PUNYA NILAI.</span><br />
              SISABAIK.
            </h1>

            <p class="hero-lead">
              Temukan makanan berlebih yang masih layak konsumsi.
              Nikmati harga khusus atau penawaran gratis,
              sambil memberi nilai baru pada stok yang tersedia.
            </p>

            <div class="button-group">
              <a class="button" href="#katalog">
                Jelajahi makanan
                <Ikon nama="panah" />
              </a>

              <button
                type="button"
                class="button-secondary"
                @click="ubahMode('penyedia')"
              >
                Saya punya usaha
                <Ikon nama="toko" />
              </button>
            </div>

            <div class="hero-values">
              <span>
                <Ikon nama="daun" />
                Lebih sedikit terbuang
              </span>

              <span>
                <Ikon nama="tas" />
                Lebih banyak manfaat
              </span>
            </div>
          </div>

          <div class="hero-art">
            <div class="hero-orbit"></div>

            <img
              class="hero-food"
              :src="makanan"
              width="640"
              height="420"
              alt="Ilustrasi sepiring makanan dengan nasi dan sayuran"
              fetchpriority="high"
            />

            <div class="hero-art-note">
              <span class="icon-tile">
                <Ikon nama="daun" />
              </span>

              <div>
                <strong>Masih layak. Masih bernilai.</strong>
                <small>Kesempatan baik dimulai dari sini.</small>
              </div>
            </div>

            <img
              class="hero-bread"
              :src="roti"
              width="640"
              height="420"
              alt="Ilustrasi roti di atas papan kayu"
            />

            <span class="hero-art-label">
              Ilustrasi menu
            </span>
          </div>
        </div>
      </section>

      <!-- KATALOG -->
      <section
        id="katalog"
        class="section container"
        aria-labelledby="judul-katalog"
      >
        <div class="section-heading">
          <div>
            <p class="eyebrow">Kebaikan tersedia hari ini</p>
            <h2 id="judul-katalog">
              Temukan makanan pilihan Anda
            </h2>
            <p class="muted">
              Pilih sesuai kebutuhan. Ambil langsung di penyedia.
            </p>
          </div>

          <span class="outline-pill">
            <Ikon nama="toko" />
            {{ jumlahPenyedia }} penyedia
          </span>
        </div>

        <!-- STATISTIK -->
        <dl
          class="availability"
          aria-label="Ketersediaan katalog"
        >
          <div>
            <dt>Penawaran tersedia</dt>
            <dd>{{ penawaranDemo.length }}</dd>
          </div>

          <div>
            <dt>Unit tersedia</dt>
            <dd>{{ jumlahUnit }}</dd>
          </div>

          <div>
            <dt>Penyedia dengan stok tersedia</dt>
            <dd>{{ jumlahPenyedia }}</dd>
          </div>
        </dl>

        <!-- FILTER -->
        <FilterPenawaran
          :pencarian="pencarian"
          :kategori="kategori"
          :daftar-kategori="daftarKategori"
          @ubah-pencarian="pencarian = $event"
          @ubah-kategori="kategori = $event"
          @reset="resetFilter"
        />

        <p
          v-if="!sedangMemuat && !errorKatalog"
          class="catalog-hint"
          role="status"
          aria-live="polite"
        >
          <Ikon nama="tas" />
          {{ katalog.length }} penawaran cocok.
        </p>

        <!-- LOADING -->
        <p
          v-if="sedangMemuat"
          class="empty-state"
          role="status"
        >
          Sedang memuat katalog...
        </p>

        <!-- ERROR -->
        <div
          v-else-if="errorKatalog"
          class="empty-state"
          role="alert"
        >
          <h3>Katalog belum dapat dimuat</h3>
          <p>{{ errorKatalog }}</p>

          <button
            type="button"
            class="button-secondary"
            @click="muatPenawaran"
          >
            Coba lagi
          </button>
        </div>

        <!-- KATALOG KOSONG -->
        <div
          v-else-if="katalog.length === 0"
          class="empty-state"
        >
          <span class="icon-tile">
            <Ikon nama="cari" />
          </span>

          <h3>Belum ada makanan yang cocok</h3>

          <p class="muted">
            Coba kata lain atau tampilkan semua kategori.
          </p>

          <button
            type="button"
            class="button-secondary"
            @click="resetFilter"
          >
            Tampilkan semua
          </button>
        </div>

        <!-- DAFTAR PENAWARAN -->
        <div
          v-else
          class="daftar catalog-grid"
        >
          <KartuPenawaran
            v-for="item in katalog"
            :key="item.id"
            :penawaran="item"
            :waktu-sekarang="waktuSekarang"
            :boleh-pilih="true"
            @pilih="pilihPenawaran"
          />
        </div>

        <!-- RINGKASAN PILIHAN -->
        <section
          v-if="pilihan"
          ref="ringkasanPilihan"
          tabindex="-1"
          class="checkout-panel"
          aria-labelledby="judul-pilihan"
        >
          <div>
            <p class="eyebrow">Pilihan Anda</p>
            <h3 id="judul-pilihan">{{ pilihan.nama }}</h3>
            <p class="muted">{{ pilihan.penyedia }}</p>
          </div>

          <p class="harga">
            {{ formatRupiah(pilihan.hargaPenawaran) }}
            <span>/ {{ pilihan.satuan }}</span>
          </p>

          <p class="muted">
            Pilihan ini belum menjadi pesanan.
          </p>

          <button
            class="button-secondary"
            type="button"
            @click="pilihanId = null"
          >
            Hapus pilihan
          </button>
        </section>
      </section>
    </template>

    <!-- ================================= -->
    <!-- MODE PENYEDIA DEMONSTRASI -->
    <!-- ================================= -->

    <section
      v-else
      class="section container workspace"
      aria-labelledby="judul-penyedia"
    >
      <div class="section-heading">
        <div>
          <p class="eyebrow">Ruang usaha demonstrasi</p>
          <h1 id="judul-penyedia">Kelola penawaran</h1>
          <p class="muted">
            {{ penyediaLatihan.nama }} (Demo)
          </p>
        </div>

        <span class="outline-pill">
          <Ikon nama="toko" />
          Penyedia Demo
        </span>
      </div>

      <!-- STATISTIK PENYEDIA DEMO -->
      <dl
        class="availability"
        aria-label="Ketersediaan demonstrasi"
      >
        <div>
          <dt>Penawaran saya</dt>
          <dd>{{ milikRina.length }}</dd>
        </div>

        <div>
          <dt>Penawaran tersedia</dt>
          <dd>{{ milikTersedia.length }}</dd>
        </div>

        <div>
          <dt>Unit tersedia</dt>
          <dd>{{ jumlahUnitMilik }}</dd>
        </div>
      </dl>

      <div class="provider-layout">
        <section
          class="panel"
          aria-labelledby="judul-form"
        >
          <p class="eyebrow">
            <Ikon nama="plus" />
            Tambahkan kesempatan
          </p>

          <h2 id="judul-form">Penawaran baru</h2>

          <p class="muted panel-intro">
            Tuliskan makanan, harga, dan batas waktu pengambilannya.
          </p>

          <FormPenawaran @simpan="tambahPenawaran" />
        </section>

        <aside class="provider-guide">
          <span class="icon-tile">
            <Ikon nama="daun" />
          </span>

          <h2>Masih bernilai untuk orang lain.</h2>

          <p>
            Utamakan makanan yang masih layak konsumsi.
            Jelaskan jumlah, satuan, dan harga dengan jujur.
          </p>

          <div class="guide-step">
            <span>1</span>
            <p>
              Siapkan makanan dan tetapkan batas pengambilan.
            </p>
          </div>

          <div class="guide-step">
            <span>2</span>
            <p>
              Simpan sebagai draft atau tampilkan sebagai penawaran aktif.
            </p>
          </div>

          <div class="guide-step">
            <span>3</span>
            <p>
              Periksa kembali daftar penawaran Anda.
            </p>
          </div>

          <img
            :src="makanan"
            width="640"
            height="420"
            alt=""
            loading="lazy"
          />
        </aside>
      </div>

      <!-- DAFTAR PENAWARAN DEMO -->
      <div class="section-heading offer-list-heading">
        <div>
          <p class="eyebrow">Daftar demonstrasi</p>
          <h2>Penawaran {{ penyediaLatihan.nama }}</h2>
        </div>

        <span class="outline-pill">
          {{ milikRina.length }} penawaran
        </span>
      </div>

      <p
        v-if="milikRina.length === 0"
        class="empty-state"
      >
        Belum ada penawaran. Mulai dengan formulir di atas.
      </p>

      <div
        v-else
        class="daftar catalog-grid"
      >
        <KartuPenawaran
          v-for="item in milikRina"
          :key="item.id"
          :penawaran="item"
          :waktu-sekarang="waktuSekarang"
        />
      </div>
    </section>
  </main>

  <!-- FOOTER -->
  <footer class="site-footer">
    <div class="container footer-top">
      <div class="footer-brand">
        <a
          class="brand"
          href="#konten"
          @click="ubahMode('pembeli')"
        >
          <img
            :src="logo"
            width="42"
            height="42"
            alt=""
          />
          <span>SisaBaik</span>
        </a>

        <p>
          Makanan punya nilai.<br />
          Kebaikan punya kesempatan.
        </p>
      </div>

      <div class="footer-note">
        <h2>Tujuan yang baik, informasi yang jelas</h2>

        <p>
          Menghubungkan makanan berlebih yang masih layak konsumsi
          dengan orang yang membutuhkan, sekaligus memulihkan nilai
          stok usaha.
        </p>
      </div>
    </div>

    <div class="container footer-bottom">
      <p>
        Kesempatan kedua untuk makanan yang masih bernilai.
      </p>
      <p>SisaBaik</p>
    </div>
  </footer>
</template>
