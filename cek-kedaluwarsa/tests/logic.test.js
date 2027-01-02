// Jalankan dengan: npm test   (butuh Node.js 18 atau lebih baru)
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/logic.js');

const T = '2027-01-10';
const plus = n => {
  const d = new Date(Date.UTC(2027, 0, 10 + n));
  return d.toISOString().slice(0, 10);
};

test('batas hari: 0, 30, 31, 90, 91 dan minus', () => {
  const s = L.DEFAULT_SETTINGS;
  assert.equal(L.statusOf(L.daysLeft(plus(-1), T), s), 'kedaluwarsa');
  assert.equal(L.statusOf(L.daysLeft(plus(0), T), s), 'kritis');
  assert.equal(L.statusOf(L.daysLeft(plus(30), T), s), 'kritis');
  assert.equal(L.statusOf(L.daysLeft(plus(31), T), s), 'peringatan');
  assert.equal(L.statusOf(L.daysLeft(plus(90), T), s), 'peringatan');
  assert.equal(L.statusOf(L.daysLeft(plus(91), T), s), 'aman');
});

test('ambang bisa diubah', () => {
  assert.equal(L.statusOf(20, { batasPeringatan: 60, batasKritis: 14 }), 'peringatan');
  assert.equal(L.validSettings({ batasPeringatan: 30, batasKritis: 30 }) !== null, true);
  assert.equal(L.validSettings({ batasPeringatan: 90, batasKritis: 30 }), null);
});

test('sisa hari melewati pergantian tahun dan bulan kabisat', () => {
  assert.equal(L.daysLeft('2027-01-01', '2026-12-31'), 1);
  assert.equal(L.daysLeft('2028-03-01', '2028-02-28'), 2);
});

test('format tanggal', () => {
  assert.equal(L.parseDate('2027-03-05'), '2027-03-05');
  assert.equal(L.parseDate('05/03/2027'), '2027-03-05');
  assert.equal(L.parseDate('5-3-2027'), '2027-03-05');
  assert.equal(L.parseDate('31/02/2027'), null);
  assert.equal(L.parseDate('2027/03/05'), null);
  assert.equal(L.parseDate(''), null);
  assert.equal(L.formatDate('2027-03-05'), '05/03/2027');
});

test('batch ganda: barcode, atau nama bila barcode kosong', () => {
  const list = [
    { id: '1', nama: 'Susu', barcode: '123', nomor_batch: 'A1' },
    { id: '2', nama: 'Roti', barcode: '', nomor_batch: 'B1' },
  ];
  assert.ok(L.findDuplicate(list, { nama: 'Lain', barcode: '123', nomor_batch: 'a1' }));
  assert.ok(L.findDuplicate(list, { nama: 'roti ', barcode: '', nomor_batch: 'B1' }));
  assert.equal(L.findDuplicate(list, { nama: 'Susu', barcode: '123', nomor_batch: 'A2' }), null);
  assert.equal(L.findDuplicate(list, { nama: 'Susu', barcode: '123', nomor_batch: 'A1' }, '1'), null);
});

test('validasi batch', () => {
  const ok = L.validateBatch({ nama: 'Susu', nomor_batch: 'A1', tgl_kedaluwarsa: '01/02/2027', jumlah: '5' });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.data.tgl_kedaluwarsa, '2027-02-01');
  assert.equal(ok.data.jumlah, 5);
  const bad = L.validateBatch({ nama: '', nomor_batch: '', tgl_kedaluwarsa: 'x', jumlah: '-1' });
  assert.equal(bad.errors.length, 4);
  assert.equal(L.validateBatch({ nama: 'a', nomor_batch: 'b', tgl_kedaluwarsa: '2027-01-01', jumlah: '2.5' }).errors.length, 1);
});

test('hasil pemeriksaan tidak mengubah data batch', () => {
  const b = { jumlah: 10, tgl_kedaluwarsa: '2027-05-01' };
  assert.deepEqual(L.inspectionResult(b, 10, '2027-05-01'), ['Sesuai']);
  assert.deepEqual(L.inspectionResult(b, 9, ''), ['Selisih jumlah']);
  assert.deepEqual(L.inspectionResult(b, 10, '2027-06-01'), ['Selisih tanggal']);
  assert.deepEqual(L.inspectionResult(b, 8, '2027-06-01'), ['Selisih jumlah', 'Selisih tanggal']);
  assert.equal(b.jumlah, 10);
});

test('CSV: koma, titik koma, tanda kutip', () => {
  assert.deepEqual(L.parseCSV('a,b\n1,"x, y"\n'), [['a', 'b'], ['1', 'x, y']]);
  assert.deepEqual(L.parseCSV('a;b\r\n1;"say ""hi"""'), [['a', 'b'], ['1', 'say "hi"']]);
  assert.deepEqual(L.parseCSV('\uFEFFa,b\n\n1,2'), [['a', 'b'], ['1', '2']]);
});

test('CSV: ekspor lalu impor kembali sama', () => {
  const data = [{ nama: 'Kopi, "Spesial"', barcode: '1', sku: '', kategori: '', nomor_batch: 'K1',
    tgl_kedaluwarsa: '2027-09-09', jumlah: 3, area: 'A', rak: 'R', slot: 'S', catatan: 'baris\nbaru' }];
  const back = L.prepareImport(L.parseCSV(L.toCSV(data)), []);
  assert.equal(back.errors.length, 0);
  assert.equal(back.valid[0].nama, 'Kopi, "Spesial"');
  assert.equal(back.valid[0].catatan, 'baris\nbaru');
});

test('impor: hanya baris valid, ganda di file dan di data ditolak', () => {
  const csv = [
    'nama;barcode;nomor_batch;tgl_kedaluwarsa;jumlah',
    'Susu;111;A1;2027-05-01;10',
    'Susu;111;A1;2027-05-01;10',
    'Roti;222;B1;31/13/2027;5',
    'Teh;333;C1;01/06/2027;7',
  ].join('\n');
  const r = L.prepareImport(L.parseCSV(csv), [{ id: 'x', nama: 'Teh', barcode: '333', nomor_batch: 'C1' }]);
  assert.equal(r.valid.length, 1);
  assert.deepEqual(r.errors.map(e => e.line), [3, 4, 5]);
  assert.match(r.errors[0].msg, /ganda di dalam file/);
});

test('impor: kolom wajib hilang', () => {
  const r = L.prepareImport(L.parseCSV('nama,jumlah\nSusu,1'), []);
  assert.equal(r.valid.length, 0);
  assert.match(r.errors[0].msg, /nomor_batch/);
});

test('data contoh memuat semua status', () => {
  const s = new Set(L.sampleData(T).map(b => L.statusOf(L.daysLeft(b.tgl_kedaluwarsa, T))));
  assert.deepEqual([...s].sort(), ['aman', 'kedaluwarsa', 'kritis', 'peringatan']);
});
