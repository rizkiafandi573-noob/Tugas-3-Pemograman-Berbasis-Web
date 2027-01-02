/*
 * app.js — tampilan dan interaksi.
 * Alurnya: buka situs → (login bila online) → ambil data → hitung status → tampilkan.
 * Setiap perubahan disimpan lewat "store" (lokal atau Supabase), lalu tampilan diperbarui.
 */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const store = window.createStore();
  const state = { batches: [], inspections: [], filter: 'semua', settings: store.getSettings(), editId: null, inspectId: null, importRows: [] };

  // ---------- Bantuan kecil ----------
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /** Tombol sibuk: teks diganti animasi 3 titik (Bounce) dan tombol dimatikan. */
  async function busy(btn, fn) {
    if (btn.disabled) return;
    btn.disabled = true; btn.classList.add('busy');
    try { return await fn(); } finally { btn.disabled = false; btn.classList.remove('busy'); }
  }

  function pageLoading(on) { $('#pageLoader').hidden = !on; }

  function enrich(b) {
    const days = Logic.daysLeft(b.tgl_kedaluwarsa);
    return Object.assign({}, b, { sisa: days, status: Logic.statusOf(days, state.settings) });
  }

  function lastInspection(id) {
    return state.inspections.filter(i => i.batch_id === id)
      .sort((a, b) => String(b.diperiksa_pada).localeCompare(String(a.diperiksa_pada)))[0];
  }

  function lokasi(b) { return [b.area, b.rak, b.slot].filter(Boolean).join(' / ') || '—'; }
  function sisaText(d) { return d < 0 ? 'lewat ' + -d + ' hari' : d === 0 ? 'hari ini' : d + ' hari'; }

  // ---------- Tampilan ----------
  function renderCards(list) {
    const count = { semua: list.length, aman: 0, peringatan: 0, kritis: 0, kedaluwarsa: 0 };
    list.forEach(b => count[b.status]++);
    const items = [['semua', 'Semua'], ['kedaluwarsa', 'Kedaluwarsa'], ['kritis', 'Kritis'], ['peringatan', 'Peringatan'], ['aman', 'Aman']];
    $('#cards').innerHTML = items.map(([k, l]) =>
      `<button class="card ${k} ${state.filter === k ? 'on' : ''}" data-filter="${k}" aria-pressed="${state.filter === k}">
         <span class="num">${count[k]}</span><span>${l}</span></button>`).join('');
  }

  function renderAreas() {
    const sel = $('#areaFilter'), cur = sel.value;
    const areas = [...new Set(state.batches.map(b => b.area).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">Semua area</option>' + areas.map(a => `<option ${a === cur ? 'selected' : ''}>${esc(a)}</option>`).join('');
  }

  function render() {
    const all = state.batches.map(enrich);
    renderCards(all);
    renderAreas();
    const q = $('#search').value.trim().toLowerCase();
    const area = $('#areaFilter').value;
    let list = all.filter(b =>
      (state.filter === 'semua' || b.status === state.filter) &&
      (!area || b.area === area) &&
      (!q || [b.nama, b.sku, b.barcode, b.nomor_batch, b.kategori, lokasi(b)].join(' ').toLowerCase().includes(q)));
    const sort = $('#sort').value;
    list.sort(sort === 'nama' ? (a, b) => a.nama.localeCompare(b.nama) || a.sisa - b.sisa
      : sort === 'lokasi' ? (a, b) => lokasi(a).localeCompare(lokasi(b)) || a.sisa - b.sisa
      : (a, b) => a.sisa - b.sisa);

    $('#rows').innerHTML = list.map(b => {
      const ins = lastInspection(b.id);
      const st = Logic.STATUS[b.status];
      return `<tr data-id="${esc(b.id)}">
        <td data-label="Barang"><b>${esc(b.nama)}</b><br><span class="muted small">${esc(b.sku || '')} ${b.barcode ? '· ' + esc(b.barcode) : ''}</span></td>
        <td data-label="Batch">${esc(b.nomor_batch)}</td>
        <td data-label="Kedaluwarsa">${Logic.formatDate(b.tgl_kedaluwarsa)}</td>
        <td data-label="Sisa">${sisaText(b.sisa)}</td>
        <td data-label="Jumlah">${b.jumlah}</td>
        <td data-label="Lokasi">${esc(lokasi(b))}</td>
        <td data-label="Status"><span class="pill ${st.cls}">${st.label}</span></td>
        <td data-label="Pemeriksaan">${ins ? `<span class="pill ${ins.hasil === 'Sesuai' ? 'ok' : 'warn'}">${esc(ins.hasil)}</span>` : '<span class="muted small">Belum</span>'}</td>
        <td class="row-actions">
          <button class="btn small" data-act="inspect">Periksa</button>
          <button class="btn small ghost" data-act="edit">Ubah</button>
          <button class="btn small ghost danger" data-act="delete">Hapus</button>
        </td></tr>`;
    }).join('');
    $('#empty').hidden = list.length > 0;
    $('#sampleBanner').hidden = !state.batches.some(b => b.contoh);
  }

  async function reload() {
    try {
      const [b, i] = await Promise.all([store.listBatches(), store.listInspections()]);
      state.batches = b; state.inspections = i;
      render();
    } catch (e) { toast(e.message); }
  }

  // ---------- Scan ----------
  function showScan(code) {
    const box = $('#scanResult');
    if (!code) { box.innerHTML = ''; return; }
    const found = state.batches.filter(b => b.barcode === code).map(enrich).sort((a, b) => a.sisa - b.sisa);
    if (!found.length) {
      box.innerHTML = `<div class="scan-box none"><p>Barcode <b>${esc(code)}</b> belum terdaftar.</p>
        <button class="btn primary small" id="btnRegister">Daftarkan barang ini</button></div>`;
      $('#btnRegister').onclick = () => openBatch(null, { barcode: code });
      return;
    }
    box.innerHTML = `<div class="scan-box"><p><b>${esc(found[0].nama)}</b> · ${found.length} batch</p>
      <ul>${found.map(b => `<li><span class="pill ${b.status}">${Logic.STATUS[b.status].label}</span>
        Batch <b>${esc(b.nomor_batch)}</b> · exp ${Logic.formatDate(b.tgl_kedaluwarsa)} (${sisaText(b.sisa)}) · ${b.jumlah} pcs · ${esc(lokasi(b))}
        <button class="btn small" data-inspect="${esc(b.id)}">Periksa</button></li>`).join('')}</ul></div>`;
  }

  $('#scanForm').addEventListener('submit', e => {
    e.preventDefault();
    const code = $('#scanInput').value.replace(/[\u0000-\u001f]/g, '').trim();
    showScan(code);
    $('#scanInput').select();
  });
  $('#scanResult').addEventListener('click', e => {
    const id = e.target.dataset.inspect; if (id) openInspect(id);
  });

  // Kamera
  const dlgCam = $('#dlgCamera'), video = $('#video');
  $('#btnCamera').onclick = () => {
    $('#cameraMsg').textContent = 'Arahkan kamera ke barcode.';
    dlgCam.classList.remove('error');
    dlgCam.showModal();
    CameraScanner.start(video, code => {
      dlgCam.close();
      $('#scanInput').value = code;
      showScan(code);
      toast('Barcode terbaca: ' + code);
    }, msg => { $('#cameraMsg').textContent = msg; dlgCam.classList.add('error'); });
  };
  $('#btnCameraClose').onclick = () => dlgCam.close();
  dlgCam.addEventListener('close', () => CameraScanner.stop(video));
  dlgCam.addEventListener('click', e => { if (e.target === dlgCam) dlgCam.close(); });

  // ---------- Tambah / ubah ----------
  const dlgBatch = $('#dlgBatch'), fBatch = $('#batchForm');
  function openBatch(id, preset) {
    state.editId = id;
    fBatch.reset(); $('#batchError').textContent = '';
    const b = id ? state.batches.find(x => x.id === id) : preset || {};
    $('#batchTitle').textContent = id ? 'Ubah batch' : 'Tambah batch';
    Logic.CSV_COLUMNS.forEach(k => { if (fBatch.elements[k] && b[k] != null) fBatch.elements[k].value = b[k]; });
    dlgBatch.showModal();
  }
  $('#btnAdd').onclick = () => openBatch(null);

  fBatch.addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    e.preventDefault();
    const { data, errors } = Logic.validateBatch(Object.fromEntries(new FormData(fBatch)));
    if (!errors.length && Logic.findDuplicate(state.batches, data, state.editId)) errors.push('Batch ini sudah ada (barang dan nomor batch sama).');
    if (errors.length) { $('#batchError').textContent = errors.join(' '); return; }
    busy($('#btnSaveBatch'), async () => {
      try {
        if (state.editId) await store.updateBatch(state.editId, data);
        else await store.addBatch(data);
        dlgBatch.close(); toast('Tersimpan.');
        await reload();
        if ($('#scanInput').value) showScan($('#scanInput').value.trim());
      } catch (err) { $('#batchError').textContent = err.message; }
    });
  });

  // ---------- Pemeriksaan ----------
  const dlgIns = $('#dlgInspect'), fIns = $('#inspectForm');
  function openInspect(id) {
    const b = enrich(state.batches.find(x => x.id === id));
    state.inspectId = id;
    fIns.reset(); $('#inspectError').textContent = '';
    $('#inspectInfo').innerHTML = `<b>${esc(b.nama)}</b> · batch ${esc(b.nomor_batch)}<br>
      Sistem: ${b.jumlah} pcs · exp ${Logic.formatDate(b.tgl_kedaluwarsa)} · ${esc(lokasi(b))}`;
    const hist = state.inspections.filter(i => i.batch_id === id)
      .sort((a, c) => String(c.diperiksa_pada).localeCompare(String(a.diperiksa_pada)));
    $('#inspectHistory').innerHTML = hist.length ? hist.map(i => `<li>${new Date(i.diperiksa_pada).toLocaleString('id-ID')} —
      <b>${esc(i.hasil)}</b> · fisik ${i.jumlah_fisik}${i.tgl_fisik ? ' · tgl ' + Logic.formatDate(i.tgl_fisik) : ''}${i.catatan ? ' · ' + esc(i.catatan) : ''}</li>`).join('')
      : '<li class="muted">Belum pernah diperiksa.</li>';
    dlgIns.showModal();
  }

  fIns.addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    e.preventDefault();
    const b = state.batches.find(x => x.id === state.inspectId);
    const fd = Object.fromEntries(new FormData(fIns));
    const qty = Number(fd.jumlah_fisik);
    if (!Number.isInteger(qty) || qty < 0) { $('#inspectError').textContent = 'Jumlah fisik harus bilangan bulat 0 atau lebih.'; return; }
    const tgl = fd.tgl_fisik ? Logic.parseDate(fd.tgl_fisik) : '';
    const hasil = Logic.inspectionResult(b, qty, tgl).join(', ');
    busy($('#btnSaveInspect'), async () => {
      try {
        await store.addInspection({ batch_id: b.id, jumlah_fisik: qty, tgl_fisik: tgl, hasil, catatan: fd.catatan.trim() });
        dlgIns.close(); toast('Hasil: ' + hasil + '. Stok di sistem tidak diubah.');
        await reload();
      } catch (err) { $('#inspectError').textContent = err.message; }
    });
  });

  // ---------- Tabel: klik tombol ----------
  $('#rows').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn) return;
    const id = btn.closest('tr').dataset.id;
    if (btn.dataset.act === 'edit') openBatch(id);
    if (btn.dataset.act === 'inspect') openInspect(id);
    if (btn.dataset.act === 'delete') {
      if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm'); btn.textContent = 'Yakin?';
        setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = 'Hapus'; }, 3000);
        return;
      }
      busy(btn, async () => {
        try { await store.deleteBatch(id); toast('Batch dihapus.'); await reload(); } catch (err) { toast(err.message); }
      });
    }
  });

  $('#cards').addEventListener('click', e => {
    const c = e.target.closest('[data-filter]'); if (!c) return;
    state.filter = c.dataset.filter; render();
  });
  ['#search', '#areaFilter', '#sort'].forEach(s => $(s).addEventListener('input', render));

  $('#btnClearSample').onclick = async () => { await store.clearSamples(); await reload(); toast('Data contoh dihapus.'); };

  // ---------- Impor ----------
  const dlgImp = $('#dlgImport');
  $('#btnImport').onclick = () => {
    $('#importForm').reset(); $('#importPreview').innerHTML = ''; $('#btnDoImport').disabled = true; state.importRows = [];
    dlgImp.showModal();
  };
  $('#importFile').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    const text = await file.text();
    const r = Logic.prepareImport(Logic.parseCSV(text), state.batches);
    state.importRows = r.valid;
    $('#importPreview').innerHTML = `<p><b>${r.valid.length}</b> baris siap diimpor · <b>${r.errors.length}</b> baris ditolak</p>` +
      (r.errors.length ? `<ul class="errors">${r.errors.slice(0, 50).map(x => `<li>Baris ${x.line}: ${esc(x.msg)}</li>`).join('')}</ul>` : '') +
      (r.valid.length ? `<table class="mini"><tr><th>Nama</th><th>Batch</th><th>Exp</th><th>Jml</th></tr>${r.valid.slice(0, 10).map(b =>
        `<tr><td>${esc(b.nama)}</td><td>${esc(b.nomor_batch)}</td><td>${Logic.formatDate(b.tgl_kedaluwarsa)}</td><td>${b.jumlah}</td></tr>`).join('')}</table>` : '');
    $('#btnDoImport').disabled = !r.valid.length;
  });
  $('#importForm').addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    e.preventDefault();
    busy($('#btnDoImport'), async () => {
      try {
        await store.addMany(state.importRows);
        dlgImp.close(); toast(state.importRows.length + ' batch diimpor.');
        await reload();
      } catch (err) { $('#importPreview').insertAdjacentHTML('afterbegin', `<p class="error">${esc(err.message)}</p>`); }
    });
  });
  $('#linkTemplate').onclick = e => {
    e.preventDefault();
    download('contoh-impor.csv', Logic.CSV_COLUMNS.join(',') + '\r\nSusu UHT 200ml,8990000000011,SKU-SU-200,Minuman,LOT-B01,2027-12-31,24,AREA-A,RACK-A01,A01-03,\r\n');
  };

  // ---------- Ekspor ----------
  function download(name, text) {
    const url = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('#btnExport').onclick = () => { $('#exportText').value = Logic.toCSV(state.batches); $('#dlgExport').showModal(); };
  $('#btnDownload').onclick = () => download('cek-kedaluwarsa-' + Logic.todayISO() + '.csv', $('#exportText').value);
  $('#btnCopy').onclick = async () => {
    try { await navigator.clipboard.writeText($('#exportText').value); toast('Tersalin.'); }
    catch (e) { $('#exportText').select(); toast('Tekan Ctrl+C untuk menyalin.'); }
  };

  // ---------- Pengaturan ----------
  const fSet = $('#settingsForm');
  $('#btnSettings').onclick = () => {
    fSet.batasPeringatan.value = state.settings.batasPeringatan; fSet.batasKritis.value = state.settings.batasKritis;
    $('#settingsError').textContent = ''; $('#dlgSettings').showModal();
  };
  fSet.addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    const s = { batasPeringatan: Number(fSet.batasPeringatan.value), batasKritis: Number(fSet.batasKritis.value) };
    const err = Logic.validSettings(s);
    if (err) { e.preventDefault(); $('#settingsError').textContent = err; return; }
    state.settings = s; store.setSettings(s); render(); toast('Pengaturan disimpan.');
  });

  // ---------- Login ----------
  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    busy(f.querySelector('button'), async () => {
      $('#loginError').textContent = '';
      try { await store.signIn(f.email.value.trim(), f.password.value); f.reset(); await start(); }
      catch (err) { $('#loginError').textContent = err.message; }
    });
  });
  $('#btnLogout').onclick = async () => { await store.signOut(); location.reload(); };

  // ---------- Mulai ----------
  async function start() {
    const online = store.mode === 'online';
    $('#modeBadge').textContent = online ? 'Online · Supabase' : 'Lokal · data di browser ini';
    $('#modeBadge').className = 'badge ' + (online ? 'online' : 'local');
    pageLoading(true);
    const session = await store.session().catch(() => null);
    if (!session) {
      pageLoading(false); $('#login').hidden = false; $('#app').hidden = true;
      return;
    }
    $('#login').hidden = true;
    if (session.email) { $('#userBox').hidden = false; $('#userEmail').textContent = session.email; }
    await reload();
    pageLoading(false);
    $('#app').hidden = false;
    $('#scanInput').focus({ preventScroll: true });
  }

  start();
})();
