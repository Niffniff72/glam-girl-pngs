"""Crop a landscape phone clip to 9:16, following the pink/teal tumbler.
usage: python3 track_crop.py IN.mov OUT.mp4 [START_SEC END_SEC]"""
import subprocess, sys, numpy as np
src, out = sys.argv[1], sys.argv[2]
SS = sys.argv[3] if len(sys.argv)>3 else "0"
TO = sys.argv[4] if len(sys.argv)>4 else "9999"
info = subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',src],capture_output=True,text=True).stdout.strip().splitlines()[0].split(',')
W,H = [int(v) for v in info if v.strip().isdigit()][:2]
# probe actual decoded size (after autorotate)
dec = subprocess.run(['ffmpeg','-v','error','-i',src,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
if len(dec)!=W*H*3: W,H=H,W
cw = int(round(H*9/16/2)*2)
p = subprocess.Popen(['ffmpeg','-v','error','-ss',SS,'-to',TO,'-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
frames=[]; centers=[]
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3)
    frames.append(f)
    s=f[::4,::4].astype(int); r,g,bb=s[...,0],s[...,1],s[...,2]
    pink=(r>170)&(bb>90)&(g<120)&(r-g>90)
    teal=(g>150)&(bb>150)&(r<120)
    m=(pink|teal).sum(0).astype(float)
    centers.append((np.arange(len(m))*4*m).sum()/m.sum() if m.sum()>50 else (centers[-1] if centers else W/2))
c=np.array(centers)
# smooth (moving average) for a steady camera feel
k=21; pad=np.pad(c,(k//2,k//2),mode='edge'); cs=np.convolve(pad,np.ones(k)/k,mode='valid')
enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{cw}x{H}','-r','30','-i','-',
  '-vf','scale=1080:1920:flags=lanczos,eq=contrast=1.05:saturation=1.08,unsharp=5:5:0.6',
  '-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-an',out],stdin=subprocess.PIPE)
for f,x in zip(frames,cs):
    x0=int(min(max(x-cw/2,0),W-cw)); enc.stdin.write(np.ascontiguousarray(f[:,x0:x0+cw]).tobytes())
enc.stdin.close(); enc.wait()
print('frames',len(frames),'crop',cw,'x',H,'centers',int(c.min()),int(c.max()))
