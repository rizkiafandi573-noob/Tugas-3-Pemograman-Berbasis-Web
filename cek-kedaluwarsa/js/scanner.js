/*
 * scanner.js — scan barcode lewat kamera.
 * 1. Kalau browser punya BarcodeDetector (Chrome Android), pakai itu.
 * 2. Kalau tidak (iPhone, Edge/Firefox di laptop), muat pustaka ZXing dari js/vendor/.
 * Kamera selalu dimatikan setelah barcode terbaca atau saat jendela ditutup.
 */
(function () {
  'use strict';
  const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'];
  let stream = null, raf = 0, zxReader = null, active = false;

  function loadZXing() {
    if (window.ZXing) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/zxing.min.js';
      s.onload = () => (window.ZXing ? ok() : fail(new Error('load')));
      s.onerror = () => fail(new Error('load'));
      document.head.appendChild(s);
    });
  }

  function friendly(err) {
    const n = err && err.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Izin kamera ditolak. Buka pengaturan browser, izinkan kamera untuk situs ini, lalu coba lagi.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Kamera tidak ditemukan di perangkat ini.';
    if (n === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.';
    if (err && err.message === 'load') return 'Pemindai gagal dimuat. Pastikan file js/vendor/zxing.min.js ikut terunggah.';
    return 'Kamera tidak bisa dibuka: ' + ((err && err.message) || 'kesalahan tidak dikenal');
  }

  async function start(video, onCode, onError) {
    stop(video);
    active = true;
    if (!window.isSecureContext) return onError('Kamera hanya bisa dipakai lewat alamat https:// atau localhost. Buka situs dari GitHub Pages.');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return onError('Browser ini tidak mendukung kamera.');

    const done = code => { if (!active) return; stop(video); onCode(String(code).trim()); };
    const constraints = { video: { facingMode: { ideal: 'environment' } }, audio: false };

    try {
      let native = null;
      if ('BarcodeDetector' in window) {
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          const f = FORMATS.filter(x => supported.includes(x));
          if (f.length) native = new window.BarcodeDetector({ formats: f });
        } catch (e) { native = null; }
      }

      if (native) {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!active) return stop(video);
        video.srcObject = stream;
        await video.play();
        const loop = async () => {
          if (!active) return;
          try {
            const found = await native.detect(video);
            if (found.length) return done(found[0].rawValue);
          } catch (e) { /* bingkai belum siap */ }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } else {
        await loadZXing();
        if (!active) return;
        const Z = window.ZXing;
        const hints = new Map();
        hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A,
          Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39, Z.BarcodeFormat.ITF, Z.BarcodeFormat.QR_CODE]);
        zxReader = new Z.BrowserMultiFormatReader(hints);
        await zxReader.decodeFromConstraints(constraints, video, (result) => { if (result) done(result.getText()); });
        if (!active) stop(video);
      }
    } catch (err) {
      stop(video);
      onError(friendly(err));
    }
  }

  function stop(video) {
    active = false;
    cancelAnimationFrame(raf);
    if (zxReader) { try { zxReader.reset(); } catch (e) { /* abaikan */ } zxReader = null; }
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (video) {
      if (video.srcObject) { video.srcObject.getTracks && video.srcObject.getTracks().forEach(t => t.stop()); }
      video.srcObject = null;
    }
  }

  window.CameraScanner = { start, stop };
})();
