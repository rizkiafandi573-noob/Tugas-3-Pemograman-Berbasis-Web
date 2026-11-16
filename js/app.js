// Root Vue: memuat template + data, lalu mount #app
new Vue({
  el: '#app',
  data: { tab: 'stok', loading: true, error: '', state: { stok: [], tracking: [], paket: [], pengirimanList: [], upbjjList: [], kategoriList: [] } },
  created: function () {
    var self = this;
    Promise.all([Api.loadTemplates(), Api.load()]).then(function (res) {
      self.state = res[1]; self.loading = false;
    }).catch(function (e) {
      self.error = 'Data tidak dapat dimuat: ' + e.message + '. Buka lewat Live Server (bukan klik dua kali index.html).';
    });
  },
  methods: {
    saveStok: function (item, isEdit) {
      if (isEdit) {
        var i = this.state.stok.findIndex(function (s) { return s.kode === item.kode; });
        this.$set(this.state.stok, i, item);
      } else this.state.stok.push(item);
    },
    removeStok: function (kode) { this.state.stok = this.state.stok.filter(function (s) { return s.kode !== kode; }); },
    handleNewDO: function (d) { this.state.tracking.unshift(d); this.tab = 'tracking'; },
    addProgress: function (p) {
      var d = this.state.tracking.find(function (x) { return x.noDO === p.noDO; });
      if (d) { d.perjalanan.push(p.entry); d.status = 'Dalam Perjalanan'; }
    }
  }
});
