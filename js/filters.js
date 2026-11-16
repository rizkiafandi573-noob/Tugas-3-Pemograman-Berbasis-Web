// Filter Vue untuk formatting teks
var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var Fmt = {
  rupiah: function (v) { return 'Rp ' + Number(v || 0).toLocaleString('id-ID'); },
  buah: function (v) { return (v === null || v === undefined ? 0 : v) + ' buah'; },
  tanggal: function (v) { // "2025-08-25" -> "25 Agustus 2025"
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || '');
    return m ? parseInt(m[3], 10) + ' ' + BULAN[parseInt(m[2], 10) - 1] + ' ' + m[1] : (v || '-');
  },
  sekarang: function () { // waktu lokal: "YYYY-MM-DD HH:mm:ss"
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
};
Vue.filter('rupiah', Fmt.rupiah);
Vue.filter('buah', Fmt.buah);
Vue.filter('tanggal', Fmt.tanggal);
