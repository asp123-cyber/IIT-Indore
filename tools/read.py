import xml.etree.ElementTree as ET,collections
root=ET.parse('osm.xml').getroot()
def tags(o):return {x.get('k'):x.get('v') for x in o.findall('tag')}
ns={o.get('id'):(float(o.get('lon')),float(o.get('lat'))) for o in root.findall('node')}
if __name__=='__main__':
 print(collections.Counter(k for o in root.findall('way') for k in tags(o)))
 for o in root:
  t=tags(o)
  if 'name' in t and ('highway' not in t or 'Institute' in str(t)): print(o.tag,o.get('id'),t.get('name'),t.get('building',''),t.get('amenity',''),t.get('building:levels',''),ns.get(o.get('id'),''))
