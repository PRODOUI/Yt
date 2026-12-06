"""Build Athar's original illustrated micro-documentaries. Requires ImageMagick and FFmpeg.
The source scenes are original generated artwork, not footage from a film or broadcaster.
Run from repository root: python3 scripts/render-athar-films.py
"""
from pathlib import Path
import subprocess, tempfile, concurrent.futures

root = Path(__file__).resolve().parents[1]
assets = root / 'public/history'
films = assets / 'films'
films.mkdir(parents=True, exist_ok=True)
def run(cmd):
    subprocess.run([str(x) for x in cmd], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

def crops(sheet, names):
    size = subprocess.check_output(['identify', '-format','%w %h',str(assets/sheet)]).decode().split()
    w,h=int(size[0])//3,int(size[1])//2
    for i, name in enumerate(names):
        run(['convert',assets/sheet,'-crop',f'{w}x{h}+{(i%3)*w}+{(i//3)*h}','+repage','-strip','-quality','90',assets/(name+'.webp')])
crops('discoveries-master.jpg',['rome','andalus','voyage','petra','pyramids','fez'])
crops('chambers-master.jpg',['chamber','glyphs','arena','arabesque','astrolabe','caravan'])
run(['convert',assets/'mask-master.jpg','-resize','1100x1600>','-strip','-quality','91',assets/'mask.webp'])
# Every sequence has a real H.264 video track and an original, gently evolving ambient soundtrack.
stories = [('mask', ['mask','chamber','glyphs','mask'], 36),('rome',['rome','arena','rome'],27),('andalus',['andalus','arabesque','andalus'],30),('voyage',['voyage','astrolabe','caravan','voyage'],36),('petra',['petra','caravan','petra'],27),('pyramids',['pyramids','glyphs','pyramids'],30),('fez',['fez','arabesque','fez'],30),('rosetta',['glyphs','astrolabe','glyphs'],27)]
def render(item):
    name,scenes,length=item
    with tempfile.TemporaryDirectory() as temp:
        folder=Path(temp)
        for i,scene in enumerate(scenes):
            frames=length*24//len(scenes)
            motion=f"scale=1000:1250:force_original_aspect_ratio=increase,crop=1000:1250,zoompan=z='1.015+on*0.00018':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={frames}:s=576x720:fps=24,setsar=1,format=yuv420p"
            run(['ffmpeg','-y','-hide_banner','-loglevel','error','-i',assets/(scene+'.webp'),'-vf',motion,'-frames:v',frames,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','25','-an',folder/f'{i}.mp4'])
        (folder/'parts.txt').write_text(''.join(f"file '{i}.mp4'\n" for i in range(len(scenes))))
        # Additive synthesis from pure sine waves. No samples or third-party music.
        tone="aevalsrc=0.038*sin(2*PI*110*t)+0.022*sin(2*PI*164.81*t)+0.011*sin(2*PI*(220+0.24*sin(t/4))*t)+0.008*sin(2*PI*329.63*t)*(0.5+0.5*sin(t/3)):s=32000"
        run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',folder/'parts.txt','-f','lavfi','-i',tone,'-map','0:v','-map','1:a','-af',f'afade=t=in:d=2,afade=t=out:st={length-2}:d=2','-c:v','copy','-c:a','aac','-b:a','48k','-t',length,'-movflags','+faststart',films/(name+'.mp4')])
    print(f'{name}: {length}s, {(films/(name+".mp4")).stat().st_size//1024} KiB',flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    list(pool.map(render,stories))
