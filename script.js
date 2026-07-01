// ============ DATA AWAL ============
const DEFAULT_ALTERNATIF = [
  { id:1, kode:'A1', nama:'Ardinata Kos 1B Banyuning', foto:'https://sgp1.digitaloceanspaces.com/www.sewakost.com-69925f5b4547e/listings/09-2025/ad194068/ardinata-kos-1b-platinum-612409276_large.jpg', alamat:'Jl. Pulau Komodo, Gang Jeruk', nilai:[2,1,4,4,4] },
  { id:2, kode:'A2', nama:'Kos Putri Singaraja Br. Tegal', foto:'https://sgp1.digitaloceanspaces.com/www.sewakost.com-69925f5b4547e/listings/05-2023/ad124650/kos-putri-singaraja-br-tegal-450214002_large.jpg', alamat:'Jl. Pahlawan GG. XI', nilai:[3,1,4,3,3] },
  { id:3, kode:'A3', nama:'Kos Bakti Seraga', foto:'https://sgp1.digitaloceanspaces.com/www.sewakost.com-69925f5b4547e/listings/11-2022/ad103259/kos-bakti-seraga-471888187_large.jpg', alamat:'Bakti Seraga sebelah pencucian mobil Auto Murti', nilai:[4,1,2,3,3] },
  { id:4, kode:'A4', nama:'Kos dekat Kampus Undiksha', foto:'https://sgp1.digitaloceanspaces.com/www.sewakost.com-69925f5b4547e/listings/07-2022/ad86666/kamar-kos-dekat-kampus-undiksha-universitas-pe-358762943_large.jpg', alamat:'Jl. Gunung Rinjani, Blok D No.1, Singaraja', nilai:[3,4,3,3,3] },
  { id:5, kode:'A5', nama:'Kost Bali Kharisma', foto:'https://sgp1.digitaloceanspaces.com/www.sewakost.com-69925f5b4547e/listings/09-2020/ad42392/kost-bali-843601317_large.jpg', alamat:'Jl. Toya Anakan V.A, LC 8 Singaraja', nilai:[3,2,5,4,3] },
];

const DEFAULT_KRITERIA = [
  { id:1, kode:'C1', nama:'Harga', tipe:'cost', bobot:3 },
  { id:2, kode:'C2', nama:'Jarak', tipe:'cost', bobot:4 },
  { id:3, kode:'C3', nama:'Fasilitas', tipe:'benefit', bobot:4 },
  { id:4, kode:'C4', nama:'Keamanan', tipe:'benefit', bobot:5 },
  { id:5, kode:'C5', nama:'Kebersihan', tipe:'benefit', bobot:4 },
];

// ============ STORAGE ============
// Naikkan angka ini setiap kali DEFAULT_ALTERNATIF / DEFAULT_KRITERIA di atas diubah,
// supaya data lama di localStorage otomatis di-refresh dengan data default terbaru.
const DATA_VERSION = 3;

function loadData(key, fallback) {
  const savedVersion = localStorage.getItem('kw_data_version');
  if (savedVersion !== String(DATA_VERSION)) {
    // versi berubah -> reset semua data ke default terbaru
    localStorage.setItem('kw_alternatif', JSON.stringify(DEFAULT_ALTERNATIF));
    localStorage.setItem('kw_kriteria', JSON.stringify(DEFAULT_KRITERIA));
    localStorage.setItem('kw_data_version', String(DATA_VERSION));
  }
  const raw = localStorage.getItem(key);
  if (!raw) { localStorage.setItem(key, JSON.stringify(fallback)); return JSON.parse(JSON.stringify(fallback)); }
  try { return JSON.parse(raw); } catch(e) { return JSON.parse(JSON.stringify(fallback)); }
}
function saveData(key, data) { localStorage.setItem(key, JSON.stringify(data)); }

let alternatif = loadData('kw_alternatif', DEFAULT_ALTERNATIF);
let kriteria   = loadData('kw_kriteria', DEFAULT_KRITERIA);

// ============ NAVIGASI ============
let dashboardChartInstance = null;

function goTo(page) {
  document.getElementById('page-welcome').style.display = page === 'welcome' ? 'block' : 'none';
  document.getElementById('app-layout').style.display = page === 'welcome' ? 'none' : 'flex';
  if (page === 'welcome') { window.scrollTo(0,0); return; }

  document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.page === page));

  const titles = {
    dashboard: ['Dashboard','bi-speedometer2'],
    alternatif: ['Data Kost','bi-building'],
    kriteria: ['Bobot Kriteria','bi-sliders'],
    topsis: ['Hitung TOPSIS','bi-lightning-charge-fill'],
  };
  const [title, icon] = titles[page] || ['Dashboard','bi-speedometer2'];
  document.getElementById('pageTitle').innerHTML = `<i class="bi ${icon} text-primary me-2"></i>${title}`;

  const renderers = { dashboard: renderDashboard, alternatif: renderAlternatif, kriteria: renderKriteria, topsis: renderTopsisInput };
  try {
    renderers[page]();
  } catch (err) {
    console.error('Gagal render halaman "' + page + '":', err);
    document.getElementById('contentArea').innerHTML =
      `<div class="alert alert-danger">Terjadi kesalahan saat memuat halaman. Coba refresh (Ctrl+Shift+R). Detail: ${err.message}</div>`;
  }
  window.scrollTo(0,0);
}

document.getElementById('app-layout').style.display = 'flex';
document.getElementById('app-layout').style.display = 'none';

// ============ TOPSIS ENGINE ============
function hitungTopsis() {
  const n = alternatif.length, p = kriteria.length;
  const mat = alternatif.map(a => a.nilai.slice(0, p));

  const totalBobot = kriteria.reduce((s,k) => s + Number(k.bobot), 0);
  const w = kriteria.map(k => k.bobot / totalBobot);

  const sqSum = Array(p).fill(0);
  for (let j=0;j<p;j++) for (let i=0;i<n;i++) sqSum[j] += mat[i][j]**2;

  const R = mat.map(row => row.map((v,j) => sqSum[j] > 0 ? v/Math.sqrt(sqSum[j]) : 0));
  const Y = R.map(row => row.map((v,j) => v*w[j]));

  const Apos=[], Aneg=[];
  for (let j=0;j<p;j++) {
    const col = Y.map(r=>r[j]);
    if (kriteria[j].tipe==='cost') { Apos.push(Math.min(...col)); Aneg.push(Math.max(...col)); }
    else { Apos.push(Math.max(...col)); Aneg.push(Math.min(...col)); }
  }

  const Dpos=[], Dneg=[], V=[];
  for (let i=0;i<n;i++) {
    const dp = Math.sqrt(Y[i].reduce((s,v,j)=>s+(v-Apos[j])**2,0));
    const dn = Math.sqrt(Y[i].reduce((s,v,j)=>s+(v-Aneg[j])**2,0));
    Dpos.push(dp); Dneg.push(dn);
    V.push((dp+dn)>0 ? dn/(dp+dn) : 0);
  }

  const ranking = alternatif.map((_,i)=>i).sort((a,b)=>V[b]-V[a]);
  return { w,R,Y,Apos,Aneg,Dpos,Dneg,V,ranking };
}

// ============ DASHBOARD ============
function renderDashboard() {
  const statAltEl = document.getElementById('statAlt');
  const statKritEl = document.getElementById('statKrit');
  if (statAltEl) statAltEl.textContent = alternatif.length;
  if (statKritEl) statKritEl.textContent = kriteria.length;

  const costCount = kriteria.filter(k=>k.tipe==='cost').length;
  const benefitCount = kriteria.filter(k=>k.tipe==='benefit').length;

  const icons = { Harga:'💰', Jarak:'📍', Fasilitas:'🛋️', Keamanan:'🔒', Kebersihan:'✨' };
  const insight = kriteria.map((k,j) => {
    let best=null, bestVal=null;
    alternatif.forEach(a => {
      const val = a.nilai[j] ?? 3;
      const isBetter = k.tipe==='cost' ? (bestVal===null||val<bestVal) : (bestVal===null||val>bestVal);
      if (isBetter) { bestVal=val; best=a; }
    });
    return { kriteria:k, kost:best };
  });

  document.getElementById('contentArea').innerHTML = `
    <div class="row g-3 mb-4">
      <div class="col-md-4"><div class="stat-card" style="background:linear-gradient(135deg,#2c4a6e,#4f94cd)">
        <p>Total Alternatif Kost</p><h3>${alternatif.length}</h3><i class="bi bi-building icon"></i></div></div>
      <div class="col-md-4"><div class="stat-card" style="background:linear-gradient(135deg,#37474f,#607d8b)">
        <p>Total Kriteria</p><h3>${kriteria.length}</h3><i class="bi bi-sliders icon"></i></div></div>
      <div class="col-md-4"><div class="stat-card" style="background:linear-gradient(135deg,#bf360c,#e64a19)">
        <p>Metode</p><h3 style="font-size:1.4rem">TOPSIS</h3><i class="bi bi-calculator icon"></i></div></div>
    </div>

    <div class="row g-3">
      <div class="col-md-5">
        <div class="card h-100"><div class="card-header"><i class="bi bi-pie-chart-fill text-primary me-2"></i>Komposisi Tipe Kriteria</div>
          <div class="card-body d-flex flex-column align-items-center">
            <div style="width:180px;height:180px"><canvas id="chartPie"></canvas></div>
            <div class="d-flex gap-4 mt-3">
              <div class="text-center"><span style="width:12px;height:12px;background:#bf360c;display:inline-block;border-radius:3px"></span> Cost <div class="fw-bold fs-5">${costCount}</div></div>
              <div class="text-center"><span style="width:12px;height:12px;background:#4f94cd;display:inline-block;border-radius:3px"></span> Benefit <div class="fw-bold fs-5">${benefitCount}</div></div>
            </div>
            <p class="text-muted small text-center mt-3 mb-0">Kriteria <strong>Cost</strong> dinilai semakin kecil semakin baik, <strong>Benefit</strong> semakin besar semakin baik</p>
          </div>
        </div>
      </div>
      <div class="col-md-7">
        <div class="card h-100"><div class="card-header"><i class="bi bi-stars text-warning me-2"></i>Insight Cepat per Kriteria</div>
          <div class="card-body">
            <div class="d-flex flex-column gap-2">
              ${insight.map(it => `
                <div class="d-flex align-items-center gap-3 p-3 rounded" style="background:#f8f9fa;border-left:4px solid ${it.kriteria.tipe==='cost'?'#ef5350':'#66bb6a'}">
                  <div style="font-size:1.5rem">${icons[it.kriteria.nama]||'⭐'}</div>
                  <div class="flex-grow-1">
                    <div class="text-muted small">Terbaik untuk ${it.kriteria.nama}</div>
                    <div class="fw-bold">${it.kost?.kode||'-'} – ${it.kost?.nama||'-'}</div>
                  </div>
                  <span class="badge-${it.kriteria.tipe}">${it.kriteria.tipe.toUpperCase()}</span>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-3"><div class="card-body py-4">
      <h6 class="fw-bold mb-4 text-center">Mulai Gunakan KostWise dalam 3 Langkah</h6>
      <div class="row g-3 text-center">
        <div class="col-md-4"><div class="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2" style="width:56px;height:56px;background:#e3f2fd;color:#1565c0;font-size:1.5rem"><i class="bi bi-building"></i></div>
          <div class="fw-semibold">1. Cek Data Kost</div><p class="text-muted small mb-2">Lihat & kelola alternatif kost</p><a href="#" onclick="goTo('alternatif')">Lihat Data Kost →</a></div>
        <div class="col-md-4"><div class="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2" style="width:56px;height:56px;background:#e8f5e9;color:#2e7d32;font-size:1.5rem"><i class="bi bi-sliders"></i></div>
          <div class="fw-semibold">2. Atur Bobot Kriteria</div><p class="text-muted small mb-2">Sesuaikan prioritas</p><a href="#" onclick="goTo('kriteria')">Atur Bobot →</a></div>
        <div class="col-md-4"><div class="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2" style="width:56px;height:56px;background:#fff3e0;color:#e65100;font-size:1.5rem"><i class="bi bi-lightning-charge-fill"></i></div>
          <div class="fw-semibold">3. Hitung Ranking</div><p class="text-muted small mb-2">Dapatkan rekomendasi</p><a href="#" onclick="goTo('topsis')">Hitung Sekarang →</a></div>
      </div>
    </div></div>
    <div class="text-center text-muted small mt-3 mb-2"><i class="bi bi-mortarboard-fill me-1"></i> KostWise — SPK TOPSIS</div>
  `;

  if (dashboardChartInstance) {
    dashboardChartInstance.destroy();
    dashboardChartInstance = null;
  }
  const chartEl = document.getElementById('chartPie');
  if (chartEl) {
    dashboardChartInstance = new Chart(chartEl, {
      type:'doughnut',
      data:{ labels:['Cost','Benefit'], datasets:[{ data:[costCount,benefitCount], backgroundColor:['#bf360c','#4f94cd'], borderWidth:0 }] },
      options:{ plugins:{legend:{display:false}}, cutout:'65%' }
    });
  }
}

// ============ DATA ALTERNATIF ============
function renderAlternatif() {
  document.getElementById('contentArea').innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5 class="fw-bold mb-0">🏘️ Data Alternatif (Kost)</h5>
      <button class="btn btn-primary btn-sm px-4" onclick="bukaModalAlt()">+ Tambah Alternatif</button>
    </div>
    <input type="text" id="searchKost" class="form-control mb-3" style="max-width:400px" placeholder="🔍 Cari kost..." onkeyup="filterKost()">
    <div class="row g-4" id="kostGrid"></div>
  `;
  renderKostGrid();
}
function renderKostGrid() {
  document.getElementById('kostGrid').innerHTML = alternatif.map(a => `
    <div class="col-md-6 col-lg-4 kost-item" data-nama="${a.nama.toLowerCase()}" data-kode="${a.kode.toLowerCase()}">
      <div class="kost-card">
        ${a.foto ? `<img src="${a.foto}" alt="${a.nama}">` : `<div style="height:190px;background:#eee;display:flex;align-items:center;justify-content:center;font-size:3rem">🏠</div>`}
        <div class="body">
          <div class="d-flex align-items-center gap-2 mb-1"><span class="badge bg-primary">${a.kode}</span><span class="fw-bold">${a.nama}</span></div>
          ${a.alamat ? `<p class="text-muted small mb-2"><i class="bi bi-geo-alt-fill text-danger me-1"></i>${a.alamat}</p>` : ''}
          <div class="d-flex gap-2">
            <button class="btn btn-warning btn-sm flex-grow-1" onclick="bukaModalAlt(${a.id})">✏️ Edit</button>
            <button class="btn btn-danger btn-sm flex-grow-1" onclick="hapusAlternatif(${a.id})">🗑️ Hapus</button>
          </div>
        </div>
      </div>
    </div>`).join('') || `<div class="col-12 text-center text-muted py-5">Belum ada data.</div>`;
}
function filterKost() {
  const kw = document.getElementById('searchKost').value.toLowerCase();
  document.querySelectorAll('.kost-item').forEach(el => {
    el.style.display = (el.dataset.nama.includes(kw) || el.dataset.kode.includes(kw)) ? '' : 'none';
  });
}
function bukaModalAlt(id) {
  const modal = new bootstrap.Modal(document.getElementById('modalAlternatif'));
  const item = alternatif.find(a=>a.id===id);
  document.getElementById('modalAltTitle').textContent = item ? 'Edit Alternatif' : 'Tambah Alternatif';
  document.getElementById('altId').value = id || '';
  document.getElementById('altKode').value = item?.kode || '';
  document.getElementById('altNama').value = item?.nama || '';
  document.getElementById('altFoto').value = item?.foto || '';
  document.getElementById('altAlamat').value = item?.alamat || '';
  const nilai = item?.nilai || [3,3,3,3,3];
  ['C1','C2','C3','C4','C5'].forEach((c,i)=> document.getElementById('alt'+c).value = nilai[i]);
  modal.show();
}
function simpanAlternatif() {
  const id = document.getElementById('altId').value;
  const kode = document.getElementById('altKode').value.trim();
  const nama = document.getElementById('altNama').value.trim();
  if (!kode || !nama) { alert('Kode dan Nama wajib diisi'); return; }
  const nilai = ['C1','C2','C3','C4','C5'].map(c => Number(document.getElementById('alt'+c).value));
  const data = { kode, nama, foto: document.getElementById('altFoto').value.trim(), alamat: document.getElementById('altAlamat').value.trim(), nilai };

  if (id) {
    const idx = alternatif.findIndex(a=>a.id==id);
    alternatif[idx] = { ...alternatif[idx], ...data };
  } else {
    const newId = alternatif.length ? Math.max(...alternatif.map(a=>a.id))+1 : 1;
    alternatif.push({ id:newId, ...data });
  }
  saveData('kw_alternatif', alternatif);
  bootstrap.Modal.getInstance(document.getElementById('modalAlternatif')).hide();
  renderKostGrid();
}
function hapusAlternatif(id) {
  const item = alternatif.find(a=>a.id===id);
  if (!confirm(`Hapus ${item.nama}?`)) return;
  alternatif = alternatif.filter(a=>a.id!==id);
  saveData('kw_alternatif', alternatif);
  renderKostGrid();
}

// ============ BOBOT KRITERIA ============
function renderKriteria() {
  document.getElementById('contentArea').innerHTML = `
    <div class="d-flex justify-content-between align-items-start mb-4">
      <div><h5 class="fw-bold mb-1">📊 Bobot Kriteria</h5><p class="text-muted mb-0 small">Kelola data kriteria untuk perhitungan TOPSIS</p></div>
      <button class="btn btn-primary px-4" onclick="bukaModalKrit()">+ Tambah Kriteria</button>
    </div>
    <div class="card"><div class="card-header">Daftar Kriteria</div>
      <div class="card-body p-0"><table class="tbl">
        <thead><tr><th>#</th><th>Kode</th><th>Nama Kriteria</th><th>Tipe</th><th>Bobot</th><th>Aksi</th></tr></thead>
        <tbody id="kritTbody"></tbody>
      </table></div>
    </div>
    <div class="row g-3 mt-1" id="kritStats"></div>
  `;
  renderKritTable();
}
function renderKritTable() {
  document.getElementById('kritTbody').innerHTML = kriteria.map((k,i) => `
    <tr>
      <td class="text-muted">${i+1}</td>
      <td><span class="badge bg-dark px-3 py-2">${k.kode}</span></td>
      <td class="fw-semibold text-start">${k.nama}</td>
      <td><span class="badge-${k.tipe}">${k.tipe.toUpperCase()}</span></td>
      <td><span class="fw-bold fs-5" style="color:#243447">${k.bobot}</span></td>
      <td>
        <button class="btn btn-warning btn-sm me-1" onclick="bukaModalKrit(${k.id})">✏️ Edit</button>
        <button class="btn btn-danger btn-sm" onclick="hapusKriteria(${k.id})">🗑️ Hapus</button>
      </td>
    </tr>`).join('') || `<tr><td colspan="6" class="text-center text-muted py-4">Belum ada data.</td></tr>`;

  const cost = kriteria.filter(k=>k.tipe==='cost').length;
  const benefit = kriteria.filter(k=>k.tipe==='benefit').length;
  const totalBobot = kriteria.reduce((s,k)=>s+Number(k.bobot),0);
  document.getElementById('kritStats').innerHTML = `
    <div class="col-md-3"><div class="card text-center py-3"><div class="fw-bold fs-3" style="color:#243447">${kriteria.length}</div><div class="text-muted small">Total Kriteria</div></div></div>
    <div class="col-md-3"><div class="card text-center py-3"><div class="fw-bold fs-3" style="color:#c62828">${cost}</div><div class="text-muted small">Cost</div></div></div>
    <div class="col-md-3"><div class="card text-center py-3"><div class="fw-bold fs-3" style="color:#2e7d32">${benefit}</div><div class="text-muted small">Benefit</div></div></div>
    <div class="col-md-3"><div class="card text-center py-3"><div class="fw-bold fs-3" style="color:#e65100">${totalBobot}</div><div class="text-muted small">Total Bobot</div></div></div>
  `;
}
function bukaModalKrit(id) {
  const modal = new bootstrap.Modal(document.getElementById('modalKriteria'));
  const item = kriteria.find(k=>k.id===id);
  document.getElementById('modalKritTitle').textContent = item ? 'Edit Kriteria' : 'Tambah Kriteria';
  document.getElementById('kritId').value = id || '';
  document.getElementById('kritKode').value = item?.kode || '';
  document.getElementById('kritNama').value = item?.nama || '';
  document.getElementById('kritTipe').value = item?.tipe || 'benefit';
  document.getElementById('kritBobot').value = item?.bobot || 3;
  modal.show();
}
function simpanKriteria() {
  const id = document.getElementById('kritId').value;
  const kode = document.getElementById('kritKode').value.trim();
  const nama = document.getElementById('kritNama').value.trim();
  if (!kode || !nama) { alert('Kode dan Nama wajib diisi'); return; }
  const data = { kode, nama, tipe: document.getElementById('kritTipe').value, bobot: Number(document.getElementById('kritBobot').value) };

  if (id) {
    const idx = kriteria.findIndex(k=>k.id==id);
    kriteria[idx] = { ...kriteria[idx], ...data };
  } else {
    const newId = kriteria.length ? Math.max(...kriteria.map(k=>k.id))+1 : 1;
    kriteria.push({ id:newId, ...data });
    // beri nilai default 3 di semua alternatif untuk kriteria baru
    alternatif.forEach(a => { while (a.nilai.length < kriteria.length) a.nilai.push(3); });
    saveData('kw_alternatif', alternatif);
  }
  saveData('kw_kriteria', kriteria);
  bootstrap.Modal.getInstance(document.getElementById('modalKriteria')).hide();
  renderKritTable();
}
function hapusKriteria(id) {
  const item = kriteria.find(k=>k.id===id);
  if (!confirm(`Hapus kriteria ${item.nama}?`)) return;
  const idx = kriteria.findIndex(k=>k.id===id);
  kriteria = kriteria.filter(k=>k.id!==id);
  alternatif.forEach(a => a.nilai.splice(idx,1));
  saveData('kw_kriteria', kriteria);
  saveData('kw_alternatif', alternatif);
  renderKritTable();
}

// ============ HITUNG TOPSIS ============
function renderTopsisInput() {
  if (alternatif.length===0 || kriteria.length===0) {
    document.getElementById('contentArea').innerHTML = `<div class="alert alert-warning">⚠️ Data alternatif atau kriteria masih kosong.</div>`;
    return;
  }
  document.getElementById('contentArea').innerHTML = `
    <h5 class="fw-bold mb-3">⚡ Perhitungan TOPSIS</h5>
    <div class="card"><div class="card-header">📋 Input Nilai Matriks Keputusan (1–5)</div>
      <div class="card-body">
        <div style="overflow-x:auto"><table class="tbl">
          <thead><tr><th>Alternatif</th>${kriteria.map(k=>`<th>${k.kode}<br><small>${k.nama}</small><br><span class="badge-${k.tipe}">${k.tipe}|w=${k.bobot}</span></th>`).join('')}</tr></thead>
          <tbody>
            ${alternatif.map((a,i)=>`
              <tr>
                <td class="text-start fw-semibold">${a.kode} – ${a.nama}</td>
                ${kriteria.map((k,j)=>`<td><input type="number" class="form-control form-control-sm text-center mx-auto" style="width:65px" min="1" max="5" value="${a.nilai[j]??3}" onchange="alternatif[${i}].nilai[${j}]=+this.value"></td>`).join('')}
              </tr>`).join('')}
          </tbody>
        </table></div>
        <button class="btn btn-primary mt-2" onclick="saveData('kw_alternatif',alternatif); prosesTopsis()">▶ Hitung TOPSIS</button>
      </div>
    </div>
    <div id="hasilTopsis"></div>
  `;
}

function prosesTopsis() {
  const h = hitungTopsis();
  const ket = ['🥇 Terbaik','🥈 Baik','🥉 Baik','Cukup','Kurang'];

  let html = `
    <div class="card mt-4"><div class="card-header" style="background:#e8f5e9">🏆 Hasil Ranking Akhir</div>
      <div class="card-body p-0"><table class="tbl">
        <thead><tr><th>Ranking</th><th>Kode</th><th>Nama Kost</th><th>Nilai V</th><th>Status</th></tr></thead>
        <tbody>
        ${h.ranking.map((i,urut) => `
          <tr class="${urut===0?'rank-1':''}">
            <td>${urut+1}</td><td>${alternatif[i].kode}</td>
            <td class="text-start">${alternatif[i].nama}</td>
            <td class="fw-bold">${h.V[i].toFixed(4)}</td>
            <td>${ket[urut]||'-'}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>

    <div class="card mt-3"><div class="card-header">Matriks Ternormalisasi (R)</div>
      <div class="card-body p-0" style="overflow-x:auto"><table class="tbl">
        <thead><tr><th>Alt</th>${kriteria.map(k=>`<th>${k.kode}</th>`).join('')}</tr></thead>
        <tbody>${alternatif.map((a,i)=>`<tr><td>${a.kode}</td>${h.R[i].map(v=>`<td>${v.toFixed(4)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </div>

    <div class="card mt-3"><div class="card-header">Matriks Terbobot (Y)</div>
      <div class="card-body p-0" style="overflow-x:auto"><table class="tbl">
        <thead><tr><th>Alt</th>${kriteria.map(k=>`<th>${k.kode}</th>`).join('')}</tr></thead>
        <tbody>${alternatif.map((a,i)=>`<tr><td>${a.kode}</td>${h.Y[i].map(v=>`<td>${v.toFixed(4)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </div>

    <div class="card mt-3"><div class="card-header">Solusi Ideal A⁺ dan A⁻</div>
      <div class="card-body p-0" style="overflow-x:auto"><table class="tbl">
        <thead><tr><th></th>${kriteria.map(k=>`<th>${k.kode}</th>`).join('')}</tr></thead>
        <tbody>
          <tr><td class="fw-bold text-success">A⁺</td>${h.Apos.map(v=>`<td>${v.toFixed(4)}</td>`).join('')}</tr>
          <tr><td class="fw-bold text-danger">A⁻</td>${h.Aneg.map(v=>`<td>${v.toFixed(4)}</td>`).join('')}</tr>
        </tbody>
      </table></div>
    </div>

    <div class="card mt-3"><div class="card-header">Jarak D⁺, D⁻ & Nilai Preferensi V</div>
      <div class="card-body p-0"><table class="tbl">
        <thead><tr><th>Alt</th><th>D⁺</th><th>D⁻</th><th>V</th></tr></thead>
        <tbody>${alternatif.map((a,i)=>`<tr><td>${a.kode}</td><td>${h.Dpos[i].toFixed(4)}</td><td>${h.Dneg[i].toFixed(4)}</td><td class="fw-bold">${h.V[i].toFixed(4)}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>

    <div class="d-flex gap-2 mt-3 mb-4">
      <button class="btn btn-success" onclick="exportExcel()"><i class="bi bi-file-earmark-excel-fill me-1"></i> Export Excel (CSV)</button>
      <button class="btn btn-danger" onclick="window.print()"><i class="bi bi-file-earmark-pdf-fill me-1"></i> Export / Print PDF</button>
    </div>
  `;
  document.getElementById('hasilTopsis').innerHTML = html;
  document.getElementById('hasilTopsis').scrollIntoView({behavior:'smooth'});
}

function exportExcel() {
  const h = hitungTopsis();
  let csv = 'Ranking,Kode,Nama Kost,Nilai Preferensi (V),Status\n';
  const ket = ['Sangat Baik','Baik','Baik','Cukup','Kurang'];
  h.ranking.forEach((i,urut) => {
    csv += `${urut+1},${alternatif[i].kode},"${alternatif[i].nama}",${h.V[i].toFixed(4)},${ket[urut]||'-'}\n`;
  });
  const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'hasil-topsis-kostwise.csv';
  link.click();
}

// ============ NAVBAR SCROLL EFFECT (welcome page) ============
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  if (window.scrollY > 50) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ============ SMOOTH SCROLL ke #fitur ============
document.addEventListener('DOMContentLoaded', () => {
  const linkFitur = document.querySelector('a[href="#fitur"]');
  if (linkFitur) {
    linkFitur.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById('fitur').scrollIntoView({ behavior:'smooth' });
    });
  }
});

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
  goTo('welcome');
});