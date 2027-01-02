// Simrol CPU rasterizer. All geometry is real world-space triangles.
// Linear camera depth is reciprocal in screen space. No graphics driver required.
typedef unsigned int U;
typedef unsigned char B;
#define INLINE static inline __attribute__((always_inline))
#define API __attribute__((visibility("default")))
#define sqr(x) ((x)*(x))
#define W 1920
#define H 1250
#define MAP 3072
#define FINE 1536
#define DENSITY 13.f
#define MAXTRI 1700000
#define GLAZING 54
#define TINTED 57
#define IS_PANE(k) ((k)==GLAZING||(k)==TINTED)
API int triangleCapacity(void){return MAXTRI;}
typedef struct {float x,y,z,u,v;} Point;
typedef struct {Point p[3]; U color; int tex; float light,far,near; } Triangle;
typedef struct {float x,y,q,u,v,h;} Proj;
typedef struct {float r,g,b;} RGB;
static Triangle tris[MAXTRI];
static float depth[W*H], shade[MAP*MAP],nearShade[FINE*FINE],*shadowTarget;
static float nearX,nearZ;
static U buffer[W*H], reflection[960*625], sky[4096*1024];
static U tex[60][350000];
static int n,w,h,ww,hh,tod,fast,livingPass;
// The actor pool occupies the last range in the Survival triangle stream.
// At a fixed viewpoint reuse opaque colour/depth, never animated geometry.
static int actorsFrom,baseValid,basePanes;
API void actorLayer(int first){actorsFrom=first;baseValid=0;}
static U cached[W*H],graded[W*H];
static float zcache[W*H];
static B lawn[W*H],nearby[MAXTRI];
typedef struct {int first,last;} Mesh;
typedef struct {int plane,id;float x,y,z,h,s,c,t,range;} Plant;
static Plant plants[40000];
static Mesh models[30];
static int np,active[40000],visible,details;
API void mesh(int id,int first,int last){models[id]=(Mesh){first,last};}
API void plant(int i,int id,float x,float y,float z,float h,float w0,float co,float si,float far){
 plants[np++]=(Plant){i,id,x,y,z,h,w0,co,si,far};
}
API int geometry(void){return details;}
// Frustum test batches of adjacent faces before projecting individual vertices.
typedef struct {float x,y,z,r,far;int reflect;} Cluster;
#define GROUP 24
static Cluster groups[MAXTRI/GROUP+1];
static int grouped;
static float cx,cy,cz,ca,sa,cb,sb,focus,midX,midY,offx,offz,sx,sz,tm,zoom;
static int mir;
static float mirrorY;
static float hazeScale;
static int rippling,reflecting,firstWater,endWater;
API U address(int id){
 if(id==-1)return (U)tris;
 if(id==-2)return (U)sky;
 if(id==-3)return (U)graded;
 if(id==-4)return (U)depth;
 return (U)tex[id];
}
INLINE float absf(float x){return __builtin_fabsf(x);}
INLINE float max(float a,float b){return a>b?a:b;}
INLINE float min(float a,float b){return a<b?a:b;}
INLINE float sat(float x){return max(0,min(1,x));}
INLINE int clamp(int x,int a,int b){return x<a?a:x>b?b:x;}
INLINE float mix(float a,float b,float m){return a+m*(b-a);}
INLINE RGB unpack(U c){return (RGB){c&255,(c>>8)&255,(c>>16)&255};}
INLINE U pack(float a,float b,float c){return 0xff000000 | (U)min(255,max(0,a)) | ((U)min(255,max(0,b))<<8) | ((U)min(255,max(0,c))<<16);}
INLINE U blend(U a,U b,float f){
 RGB m=unpack(a),n=unpack(b);
 return pack(mix(m.r,n.r,f),mix(m.g,n.g,f),mix(m.b,n.b,f));
}
API void mipmaps(int k){
 int off=0;
 for(int dim=512;dim>1;dim>>=1){
  int dst=off+dim*dim;
  for(int y=0;y<dim;y+=2)for(int x=0;x<dim;x+=2){
   U *a=tex[k]+off+y*dim+x;
   U r=0,g=0,b=0,l=0;
   for(int j=0;j<4;j++){U c=a[(j/2)*dim+(j&1)];r+=c&255;g+=(c>>8)&255;b+=(c>>16)&255;l+=c>>24;}
   tex[k][dst++]=(r>>2)|((g>>2)<<8)|((b>>2)<<16)|((l>>2)<<24);
  }
  off+=dim*dim;
 }
}
INLINE U sample(int k,float u,float v,int level){
 int dim=512>>level,off=((512*512-dim*dim)*4)/3;
 return tex[k][off+(((int)(v*dim))&(dim-1))*dim+(((int)(u*dim))&(dim-1))];
}
INLINE float quickAtan(float y, float x){
 float a=absf(y),b=absf(x),r=min(a,b)/(max(a,b)+.000001f);
 float angle=r*(.78539816f+.2447f*(1-r)+.0663f*r*(1-r));
 if(a>b)angle=1.5707963f-angle;
 if(x<0)angle=3.14159265f-angle;
 return y<0?-angle:angle;
}
INLINE float wave(float k){
 float f=k-__builtin_floorf(k);
 return 1-4*absf(f-.5f);
}
INLINE float swell(float t){
 float f=wave(t);return f*(1.5f-.5f*f*f);
}
INLINE RGB azure(float az,float el){
 int u=((int)(az*651.899f+6168))&4095;
 int v=clamp(1022-(int)(el*651.899f),0,1023);
 RGB c=unpack(sky[v*4096+u]);
 float blue=sat((c.b-c.r-8)*.0135f), high=sat(el*1.55f);
 float clouds=sat((c.r-159)*.012f);
 c.r+=clouds*18-blue*(41+24*high);
 c.g+=clouds*15-blue*(4+15*high);
 c.b+=clouds*12+blue*14;
 return c;
}
static U skyPixel(float x,float y){
 float dz=cb-sb*y,dy=sb+cb*y;
 if(mir)dy=-dy;
 float X=ca*dz-sa*x,Z=sa*dz+ca*x;
 float ang=quickAtan(Z,X);
 float el=quickAtan(dy,__builtin_sqrtf(X*X+Z*Z));
 RGB c=azure(ang,el);
 float haze=sat(1-el*4.3f);
 float s=sat((-X*sx-Z*sz+dy)/__builtin_sqrtf((1+sx*sx+sz*sz)*(1+x*x+y*y)));
 float gold=s*s*s*s;gold*=gold;
 float aureole=gold/(1+145*(1-s)),sun=sat(1-(1-s)*13900);
 if(tod==2)return pack(c.r*.51f+87*haze+79*gold,c.g*.5f+41*haze+17*gold,c.b*.72f+14+20*haze);
 float warm=tod==1,glow=aureole*104+sun*193;
 float b=sat(.14f*haze+.21f*warm*haze+gold*.31f);
 return pack(mix(c.r,255,b)+glow+warm*(gold*42+14),mix(c.g,226,b)+glow*.86f+warm*gold*16,
             mix(c.b,179,b)+glow*.68f-warm*(haze*28+gold*38+6));
}
INLINE Proj interp(Proj a, Proj b,float f){
 return (Proj){mix(a.x,b.x,f),mix(a.y,b.y,f),mix(a.q,b.q,f),mix(a.u,b.u,f),mix(a.v,b.v,f),mix(a.h,b.h,f)};
}
INLINE float lightAt(float x,float y,float z){
 float X=x+sx*y,Z=z+sz*y;
 float tx=(X-nearX)*DENSITY,tz=(Z-nearZ)*DENSITY;
 if(tx>=1&&tz>=1&&tx<FINE-2&&tz<FINE-2){
  int i=(int)tz*FINE+(int)tx;
  float h=y+.114f;
  return 1-mix(mix(nearShade[i]>h,nearShade[i+1]>h,tx-(int)tx),
             mix(nearShade[i+FINE]>h,nearShade[i+FINE+1]>h,tx-(int)tx),tz-(int)tz);
 }
 tx=(X-offx)*zoom;tz=(Z-offz)*zoom;
 if(tx<1||tz<1||tx>=MAP-2||tz>=MAP-2)return 1;
 int p=(int)tz*MAP+(int)tx;
 float h=y+.28f;
 float a=shade[p]>h,b=shade[p+1]>h,c=shade[p+MAP]>h,d=shade[p+MAP+1]>h;
 return 1-mix(mix(a,b,tx-(int)tx),mix(c,d,tx-(int)tx),tz-(int)tz);
}
INLINE U hash(U k){
 k^=k>>16;k*=0x7feb352dU;k^=k>>15;k*=0x846ca68bU;k^=k>>16;return k;
}
INLINE float chop(float x,float z){
 int i=__builtin_floorf(x),j=__builtin_floorf(z);
 float u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 U k=(U)i*12691u+(U)j*1717u;
 return mix(mix(hash(k)&255,hash(k+12691u)&255,u),mix(hash(k+1717u)&255,hash(k+14408u)&255,u),v)*.00784314f-1;
}
// Ripples are evaluated on the surface, so their wavelengths survive camera rotation.
static U water(int i,int j,float x,float z,float dist,int lake){
 float s=chop(x*.33f+tm*.077f,z*.54f-tm*.16f),e=chop(x*.12f,z*.18f+tm*.092f);
 float a=chop(x*.65f+s*.19f,z*2.08f+tm*.47f+e);
 float b=fast?s:chop(x*1.25f-z*.22f+tm*.21f,z*4.18f-tm*.69f+s*.52f);
 float c=fast?e:chop(x*2.36f+z*.33f,z*6.25f+tm*.73f+e*.47f);
 float micro=swell(3.23f*z+1.17f*x+tm*.59f+.23f*b);
 float ripple=.39f*a+.33f*b+.23f*c+.24f*s+.12f*e+.04f*micro;
 float level=sat((cy-.3f)/__builtin_sqrtf(.01f+sqr(x-cx)+sqr(z-cz)+sqr(cy-.3f)));
 float shallow=lake?sat(1-(1935-sqr(x-114.9f)-sqr(z+112.8f))*.0024f):.13f;
 float angle=sat(1-level+.054f*ripple);
 float fresnel=.24f+.65f*angle*angle+.048f*b;
 U ref;
 if(lake&&reflecting==1){
  int rx=clamp((int)(i*(fast?.33333f:.5f)+ww*(.0022f*c+.003f*e)),0,ww-1);
  int ry=clamp((int)(j*(fast?.33333f:.5f)+hh*ripple*(.019f+.007f*level)),0,hh-1);
  ref=reflection[ry*ww+rx];
  if(rx>0)ref=blend(ref,reflection[ry*ww+rx-1],.36f);
 }else{
  RGB cloud=azure(quickAtan(z-cz,x-cx),level+.067f*ripple);
  ref=pack(cloud.r,cloud.g,cloud.b);
 }
 float caustic=sat(1-absf(c+a+.23f*micro)*5)*shallow;
 float sand=shallow*(.48f+.42f*shallow);
 RGB bed=unpack(sample(4,x*.11f+c*.013f,z*.11f+b*.014f,1));
 float light=lightAt(x,.33f,z);
 float hue=8*ripple+5*s+17*caustic;
 RGB col=unpack(blend(pack(16+hue+bed.r*.52f*sand,107+hue+bed.g*.24f*sand,124+hue+bed.b*.056f*sand),ref,fresnel));
 float align=sat(((cx-x)*sx+(cz-z)*sz)/(__builtin_sqrtf((sqr(cx-x)+sqr(cz-z))*(sx*sx+sz*sz)+.01f)));
 float gleam=(sat((a+b+micro+c-2.71f)*1.72f)*.61f+align*align*align*align*sat((ripple-.50f)*3))*light;
 float f=(.7f+.29f*light)*(tod==2?.58f:1);
 return pack(col.r*f+gleam*198,col.g*f+gleam*171,col.b*(tod==2?.79f:f)+gleam*127);
}
// Draw a projected triangle with half-open scanlines and perspective-correct UVs.
static void scan(Proj a,Proj b,Proj c,Triangle *tr,int lighting){
 if(a.y>b.y){Proj k=a;a=b;b=k;}
 if(b.y>c.y){Proj k=b;b=c;c=k;}
 if(a.y>b.y){Proj k=a;a=b;b=k;}
 int lo=clamp((int)__builtin_ceilf(a.y),0,h),hi=clamp((int)__builtin_ceilf(c.y),0,h);
 if(lo>=hi)return;
 float det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
 if(absf(det)<.008f)return;
 float da=(c.y-a.y)/det,db=(b.y-a.y)/det;
 float dq=da*(b.q-a.q)-db*(c.q-a.q),du=da*(b.u-a.u)-db*(c.u-a.u),dv=da*(b.v-a.v)-db*(c.v-a.v);
 float ax=(c.x-a.x)/(c.y-a.y),bx=(b.x-a.x)/(b.y-a.y),dx=(c.x-b.x)/(c.y-b.y);
 int k=tr->tex,cut=(k>=5&&k<15)||(k>=33&&k<=35),glass=k==2,lit=k==31;
 RGB mat=unpack(tr->color);
 float nx=0,nz=0;
 if(glass){
  for(int i=1;i<=2;i++){
   float x=tr->p[i].z-tr->p[0].z,z=tr->p[0].x-tr->p[i].x;
   float l=__builtin_sqrtf(x*x+z*z);
   if(l>.0001f){nx=x/l;nz=z/l;break;}
  }
 }
 float direct=absf(tr->light);
 int level=0;
 if(k>0&&k!=31&&!IS_PANE(k)){
  float pw=(a.q+b.q+c.q)/3;
  float footprint=(absf(du-dq*a.u/a.q)+absf(dv-dq*a.v/a.q))*512/(absf(pw)+.0001f);
  level=clamp((int)__builtin_floorf(__builtin_sqrtf(footprint)*1.6f-1.32f),0,cut?5:k>=16?3:6);
 }
 for(int y=lo;y<hi;y++){
  float t=(y-a.y)/(c.y-a.y);
  float x1=a.x+ax*(y-a.y),x2=y<b.y?a.x+bx*(y-a.y):b.x+dx*(y-b.y);
  int left=clamp((int)__builtin_ceilf(min(x1,x2)),0,w),right=clamp((int)__builtin_ceilf(max(x1,x2)),0,w);
  if(left>=right)continue;
  float q=mix(a.q,c.q,t)+(left-x1)*dq,u=mix(a.u,c.u,t)+(left-x1)*du,v=mix(a.v,c.v,t)+(left-x1)*dv;
  float py=(midY-y)/focus,ray=cb-sb*py,yy=sb+cb*py;
  int idx=y*w+left;
  for(int x=left;x<right;++x,++idx,q+=dq,u+=du,v+=dv){
   if(lighting){
    if(q>shadowTarget[idx]&&(!cut||sample(k,u,v,1)>>24>105))shadowTarget[idx]=q;
    continue;
   }
   if(q<=depth[idx]&&!rippling)continue;
   if(rippling&&q<depth[idx])continue;
   float d=1/q,uu=u*d,vv=v*d;
   if(mir&&reflecting==2&&cy+yy*d>mirrorY-.025f)continue;
   if(IS_PANE(k)){
    float edge=absf(uu+.38f*vv-.68f);
    if(k==TINTED)buffer[idx]=blend(buffer[idx],tr->color,(tr->light==1.8f?.5f:.74f)+.12f*sat(1-edge*12));
    else buffer[idx]=blend(buffer[idx],tod==2?0xff77534b:0xfff7e6cb,.07f+.10f*sat(1-edge*14));
    continue;
   }
   U value=k>0&&k!=31?sample(k,uu,vv,level):0xffffffff;
   if(cut&&value>>24<106)continue;
   depth[idx]=q;
   if(!mir&&!livingPass&&k<32)lawn[idx]=(k==1&&tr->light<0);
   float px=(x-midX)/focus;
   float X=cx+(ca*ray-sa*px)*d,Z=cz+(sa*ray+ca*px)*d,Y=cy+yy*d;
   if(mir)Y=2*mirrorY-Y;
   if(k<0){buffer[idx]=water(x,y,X,Z,d,k==-1);continue;}
   RGB tx=unpack(value);
   float sun=d<590?lightAt(X,Y,Z):1;
   if(!fast&&d<113&&sun>.001f&&sun<.999f) sun=.5f*sun+.25f*(lightAt(X+.18f,Y,Z-.1f)+lightAt(X-.18f,Y,Z+.1f));
   if(k==32&&d<33){
    // Finite differences of the bark height field modulate the incident light.
    float gx=unpack(sample(32,uu+.004f,vv,level)).g-tx.g;
    float gy=unpack(sample(32,uu,vv+.004f,level)).g-tx.g;
    sun*=.9f+.3f*sat(.45f+(gx-.46f*gy)*.035f);
   }
   float ao=.85f+.15f*sat(Y*.30f);
   if(Y<1&&k!=1)ao=.96f;
   if(cut)ao=.82f+.22f*(1-vv);
   float shadeA=(cut?.71f:.537f)+direct*sun*(cut?.52f:.51f);
   if(cut){
    float trans=sat((-ca*sx-sa*sz)*.54f);
    shadeA+=trans*(.075f+.18f*sun)+.055f*(1-vv);
    tx.r*=.98f+.175f*trans;tx.g*=1.05f;tx.b*=1.22f;
    if(k>=33){
     float leafLight=sat((Y-.28f)*.19f);
     shadeA*=.71f+leafLight*.173f;
     tx.g*=.92f;tx.r+=7;tx.b+=6;
    }
   }
   if(k==0&&d<114&&mat.r>148&&absf(tr->light-.918f)>.0001f){
    // Stone has world-space UVs, independent of the untextured base face.
    float footprint=d*190.f/focus;
    int mip=footprint>=32?5:footprint>=16?4:footprint>=8?3:footprint>=4?2:footprint>=2?1:0;
    RGB stone=unpack(sample(36,X*.33f+Z*.26f+512,Y*.42f+Z*.07f+512,mip));
    shadeA*=mix(1,.975f+.0039f*(stone.r-238),sat((114-d)*.05f));
   }
   if(k==1&&d<430){
    RGB macro=unpack(sample(1,uu*.173f+1,vv*.173f+3,level>1?level-1:0));
    shadeA*=.91f+.0024f*macro.g;
    float patch=swell(X*.016f+Z*.022f)*swell(Z*.036f-X*.014f);
    tx.r*=.98f+.21f*patch;tx.g*=1.16f+.09f*patch;tx.b=tx.b*.89f+26;
   }
   float r=mat.r*tx.r*.00392157f,g=mat.g*tx.g*.00392157f,b=mat.b*tx.b*.00392157f;
   if((k==3||k==4)&&d<57&&!fast&&Y<1.2f){
    float wet=sat((chop(X*.54f,Z*.72f)+.38f*chop(X*1.7f,Z*2.2f)-.77f)*4);
    if(wet>0){
     RGB reflection=azure(quickAtan(Z-cz,X-cx),max(.01f,-yy));
     float f=wet*(.10f+.31f*sat(1+yy))*(.6f+.4f*sun);
     r=mix(r*.9f,reflection.r,f);g=mix(g*.9f,reflection.g,f);b=mix(b*.93f,reflection.b,f);
    }
   }
   if(glass){
    float dx=ca*ray-sa*px,dz=sa*ray+ca*px,dot=nx*dx+nz*dz;
    float cosine=sat(absf(dot)/__builtin_sqrtf(1+px*px+py*py));
    float f=1-cosine,edge=f*f*f*f*f;
    float height=sat((Y+2)*.063f);
    float a=quickAtan(dz-2*dot*nz,dx-2*dot*nx);
    RGB cloud=azure(a,max(.001f,yy*.63f+height*.18f));
    float refl=(.115f+.35f*edge+.19f*height)*sat(tx.g*.017f);
    r=mix(r,cloud.r*.75f,refl);g=mix(g,cloud.g,refl);b=mix(b,cloud.b,refl);
    shadeA=.82f+.14f*sun;
   }
   float f=shadeA*ao;
   float warm=sun*direct;
   if(tod==0){r*=f*(.889f+warm*.18f);g*=f*(1.015f+warm*.02f);b*=f*(1.18f-warm*.215f);}
   if(tod==1){r*=f*(.938f+warm*.317f);g*=f*(.994f+warm*.037f);b*=f*(1.27f-warm*.51f);}
   if(tod==2){
    r*=f*.54f;g*=f*.61f;b*=f*.82f;
    if(glass&&tx.r>47&&tx.g>94){r+=147;g+=94;b+=38;}
    if(lit){r=255;g=223;b=140;}
   }
   if(lit&&direct>1.5f){r=255;g=242;b=203;}
   if(direct>1.1f&&!cut&&!lit){
    // Keep the indirect ceiling light in shaded rooms and at night.
    float fill=tod==2?.52f:.30f;
    r+=fill*mat.r*tx.r/255;g+=fill*mat.g*tx.g/266;b+=fill*mat.b*tx.b/286;
   }
   if(!mir&&k==46&&reflecting==2&&absf(Y-mirrorY)<.025f){
    int rx=clamp(x*ww/w,0,ww-1),ry=clamp(y*hh/h,0,hh-1);
    RGB image=unpack(reflection[ry*ww+rx]);
    float polish=(mat.r<192?.48f:.125f)*(1-.68f*sat(-yy));
    r=mix(r,image.r,polish);g=mix(g,image.g,polish);b=mix(b,image.b,polish);
   }
   float fd=d*hazeScale;float fog=sat(fd*(tod==0?.00094f:.00127f));fog=fog*(1.13f-.36f*fog)+.18f*sat((d-1500)/1150);
   if(tod==0){r=mix(r,161,fog);g=mix(g,205,fog);b=mix(b,232,fog);}
   if(tod==1){r=mix(r,235,fog);g=mix(g,195,fog);b=mix(b,182,fog);}
   if(tod==2){r=mix(r,146,fog);g=mix(g,141,fog);b=mix(b,168,fog);}
   // Soft highlight shoulder preserves sunlit facade texture.
   if(r>214)r=214+41*(r-214)/(r-173);
   if(g>214)g=214+41*(g-214)/(g-173);
   if(b>214)b=214+41*(b-214)/(b-173);
   buffer[idx]=pack(r,g,b);
  }
 }
}
static void groupRange(int start,int end){
 for(int i=start/GROUP*GROUP;i<end;i+=GROUP){
  float X=1e5f,Y=1e5f,Z=1e5f,U=-1e5f,V=-1e5f,W0=-1e5f,far=0;
  int reflects=0;
  for(int j=i;j<i+GROUP&&j<n;j++){
   Triangle *a=tris+j;
   if(a->light>=0)reflects=1;
   far=max(far,a->far);
   for(int k=0;k<3;k++){
    Point p=a->p[k];
    X=min(X,p.x);Y=min(Y,p.y);Z=min(Z,p.z);U=max(U,p.x);V=max(V,p.y);W0=max(W0,p.z);
   }
  }
  float radius=.5f*__builtin_sqrtf(sqr(X-U)+sqr(Y-V)+sqr(Z-W0));
  groups[i/GROUP]=(Cluster){(X+U)*.5f,(Y+V)*.5f,(Z+W0)*.5f,radius,sqr(__builtin_sqrtf(far)+radius),reflects};
 }
}
API void moved(int first,int end){if(first<actorsFrom)baseValid=0;if(grouped&&first>=0&&end<=n)groupRange(first,end);}
static void groupMesh(void){groupRange(0,n);grouped=1;}
static void shadowFace(Triangle *tr,float ox,float oz,float scale){
 Proj a[3];
 for(int j=0;j<3;j++){
  Point p=tr->p[j];
  a[j]=(Proj){(p.x+p.y*sx-ox)*scale,(p.z+p.y*sz-oz)*scale,p.y,p.u,p.v,0};
 }
 if(max(a[0].x,max(a[1].x,a[2].x))<=0||min(a[0].x,min(a[1].x,a[2].x))>=w)return;
 scan(a[0],a[1],a[2],tr,1);
}
INLINE void placeVertex(Point *a,Plant p,float bend){
 float x=a->x,z=a->z;
 a->x=p.x+p.h*(p.s*(p.c*x-p.t*z)+bend);
 a->y=p.y+p.h*a->y;
 a->z=p.z+p.h*(p.s*(p.c*z+p.t*x)+bend*.47f);
}
// Two concentric directional cascades. The close one uses the actual boughs and leaf sprays.
API void contact(float x,float z){
 baseValid=0;
 nearX=(__builtin_floorf(x*DENSITY)-FINE/2)/DENSITY;
 nearZ=(__builtin_floorf(z*DENSITY)-FINE/2)/DENSITY;
 shadowTarget=nearShade;w=h=FINE;
 for(int i=0;i<FINE*FINE;i++)nearShade[i]=-500;
 for(int i=0;i<n;i++){
  Triangle *tr=tris+i;
  if(IS_PANE(tr->tex)||tr->tex<0||tr->light<0||tr->near>0||(tr->tex>=5&&tr->tex<=14))continue;
  shadowFace(tr,nearX,nearZ,DENSITY);
 }
 for(int i=0;i<np;i++){
  Plant p=plants[i];float dx=x-p.x,dz=z-p.z;
  if(absf(dx)>112||absf(dz)>96)continue;
  if(dx*dx+dz*dz>sqr(p.id>=21?22.f:54.f)){
   for(int j=0;j<4;j++)shadowFace(tris+p.plane+j,nearX,nearZ,DENSITY);
   continue;
  }
  Mesh m=models[p.id];
  for(int j=m.first;j<m.last;j++){
   Triangle tr=tris[j];
   for(int v=0;v<3;v++)placeVertex(tr.p+v,p,0);
   shadowFace(&tr,nearX,nearZ,DENSITY);
  }
 }
}
API void regroup(void){grouped=0;}
API void bake(int num,float x,float z,int mode){
 n=num;if(!grouped)groupMesh();tod=mode;mir=0;w=h=MAP;
 firstWater=n;endWater=0;
 zoom=mode==1?4.35f:4.8f;
 offx=(__builtin_floorf(x*zoom)-MAP/2)/zoom;offz=(__builtin_floorf(z*zoom)-MAP/2)/zoom;
 sx=mode==1?1.85f:.94f;sz=mode==1?-.95f:-.65f;
 shadowTarget=shade;
 for(int i=0;i<MAP*MAP;i++)shade[i]=-500;
 for(int i=0;i<num;i++){
  Triangle *tr=tris+i;
  if(tr->tex==-1){if(i<firstWater)firstWater=i;endWater=i+1;}
  if(IS_PANE(tr->tex)||tr->tex<0||tr->light<0||tr->near>0)continue;
  shadowFace(tr,offx,offz,zoom);
 }
 contact(x,z);
}
static void project(Triangle *tr,float tanx,float tany){
  Proj pts[6],a[4];int code=31,clip=0;
  for(int j=0;j<3;j++){
   Point p=tr->p[j];
   float X=p.x-cx,Z=p.z-cz,Y=(mir?2*mirrorY-p.y:p.y)-cy;
   float F=X*ca+Z*sa,R=-X*sa+Z*ca,up=Y*cb-F*sb,D=Y*sb+F*cb;
   int bits=(D<.16f)|((R<-D*tanx)<<1)|((R>D*tanx)<<2)|((up<-D*tany)<<3)|((up>D*tany)<<4);
   clip|=bits&1;code&=bits;
   a[j]=(Proj){R,up,D,p.u,p.v,0};
  }
  if(code)return;
  int m=0;
  if(clip){
   a[3]=a[0];
   for(int j=0;j<3;j++){
    Proj p=a[j],b=a[j+1];
    if(p.q>=.16f)pts[m++]=p;
    if((p.q>=.16f)!=(b.q>=.16f))pts[m++]=interp(p,b,(.16f-p.q)/(b.q-p.q));
   }
  }else {for(int j=0;j<3;j++)pts[m++]=a[j];}
  for(int j=0;j<m;j++){
   Proj *p=&pts[j];float q=1/p->q;
   p->x=midX+focus*p->x*q;p->y=midY-focus*p->y*q;
   p->q=q;p->u*=q;p->v*=q;
  }
  if(m>2)scan(pts[0],pts[1],pts[2],tr,0);
  if(m==4)scan(pts[0],pts[2],pts[3],tr,0);
}
// Choose one representation per plant, using its root for all four distant faces.
static void selectPlants(void){
 visible=0;
 for(int i=0;i<np;i++){
  Plant p=plants[i];
  float x=p.x-cx,y=p.y+p.h*.5f-cy,z=p.z-cz,dist=x*x+y*y+z*z;
  float radius=p.id>=21?(fast?15:22):fast?40:min(106,49+p.h*3.15f);
  int close=dist<radius*radius&&dist<p.range*p.range;
  for(int j=0;j<4;j++)nearby[p.plane+j]=close;
  if(!close)continue;
  float ahead=x*ca+z*sa,d=ahead*cb+y*sb,r=p.h*1.19f;
  if(d+r<.15f||absf(z*ca-x*sa)>d*midX/focus+2*r||absf(y*cb-ahead*sb)>d*midY/focus+2*r)continue;
  active[visible++]=i;
 }
}
static void branches(void){
 for(int i=0;i<visible;i++){
  Plant p=plants[active[i]]; Mesh m=models[p.id];
  float phase=.022f*p.x+.015f*p.z+tm*.176f+.29f*p.t;
  float drift=.012f*swell(phase)+.005f*swell(phase*2.53f);
  for(int j=m.first;j<m.last;j++){
   Triangle tr=tris[j];
   for(int v=0;v<3;v++){
    Point a=tr.p[v];
    float leaf=tr.tex>=33?.0057f*swell(phase*2.7f+a.x*1.7f+a.z*1.4f+a.y):0;
    float bend=(drift+leaf)*a.y*a.y;
    placeVertex(tr.p+v,p,bend);
   }
   project(&tr,midX/focus,midY/focus);
  }
  details+=m.last-m.first;
 }
}
INLINE Proj blade(float x,float y,float q){
 return (Proj){x,y,q,0,0,0};
}
// Reuse the visible terrain mask to reject roads, steps, buildings, courts and water.
// Stable world-space seeds, culled before tessellation. The central platforms are level.
static void meadow(void){
 if(cy>23||cx<-215||cx>710||cz<-551||cz>881)return;
 int N=fast?68:138;
 Triangle tuft={.tex=0,.light=.96f};
 for(int i=-N;i<=N;i++)for(int j=-N;j<=N;j++){
  int a=(int)(cx*7)+i,b=(int)(cz*7)+j;
  U seed=hash((U)a*36477u+hash((U)b));
  float x=(a+(seed&255)*.00392f)*.142857f,z=(b+((seed>>8)&255)*.00392f)*.142857f;
  if(x<-245||x>735||z<-583||z>903)continue;
  float X=x-cx,Z=z-cz,F=X*ca+Z*sa,D=F*cb-cy*sb;
  if(D<.33f||D>21||(D>12&&(seed&3)))continue;
  float q=1/D,S=focus*q,u=midX+(Z*ca-X*sa)*S,v=midY+(cy*cb+F*sb)*S;
  if(u<1||u>=w-1||v<1||v>=h-1)continue;
  int idx=(int)v*w+(int)u;
  if(!lawn[idx]||absf(depth[idx]-q)>.035f*q)continue;
  float patch=swell(x*.114f+z*.084f)*swell(z*.12f-x*.04f);
  float y0=(.058f+((seed>>16)&255)*.00035f)*S*(1+.53f*patch);
  float wind=swell(.087f*x+.042f*z+.35f*tm)*.26f;
  int n=fast||D>11?2:4;
  for(int k=0;k<n;k++){
   U rt=hash(seed+k);
   float offset=((rt&255)*.00392f-.5f),du=u+offset*.128f*S;
   float lean=offset+wind,h0=y0*(.62f+.0037f*((rt>>16)&255)),w0=max(.48f,S*.009f);
   tuft.color=(rt&1)?0x00399657:0x004da275;
   if(rt&8)tuft.color=0x00367947;
   tuft.light=.59f+((rt>>23)&255)*.0018f;
   scan(blade(du-w0,v,q),blade(du+w0,v,q),blade(du+lean*h0,v-h0,q*1.0003f),&tuft,0);
  }
  details+=n;
  if(((seed>>20)&31)==0){
   float r=max(.8f,S*.025f),y=v-y0;
   tuft.color=seed&1?0x0086dcff:0x00e6e9ff;
   if(seed&4)tuft.color=0x00b08bff;
   if(seed&8){tuft.color=seed&2?0x007c897f:0x003378be;y=v-.5f*r;r*=1.7f;}
   scan(blade(u-r,y,q*1.001f),blade(u,y-r,q*1.001f),blade(u+r,y,q*1.001f),&tuft,0);
   scan(blade(u-r,y,q*1.001f),blade(u,y+r*.69f,q*1.001f),blade(u+r,y,q*1.001f),&tuft,0);
   details+=2;
  }
 }
}

// Blend clear panes after opaque surfaces and foliage, including on idle frames.
static int panes[8192],paneCount;
static void draw(int first,int count){
 if(!first&&!mir&&!rippling)paneCount=0;
 float tanx=midX/focus,tany=midY/focus;
 if(!first&&!rippling)for(int i=0;i<w*h;i++){depth[i]=0;lawn[i]=0;}
 float marginX=__builtin_sqrtf(1+tanx*tanx),marginY=__builtin_sqrtf(1+tany*tany);
 // The tyre track pool follows the lake in the shared triangle stream.
 for(int i=rippling?firstWater:first;i<(rippling?endWater:count);i++){
  if(!rippling&&i%GROUP==0){
   Cluster g=groups[i/GROUP];
   float x=g.x-cx,z=g.z-cz,y=(mir?2*mirrorY-g.y:g.y)-cy;
   float r=z*ca-x*sa,d=x*ca+z*sa,t=d*cb+y*sb;
   if((mir&&!g.reflect)||x*x+z*z+cy*cy>g.far||t+g.r<.15f||absf(r)>t*tanx+g.r*marginX||absf(y*cb-d*sb)>t*tany+g.r*marginY){i+=GROUP-1;continue;}
  }
  Triangle *tr=tris+i;
  if(rippling&&tr->tex!=-1)continue;
  if(mir&&(tr->tex==-1||tr->light<0))continue;
  float ox=tr->p[0].x-cx,oz=tr->p[0].z-cz;
  float dd=ox*ox+oz*oz+cy*cy;
  if(dd>tr->far||dd<tr->near)continue;
  if(IS_PANE(tr->tex)){
   if(!mir&&!rippling&&paneCount<8192)panes[paneCount++]=i;
   continue;
  }
  if(w<970&&dd>480*480&&tr->tex>=5&&tr->tex<15&&mir)continue;
  if(!mir&&nearby[i])continue;
  if(tr->tex>=5&&tr->tex<15){
   // A nearly edge-on distant spray should not cut a vertical seam in its neighbour.
   float dx=tr->p[2].x-tr->p[0].x,dz=tr->p[2].z-tr->p[0].z;
   if(sqr(ox*dz-oz*dx)<.125f*(ox*ox+oz*oz)*(dx*dx+dz*dz))continue;
  }
  if(fast&&dd>320*320&&tr->tex>=5&&tr->tex<15&&cy<100)continue;
  if(mir&&dd>218*218&&tr->tex>=5&&tr->tex<15)continue;
  if(mir&&fast&&dd>355*355)continue;
  project(tr,tanx,tany);
 }
 if(rippling||first)return;
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
  int i=y*w+x;
  if(depth[i]==0)buffer[i]=skyPixel((x-midX)/focus,(midY-y)/focus);
 }
}
// Gather a small occlusion mask for atmospheric shafts and highlight diffusion.
static float glow[(W/8+1)*(H/8+1)],rays[(W/8+1)*(H/8+1)];
static void finish(void){
 int mw=(w+7)/8,mh=(h+7)/8;
 float forward=-ca*sx-sa*sz,d=forward*cb+sb;
 float sunX=(midX+focus*(sa*sx-ca*sz)/max(.01f,d))*.125f;
 float sunY=(midY-focus*(cb-forward*sb)/max(.01f,d))*.125f;
 int shafts=d>.24f&&tod!=2&&sunX>-mw&&sunX<2*mw&&sunY>-mh&&sunY<2*mh;
 if(!fast){
  for(int j=0;j<mh;j++)for(int i=0;i<mw;i++){
   float l=0;
   for(int v=0;v<8;v+=2)for(int u=0;u<8;u+=2){
    int p=clamp(j*8+v,0,h-1)*w+clamp(i*8+u,0,w-1);
    RGB c=unpack(buffer[p]);l+=sat((c.r+c.g+c.b-592)*.007f);
   }
   glow[j*mw+i]=l*.0625f;
  }
  for(int j=0;j<mh;j++)for(int i=0;i<mw;i++){
   float a=0;
   if(shafts){
    for(int k=1;k<=14;k++){
     int x=(int)mix(i,sunX,k*.025f),y=(int)mix(j,sunY,k*.025f);
     if(x>=0&&x<mw&&y>=0&&y<mh&&depth[y*8*w+x*8]==0)a+=glow[y*mw+x];
    }
   }
   float halo=glow[j*mw+i];
   if(i&&j&&i<mw-1&&j<mh-1)halo=(halo+glow[j*mw+i+1]+glow[j*mw+i-1]+glow[(j-1)*mw+i]+glow[(j+1)*mw+i])*.2f;
   rays[j*mw+i]=halo*10+a*(tod==1?2.9f:1.95f);
  }
 }
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
  int i=y*w+x;
  U pix=buffer[i];
  if(fast){graded[i]=pix;continue;}
  float q=depth[i],occl=0;
  if(x>4&&x<w-5&&y>4&&y<h-5){
   if(q>.006f){
    float limit=q*(1+.74f*q+.014f);
    float a=depth[i-4],b=depth[i+4],c=depth[i-4*w],e=depth[i+4*w];
    occl=.048f*((a>limit&&a<q*1.35f)+(b>limit&&b<q*1.35f)+(c>limit&&c<q*1.35f)+(e>limit&&e<q*1.35f));
   }
   float L=depth[i-1],R=depth[i+1],T=depth[i-w],B0=depth[i+w];
   if(absf(L-R)+absf(T-B0)>.08f*q+.00007f){
    // Smooth only discontinuities, leaving text and material detail sharp.
    U avg=blend(blend(buffer[i-1],buffer[i+1],.5f),blend(buffer[i-w],buffer[i+w],.5f),.5f);
    pix=blend(pix,avg,.32f);
   }
  }
  int j=(y>>3)*mw+(x>>3),u=(x>>3)<mw-1,v=(y>>3)<mh-1?mw:0;
  float t=(x&7)*.125f,s=(y&7)*.125f;
  float shine=mix(mix(rays[j],rays[j+u],t),mix(rays[j+v],rays[j+u+v],t),s);
  float edge=sqr((x-midX)/w)+sqr((y-midY)/h);
  RGB c=unpack(pix);
  float k=1-occl-.205f*edge*edge;
  graded[i]=pack(c.r*k+shine,c.g*k+shine*.844f,c.b*k+shine*.64f);
 }
}
static void living(void){
 details=0;
 livingPass=1;meadow();branches();livingPass=0;
 for(int i=0;i<paneCount;i++)project(tris+panes[i],midX/focus,midY/focus);
 finish();
}

API void frame(int width,int height,float x,float y,float z,float co,float si,float cp,float sp,float f,float t,int refl,int moving){
 int layered=actorsFrom>0&&actorsFrom<n&&!refl&&moving;
 int reuse=layered&&baseValid&&w==width&&h==height&&cx==x&&cy==y&&cz==z&&ca==co&&sa==si&&cb==cp&&sb==sp&&focus==f;
 baseValid=0;fast=moving;
 cx=x;cy=y;cz=z;ca=co;sa=si;cb=cp;sb=sp;tm=t;
 hazeScale=1/(1+max(cy-32,0)*.0045f);rippling=0;
 reflecting=refl;mirrorY=refl==2?cy-1.68f:.3f;
 if(refl){
  int divisor=fast?3:2;mir=1;ww=w=clamp(width/divisor,1,960);hh=h=clamp(height/divisor,1,625);focus=f/divisor;midX=w*.5f;midY=h*.5f;
  draw(0,n);
  for(int i=0;i<w*h;i++)reflection[i]=buffer[i];
 }
 mir=0;w=width;h=height;midX=w*.5f;midY=h*.5f;focus=f;
 if(layered){
  if(!reuse){
   selectPlants();draw(0,actorsFrom);basePanes=paneCount;
   for(int i=0;i<w*h;i++){cached[i]=buffer[i];zcache[i]=depth[i];}
  }else{
   paneCount=basePanes;
   for(int i=0;i<w*h;i++){buffer[i]=cached[i];depth[i]=zcache[i];}
   if(firstWater<actorsFrom){rippling=1;draw(0,n);rippling=0;}
  }
  baseValid=1;livingPass=1;draw(actorsFrom,n);livingPass=0;
 }else{selectPlants();draw(0,n);}
 if(!fast)for(int i=0;i<w*h;i++){cached[i]=buffer[i];zcache[i]=depth[i];}
 living();
}

API void ripple(float t){
 if(fast)return;
 tm=t;
 for(int i=0;i<w*h;i++){buffer[i]=cached[i];depth[i]=zcache[i];}
 if(reflecting){rippling=1;draw(0,n);rippling=0;}
 living();
}
