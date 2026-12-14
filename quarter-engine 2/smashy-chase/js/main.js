/* Smashy Chase · main loop, HUD, input, game flow */
let t=0,score=0,kills=0,started=0,toastT=0,spawnT=0,lastStage=0,wastedDown=0;
const STAGES=['POLICE','SWAT','FBI','MILITARY'],ALERTS=['','Police are on you','SWAT team dispatched','FBI joins the chase','Military deployed'];
const camP={x:0,z:0},START={x:lineX(0)+rwX(0)/4,z:lineZ(1)-rwZ(1)/2-16};

function say(s){$('toast').textContent=s;$('toast').style.opacity=1;toastT=3.2}
function showWasted(busted,msg){
  if(over)return;over=1;wastedDown=1;
  const el=$('wasted');$('wastedT').textContent=busted?'BUSTED':'WASTED';$('wastedS').textContent=msg;
  el.classList.toggle('busted',busted);el.style.display='flex';
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
  setTimeout(()=>{el.classList.remove('on');setTimeout(()=>{el.style.display='none'},600);wastedDown=0;
    $('overT').textContent=busted?'Busted':'Wasted';$('fs').textContent=`${score|0} pts · ${t|0}s · ${kills} down`;setTimeout(()=>{$('over').hidden=false},500)},3000)}
function newRun(){
  for(const c of cars.splice(0))scene.remove(c.g);for(const h of foot.splice(0))dropFoot(h);
  clearWorld();PART.clear();clearSkids();clearPopups();BOOM.clear();
  t=score=kills=0;stage=1;lastStage=0;over=0;wastedDown=0;spawnT=2.5;drv=null;shake=0;
  const el=$('wasted');el.style.display='none';el.classList.remove('on','busted');
  PL.hp=100;PL.x=START.x;PL.z=START.z;PL.g.visible=false;
  drv=spawnCar('junker',START.x,START.z,0);drv.driver='player';drv.hb=0;
  camP.x=START.x;camP.z=START.z;updWorld(1);
  const sx=START.x+(rwX(0)/4)*-1.6,sc=spawnCar('sport',sx,START.z-26,Math.PI);
  $('ov').hidden=true;$('over').hidden=true;say(ALERTS[1]);setTimeout(()=>{if(started&&!over&&t<14)say('Press E to get out and steal a faster car')},3500)}

function step(dt){
  if(wastedDown){dt*=.3;if(drv){drv.thr=0;drv.st=0;drv.hb=1}}
  else if(!over){t+=dt;score+=dt*5;stage=Math.min(4,1+Math.floor(t/30));if(stage!==lastStage){lastStage=stage;say(ALERTS[stage])}
    if(drv){drv.thr=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);drv.st=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);drv.hb=K.Space?1:0}}
  else if(drv){drv.thr=0;drv.st=0;drv.hb=1}
  let active=0;for(const c of cars)if(c.driver==='ai'&&!c.dead)active++;spawnT-=dt;
  if(!over&&active<3+stage*2&&spawnT<=0){spawnChaser();spawnT=.9}
  for(const c of cars){if(c.driver==='ai')think(c,dt);drive(c,dt)}
  bump();updPL(dt);updFoot(dt);
  for(const h of citizenActors)if(h.mixer&&h.g.parent&&h.g.visible)h.mixer.update(dt);
  PART.update(dt);BOOM.update(dt);updWorld(0);
  const F=focus();
  for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(c!==drv&&Math.hypot(c.x-F.x,c.z-F.z)>190){scene.remove(c.g);cars.splice(i,1)}}
  shake*=Math.exp(-6*dt);toastT-=dt;if(toastT<0)$('toast').style.opacity=0;
  const left=drv?1-drv.dmg/drv.max:PL.hp/100;
  $('hpb').style.width=Math.max(0,left*100)+'%';$('hp').dataset.lv=left>.5?'ok':left>.25?'mid':'low';
  $('hpt').textContent=drv?`DAMAGE ${drv.dmg}/${drv.max}`:`HEALTH ${Math.max(0,PL.hp|0)}`;
  $('sc').textContent=(score|0)+' pts';$('wn').textContent=STAGES[stage-1]+' '+'★'.repeat(stage)+'☆'.repeat(4-stage);
  let h='';if(!over){if(drv){if(drv.burn)h='Car on fire: press E to bail';else if(Math.hypot(drv.vx,drv.vz)<13)h='E · get out'}else{const c=nearestCar(PL.x,PL.z,4.8);h=c?'E · take '+NAME[c.kind]:'Space · punch'}}
  $('hint').textContent=h;$('hint').style.opacity=h?1:0;
}
/* ---------- camera: close behind-and-above chase cam, angled down toward the roof, hood visible in frame ---------- */
let camYaw=0,camInit=0;
function frame(now){
  const dt=Math.min((now-frame.l)/1000||0,.033);frame.l=now;
  if(started)step(dt);
  const F=focus(),fvx=F.vx||0,fvz=F.vz||0,sp=Math.hypot(fvx,fvz);
  const posK=Math.min(1,dt*5.5);camP.x+=(F.x-camP.x)*posK;camP.z+=(F.z-camP.z)*posK;
  /* smooth the heading used for the camera separately from the car's own yaw, so handbrake spins don't whip the view around */
  const targetYaw=drv?drv.yaw:PL.face;
  if(!camInit){camYaw=targetYaw;camInit=1}
  let dyaw=targetYaw-camYaw;dyaw=Math.atan2(Math.sin(dyaw),Math.cos(dyaw));camYaw+=dyaw*Math.min(1,dt*4.2);
  const cfx=-Math.sin(camYaw),cfz=-Math.cos(camYaw);
  const behind=(drv?9.2:6.8)+sp*.045,height=(drv?5.1:4.2)+sp*.02,fy=F.y||0;
  const sx=(Math.random()-.5)*shake*.5,sz=(Math.random()-.5)*shake*.5,sy=(Math.random()-.5)*shake*.5;
  cam.position.set(camP.x-cfx*behind+sx,height+fy+sy,camP.z-cfz*behind+sz);
  cam.lookAt(camP.x+cfx*3.4,fy+(drv?.95:1.25),camP.z+cfz*3.4);cam.updateMatrixWorld();
  sun.position.set(F.x-40,70,F.z+30);sun.target.position.set(F.x,0,F.z);warm.position.set(F.x,7,F.z);
  updPopups(started?dt:0);
  renderer.render(scene,cam);requestAnimationFrame(frame)}frame.l=0;

function begin(){if(!started){started=1;newRun()}else if(over&&!$('over').hidden)newRun()}
addEventListener('keydown',e=>{K[e.code]=1;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.repeat)return;if(e.code==='KeyE')toggleCar();
  if(e.code==='KeyR'&&started&&over&&!wastedDown)newRun();else if(!started)begin()});
addEventListener('keyup',e=>K[e.code]=0);
$('ov').addEventListener('click',begin);$('over').addEventListener('click',begin);
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();K[k]=1;if(k==='KeyE')toggleCar();if(!started)begin()},off=e=>{e.preventDefault();K[k]=0};b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,off))});

makePlayer();resize();
drv=spawnCar('junker',START.x,START.z,0);drv.driver='player';drv.hb=1;PL.x=START.x;PL.z=START.z;
camP.x=START.x;camP.z=START.z;updWorld(1);loadCarFBX();citizenLoad();requestAnimationFrame(frame);
