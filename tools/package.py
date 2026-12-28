"""Export an offline HTML and a ZIP with every runtime and source dependency."""
import base64,json,re,zipfile,html,hashlib
from pathlib import Path
root=Path(__file__).resolve().parent.parent
d=root/'dist'
def encode(p):
 return base64.b64encode(p.read_bytes()).decode()
def fonts(t):
 for p in (d/'media').glob('*.woff2'):
  t=t.replace('url(media/'+p.name+')','url(data:font/woff2;base64,'+encode(p)+')')
 return t
source=(d/'index.html').read_text(encoding='utf-8').replace('<link rel="stylesheet" href="style.css">','<style>'+fonts((d/'style.css').read_text(encoding='utf-8'))+'</style>')
source=re.sub('<link rel="preload".*?>','',source)
references=(d/'references.html').read_text(encoding='utf-8').replace('href="campus.json" download','href="data:application/json;base64,'+encode(d/'campus.json')+'" download="campus.json"')
references=references.replace('<head>','<head><base target="_blank">').replace('url(media/dm-sans.woff2)','local(Arial)').replace('url(media/source-serif-4.woff2)','local(Georgia)')
source=re.sub(r'<a href="references.html".*?</a><a href="[^"]+">Download source</a>','<button id="refsOpen" style="color:var(--gold)">Reference inventory</button>',source)
source=source.replace('<div id="loading">','<dialog id="refs" style="width:min(950px,96vw);height:88vh;overflow:hidden"><button class="circle close" onclick="this.parentElement.close()" aria-label="Close references">×</button><iframe title="Sources" style="border:none;width:100%;height:100%" srcdoc="'+html.escape(references,quote=True)+'"></iframe></dialog><div id="loading">')
data={p.name:encode(p) for p in [d/'render.wasm',d/'campus.json',d/'terrain.bin',*(d/'media').glob('*.jpg')]}
js='const payload='+json.dumps(data)+';\nconst inlineAsset=name=>Promise.resolve(new Response(Uint8Array.from(atob(payload[name]),s=>s.charCodeAt(0))));\nconst modules={};\n'
for module in ['layout','graphics','botany','fittings','sports','library','materials','detail','mess','residence','halls','suites','vsb','cafes','architecture','world','places','air','groves','shaders','gpu','scene','map','music','activities','app']:
 t=(d/(module+'.js')).read_text(encoding='utf-8')
 exports=re.findall(r'export (?:async )?(?:function|const) (\w+)',t)
 t=re.sub(r"import (\{[^}]+\}) from './(\w+).js'",r'const \1=modules.\2;',t)
 t=t.replace('export ','').replace('fetch(','inlineAsset(').replace("pic.src='media/'+name+'.jpg'","pic.src='data:image/jpeg;base64,'+payload[name+'.jpg']")
 js+='modules.'+module+'=(()=>{\n'+t+'\nreturn {'+','.join(exports)+'}})();\n'
js+='document.getElementById("refsOpen").onclick=()=>document.getElementById("refs").showModal();'
source=source.replace('<script type="module" src="app.js"></script>','<script type="module">'+js+'</script>')
assert 'src="app.js"' not in source and 'from \'./' not in js
assert 'id="refsOpen"' in source and 'Download source</a>' not in source
# Insert the soundtrack last to avoid copying a large string during assembly.
track=d/'media'/'campus.m4a'
assert source.count('src="media/campus.m4a"')==1
source=source.replace('src="media/campus.m4a"','src="data:audio/mp4;base64,'+encode(track)+'"')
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
