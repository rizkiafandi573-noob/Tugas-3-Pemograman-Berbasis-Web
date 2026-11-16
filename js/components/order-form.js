// <order-form>: pemesanan / pembuatan DO baru
Vue.component('order-form', {
  template: '#tpl-order',
  props: { paket: Array, ekspedisi: Array, stok: Array, existing: Array },
  data: function () { return { form: { nim: '', nama: '', ekspedisi: '', paket: '', tanggalKirim: '' }, errors: {}, pesan: '' }; },
  created: function () { this.form.tanggalKirim = this.hariIni(); },
  computed: {
    paketDipilih: function () { var k = this.form.paket; return this.paket.find(function (p) { return p.kode === k; }) || null; },
    totalText: function () { return this.paketDipilih ? Fmt.rupiah(this.paketDipilih.harga) : '-'; },
    nomorBaru: function () { // DO + tahun berjalan + urut 3 digit
      var prefix = 'DO' + new Date().getFullYear() + '-', max = 0;
      this.existing.forEach(function (d) {
        if (d.noDO.indexOf(prefix) === 0) max = Math.max(max, parseInt(d.noDO.slice(prefix.length), 10));
      });
      return prefix + String(max + 1).padStart(3, '0');
    }
  },
  watch: {
    'form.nim': function (v) { var b = v.replace(/\D/g, ''); if (b !== v) this.form.nim = b; },        // watcher 1
    'form.paket': function () { this.pesan = ''; this.$delete(this.errors, 'paket'); }                  // watcher 2
  },
  methods: {
    hariIni: function () { return Fmt.sekarang().slice(0, 10); },
    judulDari: function (kode) { var s = this.stok.find(function (x) { return x.kode === kode; }); return s ? s.judul : '(tidak ada di stok)'; },
    kirim: function () {
      var f = this.form, e = {};
      if (!/^\d{9,}$/.test(f.nim)) e.nim = 'NIM harus angka, minimal 9 digit.';
      if (f.nama.trim().length < 3) e.nama = 'Nama minimal 3 huruf.';
      if (!f.ekspedisi) e.ekspedisi = 'Pilih ekspedisi.';
      if (!f.paket) e.paket = 'Pilih paket bahan ajar.';
      if (!f.tanggalKirim) e.tanggalKirim = 'Tanggal kirim wajib diisi.';
      this.errors = e;
      if (Object.keys(e).length) return;
      var no = this.nomorBaru;
      this.$emit('created', { noDO: no, nim: f.nim, nama: f.nama.trim(), status: 'Diproses', ekspedisi: f.ekspedisi,
        tanggalKirim: f.tanggalKirim, paket: f.paket, total: this.paketDipilih.harga,
        perjalanan: [{ waktu: Fmt.sekarang(), keterangan: 'DO dibuat, menunggu pengiriman' }] });
      this.form = { nim: '', nama: '', ekspedisi: '', paket: '', tanggalKirim: this.hariIni() };
      this.pesan = 'DO ' + no + ' berhasil dibuat.';
    }
  }
});
