// <do-tracking>: daftar DO, pencarian (Enter/Esc), tambah progress perjalanan
Vue.component('do-tracking', {
  template: '#tpl-tracking',
  props: { data: Array, ekspedisi: Array, paket: Array },
  data: function () { return { query: '', searched: '', open: null, notes: {}, noteErr: {}, notice: '' }; },
  computed: {
    hasil: function () {
      var q = this.searched.toLowerCase();
      if (!q) return this.data;
      return this.data.filter(function (d) { return d.noDO.toLowerCase().indexOf(q) !== -1 || String(d.nim).indexOf(q) !== -1; });
    }
  },
  watch: {
    query: function (v) { if (!v.trim()) this.searched = ''; },                       // watcher 1
    'data.length': function () { this.notice = 'Daftar DO diperbarui (' + this.data.length + ' DO).'; } // watcher 2
  },
  methods: {
    cari: function () { this.searched = this.query.trim(); },          // Enter
    reset: function () { this.query = ''; this.searched = ''; },       // Esc
    toggle: function (no) { this.open = this.open === no ? null : no; },
    namaEkspedisi: function (kode) {
      var e = this.ekspedisi.find(function (x) { return x.kode === kode; });
      return e ? 'JNE ' + e.nama : kode;
    },
    namaPaket: function (kode) {
      var p = this.paket.find(function (x) { return x.kode === kode; });
      return p ? p.nama : kode;
    },
    ringkas: function (d) { // name-based index pada v-for
      return { 'NIM': d.nim, 'Nama': d.nama, 'Ekspedisi': this.namaEkspedisi(d.ekspedisi),
               'Paket': d.paket + ' - ' + this.namaPaket(d.paket), 'Tanggal kirim': Fmt.tanggal(d.tanggalKirim), 'Total': Fmt.rupiah(d.total) };
    },
    tambahProgress: function (d) {
      var teks = (this.notes[d.noDO] || '').trim();
      if (teks.length < 3) { this.$set(this.noteErr, d.noDO, 'Keterangan minimal 3 karakter.'); return; }
      this.$delete(this.noteErr, d.noDO);
      this.$emit('progress', { noDO: d.noDO, entry: { waktu: Fmt.sekarang(), keterangan: teks } });
      this.$set(this.notes, d.noDO, '');
    }
  }
});
