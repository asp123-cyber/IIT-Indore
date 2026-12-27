from read import *
import shapely as S
def xy(pt):return (round((pt[0]-75.920)*102878,2),round((22.528-pt[1])*110740,2))
ways=[]
for o in root.findall('way'):
 t=tags(o); p=[xy(ns[a.get('ref')]) for a in o.findall('nd')]; w=S.LineString(p)
 if w.is_closed:
  w=S.Polygon(p)
 ways.append((o.get('id'),t,p,w,o.get('timestamp')[:10]))
 if __name__=='__main__' and ('building'in t or 'amenity'in t or 'water'in t or 'leisure' in t):
  print(o.get('id'),o.get('timestamp')[:10],t.get('name',t.get('water','?')),len(p),tuple(round(i) for i in w.bounds),round(w.area), ' '.join('%d,%d'%a for a in p[:9]))
