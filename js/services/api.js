// Data service: ambil JSON dan rapikan strukturnya
var Api = {
  load: function () {
    return fetch('data/dataBahanAjar.json').then(function (r) {
      if (!r.ok) throw new Error('Gagal memuat data (' + r.status + ')');
      return r.json();
    }).then(Api.normalize);
  },
  // tracking di JSON berupa array objek {"DO2025-0001": {...}} (dan ada yang dobel) -> array datar tanpa duplikat
  normalize: function (raw) {
    var seen = {}, list = [];
    (raw.tracking || []).forEach(function (obj) {
      Object.keys(obj).forEach(function (key) {
        var m = /^DO(\d{4})-(\d+)$/.exec(key);
        var no = m ? 'DO' + m[1] + '-' + String(parseInt(m[2], 10)).padStart(3, '0') : key;
        if (seen[no]) return;
        seen[no] = true;
        var d = obj[key];
        list.push(Object.assign({ noDO: no }, d, { perjalanan: (d.perjalanan || []).slice() }));
      });
    });
    raw.tracking = list;
    return raw;
  },
  // template komponen ada di folder templates/, disuntik sebagai x-template
  loadTemplates: function () {
    var daftar = [['tpl-stock', 'stock-table'], ['tpl-tracking', 'do-tracking'], ['tpl-order', 'order-form'],
                  ['tpl-badge', 'status-badge'], ['tpl-modal', 'app-modal']];
    return Promise.all(daftar.map(function (t) {
      return fetch('templates/' + t[1] + '.html').then(function (r) { return r.text(); }).then(function (html) {
        var s = document.createElement('script');
        s.type = 'text/x-template'; s.id = t[0]; s.text = html;
        document.body.appendChild(s);
      });
    }));
  }
};
