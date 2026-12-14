/* Smashy Chase · vehicles: stats, physics (grip by surface, ramps, water), damage counter, explosions */
const cars=[],foot=[],K={};
let drv=null,PL=null,stage=1,over=0,shake=0;
const focus=()=>drv||PL;

const KIND={
  junker:{hp:80,m:1},taxi:{hp:100,m:1.1},sedan:{hp:115,m:1.2},sport:{hp:100,m:1.15},super:{hp:95,m:1.1},suv:{hp:190,m:1.8},
  cop:{hp:140,m:1.3,lights:1},swat:{hp:230,m:2,tint:0x2a2b30,lights:1},fbi:{hp:170,m:1.5,tint:0x1e2c4a,lights:1},mil:{hp:420,m:3.4,tint:0x6f7a4a}};
const NAME={junker:'beat-up junker',taxi:'taxi',sedan:'sedan',sport:'sports car',super:'supercar',suv:'SUV',cop:'police cruiser',swat:'SWAT truck',fbi:'FBI sedan',mil:'military truck'};
const G_=22,AI_K=()=>.8+.04*stage;
const CHARM=new T.MeshLambertMaterial({color:0x242427});SHARED.add(CHARM);

function tintCar(c){const k=new T.Color(c.tint);c.fbxModel.traverse(o=>{if(o.isMesh){const f=m=>{const q=m.clone();if(q.color&&!/glass|window|wheel|tire|tyre/i.test(m.name||''))q.color.multiply(k);return q};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)}})}

/* a true widening cone (trapezoid) lying flat on the ground, apex at the bumper, instead of a rectangular beam */
function coneLightGeo(nearW,farW,len){
  const hN=nearW/2,hF=farW/2,g=new T.BufferGeometry();
  const v=new Float32Array([-hN,0,0, hN,0,0, hF,0,-len, -hN,0,0, hF,0,-len, -hF,0,-len]);
  const uv=new Float32Array([.5,0, .5,0, 1,1, .5,0, 1,1, 0,1]);
  /* near edge collapses to a single UV point (the apex) so the gradient reads as a point source, not a flat strip */
  g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.computeVertexNormals();return g}
const HLG=coneLightGeo(.9,8.4,13.5);
const HLT=(()=>{const c=document.createElement('canvas');c.width=96;c.height=96;const x=c.getContext('2d');
  const g=x.createRadialGradient(48,4,1,48,4,96);g.addColorStop(0,'rgba(255,238,195,.9)');g.addColorStop(.35,'rgba(255,224,160,.4)');g.addColorStop(.75,'rgba(255,216,150,.12)');g.addColorStop(1,'rgba(255,210,140,0)');
  x.fillStyle=g;x.fillRect(0,0,96,96);
  return new T.CanvasTexture(c)})();
const HLM=new T.MeshBasicMaterial({map:HLT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.62,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});SHARED.add(HLM);

function spawnCar(kind,x,z,yaw){
  const c=mkCar(kind,x,z,yaw),kd=KIND[kind];
  Object.assign(c,{kind,max:kd.hp,dmg:0,m:kd.m,vx:0,vz:0,thr:0,st:0,hb:1,lw:[null,null],stk:0,rev:0,driver:null,dead:0,burn:0,bt:0,hcd:0,y:0,vy:0,air:0,pitch:0,rise:0,tr:0,wetT:0,wcd:0,cell:null,out:0});
  if(kd.tint){c.tint=kd.tint;if(c.fbxModel)tintCar(c)}
  if(kd.lights){c.lb=[0,1].map(s=>{const m=new T.Mesh(UB,new T.MeshBasicMaterial({color:s?0x2f6fd0:0xe0302a,fog:false}));m.scale.set(.5,.14,.3);m.position.set(s?.34:-.34,1.45,.1);c.g.add(m);return m})}
  const gl=new T.Mesh(HLG,HLM);gl.position.set(0,.06,-c.C.l/2-.1);gl.visible=false;c.g.add(gl);c.gl=gl;
  return c}

function hurt(c,raw){
  if(c.dead||raw<.5||c.hcd>0)return;
  const n=clamp(Math.round(raw),1,15);c.hcd=.1;c.dmg+=n;popup(c,n,c===drv);
  if(c===drv)shake=Math.min(1.4,shake+n*.04);
  if(c.dmg>=c.max)blowUp(c);
  else if(!c.burn&&c.dmg>=c.max*.82){c.burn=1;c.bt=.3;if(c===drv)say('Car on fire. Get out! (E)')}}
function charCar(c){
  if(c.lb)c.lb.forEach(m=>m.visible=false);
  if(c.fbxModel)c.fbxModel.traverse(o=>{if(o.isMesh){const f=m=>{const q=m.clone();if(q.color)q.color.multiplyScalar(.15);if(q.emissive)q.emissive.setHex(0);return q};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)}});
  else if(c.shell)c.shell.material=CHARM}
function blowUp(c){
  if(c.dead)return;c.dead=1;c.dmg=c.max;c.burn=0;charCar(c);
  BOOM.redBoom(c.x,c.y+.5,c.z,7.5,false);
  for(let k=0;k<26;k++)trail(c.x+(Math.random()-.5)*2.5,1+Math.random()*2,c.z+(Math.random()-.5)*2.5,(Math.random()-.5)*6,3+Math.random()*5,(Math.random()-.5)*6,2.4+Math.random()*1.6,k%3?0x2a2a2e:0xff6a2a,1.6+Math.random()*1.4,.7);
  const near=Math.hypot(c.x-focus().x,c.z-focus().z);if(near<60)shake=Math.min(2,shake+1.2*(1-near/60)+.3);
  for(const o of cars){if(o===c||o.dead)continue;const d=Math.hypot(o.x-c.x,o.z-c.z);if(d<11){hurt(o,15);const k=(1-d/11)*16/(o.m||1);o.vx+=(o.x-c.x)/(d||1)*k;o.vz+=(o.z-c.z)/(d||1)*k}}
  for(let i=foot.length-1;i>=0;i--)if(Math.hypot(foot[i].x-c.x,foot[i].z-c.z)<10)killFoot(foot[i]);
  if(!drv&&PL&&Math.hypot(PL.x-c.x,PL.z-c.z)<9)hurtPL(30);
  if(c.driver==='ai'){score+=100;kills++}
  const wasPlayer=c===drv;c.driver=null;c.thr=0;c.st=0;c.hb=1;
  if(wasPlayer)showWasted(false,'Your car exploded')}

function drive(c,dt){
  const C=c.C;c.hcd=Math.max(0,c.hcd-dt);
  if(!c.driver){c.thr=0;c.st=0;c.hb=1}
  const sp0=c.vx*c.vx+c.vz*c.vz;
  if(!c.driver&&!c.air&&sp0<.04&&c.y<.05&&c.wetT===0&&!c.burn&&c.dmg<c.max*.5){c.vx=c.vz=0;return}
  const sf=surfaceAt(c.x,c.z),offK=sf===0?1:sf===1?.78:.62,wet=!c.air&&c.y<.4&&inWater(c.x,c.z);
  let mx=C.mx*(sf===0?1:sf===1?.92:.82);if(c.driver==='ai')mx*=AI_K();if(c.dmg>c.max*.6)mx*=.92;if(wet)mx*=.5;
  let fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),vf=c.vx*fx+c.vz*fz;const vf0=vf;
  if(!c.air){
    if(!c.dead){if(c.thr>0)vf+=mx*1.05*c.thr*dt*Math.max(0,1-Math.max(0,vf)/(mx*1.04));else if(c.thr<0){if(vf>1.5)vf-=mx*1.7*dt;else vf=Math.max(vf+mx*.55*c.thr*dt,-mx*.35)}if(c.hb)vf*=Math.exp(-.8*dt)}else vf*=Math.exp(-1.6*dt);
    vf-=vf*.32*dt;c.vx+=fx*(vf-vf0);c.vz+=fz*(vf-vf0);
    const sp=Math.abs(vf),tr=(c.driver==='ai'?Math.max(C.tn*1.45,2.1):C.tn*1.2)*Math.min(sp/7,1)/(1+sp/55)*(c.hb?1.45:1)*offK,ny=c.yaw-c.st*tr*(vf>=0?1:-1)*dt;
    if(c.y>3||!carHit(c,c.x,c.z,ny))c.yaw=ny}
  fx=-Math.sin(c.yaw);fz=-Math.cos(c.yaw);const rx=Math.cos(c.yaw),rz=-Math.sin(c.yaw);
  vf=c.vx*fx+c.vz*fz;let vl=c.vx*rx+c.vz*rz;
  if(!c.air){let gr=7*offK;if(c.hb)gr=.9;else if(Math.abs(c.st)>.55&&Math.abs(vf)>mx*.62)gr=2.2*offK;vl*=Math.exp(-gr*dt);c.vx=fx*vf+rx*vl;c.vz=fz*vf+rz*vl}
  if(wet){const k=Math.exp(-2.4*dt);c.vx*=k;c.vz*=k}
  const spd=Math.hypot(c.vx,c.vz),drifting=Math.abs(vl)>4.5&&spd>9&&!c.dead&&!c.air&&!wet;
  for(let k=0;k<2;k++){if(!drifting){c.lw[k]=null;continue}const s=k?1:-1,wx=c.x-fx*C.l*.32+rx*s*C.w*.42,wz=c.z-fz*C.l*.32+rz*s*C.w*.42;
    if(sf===0){if(!c.lw[k])c.lw[k]=[wx,wz];else if(Math.hypot(wx-c.lw[k][0],wz-c.lw[k][1])>.7){skid(c.lw[k][0],c.lw[k][1],wx,wz);c.lw[k]=[wx,wz]}}else c.lw[k]=[wx,wz];
    if(Math.random()<.4)trail(wx,.5,wz,(Math.random()-.5)*1.3,.8+Math.random()*.6,(Math.random()-.5)*1.3,1.15+Math.abs(vl)*.045,sf===0?0xc9cbd2:sf===1?0x8fa06b:0xc9a874,1.0,.4)}
  c.tr-=dt;
  if(spd>5&&c.tr<=0&&!c.air&&!c.dead&&!wet){c.tr=.1;const sz=.6+Math.min(spd,45)*.016,al=.16+Math.min(spd,45)*.0028;
    trail(c.x-fx*C.l*.5,.36+c.y,c.z-fz*C.l*.5,-fx*1+(Math.random()-.5)*.4,.55+Math.random()*.25,-fz*1+(Math.random()-.5)*.4,sz,0xa9adb4,1.6+Math.random()*.4,al)}
  if(!c.dead){
    if(c.dmg>c.max*.5&&Math.random()<dt*(c.dmg>c.max*.8?20:11))trail(c.x-fx*C.l*.1,1.2+c.y,c.z-fz*C.l*.1,(Math.random()-.5)*.7,1.8+Math.random()*.8,(Math.random()-.5)*.7,1.0,c.burn?0x1c1c1e:0x8c8c92,1.6,.55);
    if(c.burn){if(Math.random()<dt*34)PART.emit(c.x-fx*C.l*.15+(Math.random()-.5),1.1+c.y,c.z-fz*C.l*.15+(Math.random()-.5),(Math.random()-.5)*1.4,3.2+Math.random()*2,(Math.random()-.5)*1.4,.55+Math.random()*.4,.7,.55,Math.random()<.5?0xff8a2a:0xffc040,.95,2);
      c.bt-=dt;if(c.bt<=0){c.bt=.32;hurt(c,1)}}}
  else if(Math.random()<dt*10)trail(c.x,1.2,c.z,(Math.random()-.5),2+Math.random(),(Math.random()-.5),1.3,0x232326,1.8,.6);
  if(sf>0&&spd>7&&!c.air&&Math.random()<dt*11)trail(c.x-fx*C.l*.3,.3,c.z-fz*C.l*.3,(Math.random()-.5)*1.4,.8+Math.random()*.6,(Math.random()-.5)*1.4,1.0,sf===1?0x6f8a52:0xbd9860,.85,.38);
  const nx=c.x+c.vx*dt;if(c.y<3&&carHit(c,nx,c.z,c.yaw)){wallHit(c,Math.abs(c.vx));c.vx*=-.35;c.vz*=.85}else c.x=nx;
  const nz=c.z+c.vz*dt;if(c.y<3&&carHit(c,c.x,nz,c.yaw)){wallHit(c,Math.abs(c.vz));c.vz*=-.35;c.vx*=.85}else c.z=nz;
  const gh=rampH(c.x,c.z);
  if(c.air){c.vy-=G_*dt;c.y+=c.vy*dt;
    if(c.y<=gh){const imp=-c.vy;c.y=gh;c.air=0;c.vy=0;c.rise=0;
      if(imp>8)hurt(c,(imp-8)*1.5);
      if(inWater(c.x,c.z))for(let k=0;k<14;k++)PART.emit(c.x+(Math.random()-.5)*3,.3,c.z+(Math.random()-.5)*3,(Math.random()-.5)*7,3+Math.random()*5,(Math.random()-.5)*7,.9,.8,.9,0xd2ecff,.75,.8);
      else if(imp>5)for(let k=0;k<6;k++)trail(c.x,.4,c.z,(Math.random()-.5)*5,1,(Math.random()-.5)*5,1.4,0xbdbdc4,.8,.5)}}
  else if(c.y-gh>.7&&c.rise>2){c.air=1;c.vy=c.rise*.95}
  else{c.rise=(gh-c.y)/Math.max(dt,.001);c.y=gh}
  if(wet){c.wetT=Math.min(1,c.wetT+dt*2);c.wcd-=dt;if(c.wcd<=0){c.wcd=.4;hurt(c,8);for(let k=0;k<5;k++)PART.emit(c.x+(Math.random()-.5)*2.5,.3,c.z+(Math.random()-.5)*2.5,(Math.random()-.5)*4,2+Math.random()*3,(Math.random()-.5)*4,.8,.8,.8,0xd2ecff,.7,.8)}}
  else c.wetT=Math.max(0,c.wetT-dt*2);
  const roll=clamp(-vl*.006,-.07,.07),tgt=c.air?clamp(Math.atan2(c.vy,Math.max(spd,6)),-.6,.6):clamp(Math.atan2(c.rise,Math.max(spd,5)),-.5,.5);
  c.pitch+=(tgt-c.pitch)*Math.min(1,dt*9);
  c.g.position.set(c.x,c.y-.6*c.wetT,c.z);c.g.rotation.set(c.pitch,c.yaw,roll);
  if(c.lb){const on=!c.dead&&c.driver!=='player',f=Math.sin(t*14+c.x)>0;c.lb[0].visible=on&&f;c.lb[1].visible=on&&!f}
  c.gl.visible=!!c.driver&&!c.dead&&!wet}
function wallHit(c,sp){if(sp>9){hurt(c,(sp-9)*.8);if(c===drv)shake=Math.min(1.4,shake+sp*.02);smoke(c.x,1,c.z,0,1.5,0,1.8,0xbbbbc4,.6)}}
function carHit(c,x,z,yaw){const C=c.C,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),hl=C.l/2,hw=C.w/2;
  for(const[u,v]of[[hl,hw],[hl,-hw],[-hl,hw],[-hl,-hw],[hl,0],[-hl,0]])if(solidAt(x+fx*u+rx*v,z+fz*u+rz*v))return 1;return 0}
function bump(){for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j];
  if(Math.abs(a.x-b.x)>7||Math.abs(a.z-b.z)>7||Math.abs(a.y-b.y)>1.8)continue;
  if(!a.driver&&!b.driver&&a.vx*a.vx+a.vz*a.vz+b.vx*b.vx+b.vz*b.vz<.05)continue;
  let best=1e9,nx=0,nz=0,ov=0;for(const u of[.25,-.25])for(const v of[.25,-.25]){const ax=a.x-Math.sin(a.yaw)*a.C.l*u,az=a.z-Math.cos(a.yaw)*a.C.l*u,bx=b.x-Math.sin(b.yaw)*b.C.l*v,bz=b.z-Math.cos(b.yaw)*b.C.l*v,d=Math.hypot(bx-ax,bz-az),mn=a.C.w*.55+b.C.w*.55;if(d<mn&&d<best){best=d;ov=mn-d;nx=(bx-ax)/(d||1);nz=(bz-az)/(d||1)}}
  if(best>=1e8)continue;const ma=a.m,mb=b.m,pa=ov*mb/(ma+mb),pb=ov*ma/(ma+mb);
  if(!carHit(a,a.x-nx*pa,a.z-nz*pa,a.yaw)){a.x-=nx*pa;a.z-=nz*pa}if(!carHit(b,b.x+nx*pb,b.z+nz*pb,b.yaw)){b.x+=nx*pb;b.z+=nz*pb}
  const vn_=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(vn_>0){const j2=1.5*vn_/(1/ma+1/mb);a.vx-=j2*nx/ma;a.vz-=j2*nz/ma;b.vx+=j2*nx/mb;b.vz+=j2*nz/mb;
    if(vn_>8){hurt(a,(vn_-8)*.8*mb/ma);hurt(b,(vn_-8)*.8*ma/mb);smoke((a.x+b.x)/2,1,(a.z+b.z)/2,0,2,0,2,0xcfcfd6,.5)}}}}
