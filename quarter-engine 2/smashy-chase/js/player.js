/* Smashy Chase · player: on foot, steal cars, melee */
const S2=Math.SQRT1_2;
function makePlayer(){PL=citizen(1);PL.setTint(0xe5171f);Object.assign(PL,{x:0,z:0,vx:0,vz:0,y:0,hp:100,cd:0,pT:0,face:0,wcd:0,hcd:0});PL.g.visible=false;scene.add(PL.g)}
function hurtPL(n){if(over||PL.hcd>0)return;PL.hcd=.12;PL.hp-=n;popup(PL,clamp(Math.round(n),1,15),true);shake=Math.min(1.2,shake+n*.03);if(PL.hp<=0)showWasted(true,'The cops got you')}
function nearestCar(x,z,r){let b=null,bd=r;for(const c of cars){if(c.dead||c.driver)continue;const d=Math.hypot(c.x-x,c.z-z);if(d<bd){bd=d;b=c}}return b}
function enterCar(c){drv=c;c.driver='player';c.cell=null;c.hb=0;c.out=0;PL.g.visible=false;PL.setAnim('Idle');
  say(c.kind==='junker'?'Back in the junker':'Stole a '+NAME[c.kind]+(c.C.mx>CT.junker.mx?'  ·  faster than the junker':''))}
function exitCar(){const c=drv,rx=Math.cos(c.yaw),rz=-Math.sin(c.yaw);let px=c.x+rx*2.9,pz=c.z+rz*2.9;
  if(solidAt(px,pz)||inWater(px,pz)){px=c.x-rx*2.9;pz=c.z-rz*2.9}
  c.driver=null;c.thr=c.st=0;c.hb=1;drv=null;PL.x=px;PL.z=pz;PL.vx=PL.vz=0;PL.g.visible=true;PL.g.position.set(px,0,pz);PL.setAnim('Idle',true)}
function toggleCar(){if(!started||over||wastedDown)return;
  if(drv){if(Math.hypot(drv.vx,drv.vz)>13){say('Slow down to get out');return}exitCar()}
  else{const c=nearestCar(PL.x,PL.z,4.8);if(c)enterCar(c);else say('No free car in reach')}}
function updPL(dt){
  if(drv||!PL)return;PL.hcd=Math.max(0,PL.hcd-dt);PL.cd=Math.max(0,PL.cd-dt);PL.pT=Math.max(0,PL.pT-dt);
  if(over){PL.vx=PL.vz=0;PL.setAnim('Idle');return}
  const ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),iy=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);
  let dx=(ix-iy)*S2,dz=(-ix-iy)*S2;const m=Math.hypot(dx,dz);if(m>0){dx/=m;dz/=m}
  const wet=inWater(PL.x,PL.z),sp=(wet?3:8.6)*(m>0?1:0);
  const nx=PL.x+dx*sp*dt,nz=PL.z+dz*sp*dt;if(!solidAt(nx,PL.z))PL.x=nx;if(!solidAt(PL.x,nz))PL.z=nz;
  PL.vx=dx*sp;PL.vz=dz*sp;if(m>0)PL.face=Math.atan2(-dx,-dz);PL.g.rotation.y=PL.face;PL.g.position.set(PL.x,0,PL.z);
  if(wet){PL.wcd-=dt;PL.hp-=dt*10;if(PL.wcd<=0){PL.wcd=.5;popup(PL,5)}if(PL.hp<=0)showWasted(false,'You drowned')}
  if(K.Space&&PL.cd<=0){PL.cd=.5;PL.pT=.35;for(const h of foot.slice())if(Math.hypot(h.x-PL.x,h.z-PL.z)<2.8){h.hp-=18;popup(h,18>15?15:18);h.pT=0;if(h.hp<=0)killFoot(h)}}
  PL.setAnim(PL.pT>0?'Punch':m>0?'Run':'Idle');
  if(!PL.avatar){const s=Math.sin(t*14)*.7*(m>0?1:0);PL.lL.rotation.x=s;PL.lR.rotation.x=-s;PL.aL.rotation.x=-s;PL.aR.rotation.x=PL.pT>0?-1.9:s}
  for(const c of cars){if(c.driver!=='ai'||c.dead)continue;const sp2=Math.hypot(c.vx,c.vz);if(sp2>8&&Math.hypot(c.x-PL.x,c.z-PL.z)<2.4)hurtPL(sp2*.7)}
}
