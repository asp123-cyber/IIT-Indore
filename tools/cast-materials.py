"""Pack the supplied Rocketbox diffuse, normal and specular maps for the game.
Run with Pillow from the repo root after bake-cast.py."""
from pathlib import Path
from PIL import Image
import zipfile,io
src=Path('asset2.0/Assets')
out=Path('dist/media/cast')
out.mkdir(exist_ok=True,parents=True)
for name,folder,prefix in [('arjun','Male','m002'),('mira','Female','f001')]:
    directory=src/f'Characters/Players/{folder}_Survivor_Rocketbox/Textures'
    base=Image.new('RGBA',(1536,1024))
    detail=Image.new('RGB',base.size,(128,128,16))
    for part,xy,size in [('body',(0,0),1024),('head',(1024,0),512),('opacity',(1024,512),512)]:
        def read(suffix):
            img=Image.open(next(directory.glob(f'{prefix}_{part}_{suffix}.*')))
            return img.resize((size,size),Image.Resampling.LANCZOS)
        base.paste(read('color'),xy)
        if part!='opacity':
            normal=read('normal').convert('RGB')
            detail.paste(Image.merge('RGB',(*normal.split()[:2],read('specular').convert('L'))),xy)
    base.save(out/(name+'.webp'),quality=92)
    detail.save(out/(name+'-map.webp'),quality=92)
with zipfile.ZipFile(next((src/'Characters/Zombies').glob('*thin_zom.zip'))) as z:
    img=Image.open(io.BytesIO(z.read('new_thin_zombie.png')))
    img.convert('RGB').save(out/'infected.webp',quality=94)
