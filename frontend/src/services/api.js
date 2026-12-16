const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const KODE_KE_TIM = {
  A: "Komering",
  B: "Ogan",
  C: "Lematang",
  D: "Musi",
};

const TIM_KE_KODE = {
  Komering: "A",
  Ogan: "B",
  Lematang: "C",
  Musi: "D",
  A: "A",
  B: "B",
  C: "C",
  D: "D",
};

export function mapKodeKeTim(kode) {
  return KODE_KE_TIM[kode] || "Komering";
}

export function mapTimKeKode(tim) {
  return TIM_KE_KODE[tim] || "A";
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("dolan_token");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}/api${endpoint}`, {
    ...options,
    headers,
  });

  const json = await response.json();

  if (!response.ok) {
    throw new Error(json.pesan || "Permintaan ke server gagal");
  }

  return json.data;
}

// ==================== AUTH & SMARTBOARD ====================
export async function loginGuru(email, password) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem("dolan_token", data.token);
  localStorage.setItem("dolan_guru", JSON.stringify(data.guru));
  return data;
}

export function logoutGuru() {
  localStorage.removeItem("dolan_token");
  localStorage.removeItem("dolan_guru");
}

export function pairingSmartboard(kodePairing, nama) {
  return request("/auth/pairing", {
    method: "POST",
    body: JSON.stringify({ kodePairing, nama }),
  });
}

// ==================== KUIS & SOAL ====================
export function ambilDaftarKuis() {
  return request("/kuis");
}

export function ambilDetailKuis(id) {
  return request(`/kuis/${id}`);
}

export function buatKuis(payload) {
  return request("/kuis", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function ubahKuis(id, payload) {
  return request(`/kuis/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function hapusKuis(id) {
  return request(`/kuis/${id}`, { method: "DELETE" });
}

export function simpanSoal(payload) {
  return request("/soal", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function ubahSoal(id, payload) {
  return request(`/soal/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function hapusSoal(id) {
  return request(`/soal/${id}`, { method: "DELETE" });
}

// ==================== KELAS & SISWA ====================
export function ambilDaftarKelas() {
  return request("/kelas");
}

export function buatKelas(payload) {
  return request("/kelas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function ubahKelas(id, payload) {
  return request(`/kelas/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function hapusKelas(id) {
  return request(`/kelas/${id}`, { method: "DELETE" });
}

export function ambilSiswaKelas(kelasId) {
  return request(`/kelas/${kelasId}/siswa`);
}

export function tambahSiswa(kelasId, payload) {
  return request(`/kelas/${kelasId}/siswa`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function ubahSiswa(id, payload) {
  return request(`/siswa/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function hapusSiswa(id) {
  return request(`/siswa/${id}`, { method: "DELETE" });
}

// ==================== SESI & LAPORAN ====================
export function ambilDaftarSesi(status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/sesi${query}`);
}

export function buatSesi(payload) {
  return request("/sesi", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function ubahSesi(id, payload) {
  return request(`/sesi/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function hapusSesi(id) {
  return request(`/sesi/${id}`, { method: "DELETE" });
}

export function ambilLaporanKelas(kelasId) {
  return request(`/laporan/kelas/${kelasId}`);
}
