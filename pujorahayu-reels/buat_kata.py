# waktu kata dari ElevenLabs -> kata.js + waktu.js
import json,os
VO=[.3,6.1,12.95,21.75,25.2,31.2]
W=[json.load(open(f'assets/audio/vo-0{i}-kata.json')) for i in range(1,7)]
json.dump
K=[dict(w=w,t0=round(a+VO[i],3),t1=round(b+VO[i],3)) for i,c in enumerate(W) for w,a,b in c]
open('kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+';')
open('waktu.js','w').write('window.ADA_VO6='+str(os.path.exists('assets/audio/vo-06.mp3')).lower()+';')
