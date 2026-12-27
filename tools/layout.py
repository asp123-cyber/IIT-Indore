"""Run from a folder containing the OSM API export osm.xml and Copernicus crop near.xyz (see README)."""
from coords import *
import numpy as np, json
from scipy.ndimage import gaussian_filter,map_coordinates
from pathlib import Path
dest=Path(__file__).resolve().parents[1]/'dist'
campus=next(w for i,t,p,w,d in ways if i=='659577709')
data={'boundary':list(campus.exterior.coords),'lots':[], 'roads':[],'markers':[]}
for i,t,p,w,d in ways:
 id=int(i)
 if 'highway' in t:
  if not (w.distance(campus)<25 or id in [987953067,987953068,987953080,987953081,1201592411,582889013,987953083,987953082,1575328409,209239152]):continue
  if id==987953071:p=p[:2]
  if id==1595229501:continue # rebuilt from the lake centre
  j=S.LineString(p).intersection(S.box(-1050,-940,1700,1360))
  for k in S.get_parts(j):
   if k.length>0:data['roads'].append([id, t['highway'],list(k.coords)])
 elif id!=659577709 and not id in [988196440,1201589261] and ('building' in t or 'amenity'in t or 'water'in t or 'leisure'in t) and w.distance(campus)<100:
  data['lots'].append([id,t.get('name') or t.get('operator') or t.get('water',''),list(p),d])
for o in root.findall('node'):
 t=tags(o)
 if 'name'in t and ('Gate' in t['name'] or 'Court' in t['name'] or 'Volleyball' in t['name']):data['markers'].append([t['name'],*xy(ns[o.get('id')])])
(dest/'campus.json').write_text(json.dumps(data,separators=(',',':')))
a=np.loadtxt('near.xyz');x=np.unique(a[:,0]);z=np.unique(a[:,1])[::-1]
height=gaussian_filter(a[:,2].reshape(len(z),len(x)),1.4)
u,v=np.meshgrid(np.linspace(-4400,4400,221),np.linspace(-4400,4400,221))
h=map_coordinates(height,[(z[0]-22.528+v/110740)*3600,(75.92+u/102878-x[0])*3600],order=1,mode='nearest')
np.round((h-585)*10).astype('<i2').tofile(dest/'terrain.bin')
print('Roads',len(data['roads']), 'Lots',len(data['lots']),data['markers'])
print([(f[0],f[1]) for f in data['lots']])
