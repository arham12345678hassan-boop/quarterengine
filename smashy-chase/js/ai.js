/* Smashy Chase · police: drive, ram, bail out the moment they're in range, then chase on foot */
const BAIL_R=24;
const UNI={cop:0x24345a,swat:0x1a1b1f,fbi:0x15151a,mil:0x55603a};
function think(c,dt){
  if(c.dead||c.driver!=='ai'){return}
  const F=focus(),dx=F.x-c.x,dz=F.z-c.z,d=Math.hypot(dx,dz),sp=Math.hypot(c.vx,c.vz);
  if(!over&&d<BAIL_R&&foot.length<14&&!c.air){bail(c);return}
  const fvx=F.vx||0,fvz=F.vz||0,ld=Math.min(d/45,1.2),tx=F.x+fvx*ld*.5,tz=F.z+fvz*ld*.5;
  let wy=Math.atan2(-(tx-c.x),-(tz-c.z));const look=9+sp*.45,
    ok=(x,z)=>!solidAt(x,z)&&!inWater(x,z),clr=a=>ok(c.x-Math.sin(a)*look,c.z-Math.cos(a)*look)&&ok(c.x-Math.sin(a)*look*.5,c.z-Math.cos(a)*look*.5);
  if(!clr(wy))for(const o of[.55,-.55,1.1,-1.1,1.7,-1.7,2.4,-2.4])if(clr(wy+o)){wy+=o;break}
  let df=wy-c.yaw;df=Math.atan2(Math.sin(df),Math.cos(df));c.st=-Math.max(-1,Math.min(1,df*2.2));c.thr=1;c.hb=0;
  if(Math.abs(df)>1.1&&sp>16){c.thr=0;c.hb=sp>20&&Math.abs(df)>1.3?1:0}
  if(sp<2)c.stk+=dt;else c.stk=0;if(c.stk>.9){c.rev=.9;c.stk=0}if(c.rev>0){c.rev-=dt;c.thr=-1;c.st=-c.st;c.hb=0}
}
function bail(c){
  if(c.out)return;c.out=1;c.driver=null;c.thr=0;c.hb=1;
  const n=c.kind==='cop'?1:c.kind==='mil'?3:2,hp=c.kind==='mil'?60:c.kind==='swat'?45:30;
  for(let k=0;k<n&&foot.length<14;k++){const h=citizen(1);h.setTint(UNI[c.kind]||0x24345a);h.kind=c.kind;h.hp=hp;h.cd=.5;h.vx=h.vz=0;
    h.x=c.x+Math.cos(c.yaw)*(2.2+.9*k);h.z=c.z-Math.sin(c.yaw)*(2.2+.9*k);h.g.position.set(h.x,0,h.z);h.ph=Math.random()*6;h.pT=0;scene.add(h.g);foot.push(h)}
}
function dropFoot(h){scene.remove(h.g);const i=citizenActors.indexOf(h);if(i>=0)citizenActors.splice(i,1)}
function killFoot(h){const i=foot.indexOf(h);if(i<0)return;score+=50;kills++;for(let k=0;k<4;k++)trail(h.x,1,h.z,(Math.random()-.5)*3,1.5,(Math.random()-.5)*3,1,0xcfcfd6,.6,.55);dropFoot(h);foot.splice(i,1)}
function updFoot(dt){
  const F=focus();
  for(let i=foot.length-1;i>=0;i--){const h=foot[i],dx=F.x-h.x,dz=F.z-h.z,d=Math.hypot(dx,dz);
    let sp=(5.2+stage*.55)*dt;if(inWater(h.x,h.z))sp*=.4;
    const moving=!over&&d>1.5;
    if(moving){const nx=h.x+dx/d*sp,nz=h.z+dz/d*sp;if(!solidAt(nx,h.z))h.x=nx;if(!solidAt(h.x,nz))h.z=nz}
    h.vx=moving?dx/d*sp/dt:0;h.vz=moving?dz/d*sp/dt:0;
    h.ph+=dt*10;h.g.position.set(h.x,0,h.z);if(d>.1)h.g.rotation.y=Math.atan2(-dx,-dz);
    h.pT=Math.max(0,h.pT-dt);h.setAnim(h.pT>0?'Punch':over||!moving?'Idle':'Run');
    if(!h.avatar){const s=Math.sin(h.ph)*.7;h.lL.rotation.x=s;h.lR.rotation.x=-s;h.aL.rotation.x=-s;h.aR.rotation.x=h.pT>0?-1.9:-1.4}
    if(inWater(h.x,h.z)){h.hp-=dt*10;if(h.hp<=0){killFoot(h);continue}}
    if(drv&&!over){const s2=Math.hypot(drv.vx,drv.vz);if(s2>7&&d<2.3&&Math.abs(drv.y-0)<1.5){killFoot(h);continue}}
    if(!over&&d<2.5){h.cd-=dt;if(h.cd<=0){h.cd=.8;h.pT=.35;const dm=h.kind==='mil'?3:h.kind==='cop'?1:2;if(drv)hurt(drv,dm+Math.random()*2);else hurtPL(6+dm*2)}}
    if(d>170){dropFoot(h);foot.splice(i,1)}}}
function spawnChaser(){
  const F=focus(),a=Math.random()*6.283,D=96+Math.random()*20;let x=F.x+Math.cos(a)*D,z=F.z+Math.sin(a)*D;
  if(Math.random()<.5){const i=Math.round(x/BX);x=lineX(i)+(Math.random()<.5?-1:1)*rwX(i)/4}else{const j=Math.round(z/BZ);z=lineZ(j)+(Math.random()<.5?-1:1)*rwZ(j)/4}
  if(solidAt(x,z)||inWater(x,z)||Math.hypot(x-F.x,z-F.z)<80)return;
  const pool=['cop'];if(stage>=2)pool.push('swat','swat');if(stage>=3)pool.push('fbi','fbi','fbi');if(stage>=4)pool.push('mil','mil','mil','mil');
  const k=pool[Math.random()*pool.length|0],c=spawnCar(k,x,z,Math.atan2(-(F.x-x),-(F.z-z)));c.driver='ai';c.hb=0;c.vx=-Math.sin(c.yaw)*12;c.vz=-Math.cos(c.yaw)*12}
