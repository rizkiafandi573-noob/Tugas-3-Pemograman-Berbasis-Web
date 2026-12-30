"""Render per potongan 5 detik; potongan yang sudah jadi dilewati."""
import sys,glob,os,subprocess,time,pathlib
sys.path.insert(0,glob.glob('/root/.claude/plugins/synced/*/motion-format~g2/skills/motion-format/scripts')[0])
import mf
P=pathlib.Path('/home/user/Tugas-3-Pemograman-Berbasis-Web/video-peta-pasbar');OUT=pathlib.Path('/tmp/claude-0/s/494398025141/scratchpad/segp')
FPS=24;N=1680;L=120
html=P/'index.html';ff=mf.cari_ffmpeg()
for k in map(int,sys.argv[1].split(',')):
    out=OUT/f'{k:02d}.mp4'
    if out.exists(): continue
    tmp=OUT/f'{k:02d}.tmp.mp4';hal=mf.Halaman(html,'')
    enc=subprocess.Popen([ff,'-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-vf','scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:v','libx264','-preset','medium','-crf','19','-maxrate','20M','-bufsize','40M',str(tmp)],stdin=subprocess.PIPE)
    t0=time.time()
    try:
        for i in range(k*L,(k+1)*L): hal.ke(i/FPS); enc.stdin.write(hal.foto(95))
        enc.stdin.close(); assert enc.wait()==0
        e=hal.errors()
    finally: hal.tutup()
    assert not e,e
    n=int(subprocess.check_output(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','csv=p=0',str(tmp)],text=True).strip().strip(',')); assert n==L,n
    os.rename(tmp,out);print(f'potongan {k+1}/14 selesai, {(time.time()-t0)/L:.1f} dtk/frame',flush=True)
print('SEMUA SELESAI',flush=True)
