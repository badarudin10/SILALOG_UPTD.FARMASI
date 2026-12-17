import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getFirestore, collection, doc, updateDoc, deleteDoc, query, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";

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

// PIN Login Admin (Silakan ubah sesuai kebutuhan)
const ADMIN_PIN = "123456";

// Batas radius jangkauan GPS (dalam meter)
const BATAS_RADIUS_METER = 100;

let semuaDataTamu = [];
let semuaDataKonsultasi = [];
let namaPetugasAktif = sessionStorage.getItem('admin_nama_petugas') || '';
let chartHarianInstance = null;

/* =========================================================
   GRAFIK STATISTIK KUNJUNGAN TAMU HARIAN (14 HARI TERAKHIR)
   ========================================================= */
function renderGrafikHarian() {
  const canvas = document.getElementById('chartTamuHarian');
  if (!canvas || typeof Chart === 'undefined') return;

  const mapTanggal = {};
  semuaDataTamu.forEach(item => {
    if (!item.waktu) return;
    const d = typeof item.waktu.toDate === 'function' ? item.waktu.toDate() : new Date(item.waktu);
    if (isNaN(d.getTime())) return;
    const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
    mapTanggal[key] = (mapTanggal[key] || 0) + 1;
  });

  const labels = [];
  const dataCounts = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const t = new Date(now);
    t.setDate(now.getDate() - i);
    const key = t.toISOString().slice(0, 10);
    const labelTgl = t.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
    labels.push(labelTgl);
    dataCounts.push(mapTanggal[key] || 0);
  }

  if (chartHarianInstance) {
    chartHarianInstance.data.labels = labels;
    chartHarianInstance.data.datasets[0].data = dataCounts;
    chartHarianInstance.update();
    return;
  }

  chartHarianInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Jumlah Tamu',
        data: dataCounts,
        backgroundColor: '#115e6d',
        borderRadius: 6,
        maxBarThickness: 28
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1, precision: 0, font: { size: 10 } }
        },
        x: {
          ticks: { font: { size: 10 } },
          grid: { display: false }
        }
      }
    }
  });
}

/* =========================================================
   LOGIN & SESSION ADMIN
   ========================================================= */
function cekSessionAdmin() {
  if (sessionStorage.getItem('admin_logged_in') === 'true') {
    document.getElementById('adminLoginGate').style.display = 'none';
    const shell = document.getElementById('adminMainShell');
    shell.classList.remove('hidden');
    shell.classList.add('flex');
    document.getElementById('sidebarNamaPetugas').innerText = namaPetugasAktif || 'Admin Farmasi';
    document.getElementById('mobNamaPetugas').innerText = namaPetugasAktif || 'Operator Layanan';
  }
}

document.getElementById('formLoginAdmin').addEventListener('submit', (e) => {
  e.preventDefault();
  const nama = document.getElementById('loginNamaPetugas').value.trim();
  const pin = document.getElementById('loginPinAdmin').value.trim();
  const errEl = document.getElementById('loginErrorMsg');

  if (pin === ADMIN_PIN) {
    errEl.classList.add('hidden');
    namaPetugasAktif = nama;
    sessionStorage.setItem('admin_logged_in', 'true');
    sessionStorage.setItem('admin_nama_petugas', nama);
    cekSessionAdmin();
  } else {
    errEl.classList.remove('hidden');
  }
});

window.logoutAdmin = function() {
  sessionStorage.removeItem('admin_logged_in');
  sessionStorage.removeItem('admin_nama_petugas');
  location.reload();
};

cekSessionAdmin();

/* =========================================================
   MINI KALENDER INTERAKTIF SIDEBAR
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
  for (let i = 0; i < firstDay; i++) grid.innerHTML += `<span></span>`;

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
   NAVIGASI TAB ADMIN
   ========================================================= */
window.switchAdminTab = function(tabName, event) {
  if (event) event.preventDefault();

  document.querySelectorAll('.admin-slide').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(`admin-page-${tabName}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.photo2-nav-item').forEach(b => b.classList.remove('active'));
  const activeNav = document.getElementById(`anav-${tabName}`);
  if (activeNav) activeNav.classList.add('active');

  document.querySelectorAll('.mob-dock-item').forEach(b => b.classList.remove('active'));
  const activeMob = document.getElementById(`amob-${tabName}`);
  if (activeMob) activeMob.classList.add('active');
};

/* =========================================================
   REAL-TIME LISTENER FIRESTORE: KOLEKSI "tamu"
   ========================================================= */
onSnapshot(query(collection(db, "tamu"), orderBy("waktu", "desc")), (snapshot) => {
  semuaDataTamu = [];
  let countMenunggu = 0;
  let countDiproses = 0;
  let countSelesai = 0;

  snapshot.forEach((docSnap) => {
    const data = { id: docSnap.id, ...docSnap.data() };
    semuaDataTamu.push(data);

    const st = String(data.status || 'Menunggu').toLowerCase();
    if (st.includes('selesai')) countSelesai++;
    else if (st.includes('proses')) countDiproses++;
    else if (!st.includes('lewat')) countMenunggu++;
  });

  document.getElementById('statTotalTamu').innerText = semuaDataTamu.length;
  document.getElementById('statMenunggu').innerText = countMenunggu;
  document.getElementById('statDiproses').innerText = countDiproses;
  document.getElementById('statSelesai').innerText = countSelesai;
  document.getElementById('badgeMenungguSidebar').innerText = countMenunggu;

  renderOverviewTamu();
  window.renderSemuaTamu();
  renderGrafikHarian();
});

function buatKartuTamuAdmin(item) {
  let waktuStr = '-';
  if (item.waktu) {
    waktuStr = typeof item.waktu.toDate === 'function' ? item.waktu.toDate().toLocaleString('id-ID') : item.waktu;
  }

  const st = String(item.status || 'Menunggu');
  const stLow = st.toLowerCase();
  let badgeClass = "bg-amber-100 text-amber-800 border-amber-200";
  if (stLow.includes('proses')) badgeClass = "bg-cyan-100 text-[#115e6d] border-cyan-200";
  else if (stLow.includes('selesai')) badgeClass = "bg-emerald-100 text-emerald-800 border-emerald-200";
  else if (stLow.includes('lewat')) badgeClass = "bg-rose-100 text-rose-800 border-rose-200";

  // Indikator Jangkauan GPS
  const jarakNum = Number(item.jarak) || 0;
  const diLuarJangkauan = jarakNum > BATAS_RADIUS_METER;
  const badgeGps = diLuarJangkauan
    ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-100 text-rose-700 border border-rose-200"><i class="fas fa-location-crosshairs mr-1"></i>Di Luar Jangkauan (${jarakNum}m)</span>`
    : `<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200"><i class="fas fa-location-dot mr-1"></i>Dalam Jangkauan (${jarakNum}m)</span>`;

  const jmlObat = Array.isArray(item.itemsObat) ? item.itemsObat.length : 0;
  const waClean = String(item.kontak || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
  const pesanWaTamu = `Halo *${item.nama}*, status antrian Anda (*${item.nomorAntrian}*) di UPTD Farmasi Tangsel saat ini: *${st}*.`;

  return `
    <div class="bg-slate-50/90 hover:bg-white border ${diLuarJangkauan && !stLow.includes('selesai') ? 'border-rose-300' : 'border-slate-200/90'} rounded-2xl p-4 space-y-2.5 transition shadow-sm">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="space-y-0.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="bg-[#115e6d] text-white text-[11px] font-black px-2.5 py-0.5 rounded-lg">${item.nomorAntrian || '-'}</span>
            <h4 class="text-xs sm:text-sm font-black text-slate-900 uppercase">${item.nama || 'Tanpa Nama'}</h4>
            ${badgeGps}
          </div>
          <p class="text-[11px] text-slate-600"><b>Instansi:</b> ${item.instansi || '-'} • <b>Keperluan:</b> <span class="text-[#115e6d] font-bold">${item.keperluan || '-'}</span></p>
          <p class="text-[10px] text-slate-400">Waktu: ${waktuStr} • Petugas: <b>${item.petugas || '-'}</b></p>
        </div>
        <span class="px-2.5 py-1 rounded-full text-[10px] font-black border uppercase ${badgeClass}">${st}</span>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
        <div class="flex items-center gap-2 text-[10px] text-slate-500 font-bold">
          <span><i class="fas fa-pills text-[#115e6d] mr-1"></i> ${jmlObat} Item Obat</span>
          ${item.fileUrl ? `<span class="text-cyan-700"><i class="fas fa-paperclip mr-1"></i> Ada Lampiran</span>` : ''}
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${waClean ? `<a href="https://wa.me/${waClean}?text=${encodeURIComponent(pesanWaTamu)}" target="_blank" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition"><i class="fab fa-whatsapp mr-1"></i> Hubungi</a>` : ''}
          ${(!stLow.includes('selesai') && !stLow.includes('lewat')) ? `<button onclick="lewatiAntrianTamu('${item.id}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition"><i class="fas fa-forward mr-1"></i> Lewati Antrian</button>` : ''}
          <button onclick="bukaModalBAST('${item.id}')" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold shadow-sm transition">
            <i class="fas fa-print mr-1"></i> Cetak BAST
          </button>
          <button onclick="bukaModalProses('${item.id}')" class="px-3.5 py-1.5 rounded-xl bg-[#115e6d] hover:bg-[#0d4a56] text-white text-[11px] font-bold shadow-sm transition">
            <i class="fas fa-pen-to-square mr-1"></i> Proses / Input Obat
          </button>
        </div>
      </div>
    </div>
  `;
}

window.lewatiAntrianTamu = async function(docId) {
  const item = semuaDataTamu.find(x => x.id === docId);
  if (!item) return;

  const ok = confirm(`Lewati antrian ${item.nomorAntrian} (${item.nama}) karena berada di luar jangkauan?\n\nStatus akan diubah menjadi "Dilewati" dan Anda dapat langsung mengirim konfirmasi ke WhatsApp tamu.`);
  if (!ok) return;

  try {
    await updateDoc(doc(db, "tamu", docId), {
      status: "Dilewati",
      petugas: item.petugas || namaPetugasAktif || 'Admin Farmasi',
      waktuDilewati: serverTimestamp()
    });

    const waClean = String(item.kontak || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
    if (waClean) {
      const pesanLewati = `Halo *${item.nama}* (${item.instansi}),\n\nNomor antrian Anda (*${item.nomorAntrian}*) di UPTD Farmasi Kota Tangerang Selatan sementara *DILEWATI* karena terdeteksi berada di luar jangkauan area layanan.\n\nMohon konfirmasi atau lapor kembali ke petugas saat Anda sudah tiba di lokasi. Terima kasih.`;
      window.open(`https://wa.me/${waClean}?text=${encodeURIComponent(pesanLewati)}`, '_blank');
    }
  } catch (err) {
    console.error("Gagal melewati antrian:", err);
    alert("Gagal memperbarui status antrian.");
  }
};

function renderOverviewTamu() {
  const box = document.getElementById('overviewTamuList');
  if (!box) return;
  if (semuaDataTamu.length === 0) {
    box.innerHTML = `<p class="text-xs text-slate-400 text-center py-8">Belum ada data antrian tamu hari ini.</p>`;
    return;
  }
  box.innerHTML = semuaDataTamu.slice(0, 6).map(buatKartuTamuAdmin).join('');
}

window.renderSemuaTamu = function() {
  const box = document.getElementById('fullTamuList');
  if (!box) return;
  const filterSt = document.getElementById('filterStatusTamu').value;
  const keyword = document.getElementById('searchTamuInput').value.toLowerCase().trim();

  const filtered = semuaDataTamu.filter(item => {
    const matchSt = filterSt === 'ALL' || String(item.status || 'Menunggu').toLowerCase().includes(filterSt.toLowerCase());
    const matchKw = !keyword ||
      String(item.nama || '').toLowerCase().includes(keyword) ||
      String(item.instansi || '').toLowerCase().includes(keyword) ||
      String(item.nomorAntrian || '').toLowerCase().includes(keyword) ||
      String(item.keperluan || '').toLowerCase().includes(keyword);
    return matchSt && matchKw;
  });

  if (filtered.length === 0) {
    box.innerHTML = `<div class="white-panel-card rounded-2xl p-8 text-center text-xs text-slate-500">Tidak ada data tamu yang cocok dengan filter.</div>`;
    return;
  }

  box.innerHTML = filtered.map(item => `<div class="white-panel-card rounded-2xl p-1">${buatKartuTamuAdmin(item)}</div>`).join('');
};

/* =========================================================
   MODAL PROSES TAMU & INPUT RINCIAN OBAT
   ========================================================= */
window.bukaModalProses = function(docId) {
  const item = semuaDataTamu.find(x => x.id === docId);
  if (!item) return;

  document.getElementById('editDocId').value = docId;
  document.getElementById('modalProcAntrian').innerText = item.nomorAntrian || '-';
  document.getElementById('modalProcNama').innerText = item.nama || 'Tanpa Nama';
  document.getElementById('modalProcSub').innerText = `${item.instansi || '-'} • ${item.keperluan || '-'}`;

  document.getElementById('editStatus').value = item.status || 'Menunggu';
  document.getElementById('editPetugas').value = item.petugas || namaPetugasAktif || '';
  document.getElementById('editObatKeterangan').value = item.obatDiterima || '';

  const boxLampiran = document.getElementById('boxLampiranTamu');
  const linkLampiran = document.getElementById('linkLampiranTamu');
  if (item.fileUrl && item.fileUrl.length > 0) {
    boxLampiran.classList.remove('hidden');
    linkLampiran.href = item.fileUrl;
  } else {
    boxLampiran.classList.add('hidden');
  }

  const tbody = document.getElementById('tbodyInputObat');
  tbody.innerHTML = '';
  if (Array.isArray(item.itemsObat) && item.itemsObat.length > 0) {
    item.itemsObat.forEach(ob => window.tambahBarisObat(ob));
  } else {
    window.tambahBarisObat();
  }

  document.getElementById('modalProsesTamu').classList.remove('hidden');
};

window.tutupModalProses = function() {
  document.getElementById('modalProsesTamu').classList.add('hidden');
};

window.tambahBarisObat = function(data = {}) {
  const tbody = document.getElementById('tbodyInputObat');
  const tr = document.createElement('tr');
  tr.className = "border-b border-slate-200";
  tr.innerHTML = `
    <td class="p-1.5"><input type="text" class="ob-nama w-full px-2 py-1.5 rounded-lg admin-input text-[11px] font-bold" placeholder="Nama obat..." value="${data.nama || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-kode w-full px-2 py-1.5 rounded-lg admin-input text-[11px] font-mono" placeholder="5.1.02.01.01.0037" value="${data.kodeRek || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-tahun w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="APBD 2025" value="${data.tahun || 'APBD 2025'}"></td>
    <td class="p-1.5"><input type="text" class="ob-satuan w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="Tablet/Box" value="${data.satuan || ''}"></td>
    <td class="p-1.5"><input type="number" step="any" class="ob-harga w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-right" placeholder="0" value="${data.harga || ''}"></td>
    <td class="p-1.5"><input type="number" step="any" class="ob-volume w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="10" value="${data.volume || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-ed w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="Sep-27" value="${data.ed || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-batch w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center font-mono" placeholder="B1234" value="${data.batch || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-ket w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="A/B/C" value="${data.ket || ''}"></td>
    <td class="p-1.5 text-center"><button type="button" onclick="this.closest('tr').remove()" class="text-rose-500 hover:text-rose-700 p-1"><i class="fas fa-times"></i></button></td>
  `;
  tbody.appendChild(tr);
};

document.getElementById('formUpdateTamu').addEventListener('submit', async (e) => {
  e.preventDefault();
  const docId = document.getElementById('editDocId').value;
  let statusBaru = document.getElementById('editStatus').value;
  const petugasBaru = document.getElementById('editPetugas').value.trim();
  const ketObat = document.getElementById('editObatKeterangan').value.trim();
  const btn = document.getElementById('btnSimpanTamu');

  const rows = document.querySelectorAll('#tbodyInputObat tr');
  const itemsObat = [];
  rows.forEach(tr => {
    const nama = tr.querySelector('.ob-nama').value.trim();
    if (nama) {
      itemsObat.push({
        nama,
        kodeRek: tr.querySelector('.ob-kode').value.trim(),
        tahun: tr.querySelector('.ob-tahun').value.trim(),
        satuan: tr.querySelector('.ob-satuan').value.trim(),
        harga: tr.querySelector('.ob-harga').value.trim(),
        volume: tr.querySelector('.ob-volume').value.trim(),
        ed: tr.querySelector('.ob-ed').value.trim(),
        batch: tr.querySelector('.ob-batch').value.trim(),
        ket: tr.querySelector('.ob-ket').value.trim()
      });
    }
  });

  // Jika sudah input rincian obat tapi lupa ubah dropdown dari Menunggu -> otomatis Diproses
  if (statusBaru === 'Menunggu' && itemsObat.length > 0) {
    statusBaru = 'Diproses';
  }

  btn.disabled = true;
  btn.innerHTML = `<i class="fas fa-spinner fa-spin mr-1"></i> Menyimpan...`;

  try {
    const existing = semuaDataTamu.find(x => x.id === docId) || {};
    const updatePayload = {
      status: statusBaru,
      petugas: petugasBaru,
      obatDiterima: ketObat || (itemsObat.length > 0 ? `${itemsObat.length} item obat telah disiapkan` : '-'),
      itemsObat
    };

    if (statusBaru === 'Diproses' && !existing.waktuProses) {
      updatePayload.waktuProses = serverTimestamp();
    }
    if (statusBaru === 'Selesai') {
      if (!existing.waktuProses) updatePayload.waktuProses = serverTimestamp();
      updatePayload.waktuSelesai = serverTimestamp();
    }

    await updateDoc(doc(db, "tamu", docId), updatePayload);
    window.tutupModalProses();
  } catch (err) {
    console.error("Gagal update data tamu:", err);
    alert("Gagal menyimpan perubahan ke database.");
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fas fa-save mr-1"></i> Simpan & Sinkronkan ke Tamu`;
  }
});

window.hapusDataTamu = async function() {
  const docId = document.getElementById('editDocId').value;
  if (!docId || !confirm("Yakin ingin menghapus data antrian tamu ini secara permanen?")) return;
  try {
    await deleteDoc(doc(db, "tamu", docId));
    window.tutupModalProses();
  } catch (err) {
    alert("Gagal menghapus data.");
  }
};

/* =========================================================
   REAL-TIME LISTENER FIRESTORE: KOLEKSI "Konsultasi"
   ========================================================= */
onSnapshot(query(collection(db, "Konsultasi"), orderBy("timestamp", "desc")), (snapshot) => {
  semuaDataKonsultasi = [];
  let countBelum = 0;

  snapshot.forEach((docSnap) => {
    const d = { id: docSnap.id, ...docSnap.data() };
    semuaDataKonsultasi.push(d);
    if (!String(d.status || '').toLowerCase().includes('selesai')) countBelum++;
  });

  document.getElementById('badgeKonsulSidebar').innerText = countBelum;
  renderKonsultasiAdmin();
});

function renderKonsultasiAdmin() {
  const ovBox = document.getElementById('overviewKonsulList');
  const fullBox = document.getElementById('fullKonsulList');

  if (semuaDataKonsultasi.length === 0) {
    const emptyHtml = `<p class="text-xs text-slate-400 text-center py-8">Belum ada pesan konsultasi masuk.</p>`;
    if (ovBox) ovBox.innerHTML = emptyHtml;
    if (fullBox) fullBox.innerHTML = `<div class="white-panel-card rounded-2xl p-8 text-center text-xs text-slate-500">Belum ada pesan konsultasi masuk.</div>`;
    return;
  }

  const makeCard = (k) => {
    const isDone = String(k.status || '').toLowerCase().includes('selesai');
    const waNum = String(k.kontak || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
    const replyText = `Halo *${k.nama}* (${k.instansi}), menanggapi konsultasi Anda terkait *${k.kategori}* di UPTD Farmasi Tangsel: `;

    return `
      <div class="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="px-2 py-0.5 rounded-md bg-[#115e6d]/10 text-[#115e6d] text-[10px] font-black">${k.kategori || 'Umum'}</span>
            <h4 class="text-xs font-black text-slate-900 mt-1">${k.nama || '-'} <span class="font-medium text-slate-500">(${k.instansi || '-'})</span></h4>
          </div>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
            ${k.status || 'Menunggu Tanggapan'}
          </span>
        </div>
        <p class="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200/70">${k.isi || '-'}</p>
        <div class="flex items-center justify-between pt-1">
          <span class="text-[10px] text-slate-400 font-semibold"><i class="fab fa-whatsapp text-emerald-600 mr-1"></i> ${k.kontak || '-'}</span>
          <div class="flex items-center gap-1.5">
            ${waNum ? `<a href="https://wa.me/${waNum}?text=${encodeURIComponent(replyText)}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition"><i class="fab fa-whatsapp mr-1"></i> Balas WA</a>` : ''}
            ${!isDone ? `<button onclick="tandaiKonsulSelesai('${k.id}')" class="px-2.5 py-1 rounded-lg bg-[#115e6d] hover:bg-[#0d4a56] text-white text-[10px] font-bold transition">Tandai Selesai</button>` : ''}
          </div>
        </div>
      </div>
    `;
  };

  if (ovBox) ovBox.innerHTML = semuaDataKonsultasi.slice(0, 5).map(makeCard).join('');
  if (fullBox) fullBox.innerHTML = semuaDataKonsultasi.map(k => `<div class="white-panel-card rounded-2xl p-1">${makeCard(k)}</div>`).join('');
}

window.tandaiKonsulSelesai = async function(id) {
  try {
    await updateDoc(doc(db, "Konsultasi", id), { status: "Selesai Ditanggapi" });
  } catch (err) {
    alert("Gagal memperbarui status konsultasi.");
  }
};

/* =========================================================
   EXPORT LAPORAN KE CSV / EXCEL
   ========================================================= */
window.exportTamuCSV = function() {
  if (semuaDataTamu.length === 0) {
    alert("Tidak ada data untuk diexport.");
    return;
  }
  const headers = ["No Antrian", "Nama Tamu", "Instansi", "Keperluan", "Kontak", "Status", "Petugas", "Obat Diterima"];
  const rows = semuaDataTamu.map(t => [
    t.nomorAntrian || '',
    `"${(t.nama || '').replace(/"/g, '""')}"`,
    `"${(t.instansi || '').replace(/"/g, '""')}"`,
    `"${(t.keperluan || '').replace(/"/g, '""')}"`,
    `"${(t.kontak || '').replace(/"/g, '""')}"`,
    t.status || 'Menunggu',
    `"${(t.petugas || '').replace(/"/g, '""')}"`,
    `"${(t.obatDiterima || '').replace(/"/g, '""')}"`
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Laporan_Antrian_UPTD_Farmasi_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/* =========================================================
   GENERATOR & CETAK BAST RESMI (PIHAK 1 & 2 DINAMIS)
   ========================================================= */
function terbilang(angka) {
  const bilangan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  angka = Math.floor(Math.abs(angka));
  if (angka < 12) return bilangan[angka];
  if (angka < 20) return terbilang(angka - 10) + " Belas";
  if (angka < 100) return terbilang(Math.floor(angka / 10)) + " Puluh" + (angka % 10 ? " " + terbilang(angka % 10) : "");
  if (angka < 200) return "Seratus" + (angka % 100 ? " " + terbilang(angka % 100) : "");
  if (angka < 1000) return terbilang(Math.floor(angka / 100)) + " Ratus" + (angka % 100 ? " " + terbilang(angka % 100) : "");
  if (angka < 2000) return "Seribu" + (angka % 1000 ? " " + terbilang(angka % 1000) : "");
  if (angka < 1000000) return terbilang(Math.floor(angka / 1000)) + " Ribu" + (angka % 1000 ? " " + terbilang(angka % 1000) : "");
  return String(angka);
}

function formatRupiah(num) {
  const n = Number(num) || 0;
  return n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

window.bukaModalBAST = function(docId) {
  const item = semuaDataTamu.find(x => x.id === docId);
  if (!item) return;

  document.getElementById('bastDocId').value = docId;
  const today = new Date();
  document.getElementById('bastTanggal').value = today.toISOString().split('T')[0];

  const instansiUpper = String(item.instansi || '').toUpperCase();
  document.getElementById('bastKecamatan').value = instansiUpper.replace('PKM ', '').replace('PUSKESMAS ', '').replace('UPTD ', '').trim();
  document.getElementById('bastPihak2Jabatan').value = `Plt. Kepala ${item.instansi || 'UPTD Puskesmas'}`;

  document.getElementById('modalCetakBAST').classList.remove('hidden');
};

window.tutupModalBAST = function() {
  document.getElementById('modalCetakBAST').classList.add('hidden');
};

document.getElementById('formGenerateBAST').addEventListener('submit', (e) => {
  e.preventDefault();
  const docId = document.getElementById('bastDocId').value;
  const item = semuaDataTamu.find(x => x.id === docId);
  if (!item) return;

  const noBAST = document.getElementById('bastNomor').value.trim();
  const noSPPB = document.getElementById('bastNomorSPPB').value.trim();
  const tglVal = document.getElementById('bastTanggal').value;
  const dObj = tglVal ? new Date(tglVal + 'T00:00:00') : new Date();

  const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][dObj.getDay()];
  const namaBulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][dObj.getMonth()];
  const tglAngka = dObj.getDate();
  const thnAngka = dObj.getFullYear();

  const tglFormatPanjang = `${tglAngka} ${namaBulan} ${thnAngka}`;
  const tglFormatUpper = `${tglAngka} ${namaBulan.toUpperCase()} ${thnAngka}`;
  const kec = document.getElementById('bastKecamatan').value.trim().toUpperCase();
  const pkm = String(item.instansi || '-').toUpperCase();
  const lapBulan = document.getElementById('bastPelaporanBulan').value.trim().toUpperCase() || '-';
  const mintaBulan = document.getElementById('bastPermintaanBulan').value.trim().toUpperCase() || '-';

  // BACA DATA PIHAK PERTAMA DARI FORM INPUT
  const p1Nama = document.getElementById('bastPihak1Nama').value.trim();
  const p1NIP = document.getElementById('bastPihak1NIP').value.trim();
  const p1Pangkat = document.getElementById('bastPihak1Pangkat').value.trim();
  const p1Jabatan = document.getElementById('bastPihak1Jabatan').value.trim();

  // BACA DATA PIHAK KEDUA DARI FORM INPUT
  const p2Nama = document.getElementById('bastPihak2Nama').value.trim();
  const p2NIP = document.getElementById('bastPihak2NIP').value.trim();
  const p2Pangkat = document.getElementById('bastPihak2Pangkat').value.trim();
  const p2Jabatan = document.getElementById('bastPihak2Jabatan').value.trim();

  const itemsObat = Array.isArray(item.itemsObat) ? item.itemsObat : [];
  let grandTotal = 0;
  let rowsHtml = '';

  itemsObat.forEach((ob, idx) => {
    const harga = Number(String(ob.harga || '0').replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
    const vol = Number(String(ob.volume || '0').replace(/[^0-9.]/g, '')) || 0;
    const jumlah = harga * vol;
    grandTotal += jumlah;

    rowsHtml += `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${ob.kodeRek || '5.1.02.01.01.0037<br>(OBAT RUTIN<br>Obatan-obat)'}</td>
        <td>${ob.nama || '-'}</td>
        <td style="text-align:center;">${ob.tahun || 'APBD 2025'}</td>
        <td style="text-align:center;">${ob.satuan || '-'}</td>
        <td style="text-align:right; white-space:nowrap;">Rp ${formatRupiah(harga)}</td>
        <td style="text-align:center;">${vol || ob.volume || '-'}</td>
        <td style="text-align:right; white-space:nowrap;">Rp ${formatRupiah(jumlah)}</td>
        <td style="text-align:center;">${ob.ed || '-'}</td>
        <td style="text-align:center;">${ob.batch || '-'}</td>
        <td></td>
        <td></td>
        <td style="text-align:center;">${ob.ket || ''}</td>
      </tr>
    `;
  });

  if (!rowsHtml) {
    rowsHtml = `<tr><td colspan="13" style="text-align:center; padding:12px;">Belum ada rincian item obat yang diinput.</td></tr>`;
  }

  const kopHtml = `
    <div class="kop-surat">
      <img src="https://i.ibb.co.com/ksp2gP0q/Lambang-Kota-Tangerang-Selatan-1.png" class="kop-logo" alt="Logo Tangsel">
      <div class="kop-text">
        <div class="k1">PEMERINTAH KOTA TANGERANG SELATAN</div>
        <div class="k2">DINAS KESEHATAN</div>
        <div class="k3">UPTD FARMASI</div>
        <div class="k4">Jl. Cendekia BSD Sektor XI Ciater Serpong, Kota Tangerang Selatan Banten</div>
        <div class="k4">pos-el uptdfarmasi@tangerangselatankota.go.id</div>
      </div>
    </div>
  `;

  const printWin = window.open('', '_blank', 'width=900,height=700');
  printWin.document.write(`
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>BAST - ${pkm} - ${noBAST}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 15mm; }
    * { box-sizing: border-box; font-family: "Times New Roman", Times, serif; color: #000; }
    body { margin: 0; padding: 0; font-size: 11.5pt; line-height: 1.45; background: #fff; }
    .no-print { text-align: right; padding: 10px 15px; background: #115e6d; color: #fff; font-family: sans-serif; }
    .no-print button { background: #fff; color: #115e6d; border: none; padding: 7px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; font-family: sans-serif; }
    .page-break { page-break-before: always; }

    /* Kop Surat */
    .kop-surat { display: flex; align-items: center; border-bottom: 3px double #000; padding-bottom: 6px; margin-bottom: 14px; }
    .kop-logo { width: 68px; height: auto; margin-right: 14px; }
    .kop-text { flex: 1; text-align: center; padding-right: 40px; }
    .kop-text .k1 { font-size: 12pt; font-weight: bold; letter-spacing: 0.4px; }
    .kop-text .k2 { font-size: 13pt; font-weight: bold; }
    .kop-text .k3 { font-size: 14pt; font-weight: bold; }
    .kop-text .k4 { font-size: 9pt; }

    /* Halaman 1 BAST */
    .judul-bast { text-align: center; font-weight: bold; font-size: 11.5pt; margin: 10px 0 18px; line-height: 1.35; }
    .judul-bast .underline { text-decoration: underline; }
    .indent-p { text-align: justify; margin: 8px 0; }
    table.identitas-pihak { width: 100%; border-collapse: collapse; margin: 8px 0 8px 18px; font-size: 11pt; }
    table.identitas-pihak td { padding: 2px 4px; vertical-align: top; }
    .ttd-wrap { display: flex; justify-content: space-between; margin-top: 34px; text-align: center; font-size: 10.5pt; }
    .ttd-col { width: 45%; }
    .ttd-space { height: 68px; }
    .ttd-nama { font-weight: bold; text-decoration: underline; }

    /* Halaman 2 Lampiran */
    .lampiran-header { display: flex; justify-content: space-between; font-size: 8.5pt; margin-bottom: 8px; font-weight: bold; }
    .lampiran-header table td { padding: 1px 4px; vertical-align: top; }
    table.tbl-lampiran { width: 100%; border-collapse: collapse; font-size: 7.3pt; }
    table.tbl-lampiran th, table.tbl-lampiran td { border: 1px solid #000; padding: 3px 4px; vertical-align: top; }
    table.tbl-lampiran th { text-align: center; font-weight: bold; vertical-align: middle; background: #f3f3f3; }
    .bulan-footer { font-size: 8pt; font-weight: bold; margin-top: 8px; line-height: 1.4; }
    .note-box { font-size: 8pt; font-style: italic; margin-top: 6px; }

    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()">Cetak / Simpan PDF (A4)</button>
  </div>

  <!-- ================= HALAMAN 1: BAST ================= -->
  <div class="page">
    ${kopHtml}

    <div class="judul-bast">
      <div>BERITA ACARA SERAH TERIMA (BAST)</div>
      <div>PENYALURAN BARANG PERSEDIAAN</div>
      <div class="underline">OBAT &amp; BMHP PKD</div>
      <div style="font-weight:normal; margin-top:3px;">Nomor: ${noBAST}</div>
    </div>

    <p class="indent-p">
      Pada hari ini <b>${namaHari}</b> tanggal <b>${terbilang(tglAngka)}</b>, bulan <b>${namaBulan}</b> tahun <b>${terbilang(thnAngka)}</b> bertempat di UPTD Farmasi, yang bertanda tangan dibawah ini:
    </p>

    <table class="identitas-pihak">
      <tr><td style="width:22px;"><b>I.</b></td><td style="width:140px;">Nama</td><td style="width:10px;">:</td><td><b>${p1Nama}</b></td></tr>
      <tr><td></td><td>NIP</td><td>:</td><td>${p1NIP}</td></tr>
      <tr><td></td><td>Pangkat/Golongan</td><td>:</td><td>${p1Pangkat}</td></tr>
      <tr><td></td><td>Jabatan</td><td>:</td><td>${p1Jabatan}</td></tr>
    </table>
    <p class="indent-p">Dalam hal ini bertindak sebagai Kuasa Pengguna, selanjutnya sebagai <b>PIHAK PERTAMA</b>.</p>

    <table class="identitas-pihak">
      <tr><td style="width:22px;"><b>II.</b></td><td style="width:140px;">Nama</td><td style="width:10px;">:</td><td><b>${p2Nama}</b></td></tr>
      <tr><td></td><td>NIP</td><td>:</td><td>${p2NIP}</td></tr>
      <tr><td></td><td>Pangkat/Golongan</td><td>:</td><td>${p2Pangkat}</td></tr>
      <tr><td></td><td>Jabatan</td><td>:</td><td>${p2Jabatan}</td></tr>
    </table>
    <p class="indent-p">Dalam hal ini bertindak sebagai penerima BMD berupa barang persediaan, selanjutnya sebagai <b>PIHAK KEDUA</b>.</p>

    <p class="indent-p" style="margin-top:12px;">
      PIHAK PERTAMA telah melakukan serah terima barang BMD pada PIHAK KEDUA berupa barang persediaan, berdasarkan Surat Perintah Penyaluran Barang (SPPB) tanggal <b>${tglFormatPanjang}</b> Nomor: <b>${noSPPB}</b> dengan rincian terlampir
    </p>
    <p class="indent-p">Berita acara serah terima ini dibuat sebagai bukti pengeluaran barang persediaan.</p>

    <div class="ttd-wrap">
      <div class="ttd-col">
        <div><b>PIHAK KEDUA</b></div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">${p2Nama}</div>
        <div>NIP. ${p2NIP}</div>
      </div>
      <div class="ttd-col">
        <div><b>PIHAK PERTAMA</b></div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">${p1Nama}</div>
        <div>NIP. ${p1NIP}</div>
      </div>
    </div>
  </div>

  <!-- ================= HALAMAN 2: LAMPIRAN BAST ================= -->
  <div class="page-break">
    ${kopHtml}

    <div class="lampiran-header">
      <div>LAMPIRAN BAST</div>
      <table>
        <tr><td>No.</td><td>: ${noBAST}</td></tr>
        <tr><td>TANGGAL</td><td>: ${tglFormatUpper}</td></tr>
        <tr><td>PUSKESMAS</td><td>: ${pkm}</td></tr>
        <tr><td>KECAMATAN</td><td>: ${kec}</td></tr>
        <tr><td>KOTA</td><td>: TANGERANG SELATAN</td></tr>
        <tr><td>PROVINSI</td><td>: BANTEN</td></tr>
      </table>
    </div>

    <table class="tbl-lampiran">
      <thead>
        <tr>
          <th style="width:22px;">NO</th>
          <th style="width:92px;">KODE<br>REKENING<br>BARANG</th>
          <th>NAMA OBAT/BARANG</th>
          <th style="width:48px;">TAHUN</th>
          <th style="width:40px;">SATUAN</th>
          <th style="width:68px;">HARGA<br>SATUAN</th>
          <th style="width:38px;">VOLUME</th>
          <th style="width:74px;">JUMLAH HARGA</th>
          <th style="width:38px;">ED</th>
          <th style="width:60px;">NO. BATCH</th>
          <th style="width:34px;">Farmasi</th>
          <th style="width:28px;">PKM</th>
          <th style="width:30px;">KET</th>
        </tr>
        <tr>
          <th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>9</th><th>10</th><th>11</th><th>12</th><th>13</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr>
          <td colspan="7" style="text-align:center; font-weight:bold; font-size:8pt;">TOTAL</td>
          <td style="text-align:right; font-weight:bold; white-space:nowrap;">Rp ${formatRupiah(grandTotal)}</td>
          <td colspan="5"></td>
        </tr>
      </tbody>
    </table>

    <div class="bulan-footer">
      <div>PELAPORAN BULAN: ${lapBulan}</div>
      <div>PERMINTAAN BULAN: ${mintaBulan}</div>
    </div>
    <div class="note-box">Note: Obat/Barang tersebut telah dihitung satu persatu dan dapat diterima dengan baik serta cukup</div>

    <div class="ttd-wrap" style="margin-top:24px; font-size:9.5pt;">
      <div class="ttd-col">
        <div><b>PIHAK KEDUA</b></div>
        <div class="ttd-space" style="height:56px;"></div>
        <div class="ttd-nama">${p2Nama}</div>
        <div>NIP. ${p2NIP}</div>
      </div>
      <div class="ttd-col">
        <div><b>PIHAK PERTAMA</b></div>
        <div class="ttd-space" style="height:56px;"></div>
        <div class="ttd-nama">${p1Nama}</div>
        <div>NIP. ${p1NIP}</div>
      </div>
    </div>
  </div>
</body>
</html>
  `);
  printWin.document.close();
  window.tutupModalBAST();
});
