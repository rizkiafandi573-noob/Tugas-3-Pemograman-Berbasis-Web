// <status-badge>: simbol + warna status, catatan tampil saat mouse hover
Vue.component('status-badge', {
  template: '#tpl-badge',
  props: { qty: Number, safety: Number, note: String },
  data: function () { return { tip: false }; },
  computed: {
    status: function () {
      if (this.qty === 0) return { key: 'kosong', label: 'Kosong', icon: '✖' };
      if (this.qty < this.safety) return { key: 'tipis', label: 'Menipis', icon: '⚠' };
      return { key: 'aman', label: 'Aman', icon: '✔' };
    }
  }
});
