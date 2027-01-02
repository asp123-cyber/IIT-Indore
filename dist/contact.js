// Horizontal capsules in metres. Release a defeated body when its torso
// reaches the ground, independently of render detail and fading.
export const radius=e=>e.type==='heavy'?.53:e.type==='runner'?.38:.42
const solid=e=>e.hp>0||e.fallen<(e.type==='heavy'?.5:.43)
const reach=e=>radius(e)+.47

// Sweep to the earliest contact, then project the remaining motion onto
// its tangent. Repeat for corners. An overlapping spawn can always back out.
export function slide(g,dx,dz,floor,out){
 const p=g.player
 let x=p.x,z=p.z
 if(!p.level&&!g.riding)for(let pass=0;pass<3;pass++){
  const len=dx*dx+dz*dz
  if(len<1e-14)break
  let first=1,nx=0,nz=0
  for(const e of g.enemies){
   if(!solid(e))continue
   const a=x-e.x,b=z-e.z,r=reach(e)
   if(Math.abs(a)>r+Math.abs(dx)||Math.abs(b)>r+Math.abs(dz))continue
   const dot=a*dx+b*dz
   if(dot>=-1e-10)continue
   const disc=dot*dot-len*(a*a+b*b-r*r)
   if(disc<=0)continue
   const t=Math.max(0,(-dot-Math.sqrt(disc))/len)
   if(t>=first||Math.abs(floor(p)-floor(e))>=1.25)continue
   first=t;nx=a+t*dx;nz=b+t*dz
  }
  if(first===1)break
  x+=first*dx;z+=first*dz
  const push=(dx*nx+dz*nz)/Math.max(1e-12,nx*nx+nz*nz)
  dx=(dx-nx*push)*(1-first);dz=(dz-nz*push)*(1-first)
 }
 out.x=x+dx;out.z=z+dz
}
export function blocked(g,x,z,floor){
 const p=g.player
 if(p.level||g.riding)return false
 for(const e of g.enemies){
  if(!solid(e))continue
  const dx=x-e.x,dz=z-e.z,r=reach(e)
  if(Math.abs(dx)>=r||Math.abs(dz)>=r)continue
  const d=dx*dx+dz*dz
  if(d<r*r-1e-8&&d<(p.x-e.x)**2+(p.z-e.z)**2&&Math.abs(floor(p)-floor(e))<1.25)return true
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
  for(const e of g.enemies)if(solid(e)&&Math.abs(e.x-p.x)<32&&Math.abs(e.z-p.z)<32)active.push(e)
  if(active.length>next.length)next=new Int32Array(active.length*2)
  for(let pass=0;pass<8;pass++){
   let overlap=false
   buckets.clear()
   for(let i=0;i<active.length;i++){
    const e=active[i],key=Math.floor(e.x/1.1)+Math.floor(e.z/1.1)*4096
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     for(let j=buckets.get(key+u+v*4096);j>=0;j=next[j]){
      const o=active[j],dx=e.x-o.x,dz=e.z-o.z,r=radius(e)+radius(o)
      if((!e.hp&&!o.hp)||dx*dx+dz*dz>=(r-.002)**2)continue
      const d=Math.hypot(dx,dz),push=(r-d)*(e.hp&&o.hp?.51:1)
      const a=d?dx/d:Math.cos(i*2.4),b=d?dz/d:Math.sin(i*2.4)
      if(e.hp)nav.move(e,a*push,b*push)
      if(o.hp)nav.move(o,-a*push,-b*push)
      overlap=true
     }
    }
    next[i]=buckets.get(key)??-1;buckets.set(key,i)
   }
   for(const e of active){
    const dx=e.x-p.x,dz=e.z-p.z,r=reach(e)
    if(e.hp&&!p.level&&!g.riding&&dx*dx+dz*dz<r*r&&Math.abs(g.floor(p)-g.floor(e))<1.25){
     const d=Math.hypot(dx,dz),push=r-d+.001
     nav.move(e,(d?dx/d:1)*push,(d?dz/d:0)*push)
     // A hedge or wall may prevent the final outward correction.
     // Restore the legal pre-step position rather than compressing into the player.
     if(pass===7&&(e.x-p.x)**2+(e.z-p.z)**2<r*r&&
       (e.preX-p.x)**2+(e.preZ-p.z)**2>=r*r&&
       (e.preX-e.x)**2+(e.preZ-e.z)**2<2.25&&nav.clear({x:e.preX,z:e.preZ})){
      e.x=e.preX;e.z=e.preZ;e.moving=false;e.think=0
     }
     overlap=true
    }
   }
   if(!overlap)break
  }
 }
}
