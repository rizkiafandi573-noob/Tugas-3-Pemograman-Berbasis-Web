"""Render hemat untuk HP: 720x1280, dibagi 3 proses. Pakai: python3 render_hp.py <folder scripts mf> <keluar.mp4> [crf]"""
import sys, os, subprocess, pathlib, time
S, out, crf = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '25'
p = pathlib.Path(__file__).resolve().parent; FPS = 30; N = 3
sys.path.insert(0, S)
if len(sys.argv) > 4:
    i = int(sys.argv[4]); import mf
    mf.PORT = 9400 + i; hal = mf.Halaman(p / 'index.html', '')
    try:
        n = round(float(hal.info['d']) * FPS); a, b = n * i // N, n * (i + 1) // N
        e = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', str(p / f'.bag{i}.mp4')], stdin=subprocess.PIPE)
        for f in range(a, b): hal.ke(f / FPS); e.stdin.write(hal.foto(93))
        e.stdin.close(); assert e.wait() == 0
        err = hal.errors(); print(i, a, b, 'error:', err)
        if i == 0:
            import json; (p / '.plan.json').write_text(json.dumps([hal.info.get('a'), n / FPS]))
    finally: hal.tutup()
else:
    import mf, json
    SUNYI = p / '.video-sunyi.mp4'
    mf.rakit(p); t0 = time.time()
    # 'audio' sebagai crf = hanya pasang ulang suara ke gambar yang sudah dirender
    ps = [] if crf == 'audio' else [subprocess.Popen([sys.executable, __file__, S, out, crf, str(i)]) for i in range(N)]
    if any([q.wait() for q in ps]): sys.exit('render gagal')
    if crf == 'audio':
        hal = mf.Halaman(p / 'index.html', ''); plan, dur = hal.info.get('a'), float(hal.info['d']); hal.tutup()
    else: plan, dur = json.loads((p / '.plan.json').read_text())
    (p / '.daftar.txt').write_text(''.join(f"file '.bag{i}.mp4'\n" for i in range(N)))
    mix = p / '.mix.m4a'; ada = mf.campur_audio(p, plan, dur, mix, 'ffmpeg')
    if crf != 'audio':
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(p / '.daftar.txt'), '-c', 'copy', str(SUNYI)], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(SUNYI)] + (['-i', str(mix), '-c:a', 'aac', '-b:a', '96k'] if ada else []) + ['-c:v', 'copy', '-t', str(dur), '-movflags', '+faststart', out], check=True)
    for f in [*p.glob('.bag*.mp4'), mix, p / '.daftar.txt', p / '.plan.json']: f.unlink(missing_ok=True)
    print('selesai', out, f'{time.time() - t0:.0f} dtk')
