"""Export an offline HTML and a ZIP with every runtime and source dependency."""
import argparse,base64,json,re,zipfile,html,hashlib
from pathlib import Path
root=Path(__file__).resolve().parent.parent
d=root/'dist'
parser=argparse.ArgumentParser()
parser.add_argument('--standalone',type=Path,help='Export just the offline page to this path')
parser.add_argument('--survival-music',type=Path,help='Embed a private MP3 in this standalone page only')
opts=parser.parse_args()
if opts.survival_music and not opts.standalone:
 parser.error('--survival-music requires --standalone to avoid archiving personal audio')
def encode(p):
 return base64.b64encode(p.read_bytes()).decode()
def fonts(t):
 for p in (d/'media').glob('*.woff2'):
  t=t.replace('url(media/'+p.name+')','url(data:font/woff2;base64,'+encode(p)+')')
 return t
source=(d/'index.html').read_text(encoding='utf-8')
# Pages CSP hashes the hosted import map. The standalone export inlines
# its own local scripts, audio, images and reference iframe instead.
source=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', source)
source=re.sub(r'<link rel="stylesheet" href="style.css[^"]*">',lambda _: '<style>'+fonts((d/'style.css').read_text(encoding='utf-8'))+'</style>',source)
source=re.sub('<link rel="preload".*?>','',source)
references=(d/'references.html').read_text(encoding='utf-8').replace('href="campus.json" download','href="data:application/json;base64,'+encode(d/'campus.json')+'" download="campus.json"')
references=references.replace('<head>','<head><base target="_blank">').replace('url(media/dm-sans.woff2)','local(Arial)').replace('url(media/source-serif-4.woff2)','local(Georgia)')
references=references.replace('href="media/cast/Microsoft-Rocketbox-MIT.txt"','href="data:text/plain;base64,'+encode(d/'media/cast/Microsoft-Rocketbox-MIT.txt')+'" download="Microsoft-Rocketbox-MIT.txt"')
source=re.sub(r'<a href="references.html".*?</a><a href="[^"]+"[^>]*>Download source</a>','<button id="refsOpen" style="color:var(--gold)">Reference inventory</button>',source)
source=source.replace('<div id="loading">','<dialog id="refs" style="width:min(950px,96vw);height:88vh;overflow:hidden"><button class="circle close" onclick="this.parentElement.close()" aria-label="Close references">×</button><iframe title="Sources" style="border:none;width:100%;height:100%" srcdoc="'+html.escape(references,quote=True)+'"></iframe></dialog><div id="loading">')
data={p.name:encode(p) for p in [d/'render.wasm',d/'campus.json',d/'terrain.bin',d/'actors.bin',*([d/'media'/'horizon.mp3'] if not opts.survival_music else []),*(d/'media').glob('*.jpg'),*(d/'media'/'cast').glob('*.*')]}
# Keep ES modules (including cycles) intact and use the same dependency graph
# as Pages. Bare specifiers resolve even when the importing URL is a data URI.
imports={}
for path in sorted(d.glob('*.js')):
 t=path.read_text(encoding='utf-8')
 t=re.sub(r"""(from\s+['"])\./([\w-]+\.js)""",r'\1simrol/\2',t)
 t=t.replace("import('./","import('simrol/")
 if path.name=='scene.js':
  t=t.replace("fetch('","window.inlineAsset('")
 if path.name=='materials.js':
  t=t.replace("pic.src='media/'+name+'.jpg'","pic.src='data:image/jpeg;base64,'+window.campusAssets[name+'.jpg']")
 imports['simrol/'+path.name]='data:text/javascript;base64,'+base64.b64encode(t.encode('utf-8')).decode()
js='<script>window.campusAssets='+json.dumps(data)+';\n'
js+='window.inlineAsset=name=>Promise.resolve(new Response(Uint8Array.from(atob(window.campusAssets[name.split("?")[0]]),s=>s.charCodeAt(0))));</script>\n'
js+='<script type="importmap">'+json.dumps({'imports':imports})+'</script>\n'
js+='<script type="module">import "simrol/app.js";document.getElementById("refsOpen").onclick=()=>document.getElementById("refs").showModal();</script>'
source=re.sub(r'<script type="importmap">.*?</script>\s*<script type="module" src="app\.js[^"]*"></script>',lambda _:js,source,flags=re.S)
assert 'src="app.js' not in source and 'href="style.css' not in source and 'simrol/app.js' in source
assert 'id="refsOpen"' in source and 'Download source</a>' not in source
# Insert the soundtrack last to avoid copying a large string during assembly.
track=d/'media'/'campus.m4a'
assert source.count('src="media/campus.m4a"')==1
source=source.replace('src="media/campus.m4a"','src="data:audio/mp4;base64,'+encode(track)+'"')
if opts.standalone:
 if opts.survival_music:
  label=opts.survival_music.stem.split(' __ ')[0]
  audio='<audio id="gameTrack" data-title="'+html.escape(label,quote=True)+'" loop preload="none" src="data:audio/mpeg;base64,'+encode(opts.survival_music)+'"></audio>'
  source=source.replace('</body>',audio+'</body>')
 opts.standalone.write_text(source,encoding='utf-8',newline='\n')
 print('Exported',opts.standalone)
 raise SystemExit
(root/'IIT-Indore.html').write_text(source,encoding='utf-8',newline='\n')
# Keep the modular help panel usable after extraction, with a non-recursive
# source download. The full distribution also includes V2 and visual proofs.
def relative(p):
 return p.relative_to(root).as_posix()
def archive(out,paths):
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as pack:
  for path in sorted(paths):
   pack.write(path,'Simrol-3D-V3/'+relative(path))
 with zipfile.ZipFile(out) as pack:
  assert not pack.testzip()
  assert len(pack.namelist())==len(set(pack.namelist()))
 print(out.name,len(paths),'files',out.stat().st_size,'bytes')
def files(folder):
 return [p for p in (root/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix!='.zip']
source_files=files('dist')+files('tools')
source_files.extend(p for p in root.iterdir() if p.is_file() and (p.name in
 ['.gitignore','.gitattributes','package.json','package-lock.json','IIT-Indore.html','index.html'] or (p.suffix=='.md' and p.name!='INVENTORY.md')))
download=d/'Simrol-3D.zip'
# The modular source download regenerates the standalone page from its assets.
archive(download,[p for p in source_files if p.name!='IIT-Indore.html']+[root/'baseline-v2.zip'])
all_files=source_files+files('screenshots')+[root/'baseline-v2.zip',download]
manifest=root/'INVENTORY.md'
table=['# Simrol 3D V3 file inventory','',
       'Each row gives the uncompressed size and SHA-256 of a delivered file. This inventory excludes its own hash and the enclosing ZIP. The source download and V2 snapshot are self-contained archives. Local dependency caches are excluded.','',
       '| Path | Bytes | SHA-256 |','| --- | ---: | --- |']
for path in sorted(all_files):
 table.append(f'| `{relative(path)}` | {path.stat().st_size} | `{hashlib.sha256(path.read_bytes()).hexdigest()}` |')
table.extend(['','## V2 baseline','','| Archived path | Bytes | SHA-256 |','| --- | ---: | --- |'])
with zipfile.ZipFile(root/'baseline-v2.zip') as v2:
 for name in sorted(v2.namelist()):
  data=v2.read(name)
  table.append(f'| `{name}` | {len(data)} | `{hashlib.sha256(data).hexdigest()}` |')
manifest.write_text('\n'.join(table)+'\n',encoding='utf-8',newline='\n')
archive(root/'Simrol-3D-V3.zip',all_files+[manifest])
