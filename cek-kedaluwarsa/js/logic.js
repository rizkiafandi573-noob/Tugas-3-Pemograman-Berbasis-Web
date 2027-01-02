/*
 * logic.js — aturan bisnis (tanpa tampilan).
 * Semua fungsi di sini "murni": hanya menerima data dan mengembalikan hasil,
 * jadi bisa dites otomatis di Node (lihat tests/logic.test.js).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Logic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_SETTINGS = { batasPeringatan: 90, batasKritis: 30 };

  const STATUS = {
    aman: { label: 'Aman', cls: 'aman' },
    peringatan: { label: 'Peringatan', cls: 'peringatan' },
    kritis: { label: 'Kritis', cls: 'kritis' },
    kedaluwarsa: { label: 'Kedaluwarsa', cls: 'kedaluwarsa' },
  };

  function pad(n) { return String(n).padStart(2, '0'); }

  /** Tanggal hari ini (zona waktu perangkat) dalam bentuk "YYYY-MM-DD". */
  function todayISO(now) {
    const d = now || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /** Terima "YYYY-MM-DD" atau "DD/MM/YYYY" (juga "DD-MM-YYYY"). Kembalikan "YYYY-MM-DD" atau null. */
  function parseDate(input) {
    if (input == null) return null;
    const s = String(input).trim();
    let y, m, d, mt;
    if ((mt = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
    else if ((mt = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/))) { d = +mt[1]; m = +mt[2]; y = +mt[3]; }
    else return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return y + '-' + pad(m) + '-' + pad(d);
  }

  /** "YYYY-MM-DD" → "DD/MM/YYYY" untuk ditampilkan. */
  function formatDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return d + '/' + m + '/' + y;
  }

  /** Sisa hari dari hari ini sampai tanggal kedaluwarsa. 0 = kedaluwarsa hari ini. */
  function daysLeft(expiryISO, today) {
    const t = today || todayISO();
    const a = Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
    const b = Date.UTC(+expiryISO.slice(0, 4), +expiryISO.slice(5, 7) - 1, +expiryISO.slice(8, 10));
    return Math.round((b - a) / 86400000);
  }

  /** Status dari sisa hari. Kedaluwarsa hari ini (0) dihitung Kritis. */
  function statusOf(days, settings) {
    const s = Object.assign({}, DEFAULT_SETTINGS, settings);
    if (days < 0) return 'kedaluwarsa';
    if (days <= s.batasKritis) return 'kritis';
    if (days <= s.batasPeringatan) return 'peringatan';
    return 'aman';
  }

  function validSettings(s) {
    const w = Number(s.batasPeringatan), c = Number(s.batasKritis);
    if (!Number.isInteger(w) || !Number.isInteger(c)) return 'Ambang harus bilangan bulat.';
    if (c < 0) return 'Ambang Kritis tidak boleh negatif.';
    if (w <= c) return 'Ambang Peringatan harus lebih besar dari ambang Kritis.';
    return null;
  }

  /** Kunci unik: barcode (atau nama bila barcode kosong) + nomor batch. */
  function batchKey(b) {
    const who = (b.barcode || '').trim() || (b.nama || '').trim().toLowerCase();
    return who + '|' + (b.nomor_batch || '').trim().toLowerCase();
  }

  function findDuplicate(list, b, ignoreId) {
    const k = batchKey(b);
    return list.find(x => x.id !== ignoreId && batchKey(x) === k) || null;
  }

  /** Periksa isian satu batch. Kembalikan { data, errors }. */
  function validateBatch(input) {
    const errors = [];
    const str = v => (v == null ? '' : String(v).trim());
    const data = {
      nama: str(input.nama),
      barcode: str(input.barcode),
      sku: str(input.sku),
      kategori: str(input.kategori),
      nomor_batch: str(input.nomor_batch),
      tgl_kedaluwarsa: parseDate(input.tgl_kedaluwarsa),
      jumlah: str(input.jumlah) === '' ? NaN : Number(input.jumlah),
      area: str(input.area),
      rak: str(input.rak),
      slot: str(input.slot),
      catatan: str(input.catatan),
    };
    if (!data.nama) errors.push('Nama barang wajib diisi.');
    if (!data.nomor_batch) errors.push('Nomor batch wajib diisi.');
    if (!data.tgl_kedaluwarsa) errors.push('Tanggal kedaluwarsa tidak valid (pakai YYYY-MM-DD atau DD/MM/YYYY).');
    if (!Number.isInteger(data.jumlah) || data.jumlah < 0) errors.push('Jumlah harus bilangan bulat 0 atau lebih.');
    if (data.barcode && !/^[0-9A-Za-z\-_.]{1,64}$/.test(data.barcode)) errors.push('Barcode hanya boleh huruf, angka, dan - _ .');
    return { data, errors };
  }

  /** Bandingkan data sistem dengan hasil cek fisik. Tidak mengubah stok. */
  function inspectionResult(batch, jumlahFisik, tglFisik) {
    const out = [];
    if (Number(jumlahFisik) !== Number(batch.jumlah)) out.push('Selisih jumlah');
    if (tglFisik && tglFisik !== batch.tgl_kedaluwarsa) out.push('Selisih tanggal');
    return out.length ? out : ['Sesuai'];
  }

  // ---------- CSV ----------
  const CSV_COLUMNS = ['nama', 'barcode', 'sku', 'kategori', 'nomor_batch', 'tgl_kedaluwarsa', 'jumlah', 'area', 'rak', 'slot', 'catatan'];

  function detectDelimiter(firstLine) {
    const semi = (firstLine.match(/;/g) || []).length;
    const comma = (firstLine.match(/,/g) || []).length;
    return semi > comma ? ';' : ',';
  }

  /** Pecah teks CSV menjadi array baris (array sel). Mendukung tanda kutip. */
  function parseCSV(text) {
    const clean = String(text).replace(/^\uFEFF/, '');
    const delim = detectDelimiter(clean.split(/\r?\n/)[0] || '');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (q) {
        if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && clean[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }

  function csvCell(v) {
    const s = v == null ? '' : String(v);
    return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCSV(list) {
    const lines = [CSV_COLUMNS.join(',')];
    list.forEach(b => lines.push(CSV_COLUMNS.map(c => csvCell(b[c])).join(',')));
    return lines.join('\r\n');
  }

  /**
   * Ubah baris CSV menjadi batch yang siap disimpan.
   * Baris yang salah TIDAK diimpor, tapi dilaporkan beserta nomor barisnya.
   */
  function prepareImport(rows, existing) {
    const result = { valid: [], errors: [] };
    if (!rows.length) { result.errors.push({ line: 0, msg: 'File kosong.' }); return result; }
    const header = rows[0].map(h => h.trim().toLowerCase());
    const missing = ['nama', 'nomor_batch', 'tgl_kedaluwarsa', 'jumlah'].filter(c => !header.includes(c));
    if (missing.length) { result.errors.push({ line: 1, msg: 'Kolom wajib tidak ada: ' + missing.join(', ') }); return result; }
    const seen = new Set();
    for (let i = 1; i < rows.length; i++) {
      const obj = {};
      header.forEach((h, j) => { obj[h] = rows[i][j]; });
      const { data, errors } = validateBatch(obj);
      const line = i + 1;
      if (!errors.length) {
        const k = batchKey(data);
        if (seen.has(k)) errors.push('Batch ganda di dalam file ini.');
        else if (findDuplicate(existing || [], data)) errors.push('Batch ini sudah ada di data.');
        seen.add(k);
      }
      if (errors.length) result.errors.push({ line, msg: errors.join(' ') });
      else result.valid.push(data);
    }
    return result;
  }

  /** Data contoh dengan tanggal relatif terhadap hari ini. */
  function sampleData(today) {
    const t = today || todayISO();
    const plus = n => {
      const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10) + n));
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    };
    const rows = [
      ['Susu UHT Cokelat 200ml', '8990000000011', 'SKU-SU-200', 'Minuman', 'LOT-A11', 5, 48, 'AREA-A', 'RACK-A01', 'A01-01'],
      ['Susu UHT Cokelat 200ml', '8990000000011', 'SKU-SU-200', 'Minuman', 'LOT-A19', 60, 120, 'AREA-A', 'RACK-A01', 'A01-02'],
      ['Roti Tawar Gandum', '8990000000028', 'SKU-RT-400', 'Roti', 'RT-0901', -2, 12, 'AREA-B', 'RACK-B02', 'B02-03'],
      ['Biskuit Kelapa 300g', '8990000000035', 'SKU-BK-300', 'Makanan ringan', 'BK-2207', 150, 80, 'AREA-B', 'RACK-B01', 'B01-01'],
      ['Yoghurt Stroberi 100g', '8990000000042', 'SKU-YG-100', 'Susu olahan', 'YG-115', 0, 30, 'AREA-C', 'RACK-C01', 'C01-02'],
      ['Mi Instan Goreng', '8990000000059', 'SKU-MI-085', 'Makanan', 'MI-3310', 200, 400, 'AREA-C', 'RACK-C02', 'C02-01'],
    ];
    return rows.map((r, i) => ({
      id: 'contoh-' + (i + 1), nama: r[0], barcode: r[1], sku: r[2], kategori: r[3], nomor_batch: r[4],
      tgl_kedaluwarsa: plus(r[5]), jumlah: r[6], area: r[7], rak: r[8], slot: r[9], catatan: '', contoh: true,
    }));
  }

  return {
    DEFAULT_SETTINGS, STATUS, CSV_COLUMNS, todayISO, parseDate, formatDate, daysLeft, statusOf, validSettings,
    batchKey, findDuplicate, validateBatch, inspectionResult, parseCSV, toCSV, prepareImport, sampleData,
  };
});
