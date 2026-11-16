// <app-modal>: dialog konfirmasi berbasis Promise. Pakai: this.$root.$refs.modal.confirm('pesan').then(ok => ...)
Vue.component('app-modal', {
  template: '#tpl-modal',
  data: function () { return { visible: false, message: '', resolver: null }; },
  created: function () {
    this._esc = function (e) { if (e.key === 'Escape' && this.visible) this.close(false); }.bind(this);
    document.addEventListener('keydown', this._esc);
  },
  beforeDestroy: function () { document.removeEventListener('keydown', this._esc); },
  methods: {
    confirm: function (msg) {
      var self = this;
      this.message = msg; this.visible = true;
      return new Promise(function (resolve) { self.resolver = resolve; });
    },
    close: function (ok) { this.visible = false; if (this.resolver) this.resolver(ok); }
  }
});
