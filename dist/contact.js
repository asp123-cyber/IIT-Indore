// Horizontal body capsules, in metres. Player steps are already subdivided
// by expedition. Reject only motion into a capsule so escape is always possible.
export const radius=e=>e.type==='heavy'?.49:e.type==='runner'?.34:.38
export function blocked(g,x,z,floor){
 const p=g.player
 if(p.level||g.riding)return false
 for(const e of g.enemies){
  if(!e.hp)continue
  const dx=x-e.x,dz=z-e.z,r=.42+radius(e)
  if(Math.abs(dx)>=r||Math.abs(dz)>=r)continue
  const d=dx*dx+dz*dz
  if(d<r*r&&d<(p.x-e.x)**2+(p.z-e.z)**2&&Math.abs(floor(p)-floor(e))<1.25)return true
 }
 return false
}

// Iterative projection lets a line of pursuers spread along a wall. Rebuild
// local buckets each pass, since a correction can cross a cell boundary.
export function contactSolver(nav){
 const buckets=new Map(),active=[]
 let next=new Int32Array(128)
 return function solve(g){
  const p=g.player
  active.length=0
  for(const e of g.enemies)if(e.hp&&Math.abs(e.x-p.x)<32&&Math.abs(e.z-p.z)<32)active.push(e)
  if(active.length>next.length)next=new Int32Array(active.length*2)
  for(let pass=0;pass<8;pass++){
   let overlap=false
   buckets.clear()
   for(let i=0;i<active.length;i++){
    const e=active[i],key=Math.floor(e.x)+Math.floor(e.z)*4096
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     for(let j=buckets.get(key+u+v*4096);j>=0;j=next[j]){
      const o=active[j],dx=e.x-o.x,dz=e.z-o.z,r=radius(e)+radius(o)
      if(dx*dx+dz*dz>=r*r)continue
      const d=Math.hypot(dx,dz),push=(r-d)*.51
      const a=d?dx/d:Math.cos(i*2.4),b=d?dz/d:Math.sin(i*2.4)
      nav.move(e,a*push,b*push);nav.move(o,-a*push,-b*push)
      overlap=true
     }
    }
    next[i]=buckets.get(key)??-1;buckets.set(key,i)
    const dx=e.x-p.x,dz=e.z-p.z,r=radius(e)+.42
    if(!p.level&&!g.riding&&dx*dx+dz*dz<r*r&&Math.abs(g.floor(p)-g.floor(e))<1.25){
     const d=Math.hypot(dx,dz),push=r-d+.001
     nav.move(e,(d?dx/d:1)*push,(d?dz/d:0)*push)
     overlap=true
    }
   }
   if(!overlap)break
  }
 }
}
