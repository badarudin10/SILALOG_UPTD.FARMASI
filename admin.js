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

let semuaDataTamu = [];
let semuaDataKonsultasi = [];
let namaPetugasAktif = sessionStorage.getItem('admin_nama_petugas') || '';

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
    else countMenunggu++;
  });

  document.getElementById('statTotalTamu').innerText = semuaDataTamu.length;
  document.getElementById('statMenunggu').innerText = countMenunggu;
  document.getElementById('statDiproses').innerText = countDiproses;
  document.getElementById('statSelesai').innerText = countSelesai;
  document.getElementById('badgeMenungguSidebar').innerText = countMenunggu;

  renderOverviewTamu();
  window.renderSemuaTamu();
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

  const jmlObat = Array.isArray(item.itemsObat) ? item.itemsObat.length : 0;
  const waClean = String(item.kontak || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
  const pesanWaTamu = `Halo *${item.nama}*, status antrian Anda (*${item.nomorAntrian}*) di UPTD Farmasi Tangsel saat ini: *${st}*.`;

  return `
    <div class="bg-slate-50/90 hover:bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 transition shadow-sm">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="space-y-0.5">
          <div class="flex items-center gap-2">
            <span class="bg-[#115e6d] text-white text-[11px] font-black px-2.5 py-0.5 rounded-lg">${item.nomorAntrian || '-'}</span>
            <h4 class="text-xs sm:text-sm font-black text-slate-900 uppercase">${item.nama || 'Tanpa Nama'}</h4>
          </div>
          <p class="text-[11px] text-slate-600"><b>Instansi:</b> ${item.instansi || '-'} • <b>Keperluan:</b> <span class="text-[#115e6d] font-bold">${item.keperluan || '-'}</span></p>
          <p class="text-[10px] text-slate-400">Waktu: ${waktuStr} • Jarak GPS: ${item.jarak || 0}m • Petugas: <b>${item.petugas || '-'}</b></p>
        </div>
        <span class="px-2.5 py-1 rounded-full text-[10px] font-black border uppercase ${badgeClass}">${st}</span>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
        <div class="flex items-center gap-2 text-[10px] text-slate-500 font-bold">
          <span><i class="fas fa-pills text-[#115e6d] mr-1"></i> ${jmlObat} Item Obat</span>
          ${item.fileUrl ? `<span class="text-cyan-700"><i class="fas fa-paperclip mr-1"></i> Ada Lampiran</span>` : ''}
        </div>
        <div class="flex items-center gap-2">
          ${waClean ? `<a href="https://wa.me/${waClean}?text=${encodeURIComponent(pesanWaTamu)}" target="_blank" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition"><i class="fab fa-whatsapp mr-1"></i> Hubungi Tamu</a>` : ''}
          <button onclick="bukaModalProses('${item.id}')" class="px-3.5 py-1.5 rounded-xl bg-[#115e6d] hover:bg-[#0d4a56] text-white text-[11px] font-bold shadow-sm transition">
            <i class="fas fa-pen-to-square mr-1"></i> Proses / Input Obat
          </button>
        </div>
      </div>
    </div>
  `;
}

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
    <td class="p-1.5"><input type="text" class="ob-tahun w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="2026" value="${data.tahun || '2026'}"></td>
    <td class="p-1.5"><input type="text" class="ob-satuan w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="Box/Btl" value="${data.satuan || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-volume w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="10" value="${data.volume || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-ed w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center" placeholder="12/2028" value="${data.ed || ''}"></td>
    <td class="p-1.5"><input type="text" class="ob-batch w-full px-2 py-1.5 rounded-lg admin-input text-[11px] text-center font-mono" placeholder="B1234" value="${data.batch || ''}"></td>
    <td class="p-1.5 text-center"><button type="button" onclick="this.closest('tr').remove()" class="text-rose-500 hover:text-rose-700 p-1"><i class="fas fa-times"></i></button></td>
  `;
  tbody.appendChild(tr);
};

document.getElementById('formUpdateTamu').addEventListener('submit', async (e) => {
  e.preventDefault();
  const docId = document.getElementById('editDocId').value;
  const statusBaru = document.getElementById('editStatus').value;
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
        tahun: tr.querySelector('.ob-tahun').value.trim(),
        satuan: tr.querySelector('.ob-satuan').value.trim(),
        volume: tr.querySelector('.ob-volume').value.trim(),
        ed: tr.querySelector('.ob-ed').value.trim(),
        batch: tr.querySelector('.ob-batch').value.trim()
      });
    }
  });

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
