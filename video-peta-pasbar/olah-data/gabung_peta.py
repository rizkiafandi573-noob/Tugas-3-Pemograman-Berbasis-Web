import subprocess as sp,os,sys
T='/tmp/claude-0/s/494398025141/scratchpad/';P='/home/user/Tugas-3-Pemograman-Berbasis-Web/video-peta-pasbar/'
ns=int(sys.argv[1]);out=sys.argv[2];D=ns*5;seg=[f'{T}segp/{k:02d}.mp4' for k in range(ns)];assert all(map(os.path.exists,seg))
open(T+'daftarp.txt','w').write(''.join(f"file '{s}'\n" for s in seg))
VO=[(i+1,a) for i,a in enumerate([.5,9.3,18.6,24.8,31.2,39.55,47.75,59.2]) if a<D]
inp=['-f','concat','-safe','0','-i',T+'daftarp.txt','-i',P+'assets/audio/latar-peta.mp3'];fc='';lb=''
for i,(n,a) in enumerate(VO):
    inp+=['-i',f'{P}assets/audio/vo-0{n}.mp3'];ms=int(a*1000);fc+=f'[{i+2}:a]aresample=44100,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{i}];';lb+=f'[v{i}]'
fc+=f'{lb}amix=inputs={len(VO)}:normalize=0,apad=whole_dur={D},atrim=0:{D},asplit=2[vo][k];[1:a]aresample=44100,atrim=0:{D},volume=.30[lt];[lt][k]sidechaincompress=threshold=0.03:ratio=4:attack=60:release=600[ld];[vo][ld]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]'
sp.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',fc,'-map','0:v','-map','[a]','-c:v','libx264','-preset','slow','-crf','21','-maxrate','12M','-bufsize','24M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',str(D),'-movflags','+faststart',out],check=True)
print('JADI',out,round(os.path.getsize(out)/1e6,1),'MB')
