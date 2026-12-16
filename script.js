import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, where, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA6B5MysWIMi4weR3Wgo3HuaIl-aaZpChw",
  authDomain: "digital-books-d22c9.firebaseapp.com",
  projectId: "digital-books-d22c9",
  storageBucket: "digital-books-d22c9.firebasestorage.app",
  messagingSenderId: "905407530155",
  appId: "1:905407530155:web:dd90e18d4158ce42fae3ee",
  measurementId: "G-LL7GF2RMF8"
};
const db = getFirestore(initializeApp(firebaseConfig));

const OFFICE_LAT = -6.3275045;
const OFFICE_LNG = 106.6826802;
const MAX_RADIUS = 100;
const WA_ADMIN_KONSULTASI = "6282114172761";

const PIC_WA_MAPPING = {
  "1. Obat PKD": "6281214090200",
  "2. VAKSIN": "628126449487",
  "3. REAGEN": "6285695057208",
  "4. TB DAN KUSTA": "6285311642234",
  "5. HIV DAN PKG": "628989979798",
  "6. DBD DAN MALARIA": "628568838556",
  "7. HEPATITIS - VAKSIN PROGRAM": "6287829700205",
  "8. LAIN LAIN": "6285716842806"
};

let userLat = null;
let userLng = null;
let userDistance = null;
let isWithinRadius = false;
let dataKonsultasiTerakhir = { nama: '', instansi: '', kontak: '', kategori: '', isi: '' };

/* =========================================================
   MINI KALENDER INTERAKTIF DI SIDEBAR (PERSIS FOTO 2)
   ========================================================= */
let calDate = new Date();
let selectedDay = calDate.getDate();

function renderMiniCalendar() {
  const grid = document.getElementById('miniCalGrid');
  const monthLabel = document.getElementById('calMonthYear');
  const headerDay = document.getElementById('calHeaderDay');
  if (!grid || !monthLabel) return;

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const bulanSingkat = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hariSingkat = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  monthLabel.innerText = `${bulanNama[month]} ${year}`;
  const previewDate = new Date(year, month, selectedDay);
  if (headerDay) {
    headerDay.innerText = `${hariSingkat[previewDate.getDay()]}, ${selectedDay} ${bulanSingkat[month]}`;
  }

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  grid.innerHTML = '';
  for (let i = 0; i < firstDay; i++) {
    grid.innerHTML += `<span></span>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const isSel = d === selectedDay;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerText = d;
    btn.className = isSel
      ? 'w-5 h-5 mx-auto rounded-full bg-[#18233a] text-white font-black flex items-center justify-center shadow-sm'
      : 'w-5 h-5 mx-auto rounded-full hover:bg-slate-200 flex items-center justify-center transition';
    btn.onclick = () => {
      selectedDay = d;
      renderMiniCalendar();
    };
    grid.appendChild(btn);
  }
}

window.changeCalMonth = function(delta) {
  calDate.setMonth(calDate.getMonth() + delta);
  const maxDays = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 0).getDate();
  if (selectedDay > maxDays) selectedDay = maxDays;
  renderMiniCalendar();
};

renderMiniCalendar();

/* =========================================================
   INTERACTIVE SIDEBAR NAVIGATION & PAGE TRANSITIONS
   ========================================================= */
const TAB_ORDER = ['index', 'registrasi', 'tamu', 'konsultasi', 'panduan'];
let currentTabIdx = 0;

window.switchTab = function(tabName, event) {
  if (event) event.preventDefault();
  const nextIdx = TAB_ORDER.indexOf(tabName);
  const directionClass = nextIdx >= currentTabIdx ? 'slide-forward' : 'slide-backward';
  currentTabIdx = nextIdx !== -1 ? nextIdx : 0;

  document.querySelectorAll('.page-slide').forEach(el => {
    el.classList.add('hidden-custom');
    el.classList.remove('slide-forward', 'slide-backward');
  });

  const targetPage = document.getElementById(`page-${tabName}`);
  if (targetPage) {
    targetPage.classList.remove('hidden-custom');
    void targetPage.offsetWidth;
    targetPage.classList.add(directionClass);
  }

  document.querySelectorAll('.photo2-nav-item').forEach(btn => btn.classList.remove('active'));
  const activeNav = document.getElementById(`nav-${tabName}`);
  if (activeNav) activeNav.classList.add('active');

  document.querySelectorAll('.mob-dock-item').forEach(btn => btn.classList.remove('active'));
  const activeDock = document.getElementById(`mob-nav-${tabName}`);
  if (activeDock) activeDock.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

/* =========================================================
   CUSTOM ALERT PROFESIONAL (PENGGANTI alert() BROWSER)
   ========================================================= */
window.tampilkanAlertCustom = function(judul, pesan, tipe = 'error') {
  const modal = document.getElementById('modalAlertCustom');
  const header = document.getElementById('alertHeaderBox');
  const icon = document.getElementById('alertIcon');
  const titleEl = document.getElementById('alertTitle');
  const msgEl = document.getElementById('alertMessage');

  if (!modal) {
    alert(pesan);
    return;
  }

  titleEl.innerText = judul;
  msgEl.innerText = pesan;

  if (tipe === 'warning') {
    header.className = "bg-gradient-to-br from-[#d97706] via-[#b45309] to-[#18233a] px-6 py-5 text-center text-white";
    icon.className = "fas fa-triangle-exclamation text-amber-200 text-2xl";
  } else if (tipe === 'info') {
    header.className = "bg-gradient-to-br from-[#115e6d] via-[#154257] to-[#18233a] px-6 py-5 text-center text-white";
    icon.className = "fas fa-circle-info text-cyan-200 text-2xl";
  } else {
    header.className = "bg-gradient-to-br from-[#be123c] via-[#881337] to-[#18233a] px-6 py-5 text-center text-white";
    icon.className = "fas fa-location-crosshairs text-rose-200 text-2xl";
  }

  modal.classList.remove('hidden-custom');
  modal.classList.add('visible-custom');
};

window.tutupAlertCustom = function() {
  const modal = document.getElementById('modalAlertCustom');
  if (modal) {
    modal.classList.remove('visible-custom');
    modal.classList.add('hidden-custom');
  }
};

/* =========================================================
   SURVEY GATE & MODALS (FUNGSI TETAP SAMA)
   ========================================================= */
window.mulaiIsiSurvey = function(event) {
  event.preventDefault();
  sessionStorage.setItem('sedang_isi_survei', 'true');
  const btnManual = document.getElementById('btnManual');
  if (btnManual) {
    btnManual.disabled = false;
    btnManual.classList.remove('bg-slate-100', 'text-slate-400', 'border-slate-200', 'cursor-not-allowed');
    btnManual.classList.add('bg-cyan-50', 'hover:bg-cyan-100', 'text-[#115e6d]', 'border-cyan-200', 'cursor-pointer', 'shadow-sm');
  }
  window.location.href = "https://docs.google.com/forms/d/e/1FAIpQLSexxMw_FdW-XT6yTyiPUVnpFyKf_j01-4lk-JmiQRrT3IC04A/viewform";
};

window.bukaMenuUtamaManual = function() {
  sessionStorage.setItem('survei_terisi_sesi_ini', 'true');
  const gatePage = document.getElementById('gatePage');
  if (gatePage) {
    gatePage.style.opacity = '0';
    setTimeout(() => {
      gatePage.style.display = 'none';
      gatePage.classList.add('hidden-custom');
    }, 250);
  }
  const mainMenuContent = document.getElementById('mainMenuContent');
  if (mainMenuContent) {
    mainMenuContent.classList.remove('hidden');
    mainMenuContent.classList.add('flex');
  }
};

window.resetAkses = function() {
  sessionStorage.removeItem('survei_terisi_sesi_ini');
  sessionStorage.removeItem('sedang_isi_survei');
  location.reload();
};

window.openImageModal = function(imgSrc) {
  const modal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImageSrc');
  if (modal && modalImg) {
    modalImg.src = imgSrc;
    modal.classList.remove('hidden-custom');
    modal.classList.add('visible-custom');
  }
};

window.closeImageModal = function() {
  const modal = document.getElementById('imageModal');
  if (modal) {
    modal.classList.remove('visible-custom');
    modal.classList.add('hidden-custom');
  }
};

window.tutupModalAntrianDanKeTamu = function() {
  const modal = document.getElementById('modalAntrianSukses');
  if (modal) {
    modal.classList.remove('visible-custom');
    modal.classList.add('hidden-custom');
  }
  switchTab('tamu');
};

window.tutupModalKonsultasi = function() {
  const modal = document.getElementById('modalKonsultasiSukses');
  if (modal) {
    modal.classList.remove('visible-custom');
    modal.classList.add('hidden-custom');
  }
  const formKonsul = document.getElementById('formKonsultasi');
  if (formKonsul) formKonsul.reset();
};

window.kirimKonsultasiKeWA = function() {
  const pesanWA =
    `*LAYANAN KONSULTASI & PENGADUAN UPTD FARMASI*\n` +
    `==================================\n` +
    `*Nama:* ${dataKonsultasiTerakhir.nama}\n` +
    `*Instansi:* ${dataKonsultasiTerakhir.instansi}\n` +
    `*Kontak:* ${dataKonsultasiTerakhir.kontak}\n` +
    `*Kategori:* ${dataKonsultasiTerakhir.kategori}\n` +
    `*Pesan:* ${dataKonsultasiTerakhir.isi}\n` +
    `==================================\n` +
    `_Pesan otomatis dari Sistem Layanan Digital UPTD Farmasi Tangsel_`;

  window.location.href = `https://wa.me/${WA_ADMIN_KONSULTASI}?text=${encodeURIComponent(pesanWA)}`;
  tutupModalKonsultasi();
};

document.addEventListener('click', function(e) {
  if (e.target.tagName === 'IMG' && e.target.closest('.page-slide')) {
    if (e.target.classList.contains('no-zoom')) return;
    openImageModal(e.target.src);
  }
});

/* =========================================================
   GPS GEOLOCATION VALIDATION (FUNGSI TETAP SAMA)
   ========================================================= */
function initGPS() {
  const statusBox = document.getElementById('gpsStatusBox');
  if (!navigator.geolocation) {
    if (statusBox) {
      statusBox.className = "bg-rose-50 border border-rose-200 p-3.5 rounded-2xl text-xs text-rose-700 font-semibold flex items-center gap-2";
      statusBox.innerHTML = "<i class='fas fa-circle-xmark text-rose-600'></i><span>Geolokasi tidak didukung oleh browser Anda.</span>";
    }
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLat = position.coords.latitude;
      userLng = position.coords.longitude;
      userDistance = calculateDistance(userLat, userLng, OFFICE_LAT, OFFICE_LNG);

      if (statusBox) {
        if (userDistance <= MAX_RADIUS) {
          isWithinRadius = true;
          statusBox.className = "bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl text-xs text-emerald-800 font-bold flex items-center gap-2";
          statusBox.innerHTML = `<i class="fas fa-circle-check text-emerald-600"></i><span>Lokasi Valid! Anda berada dalam radius kantor (${Math.round(userDistance)} meter dari UPTD Farmasi).</span>`;
        } else {
          isWithinRadius = false;
          statusBox.className = "bg-rose-50 border border-rose-200 p-3.5 rounded-2xl text-xs text-rose-700 font-bold flex items-center gap-2";
          statusBox.innerHTML = `<i class="fas fa-circle-xmark text-rose-600"></i><span>Anda di luar radius layanan (${Math.round(userDistance)} meter). Maksimal jarak registrasi ${MAX_RADIUS} meter.</span>`;
        }
      }
    },
    () => {
      isWithinRadius = false;
      if (statusBox) {
        statusBox.className = "bg-rose-50 border border-rose-200 p-3.5 rounded-2xl text-xs text-rose-700 font-bold flex items-center gap-2";
        statusBox.innerHTML = "<i class='fas fa-circle-xmark text-rose-600'></i><span>Lokasi wajib diaktifkan. Registrasi hanya dalam radius 100 meter dari UPTD Farmasi.</span>";
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

initGPS();

/* =========================================================
   FORM SUBMIT: REGISTRASI & KONSULTASI (DENGAN POPUP PROFESIONAL)
   ========================================================= */
const formReg = document.getElementById('formRegistrasi');
if (formReg) {
  formReg.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btnSubmitReg');
    if (!isWithinRadius || userLat === null || userLng === null) {
      tampilkanAlertCustom(
        'Registrasi Ditolak',
        'Anda harus berada dalam radius maksimal 100 meter dari UPTD Farmasi dan mengizinkan akses lokasi GPS pada perangkat Anda.',
        'error'
      );
      return;
    }
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = "<i class='fas fa-spinner fa-spin mr-1.5'></i> Mengirim Registrasi...";

    const nama = document.getElementById('regNama').value;
    const instansi = document.getElementById('regInstansi').value;
    const keperluan = document.getElementById('regKeperluan').value;
    const kontak = document.getElementById('regKontak').value;
    const fileInput = document.getElementById('regFile');

    let fileUrlVal = "";
    if (fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      if (file.size > 700 * 1024) {
        tampilkanAlertCustom(
          'Ukuran File Terlalu Besar',
          'Dokumen lampiran maksimal berukuran 700 KB. Silakan kompres atau pilih file yang lebih kecil.',
          'warning'
        );
        btn.disabled = false;
        btn.classList.remove('btn-loading');
        btn.innerHTML = "<i class='fas fa-paper-plane mr-1.5'></i> Kirim Registrasi Kunjungan";
        return;
      }
      fileUrlVal = await toBase64(file);
    }

    try {
      let prefix = "L";
      const lkep = keperluan.toLowerCase();
      if (lkep.includes("obat pkd")) prefix = "O";
      else if (lkep.includes("vaksin")) prefix = "V";
      else if (lkep.includes("reagen")) prefix = "R";
      else if (lkep.includes("tb")) prefix = "T";
      else if (lkep.includes("hiv")) prefix = "H";
      else if (lkep.includes("dbd")) prefix = "D";
      else if (lkep.includes("hepatitis")) prefix = "P";

      const todayStr = new Date().toISOString().split('T')[0];
      const qCek = query(collection(db, "tamu"), where("keperluan", "==", keperluan));
      const snapCek = await getDocs(qCek);
      let countHariIni = 0;
      snapCek.forEach(doc => {
        const d = doc.data();
        if (d.waktu) {
          let dDate = "";
          if (typeof d.waktu.toDate === 'function') dDate = d.waktu.toDate().toISOString().split('T')[0];
          else if (typeof d.waktu === 'string') dDate = d.waktu.split('T')[0];
          if (dDate === todayStr) countHariIni++;
        }
      });
      const antrianNo = `${prefix}-${String(countHariIni + 1).padStart(3, '0')}`;

      await addDoc(collection(db, "tamu"), {
        nama,
        instansi,
        keperluan,
        kontak,
        fileUrl: fileUrlVal,
        nomorAntrian: antrianNo,
        status: "Menunggu",
        waktu: serverTimestamp(),
        lat: userLat || 0,
        lng: userLng || 0,
        jarak: userDistance ? Math.round(userDistance) : 0
      });

      formReg.reset();
      const txtAntrianModal = document.getElementById('txtNomorAntrianModal');
      if (txtAntrianModal) txtAntrianModal.innerText = antrianNo;

      const modalSukses = document.getElementById('modalAntrianSukses');
      if (modalSukses) {
        modalSukses.classList.remove('hidden-custom');
        modalSukses.classList.add('visible-custom');
      }

      const picWA = PIC_WA_MAPPING[keperluan];
      if (picWA) {
        const pesanPIC =
          `*NOTIFIKASI KUNJUNGAN BARU - UPTD FARMASI*\n` +
          `==================================\n` +
          `*No. Antrian:* ${antrianNo}\n` +
          `*Nama Tamu:* ${nama}\n` +
          `*Instansi:* ${instansi}\n` +
          `*Keperluan:* ${keperluan}\n` +
          `*Kontak Tamu:* ${kontak}\n` +
          `*Waktu:* ${new Date().toLocaleString('id-ID')}\n` +
          `==================================\n` +
          `Mohon cek dashboard admin untuk memproses kunjungan ini.\n\n` +
          `_Pesan otomatis dari Sistem Layanan Digital UPTD Farmasi Tangsel_`;
        window.location.href = `https://wa.me/${picWA}?text=${encodeURIComponent(pesanPIC)}`;
      }
    } catch (err) {
      console.error("Gagal kirim registrasi:", err);
      tampilkanAlertCustom(
        'Gagal Mengirim Data',
        'Registrasi gagal dikirim ke database. Silakan periksa koneksi internet Anda lalu coba kembali.',
        'error'
      );
    } finally {
      btn.disabled = false;
      btn.classList.remove('btn-loading');
      btn.innerHTML = "<i class='fas fa-paper-plane mr-1.5'></i> Kirim Registrasi Kunjungan";
    }
  });
}

const formKonsul = document.getElementById('formKonsultasi');
if (formKonsul) {
  formKonsul.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnKonsul = document.getElementById('btnKirimKonsul');
    if (btnKonsul) {
      btnKonsul.disabled = true;
      btnKonsul.classList.add('btn-loading');
      btnKonsul.innerHTML = "<i class='fas fa-spinner fa-spin mr-1.5'></i> Menyimpan konsultasi...";
    }

    const nama = document.getElementById('namaPengirim').value.trim();
    const instansi = document.getElementById('instansiPengirim').value.trim();
    const kontak = document.getElementById('kontakPengirim').value.trim();
    const kategori = document.getElementById('kategoriKonsultasi').value;
    const isi = document.getElementById('isiKonsultasi').value.trim();

    try {
      await addDoc(collection(db, "Konsultasi"), {
        nama,
        instansi,
        kontak,
        kategori,
        isi,
        status: "Menunggu Tanggapan",
        waktuInput: serverTimestamp(),
        timestamp: serverTimestamp()
      });

      dataKonsultasiTerakhir = { nama, instansi, kontak, kategori, isi };
      const modalKonsul = document.getElementById('modalKonsultasiSukses');
      if (modalKonsul) {
        document.getElementById('modalKonsulNama').innerText = nama || '-';
        document.getElementById('modalKonsulInstansi').innerText = instansi || '-';
        document.getElementById('modalKonsulKategori').innerText = kategori || '-';
        modalKonsul.classList.remove('hidden-custom');
        modalKonsul.classList.add('visible-custom');
      }
    } catch (err) {
      console.error("Gagal menyimpan konsultasi ke Firestore:", err);
      tampilkanAlertCustom(
        'Gagal Mengirim Konsultasi',
        'Konsultasi gagal disimpan ke sistem. Silakan periksa koneksi internet dan coba kembali.',
        'error'
      );
    } finally {
      if (btnKonsul) {
        btnKonsul.disabled = false;
        btnKonsul.classList.remove('btn-loading');
        btnKonsul.innerHTML = "<i class='fas fa-paper-plane'></i><span>Kirim Konsultasi ke Sistem & WhatsApp</span>";
      }
    }
  });
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

/* =========================================================
   REAL-TIME SNAPSHOT DAFTAR TAMU (WHITE PANEL CARD)
   ========================================================= */
onSnapshot(query(collection(db, "tamu"), orderBy("waktu", "desc")), (snapshot) => {
  const container = document.getElementById("containerTamu");
  if (!container) return;
  container.innerHTML = "";

  if (snapshot.empty) {
    container.innerHTML = `<div class="white-panel-card p-8 rounded-2xl text-center text-xs text-slate-500 font-medium"><i class="fas fa-inbox mr-1.5 text-[#115e6d]"></i> Belum ada riwayat registrasi yang tercatat di sistem.</div>`;
    return;
  }

  snapshot.forEach((docSnap) => {
    const docId = docSnap.id;
    const item = docSnap.data();

    let waktuStr = '-';
    if (item.waktu) {
      waktuStr = typeof item.waktu.toDate === 'function' ? item.waktu.toDate().toLocaleString('id-ID') : item.waktu;
    }

    let durasi = "-";
    if (String(item.status || '').toLowerCase() === 'selesai' && item.waktuSelesai && item.waktuProses) {
      const selesai = typeof item.waktuSelesai.toDate === 'function' ? item.waktuSelesai.toDate() : new Date(item.waktuSelesai);
      const proses = typeof item.waktuProses.toDate === 'function' ? item.waktuProses.toDate() : new Date(item.waktuProses);
      if (!isNaN(selesai) && !isNaN(proses)) durasi = Math.max(0, Math.round((selesai - proses) / 60000)) + " Menit";
    }

    let statusColor = "bg-amber-100 text-amber-800 border-amber-200";
    let statusText = item.status || "Menunggu";
    const statusLower = String(statusText).toLowerCase();
    if (statusLower.includes("proses")) statusColor = "bg-cyan-100 text-[#115e6d] border-cyan-200";
    else if (statusLower.includes("selesai")) statusColor = "bg-emerald-100 text-emerald-800 border-emerald-200";

    const itemsObatArr = Array.isArray(item.itemsObat) && item.itemsObat.length > 0 ? item.itemsObat : [];
    const obatTerima = item.obatDiterima || item.daftarObat || item.obat || item.keteranganObat || '-';
    const namaPetugasVal = item.petugas || item.namaPetugas || '-';
    const fileLink = item.suratUrl || item.fileUrl || '';

    const card = document.createElement("div");
    card.className = "white-panel-card p-5 rounded-2xl space-y-3.5";
    card.id = `card-tamu-${docId}`;

    let bagianObatHtml = '';
    if (itemsObatArr.length > 0) {
      let rowsHtml = '';
      itemsObatArr.forEach((ob, idx) => {
        rowsHtml += `<tr class="border-b border-slate-200 text-[10px] text-slate-700 hover:bg-cyan-50/40">
          <td class="border border-slate-200 p-1.5 text-center">${idx + 1}</td>
          <td class="border border-slate-200 p-1.5 font-bold text-slate-900">${ob.nama || '-'}</td>
          <td class="border border-slate-200 p-1.5 text-center">${ob.tahun || '-'}</td>
          <td class="border border-slate-200 p-1.5 text-center">${ob.satuan || '-'}</td>
          <td class="border border-slate-200 p-1.5 text-center">${ob.volume || '-'}</td>
          <td class="border border-slate-200 p-1.5 text-center">${ob.ed || '-'}</td>
          <td class="border border-slate-200 p-1.5 text-center font-mono">${ob.batch || '-'}</td>
        </tr>`;
      });
      bagianObatHtml = `<div class="border-t border-slate-100 pt-2.5 space-y-1.5">
        <p class="text-[11px] text-slate-800 font-black flex items-center gap-1.5"><i class="fas fa-boxes-stacked text-[#115e6d]"></i> Rincian Obat / Barang:</p>
        <div class="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/60">
          <table class="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr class="bg-slate-100 text-center font-bold text-[9px] uppercase text-slate-700">
                <th class="border border-slate-200 p-1.5 w-6">No</th>
                <th class="border border-slate-200 p-1.5">Nama Barang</th>
                <th class="border border-slate-200 p-1.5 w-12">Tahun</th>
                <th class="border border-slate-200 p-1.5 w-12">Satuan</th>
                <th class="border border-slate-200 p-1.5 w-10">Vol</th>
                <th class="border border-slate-200 p-1.5 w-12">Ed</th>
                <th class="border border-slate-200 p-1.5 w-16">No Batch</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>`;
    } else {
      bagianObatHtml = `<div class="bg-slate-50 border border-slate-200/80 p-3 rounded-xl text-[10px] space-y-1">
        <p class="text-slate-800 font-black flex items-center gap-1.5"><i class="fas fa-pills text-[#115e6d]"></i> Obat yang Diterima:</p>
        <p class="text-slate-600 whitespace-pre-line font-medium">${obatTerima}</p>
      </div>`;
    }

    const fileLampiranHtml = fileLink && fileLink.length > 0
      ? `<div class="pt-0.5"><span class="inline-flex items-center gap-1.5 bg-cyan-50 text-[#115e6d] border border-cyan-200 px-3 py-1 rounded-xl text-[10px] font-bold"><i class="fas fa-paperclip"></i> Surat permintaan terlampir</span></div>`
      : '';

    card.innerHTML = `
      <div class="flex justify-between items-start gap-3 border-b border-slate-100 pb-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="bg-[#115e6d] text-white text-[11px] font-black px-2.5 py-1 rounded-xl tracking-wider shadow-sm">
              ${item.nomorAntrian || '-'}
            </span>
            <h3 class="font-black text-sm text-slate-900 uppercase tracking-tight">${item.nama || 'Tanpa Nama'}</h3>
          </div>
          <p class="text-xs text-slate-600"><b>Instansi:</b> ${item.instansi || '-'}</p>
          <p class="text-xs text-slate-600"><b>Keperluan:</b> <span class="text-[#115e6d] font-bold">${item.keperluan || '-'}</span></p>
        </div>
        <span class="px-3 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider shrink-0 ${statusColor}">
          ${statusText}
        </span>
      </div>

      <div class="grid grid-cols-2 gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
        <p><b>Petugas:</b> ${namaPetugasVal}</p>
        <p><b>Durasi:</b> ${durasi}</p>
      </div>

      ${fileLampiranHtml}
      ${bagianObatHtml}

      <div class="border-t border-slate-100 pt-2.5 flex justify-between items-center text-[11px] text-slate-500">
        <span><b>Waktu:</b> ${waktuStr}</span>
        <span class="text-[10px] text-[#115e6d] font-bold bg-cyan-50 px-2.5 py-1 rounded-lg border border-cyan-200">
          <i class="fas fa-circle-dot text-[#115e6d] mr-1"></i> Realtime
        </span>
      </div>`;

    container.appendChild(card);
  });
});
