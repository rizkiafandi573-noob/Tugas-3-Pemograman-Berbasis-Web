/*
 * store.js — tempat menyimpan data.
 * Ada dua "gudang data" dengan cara pakai yang sama:
 *   LocalStore    → localStorage di browser (mode lokal)
 *   SupabaseStore → database online Supabase (mode online)
 * app.js tidak perlu tahu yang mana yang dipakai.
 */
(function () {
  'use strict';
  const KEY = 'cek-kedaluwarsa-v1';
  const FIELDS = ['nama', 'barcode', 'sku', 'kategori', 'nomor_batch', 'tgl_kedaluwarsa', 'jumlah', 'area', 'rak', 'slot', 'catatan'];
  const pick = b => Object.fromEntries(FIELDS.map(f => [f, b[f] === '' ? null : b[f]]));
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));

  // ---------- Mode lokal ----------
  function LocalStore() {
    const read = () => {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY));
        if (raw && Array.isArray(raw.batches)) return raw;
      } catch (e) { /* data rusak: mulai dari awal */ }
      return null;
    };
    let db = read();
    if (!db) db = { batches: Logic.sampleData(), inspections: [], settings: Logic.DEFAULT_SETTINGS };
    const save = () => localStorage.setItem(KEY, JSON.stringify(db));
    save();

    return {
      mode: 'lokal',
      async session() { return { email: null }; },
      async signIn() { return {}; },
      async signOut() {},
      async listBatches() { return db.batches.slice(); },
      async addBatch(b) { const row = Object.assign({ id: newId() }, b); db.batches.push(row); save(); return row; },
      async addMany(list) { list.forEach(b => db.batches.push(Object.assign({ id: newId() }, b))); save(); },
      async updateBatch(id, b) { const i = db.batches.findIndex(x => x.id === id); db.batches[i] = Object.assign({}, db.batches[i], b); save(); },
      async deleteBatch(id) { db.batches = db.batches.filter(x => x.id !== id); save(); },
      async clearSamples() { db.batches = db.batches.filter(x => !x.contoh); save(); },
      async listInspections() { return db.inspections.slice(); },
      async addInspection(ins) { db.inspections.push(Object.assign({ id: newId(), diperiksa_pada: new Date().toISOString() }, ins)); save(); },
      getSettings() { return Object.assign({}, Logic.DEFAULT_SETTINGS, db.settings); },
      setSettings(s) { db.settings = s; save(); },
    };
  }

  // ---------- Mode online (Supabase) ----------
  function SupabaseStore(url, key) {
    const sb = window.supabase.createClient(url, key);
    const SKEY = KEY + '-settings';
    const check = ({ data, error }) => {
      if (error) {
        if (error.code === '23505') throw new Error('Batch ini sudah ada (barang dan nomor batch sama).');
        throw new Error(error.message || 'Gagal terhubung ke database.');
      }
      return data;
    };

    return {
      mode: 'online',
      async session() {
        const { data } = await sb.auth.getSession();
        return data.session ? { email: data.session.user.email } : null;
      },
      async signIn(email, password) {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email atau kata sandi salah.' : error.message);
      },
      async signOut() { await sb.auth.signOut(); },
      async listBatches() {
        return check(await sb.from('batches').select('*').order('tgl_kedaluwarsa', { ascending: true }));
      },
      async addBatch(b) { return check(await sb.from('batches').insert(pick(b)).select().single()); },
      async addMany(list) { check(await sb.from('batches').insert(list.map(pick))); },
      async updateBatch(id, b) { check(await sb.from('batches').update(pick(b)).eq('id', id)); },
      async deleteBatch(id) { check(await sb.from('batches').delete().eq('id', id)); },
      async clearSamples() {},
      async listInspections() {
        return check(await sb.from('inspections').select('*').order('diperiksa_pada', { ascending: false }));
      },
      async addInspection(ins) {
        check(await sb.from('inspections').insert({
          batch_id: ins.batch_id, jumlah_fisik: ins.jumlah_fisik, tgl_fisik: ins.tgl_fisik || null,
          hasil: ins.hasil, catatan: ins.catatan || null,
        }));
      },
      getSettings() {
        try { return Object.assign({}, Logic.DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(SKEY))); }
        catch (e) { return Object.assign({}, Logic.DEFAULT_SETTINGS); }
      },
      setSettings(s) { localStorage.setItem(SKEY, JSON.stringify(s)); },
    };
  }

  window.createStore = function () {
    const c = window.APP_CONFIG || {};
    if (c.SUPABASE_URL && c.SUPABASE_ANON_KEY && window.supabase) return SupabaseStore(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
    return LocalStore();
  };
})();
