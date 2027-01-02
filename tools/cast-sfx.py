"""Transcode the supplied CC0 effects with ffmpeg into small mono audio cues."""
from pathlib import Path
import zipfile,subprocess
src=Path('asset2.0/Assets/Audio')
dest=Path('dist/media/cast')

def pack(name,raw,limit=1.6):
    filters=f'silenceremove=start_periods=1:start_threshold=-46dB,atrim=duration={limit},asetpts=N/SR/TB,afade=t=out:st={limit-.12}:d=0.12'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','pipe:0','-af',filters,'-ac','1','-ar','32000','-c:a','libmp3lame','-b:a','72k',str(dest/(name+'.mp3'))],input=raw,check=True)

with zipfile.ZipFile(next((src/'Zombies').glob('*_zombies.zip'))) as z:
    for i,n in enumerate((3,10,17)):
        pack('alert'+str(i),z.read('zombies/zombie-'+str(n)+'.wav'),2)
with zipfile.ZipFile(next((src/'Zombies').glob('*80_CC0*.zip'))) as z:
    for i in range(3):
        pack('wound'+str(i),z.read('hurt_0'+str(i+1)+'.ogg'),.77)
        pack('snarl'+str(i),z.read('grunt_0'+str(i+1)+'.ogg'),.75)
for i,f in enumerate(sorted((src/'Player/oga_Footsteps').glob('*.ogg'))[:3]):
    pack('step'+str(i),f.read_bytes(),.54)
pack('reload',(src/'Weapons/oga_Gun_reload_sounds/gunreload1.wav').read_bytes(),1.02)
pack('heart',(src/'Player/oga_Heartbeat_single_sound_heartbeat.mp3_.flac').read_bytes(),.92)
