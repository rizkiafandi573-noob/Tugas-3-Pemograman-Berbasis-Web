"""Menyusun kata.js (waktu kata, mulai tiap klip, durasi) dari assets/audio/kata-elevenlabs.json + durasi mp3."""
import json, pathlib, subprocess
p = pathlib.Path(__file__).parent; a = p / 'assets/audio'; d = json.loads((a / 'kata-elevenlabs.json').read_text())
AWAL, JEDA, AKHIR = .25, .2, .06
t, kata, klip = AWAL, [], []
for i, (n, v) in enumerate(d.items()):
    f = a / f'{n}.mp3'; ada = f.exists()
    L = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])) if ada else v['kata'][-1][2]
    klip.append(dict(src=f'assets/audio/{n}.mp3', at=round(t, 3), teks=v['teks'], ada=ada))
    kata += [dict(w=w, t0=round(t + x, 3), t1=round(t + min(y, L), 3)) for w, x, y in v['kata']]
    t += L + (JEDA if i < len(d) - 1 else AKHIR)
sfx = {n: (a / f'sfx-{n}.mp3').exists() for n in ['ombak', 'cipratan', 'camar', 'ombak-besar']}
(p / 'kata.js').write_text('window.KATA=' + json.dumps(kata, ensure_ascii=False) + ';\nwindow.KLIP=' + json.dumps(klip, ensure_ascii=False) + ';\nwindow.SFX=' + json.dumps(sfx) + f';\nwindow.DUR={round(round(t * 30) / 30, 4)};\n')
print('durasi', round(t, 2), 'belum ada:', [k['src'] for k in klip if not k['ada']], [k for k, v in sfx.items() if not v])
