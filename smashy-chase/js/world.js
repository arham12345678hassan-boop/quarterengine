/* Smashy Chase · world: smooth biomes, road grid, blocks, water + ramps, collision queries */
const BX=84,BZ=64;
const lineX=i=>i*BX+(hs(i,5)-.5)*16,lineZ=j=>j*BZ+(hs(j,7)-.5)*12;
const RT=h=>h<.5?0:h<.82?1:2,RW=[13,21,25];
const typX=i=>RT(hs(i,11)),typZ=j=>RT(hs(j,13)),rwX=i=>RW[typX(i)],rwZ=j=>RW[typZ(j)];

function cityW(x,z){const n=vn(x/300,z/300,3)*.8+vn(x/110,z/110,9)*.2+Math.max(0,1-Math.hypot(x,z)/280)*.5;return sstep(.42,.58,n)}
function greenW(x,z){return sstep(.42,.58,vn(x/260+50,z/260-20,17)*.85+vn(x/90,z/90,31)*.15)}

const cells=new Map();let CUR=null;
const ADD=o=>{scene.add(o);if(CUR)CUR.objs.push(o);return o};

const ROADM=new T.MeshLambertMaterial({color:0x1c1d20}),EDGEM=new T.MeshBasicMaterial({color:0x5a5852,fog:true}),YELM=new T.MeshBasicMaterial({color:0x6a541a,fog:true});
const dashTex=(()=>{const c=document.createElement('canvas');c.width=8;c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,8,32);const q=new T.CanvasTexture(c);q.wrapS=q.wrapT=T.RepeatWrapping;return q})();
const DASHM=new T.MeshBasicMaterial({map:dashTex,color:0x7a7870,transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
const PSIDE=L(0x2a2a28),PTOP=L(0x4a4842),PGRASS=L(0x203a24),PADM=[PSIDE,PSIDE,PTOP,PSIDE,PSIDE,PSIDE],PARKM=[PSIDE,PSIDE,PGRASS,PSIDE,PSIDE,PSIDE];
const MEDM=[PSIDE,PSIDE,PGRASS,PSIDE,PSIDE,PSIDE],FOUND=L(0x322f2a);
const LAMPHEAD=new T.MeshBasicMaterial({vertexColors:true,fog:false});
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,214,140,.55)');g.addColorStop(.5,'rgba(255,190,100,.2)');g.addColorStop(1,'rgba(255,170,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const GLOWM=new T.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const GLOWG=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const waterTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);
  x.globalAlpha=.16;x.fillStyle='#bfe6ff';for(let i=0;i<26;i++){x.fillRect(Math.random()*128,Math.random()*128,10+Math.random()*30,2)}x.globalAlpha=1;
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,5);return t})();
const WATERM=new T.MeshBasicMaterial({map:waterTex,color:0x0e3a52,transparent:true,opacity:.93,fog:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
const SHOREM=L(0x463c28),RAMPM=new T.MeshLambertMaterial({color:0x8a6a28,side:T.DoubleSide}),RAMPSTR=new T.MeshBasicMaterial({color:0x121214,side:T.DoubleSide});
[ROADM,EDGEM,YELM,DASHM,PSIDE,PTOP,PGRASS,FOUND,LAMPHEAD,GLOWM,WATERM,SHOREM,RAMPM,RAMPSTR].forEach(m=>SHARED.add(m));
const own=g=>{g.userData.own=1;return g};

const GSTEP=6,GSEG=96,gndGeo=new T.PlaneGeometry(GSTEP*GSEG,GSTEP*GSEG,GSEG,GSEG);gndGeo.rotateX(-Math.PI/2);
gndGeo.setAttribute('color',new T.BufferAttribute(new Float32Array(gndGeo.attributes.position.count*3),3));
const gnd=new T.Mesh(gndGeo,new T.MeshLambertMaterial({vertexColors:true}));gnd.receiveShadow=true;scene.add(gnd);
const CCITY=new T.Color(0x16181d),CGRASS=new T.Color(0x15260f),CSAND=new T.Color(0x2a2112),_gc=new T.Color();let gkx=1e9,gkz=1e9;
function updTerrain(px,pz){const sx=Math.round(px/GSTEP)*GSTEP,sz=Math.round(pz/GSTEP)*GSTEP;if(sx===gkx&&sz===gkz)return;gkx=sx;gkz=sz;gnd.position.set(sx,0,sz);
  const p=gndGeo.attributes.position,c=gndGeo.attributes.color;
  for(let i=0;i<p.count;i++){const x=p.getX(i)+sx,z=p.getZ(i)+sz;const bw=sstep(.44,.56,cityW(x,z)),gwv=sstep(.44,.56,greenW(x,z));
    _gc.copy(CSAND).lerp(CGRASS,gwv);const n=(vn(x/9,z/9,5)-.5)*.05;_gc.r+=n;_gc.g+=n;_gc.b+=n*.6;_gc.lerp(CCITY,bw);c.setXYZ(i,_gc.r,_gc.g,_gc.b)}
  c.needsUpdate=true}

function strip(vert,off,al,wid,len,mat,y,tile){
  const g=own(new T.PlaneGeometry(wid,len));g.rotateX(-Math.PI/2);if(!vert)g.rotateY(Math.PI/2);
  if(tile){const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*len/8)}
  const m=new T.Mesh(g,mat);vert?m.position.set(off,y,al):m.position.set(al,y,off);m.receiveShadow=true;return ADD(m)}
function medianBox(vert,off,al,wid,len){const m=new T.Mesh(UB,MEDM);vert?(m.scale.set(wid,.24,len),m.position.set(off,.12,al)):(m.scale.set(len,.24,wid),m.position.set(al,.12,off));m.receiveShadow=true;m.castShadow=true;return ADD(m)}
function roadSeg(vert,pos,w,t,a0,a1,m0,m1){
  const ac=(a0+a1)/2,mc=(m0+m1)/2,ml=m1-m0;strip(vert,pos,ac,w,a1-a0,ROADM,.02);if(ml<2)return;
  const edge=o=>strip(vert,pos+o,mc,.22,ml,EDGEM,.03),dash=o=>strip(vert,pos+o,mc,.4,ml,DASHM,.035,true),yel=o=>strip(vert,pos+o,mc,.2,ml,YELM,.03);
  if(t===0){edge(-w/2+.5);edge(w/2-.5);dash(0)}
  else if(t===1){edge(-w/2+.5);edge(w/2-.5);yel(-.3);yel(.3);dash(-w/4-.2);dash(w/4+.2)}
  else{const med=3.2;medianBox(vert,pos,mc,med,ml);edge(-w/2+.5);edge(w/2-.5);edge(-med/2-.4);edge(med/2+.4);dash(-(w/4+med/4));dash(w/4+med/4)}
}

const GREENS=[0x234d26,0x2b5c2e,0x1e4523,0x3a6a39],AUTUMN=[0x6a2a1f,0x7a521c,0x8a8678];
function treeParts(pp,x,z,s,y0,desert){
  if(desert){const g=0x2f4a28;pp.push([UB,x,y0+1.4*s,z,g,.7*s,2.8*s,.7*s]);if(hs(x,z)<.7){pp.push([UB,x+.7*s,y0+1.6*s,z,g,.9*s,.45*s,.45*s],[UB,x+1.05*s,y0+2.1*s,z,g,.45*s,1.1*s,.45*s])}return}
  const a=hs(x*1.3,z*.7),c1=a<.13?AUTUMN[(a*23|0)%3]:GREENS[(a*31|0)%4];
  pp.push([UB,x,y0+.9*s,z,0x241a10,.55*s,1.8*s,.55*s],[UB,x,y0+2.5*s,z,c1,2.5*s,1.6*s,2.5*s],[UB,x,y0+3.8*s,z,c1,1.7*s,1.3*s,1.7*s])}
function rockParts(pp,x,z,s,y0){const c=0x35373c;pp.push([UB,x,y0+.35*s,z,c,1.8*s,.7*s,1.3*s],[UB,x+.5*s,y0+.7*s,z+.2*s,0x404349,.9*s,.5*s,.8*s])}
function addProps(pp){if(!pp.length)return;const m=new T.Mesh(own(mg(pp)),mkCar.G.HM);m.castShadow=m.receiveShadow=true;ADD(m)}

function lampParts(poles,heads,x,z,y0){poles.push([UB,x,y0+3,z,0x101012,.22,6,.22],[UB,x,y0+6.1,z,0x101012,.9,.2,.22]);heads.push([UB,x-.35,y0+5.95,z,0xffe0a8,.5,.14,.3])}
function lampGlow(x,z,y0){const m=new T.Mesh(GLOWG,GLOWM);m.scale.set(15,1,15);m.position.set(x,y0+.06,z);ADD(m)}

function rampGeo(len,h,wid){const g=new T.BufferGeometry(),hw=wid/2,v=[],tri=(a,b,c)=>v.push(...a,...b,...c);
  const A=[0,0,-hw],B=[len,0,-hw],C=[len,h,-hw],D=[0,0,hw],E=[len,0,hw],F=[len,h,hw];
  tri(A,C,B);tri(D,E,F);tri(A,D,F);tri(A,F,C);tri(B,C,F);tri(B,F,E);tri(A,B,E);tri(A,E,D);
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return own(g)}
const RAMPG=rampGeo(8,2.6,7.5);
function addRamp(rec,x,z,dir){
  const m=new T.Mesh(RAMPG,RAMPM);m.position.set(x,.02,z);m.scale.x=dir;m.castShadow=m.receiveShadow=true;ADD(m);
  const s=new T.Mesh(own(new T.PlaneGeometry(.7,7.5)).rotateX(-Math.PI/2),RAMPSTR);ADD(s);s.position.set(x+dir*7.2,2.38,z);s.rotation.z=dir*Math.atan2(2.6,8);
  rec.ramps.push({x0:x,z:z,dir,len:8,wid:7.5,h:2.6})}
function addWater(rec,kind,cx,cz,hx,hz){
  rec.water.push({kind,cx,cz,hx,hz});
  const shape=(ex,mat,y)=>{let g;if(kind==='lake'){g=own(new T.CircleGeometry(1,40));g.rotateX(-Math.PI/2);g.scale(hx+ex,1,hz+ex)}else{g=own(new T.PlaneGeometry(2*(hx+ex),2*hz));g.rotateX(-Math.PI/2)}
    const m=new T.Mesh(g,mat);m.position.set(cx,y,cz);m.receiveShadow=true;return ADD(m)};
  shape(1.6,SHOREM,.03);const w=shape(0,WATERM,.055);w.userData.water=1}
function inWater(x,z){const c=cellOf(x,z);if(!c)return false;for(const w of c.water){const dx=(x-w.cx)/w.hx,dz=(z-w.cz)/w.hz;if(w.kind==='lake'?dx*dx+dz*dz<1:Math.abs(dx)<1&&Math.abs(dz)<1)return true}return false}
function rampH(x,z){const c=cellOf(x,z);if(!c||!c.ramps.length)return 0;for(const r of c.ramps){const u=(x-r.x0)*r.dir;if(u>=0&&u<=r.len&&Math.abs(z-r.z)<r.wid/2)return r.h*u/r.len}return 0}

function cellOf(x,z){let i=Math.floor(x/BX),j=Math.floor(z/BZ);if(x<lineX(i))i--;else if(x>=lineX(i+1))i++;if(z<lineZ(j))j--;else if(z>=lineZ(j+1))j++;return cells.get(i+','+j)}
function solidAt(x,z){const c=cellOf(x,z);if(!c)return false;for(const s of c.solids)if(x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1)return true;return false}
function onRoad(x,z){const i0=Math.floor(x/BX),j0=Math.floor(z/BZ);for(let k=i0-1;k<=i0+1;k++)if(Math.abs(x-lineX(k))<rwX(k)/2)return true;for(let k=j0-1;k<=j0+1;k++)if(Math.abs(z-lineZ(k))<rwZ(k)/2)return true;return false}
function surfaceAt(x,z){if(onRoad(x,z)||cityW(x,z)>.58)return 0;return greenW(x,z)>.5?1:2}

const CAR_POOL=['taxi','taxi','taxi','sedan','sedan','sedan','suv','suv','sport','sport','super'];
function genCell(i,j){
  const key=i+','+j,rec={objs:[],solids:[],water:[],ramps:[],key};CUR=rec;cells.set(key,rec);
  const X0=lineX(i),X1=lineX(i+1),Z0=lineZ(j),Z1=lineZ(j+1),rx0=rwX(i),rx1=rwX(i+1),rz0=rwZ(j),rz1=rwZ(j+1);
  const bx0=X0+rx0/2,bx1=X1-rx1/2,bz0=Z0+rz0/2,bz1=Z1-rz1/2,w=bx1-bx0,d=bz1-bz0,cx=(bx0+bx1)/2,cz=(bz0+bz1)/2;
  roadSeg(true,X0,rx0,typX(i),Z0,Z1,bz0,bz1);roadSeg(false,Z0,rz0,typZ(j),X0,X1,bx0,bx1);
  const cw=cityW(cx,cz),gw=greenW(cx,cz),r=hs(i*1.7,j*2.3),pp=[],lp=[],lh=[];
  const padBox=(mats,h)=>{const m=new T.Mesh(UB,mats);m.scale.set(w,h,d);m.position.set(cx,h/2,cz);m.receiveShadow=true;ADD(m)};
  const avoid=[];const free=(x,z,m)=>{for(const a of avoid)if(x>a.x0-m&&x<a.x1+m&&z>a.z0-m&&z<a.z1+m)return false;return true};
  if(cw>.58){
    if(r<.1){padBox(PARKM,.06);for(let k=0;k<9;k++)treeParts(pp,bx0+4+hs(i+k,j)*(w-8),bz0+4+hs(i,j+k)*(d-8),1.2+hs(k,i+j)*.6,.06,false)}
    else{padBox(PADM,.16);
      if(r<.3)rec.solids.push(building(cx,cz,w-5,26+hs(i,j+9)*26,d-5));
      else{const nx=hs(i+3,j)<.5?2:1,nz=hs(i,j+3)<.5?2:1;for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const sw=w/nx,sd=d/nz;rec.solids.push(building(bx0+sw*(a+.5),bz0+sd*(b+.5),sw-3,10+hs(i*5+a,j*5+b)*30,sd-3))}}
      for(const[lx,lz]of[[bx0+1.4,bz0+1.4],[bx1-1.4,bz0+1.4],[bx0+1.4,bz1-1.4],[bx1-1.4,bz1-1.4],[cx,bz0+1.4],[cx,bz1-1.4]]){lampParts(lp,lh,lx,lz,.16);lampGlow(lx,lz,.16)}}
  }else{
    const n=cw>.3?1+(hs(i,j+4)>.45?1:0):(hs(i+8,j)<.35?1:0);
    for(let k=0;k<n;k++){const bw=Math.min(w*.4,13+hs(i+k,j)*10),bd=Math.min(d*.5,13+hs(i,j+k)*10),bxx=n===2?(k?cx+w*.24:cx-w*.24):cx+(hs(i,j)-.5)*w*.3,bzz=cz+(hs(j,i+k)-.5)*d*.3;
      const f=new T.Mesh(UB,FOUND);f.scale.set(bw+2,.16,bd+2);f.position.set(bxx,.08,bzz);f.receiveShadow=true;ADD(f);
      const rc=building(bxx,bzz,bw,9+hs(i*3+k,j)*14,bd);rec.solids.push(rc);avoid.push(rc)}
    if(cw<.36&&hs(i*2.1,j*1.3)<.5&&w>60&&d>44){
      const river=hs(i,j*3)<.4,wh=river?6.5:7+hs(i,j)*2.5,wcx=cx+(hs(i+2,j)-.5)*w*.25;
      let hz,wcz;if(river){hz=d/2;wcz=cz}else{hz=11+hs(j,i)*4;wcz=cz+(hs(i,j+5)-.5)*(d-2*hz-8)}
      addWater(rec,river?'river':'lake',wcx,wcz,wh,hz);
      const zs=river?[cz-d*.22,cz+d*.22]:[wcz];
      for(const rz of zs){addRamp(rec,wcx-wh-8,rz,1);addRamp(rec,wcx+wh+8,rz,-1)}
      avoid.push({x0:wcx-wh-26,x1:wcx+wh+26,z0:wcz-hz-3,z1:wcz+hz+3})}
    const np=(gw>.5?12:9)+(hs(i+1,j+1)*5|0);
    for(let k=0;k<np;k++){const px=bx0+3+hs(i*7+k,j)*(w-6),pz=bz0+3+hs(j*7+k,i)*(d-6);if(!free(px,pz,3))continue;
      const pg=greenW(px,pz);if(hs(k,px)<.3)rockParts(pp,px,pz,.8+hs(pz,px)*.8,0);else treeParts(pp,px,pz,.9+hs(px,pz)*.7,0,pg<=.5)}
  }
  addProps(pp);
  if(lp.length){const a=new T.Mesh(own(mg(lp)),mkCar.G.HM);a.castShadow=true;ADD(a);const b=new T.Mesh(own(mg(lh)),LAMPHEAD);ADD(b)}
  const np2=cw>.3?(hs(i*5,j*7)<.6?1:2):(hs(i+3,j+9)<.35?1:0);
  rec.cars=[];
  for(let k=0;k<np2;k++){const vert=hs(i+k,j*2)<.5,side=hs(i*3+k,j)<.5?-1:1,kind=CAR_POOL[hs(i+k*9,j*5)*CAR_POOL.length|0];
    if(vert){const z=bz0+14+hs(i+k,j+3)*(d-28);if(d<30)continue;const x=X0+side*(rx0/2-2.4),c=spawnCar(kind,x,z,side<0?0:Math.PI);c.cell=key;rec.cars.push(c)}
    else{const x=bx0+14+hs(j+k,i+3)*(w-28);if(w<30)continue;const z=Z0+side*(rz0/2-2.4),c=spawnCar(kind,x,z,side<0?-Math.PI/2:Math.PI/2);c.cell=key;rec.cars.push(c)}}
  CUR=null;
}
function dropCell(k){const c=cells.get(k);if(!c)return;
  for(let n=cars.length-1;n>=0;n--){const q=cars[n];if(q.cell===k&&!q.driver&&q!==drv){scene.remove(q.g);cars.splice(n,1)}}
  for(const o of c.objs){scene.remove(o);o.traverse(q=>{if(q.isMesh){if(q.geometry&&q.geometry.userData.own)q.geometry.dispose();if(q.material)for(const m of[].concat(q.material))if(!SHARED.has(m))m.dispose()}})}
  cells.delete(k)}
function updWorld(burst){const F=focus(),px=F.x,pz=F.z;let pi=Math.floor(px/BX),pj=Math.floor(pz/BZ);if(px<lineX(pi))pi--;else if(px>=lineX(pi+1))pi++;if(pz<lineZ(pj))pj--;else if(pz>=lineZ(pj+1))pj++;
  let made=0;
  for(let r=0;r<=2&&(burst||made<2);r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const k=(pi+a)+','+(pj+b);if(!cells.has(k)&&(burst||made<2)){genCell(pi+a,pj+b);made++}}
  for(const k of[...cells.keys()]){const[i,j]=k.split(',').map(Number);if(Math.max(Math.abs(i-pi),Math.abs(j-pj))>3)dropCell(k)}
  updTerrain(px,pz);waterTex.offset.x+=.0006;waterTex.offset.y+=.0004}
function clearWorld(){for(const k of[...cells.keys()])dropCell(k)}
