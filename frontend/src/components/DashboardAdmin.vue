<script setup>
import { computed, onMounted, ref } from "vue";
import {
  ambilDaftarPenyediaAdmin,
  verifikasiPenyediaAdmin,
  tolakPenyediaAdmin,
} from "../lib/api.js";

const statusAktif = ref("menunggu");
const halamanAktif = ref(1);
const daftar = ref([]);
const meta = ref(null);
const penyediaDipilih = ref(null);
const alasan = ref("");
const formPenolakanTerbuka = ref(false);

const memuat = ref(false);
const memproses = ref(false);
const error = ref("");
const pesan = ref("");

const pilihanStatus = [
  { nilai: "menunggu", label: "Menunggu" },
  { nilai: "terverifikasi", label: "Terverifikasi" },
  { nilai: "ditolak", label: "Ditolak" },
];

const jumlahPenyedia = computed(() => daftar.value.length);

async function muatDaftar() {
  memuat.value = true;
  error.value = "";
  pesan.value = "";

  try {
    const hasil = await ambilDaftarPenyediaAdmin(statusAktif.value, halamanAktif.value);
    daftar.value = hasil.data;
    meta.value = hasil.meta;

    if (penyediaDipilih.value) {
      penyediaDipilih.value =
        daftar.value.find(
          (item) => item.id === penyediaDipilih.value.id,
        ) ?? null;
    }
  } catch (err) {
    error.value = err.message || "Gagal memuat data penyedia.";
    daftar.value = [];
    meta.value = null;
    penyediaDipilih.value = null;
  } finally {
    memuat.value = false;
  }
}

function pilihStatus(status) {
  statusAktif.value = status;
  halamanAktif.value = 1;
  penyediaDipilih.value = null;
  formPenolakanTerbuka.value = false;
  alasan.value = "";
  muatDaftar();
}

function ubahHalaman(halaman) {
  if (!meta.value || halaman < 1 || halaman > meta.value.totalPages) {
    return;
  }

  halamanAktif.value = halaman;
  penyediaDipilih.value = null;
  formPenolakanTerbuka.value = false;
  alasan.value = "";
  muatDaftar();
}

function pilihPenyedia(item) {
  penyediaDipilih.value = item;
  formPenolakanTerbuka.value = false;
  alasan.value = "";
  pesan.value = "";
  error.value = "";
}

async function setujuiPenyedia() {
  if (!penyediaDipilih.value || memproses.value) return;

  const id = penyediaDipilih.value.id;
  memproses.value = true;
  error.value = "";
  pesan.value = "";

  try {
    await verifikasiPenyediaAdmin(id);
    penyediaDipilih.value = null;
    pesan.value = "Penyedia berhasil disetujui.";
    await muatDaftar();
  } catch (err) {
    error.value = err.message || "Gagal menyetujui penyedia.";
  } finally {
    memproses.value = false;
  }
}

async function kirimPenolakan() {
  if (!penyediaDipilih.value || memproses.value) return;

  const alasanBersih = alasan.value.trim();

  if (alasanBersih.length < 3 || alasanBersih.length > 500) {
    error.value = "Alasan penolakan harus 3 sampai 500 karakter.";
    return;
  }

  const id = penyediaDipilih.value.id;
  memproses.value = true;
  error.value = "";
  pesan.value = "";

  try {
    await tolakPenyediaAdmin(id, alasanBersih);
    penyediaDipilih.value = null;
    formPenolakanTerbuka.value = false;
    alasan.value = "";
    pesan.value = "Penyedia berhasil ditolak.";
    await muatDaftar();
  } catch (err) {
    error.value = err.message || "Gagal menolak penyedia.";
  } finally {
    memproses.value = false;
  }
}

function formatTanggal(nilai) {
  if (!nilai) return "-";

  const tanggal = new Date(nilai);

  if (Number.isNaN(tanggal.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(tanggal);
}

onMounted(muatDaftar);
</script>

<template>
  <section class="section admin-section">
    <div class="section-heading admin-heading">
      <div>
        <p class="admin-eyebrow">PANEL ADMINISTRATOR</p>
        <h1>Verifikasi Penyedia</h1>
        <p class="muted">
          Kelola pendaftaran penyedia dan periksa informasi usahanya.
        </p>
      </div>

      <button
        class="button-secondary"
        type="button"
        :disabled="memuat"
        @click="muatDaftar"
      >
        {{ memuat ? "Memuat..." : "Muat ulang" }}
      </button>
    </div>

    <div class="admin-tabs" aria-label="Filter status penyedia">
      <button
        v-for="pilihan in pilihanStatus"
        :key="pilihan.nilai"
        type="button"
        :class="{ 'admin-tab-active': statusAktif === pilihan.nilai }"
        :aria-pressed="statusAktif === pilihan.nilai"
        @click="pilihStatus(pilihan.nilai)"
      >
        {{ pilihan.label }}
      </button>
    </div>

    <p v-if="pesan" class="admin-success" role="status">
      {{ pesan }}
    </p>

    <p v-if="error" class="notice" role="alert">
      {{ error }}
    </p>

    <div class="admin-layout">
      <div class="panel admin-list-panel">
        <div class="admin-list-heading">
          <div>
            <h2>Daftar Penyedia</h2>
            <p class="muted">
              {{ jumlahPenyedia }} data pada halaman ini
            </p>
          </div>
        </div>

        <div v-if="memuat" class="admin-empty">
          Memuat data penyedia...
        </div>

        <div v-else-if="daftar.length === 0" class="admin-empty">
          Tidak ada penyedia dengan status ini.
        </div>

        <button
          v-for="item in daftar"
          :key="item.id"
          type="button"
          class="admin-provider-item"
          :class="{
            'admin-provider-selected':
              penyediaDipilih?.id === item.id,
          }"
          @click="pilihPenyedia(item)"
        >
          <span class="admin-provider-name">
            {{ item.namaUsaha }}
          </span>
          <span class="admin-provider-owner">
            {{ item.namaLengkap }}
          </span>
          <span class="admin-provider-email">
            {{ item.email }}
          </span>
          <span class="admin-provider-date">
            Terdaftar: {{ formatTanggal(item.dibuatPada) }}
          </span>
        </button>

        <div v-if="meta" class="admin-pagination muted">
          <span v-if="meta.jumlah > 0">
            Halaman {{ meta.page }} dari {{ meta.totalPages }}
            · Total {{ meta.jumlah }} penyedia
          </span>
          <span v-else>Tidak ada data penyedia</span>

          <div class="admin-pagination-actions">
            <button
              type="button"
              class="button-secondary"
              :disabled="memuat || meta.page <= 1"
              @click="ubahHalaman(meta.page - 1)"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              class="button-secondary"
              :disabled="memuat || meta.page >= meta.totalPages"
              @click="ubahHalaman(meta.page + 1)"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      <div class="panel admin-detail-panel">
        <template v-if="penyediaDipilih">
          <p class="admin-eyebrow">INFORMASI PENYEDIA</p>
          <h2>{{ penyediaDipilih.namaUsaha }}</h2>

          <dl class="admin-detail-list">
            <div>
              <dt>Nama pemilik</dt>
              <dd>{{ penyediaDipilih.namaLengkap }}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{{ penyediaDipilih.email }}</dd>
            </div>
            <div>
              <dt>Nomor telepon</dt>
              <dd>{{ penyediaDipilih.nomorTelepon || "-" }}</dd>
            </div>
            <div>
              <dt>Alamat usaha</dt>
              <dd>{{ penyediaDipilih.alamat || "-" }}</dd>
            </div>
            <div>
              <dt>Status akun</dt>
              <dd>
                {{ penyediaDipilih.akunAktif ? "Aktif" : "Tidak aktif" }}
              </dd>
            </div>
            <div>
              <dt>Status verifikasi</dt>
              <dd>{{ penyediaDipilih.statusVerifikasi }}</dd>
            </div>
            <div>
              <dt>Tanggal pendaftaran</dt>
              <dd>{{ formatTanggal(penyediaDipilih.dibuatPada) }}</dd>
            </div>
            <div v-if="penyediaDipilih.catatanVerifikasi">
              <dt>Catatan verifikasi</dt>
              <dd>{{ penyediaDipilih.catatanVerifikasi }}</dd>
            </div>
          </dl>

          <template v-if="penyediaDipilih.statusVerifikasi === 'menunggu'">
            <div class="admin-actions">
              <button
                class="button"
                type="button"
                :disabled="memproses"
                @click="setujuiPenyedia"
              >
                {{ memproses ? "Memproses..." : "Setujui penyedia" }}
              </button>

              <button
                class="button-secondary"
                type="button"
                :disabled="memproses"
                @click="formPenolakanTerbuka = !formPenolakanTerbuka"
              >
                Tolak penyedia
              </button>
            </div>

            <form
              v-if="formPenolakanTerbuka"
              class="admin-rejection-form"
              @submit.prevent="kirimPenolakan"
            >
              <label for="alasan-penolakan">
                Alasan penolakan
              </label>
              <textarea
                id="alasan-penolakan"
                v-model="alasan"
                rows="4"
                minlength="3"
                maxlength="500"
                required
                placeholder="Tuliskan alasan penolakan..."
              ></textarea>
              <p class="muted">{{ alasan.trim().length }}/500 karakter</p>

              <button
                class="button"
                type="submit"
                :disabled="memproses || alasan.trim().length < 3"
              >
                {{ memproses ? "Memproses..." : "Konfirmasi penolakan" }}
              </button>
            </form>
          </template>
        </template>

        <div v-else class="admin-empty admin-detail-empty">
          <h2>Detail Penyedia</h2>
          <p class="muted">
            Pilih salah satu penyedia dari daftar untuk melihat informasinya.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.admin-section {
  padding-top: 38px;
}

.admin-heading {
  align-items: center;
}

.admin-eyebrow {
  color: var(--primary-dark);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.3px;
  margin-bottom: 8px;
}

.admin-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 24px 0;
}

.admin-tabs button {
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 10px 17px;
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
}

.admin-tabs button.admin-tab-active {
  background: var(--primary-dark);
  color: white;
  border-color: var(--primary-dark);
}

.admin-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 22px;
  align-items: start;
}

.admin-list-heading {
  margin-bottom: 18px;
}

.admin-list-heading h2,
.admin-detail-panel h2 {
  margin-bottom: 7px;
}

.admin-list-heading p {
  font-size: 13px;
}

.admin-provider-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  padding: 15px;
  margin-top: 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface);
  text-align: left;
  cursor: pointer;
}

.admin-provider-item:hover,
.admin-provider-selected {
  border-color: var(--primary-dark);
  background: var(--primary-soft);
}

.admin-provider-name {
  font-weight: 700;
}

.admin-provider-owner,
.admin-provider-email,
.admin-provider-date {
  margin-top: 5px;
  font-size: 12px;
  color: var(--muted);
}

.admin-empty {
  padding: 24px 10px;
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}

.admin-detail-empty {
  padding-block: 55px;
}

.admin-detail-list {
  margin-top: 22px;
}

.admin-detail-list > div {
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}

.admin-detail-list dt {
  color: var(--muted);
  font-size: 12px;
}

.admin-detail-list dd {
  margin-top: 5px;
  overflow-wrap: anywhere;
  font-size: 14px;
}

.admin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.admin-rejection-form {
  display: grid;
  gap: 10px;
  margin-top: 20px;
}

.admin-rejection-form label {
  font-size: 13px;
  font-weight: 600;
}

.admin-rejection-form textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  font: inherit;
  resize: vertical;
}

.admin-rejection-form p {
  font-size: 12px;
}

.admin-success {
  padding: 13px;
  margin-bottom: 16px;
  border: 1px solid #a4b9a8;
  border-radius: var(--radius-sm);
  background: var(--primary-soft);
  color: var(--primary-dark);
}

.admin-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
  font-size: 12px;
}

.admin-pagination-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 760px) {
  .admin-layout {
    grid-template-columns: 1fr;
  }

  .admin-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
