// <ba-stock-table>: tabel stok + filter/sort + form tambah/ubah/hapus
var blankStok = function () {
  return { kode: '', judul: '', kategori: '', upbjj: '', lokasiRak: '', harga: null, qty: null, safety: null, catatanHTML: '' };
};
Vue.component('ba-stock-table', {
  template: '#tpl-stock',
  props: { items: Array, upbjjList: Array, kategoriList: Array },
  data: function () {
    return { filter: { upbjj: '', kategori: '', reorder: false }, sortBy: '', sortDir: 'asc',
             form: blankStok(), editKode: null, errors: {}, notice: '' };
  },
  computed: {
    kategoriOptions: function () { // dependent options
      var up = this.filter.upbjj;
      var ks = this.items.filter(function (s) { return s.upbjj === up; }).map(function (s) { return s.kategori; });
      return ks.filter(function (k, i) { return ks.indexOf(k) === i; });
    },
    filtered: function () { // computed di-cache: tidak dihitung ulang bila tidak ada perubahan
      var f = this.filter;
      var list = this.items.filter(function (s) {
        if (f.upbjj && s.upbjj !== f.upbjj) return false;
        if (f.kategori && s.kategori !== f.kategori) return false;
        if (f.reorder && !(s.qty < s.safety || s.qty === 0)) return false;
        return true;
      });
      if (this.sortBy) {
        var key = this.sortBy, dir = this.sortDir === 'asc' ? 1 : -1;
        list = list.slice().sort(function (a, b) {
          return (typeof a[key] === 'string' ? a[key].localeCompare(b[key]) : a[key] - b[key]) * dir;
        });
      }
      return list;
    }
  },
  watch: {
    'filter.upbjj': function () { this.filter.kategori = ''; },            // watcher 1
    items: { deep: true, handler: function () {                              // watcher 2
      this.notice = 'Data stok diperbarui pukul ' + new Date().toLocaleTimeString('id-ID'); } }
  },
  methods: {
    resetFilter: function () { this.filter = { upbjj: '', kategori: '', reorder: false }; this.sortBy = ''; this.sortDir = 'asc'; },
    mulaiEdit: function (s) { this.form = Object.assign({}, s); this.editKode = s.kode; this.errors = {}; },
    batal: function () { this.form = blankStok(); this.editKode = null; this.errors = {}; },
    validasi: function () {
      var f = this.form, e = {};
      var bulat = function (v) { return typeof v === 'number' && Number.isInteger(v) && v >= 0; };
      if (!f.kode) e.kode = 'Kode wajib diisi.';
      else if (!this.editKode && this.items.some(function (s) { return s.kode.toLowerCase() === f.kode.toLowerCase(); })) e.kode = 'Kode sudah dipakai.';
      if (!f.judul) e.judul = 'Judul wajib diisi.';
      if (!f.kategori) e.kategori = 'Pilih kategori.';
      if (!f.upbjj) e.upbjj = 'Pilih UT-Daerah.';
      if (!f.lokasiRak) e.lokasiRak = 'Lokasi rak wajib diisi.';
      if (!(typeof f.harga === 'number' && f.harga > 0)) e.harga = 'Harga harus lebih dari 0.';
      if (!bulat(f.qty)) e.qty = 'Stok harus bilangan bulat ≥ 0.';
      if (!bulat(f.safety)) e.safety = 'Safety harus bilangan bulat ≥ 0.';
      this.errors = e;
      return Object.keys(e).length === 0;
    },
    simpan: function () { // dipanggil tombol dan tombol keyboard Enter
      if (!this.validasi()) return;
      this.$emit('save', Object.assign({}, this.form), !!this.editKode);
      this.batal();
    },
    hapus: function (s) {
      var self = this;
      this.$root.$refs.modal.confirm('Hapus ' + s.kode + ' - ' + s.judul + '?').then(function (ok) {
        if (ok) self.$emit('remove', s.kode);
      });
    }
  }
});
