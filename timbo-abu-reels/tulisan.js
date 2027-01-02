// Lapisan tulisan di atas video (tanpa render ulang gambar). Jalankan: node tulisan.js <folder-keluar>
// [mulai, selesai, baris putih, baris kuning]
const T = [
 [0.35, 3.15, 'Kampung di kaki', 'Gunung Talamau'],
 [3.5, 6.2, 'Pagi itu, semua', 'tampak biasa'],
 [7.7, 10.25, 'Lalu bumi berguncang:', 'magnitudo 6,1'],
 [10.65, 13.2, 'Banyak rumah', 'rusak dan runtuh'],
 [13.8, 17.75, 'Ratusan warga', 'harus mengungsi'],
 [18.3, 21.95, 'Pelan-pelan,', 'warga bangkit lagi'],
 [22.25, 25.85, 'Rumah demi rumah', 'berdiri kembali'],
 [26.35, 30.05, 'Lalu lahir nagari baru,', 'pemekaran dari Kajai'],
 [30.4, 32.05, 'Yang sobek', 'bisa terbang lagi'],
 [34.3, 37.5, 'Kini 4 jorong,', '4.787 jiwa (2023)'],
];
const {chromium} = require('playwright'), fs = require('fs'), out = process.argv[2], N = 1125, Y = 1365, H = 330;
(async () => { const b = await chromium.launch(), p = await b.newPage({viewport: {width: 1080, height: H}});
 await p.setContent(`<style>body{margin:0;background:transparent}#g{position:absolute;inset:0;background:radial-gradient(ellipse 56% 52% at 50% 52%,rgba(6,9,12,.66),rgba(6,9,12,0))}.r{position:absolute;left:0;width:1080px;text-align:center;font:800 78px/1 Inter,sans-serif;letter-spacing:-.025em;color:#fffdf4;text-shadow:0 3px 8px rgba(0,0,0,.85),0 0 26px rgba(0,0,0,.55)}.r{-webkit-text-stroke:9px rgba(10,12,14,.88);paint-order:stroke fill}#a{top:66px}#b{top:160px;color:#ffcf4a;font-size:90px}span{display:inline-block;white-space:pre}</style><div id=g></div><div class=r id=a></div><div class=r id=b></div>`);
 const f = await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('800 78px Inter'); }); console.log('font Inter:', f);
 let lama = '', sama = 0, list = '';
 for (let i = 0; i < N; i++) { const t = i / 30, k = T.find(c => t >= c[0] && t < c[1]); let st = '';
  if (k) { const w = [...k[2].split(' ').map(x => ['a', x]), ...k[3].split(' ').map(x => ['b', x])], d = Math.min(.17, (k[1] - k[0]) * .4 / w.length), o = k[1] > 37.4 ? 1 : Math.min(1, (k[1] - t) / .2);
   st = JSON.stringify([k[0], +o.toFixed(2), w.map((x, j) => +Math.min(1, Math.max(0, (t - k[0] - j * d) / .2)).toFixed(2)), w]); }
  if (st !== lama || !i) { await p.evaluate(s => { const q = s ? JSON.parse(s) : null; a.innerHTML = b.innerHTML = ''; g.style.opacity = q ? q[1] * Math.min(1, q[2][0]) : 0; if (!q) return; q[3].forEach((w, j) => { const e = document.createElement('span'), u = 1 - Math.pow(1 - q[2][j], 3); e.textContent = w[1] + ' '; e.style.opacity = u * q[1]; e.style.transform = `translateY(${(1 - u) * 22}px)`; document.getElementById(w[0]).append(e); }); }, st); sama = i; await p.screenshot({path: `${out}/s${i}.png`, omitBackground: true}); lama = st; }
  fs.rmSync(`${out}/f${i}.png`, {force: true}); fs.symlinkSync(`s${sama}.png`, `${out}/f${i}.png`); }
 await b.close(); })();
