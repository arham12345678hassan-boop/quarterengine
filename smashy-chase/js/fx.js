/* Smashy Chase · effects: instanced particles (smoke/dust/fire), skidmarks, damage popups, red wizard explosion */

/* ---------- particle system: one draw call, billboards done in the vertex shader ---------- */
const PART=(()=>{
  const N=2800,off=new Float32Array(N*3),sz=new Float32Array(N),col=new Float32Array(N*4);
  const vel=new Float32Array(N*3),life=new Float32Array(N),max=new Float32Array(N),r0=new Float32Array(N),gr=new Float32Array(N),a0=new Float32Array(N),drag=new Float32Array(N);
  const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const base=new T.PlaneGeometry(1,1),geo=new T.InstancedBufferGeometry();
  geo.index=base.index;geo.setAttribute('position',base.attributes.position);geo.setAttribute('uv',base.attributes.uv);
  const aOff=new T.InstancedBufferAttribute(off,3),aSz=new T.InstancedBufferAttribute(sz,1),aCol=new T.InstancedBufferAttribute(col,4);
  [aOff,aSz,aCol].forEach(a=>a.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('aOff',aOff);geo.setAttribute('aSz',aSz);geo.setAttribute('aCol',aCol);geo.instanceCount=N;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:tex}},
    vertexShader:'attribute vec3 aOff;attribute float aSz;attribute vec4 aCol;varying vec2 vUv;varying vec4 vC;void main(){vUv=uv;vC=aCol;vec4 mv=viewMatrix*vec4(aOff,1.);mv.xy+=position.xy*aSz;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D map;varying vec2 vUv;varying vec4 vC;void main(){float a=texture2D(map,vUv).a*vC.a;if(a<.012)discard;gl_FragColor=vec4(vC.rgb,a);}'});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
  let ptr=0;const cc=new T.Color();
  return{
    resize(){},
    emit(x,y,z,vx,vy,vz,r,grow,lf,hex,a,dr){const i=ptr++%N,k=i*3;off[k]=x;off[k+1]=y;off[k+2]=z;vel[k]=vx;vel[k+1]=vy;vel[k+2]=vz;
      life[i]=max[i]=lf;r0[i]=r;gr[i]=grow;a0[i]=a;drag[i]=dr==null?1.4:dr;cc.setHex(hex);col[i*4]=cc.r;col[i*4+1]=cc.g;col[i*4+2]=cc.b;col[i*4+3]=a;sz[i]=r*2},
    update(dt){for(let i=0;i<N;i++){if(life[i]<=0)continue;life[i]-=dt;if(life[i]<=0){sz[i]=0;col[i*4+3]=0;continue}
      const k=i*3,u=life[i]/max[i],dm=Math.exp(-drag[i]*dt);vel[k]*=dm;vel[k+2]*=dm;vel[k+1]*=Math.exp(-.6*dt);
      off[k]+=vel[k]*dt;off[k+1]+=vel[k+1]*dt;off[k+2]+=vel[k+2]*dt;
      sz[i]=r0[i]*2*(1+gr[i]*(1-u));col[i*4+3]=a0[i]*Math.min(1,u*2.2)*Math.min(1,(1-u)*14+.25)}
      aOff.needsUpdate=aSz.needsUpdate=aCol.needsUpdate=true},
    clear(){life.fill(0);sz.fill(0);col.fill(0);aOff.needsUpdate=aSz.needsUpdate=aCol.needsUpdate=true}}
})();
function smoke(x,y,z,vx,vy,vz,r,color,life){PART.emit(x,y,z,vx,vy,vz,r,1.6,life,color,.55,1.6)}
function trail(x,y,z,vx,vy,vz,r,color,life,a){PART.emit(x,y,z,vx,vy,vz,r,2.2,life,color,a,1.1)}

const SKN=6000,skG=new T.PlaneGeometry(1,1);skG.rotateX(-Math.PI/2);
const skM=new T.InstancedMesh(skG,new T.MeshBasicMaterial({color:0x040508,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),SKN);
skM.frustumCulled=false;skM.count=0;scene.add(skM);
let ski=0;const dmy=new T.Object3D();
function skid(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,l=Math.hypot(dx,dz);dmy.position.set((x1+x2)/2,.05,(z1+z2)/2);dmy.rotation.set(0,Math.atan2(dx,dz),0);dmy.scale.set(.5,1,l+.15);dmy.updateMatrix();
  skM.setMatrixAt(ski%SKN,dmy.matrix);ski++;skM.count=Math.min(ski,SKN);skM.instanceMatrix.needsUpdate=true}
function clearSkids(){ski=0;skM.count=0}

const POP=[];
function popup(ent,n,big){
  let p=POP.find(q=>!q.on);if(!p){const el=document.createElement('div');el.className='dp';$('dmg').appendChild(el);p={el,on:0};POP.push(p)}
  p.on=1;p.age=0;p.ent=ent;p.x=ent.x+(Math.random()-.5)*1.6;p.z=ent.z+(Math.random()-.5)*1.6;p.y=(ent.y||0)+2.4;
  const el=p.el;el.textContent='+'+n;el.style.display='block';
  el.style.color=n>=11?'#ff4a3d':n>=6?'#ffab3d':'#ffffff';el.style.fontSize=(15+n*1.7+(big?4:0))+'px'}
const _pv=new T.Vector3();
function updPopups(dt){for(const p of POP){if(!p.on)continue;p.age+=dt;if(p.age>1.15){p.on=0;p.el.style.display='none';continue}
  _pv.set(p.x,p.y+p.age*2.6,p.z).project(cam);const k=p.age/1.15;
  p.el.style.transform=`translate(${((_pv.x+1)/2*innerWidth)|0}px,${((1-_pv.y)/2*innerHeight)|0}px) translate(-50%,-50%) scale(${1+.35*Math.max(0,1-k*5)})`;
  p.el.style.opacity=k<.6?1:1-(k-.6)/.4}}
function clearPopups(){for(const p of POP){p.on=0;p.el.style.display='none'}}

const BOOM=(()=>{
  const MGL=[],mgAdd=o=>{o.t=0;MGL.push(o)};
  const G={ring:new T.RingGeometry(.9,1,48).rotateX(-Math.PI/2),ico:new T.IcosahedronGeometry(1,1),sph:new T.SphereGeometry(1,20,14),oct:new T.OctahedronGeometry(1,0)};
  const bmat=(c,o,ex)=>new T.MeshBasicMaterial(Object.assign({color:c,transparent:o<1,opacity:o,depthWrite:o>=1,fog:false},ex||{}));
  const eo=k=>1-Math.pow(1-clamp(k,0,1),3),cl01=k=>clamp(k,0,1);
  const flashL=new T.PointLight(0xff3a22,0,70,2);flashL.position.set(0,-50,0);scene.add(flashL);let fl=0;
  function redBoom(x,y,z,R,light){
    const grp=new T.Group();grp.position.set(x,y,z);scene.add(grp);
    const mats=[],mk=(c,o,ex)=>{const m=bmat(c,o,ex);mats.push(m);return m},add=m=>{grp.add(m);return m};
    let flash,dome,core;
    if(!light){flash=add(new T.Mesh(G.sph,mk(0xfff0e6,1)));dome=add(new T.Mesh(G.sph,mk(0xff4a3a,.6)));core=add(new T.Mesh(G.sph,mk(0xa01010,.7)))}
    const rings=[0,1].map(i=>add(new T.Mesh(G.ring,mk(i?0xff8c70:0xffe2d4,.9))));
    const outline=mk(0x3a0505,1,{side:T.BackSide}),cols=[0xffc0a8,0xff7a5a,0xe83a2a,0xb81c1c].map(c=>mk(c,1)),puffs=[],sparks=[],NP=light?6:14,NS=light?6:10;
    for(let i=0;i<NP;i++){const colm=!light&&i<4,a=Math.random()*6.283,sp=colm?R*.35:R*(1.1+Math.random()*1.6),pg=new T.Group();
      pg.add(new T.Mesh(G.ico,cols[i%4]));const ol=new T.Mesh(G.ico,outline);ol.scale.setScalar(1.14);pg.add(ol);pg.position.set(0,.25*R,0);add(pg);
      puffs.push({g:pg,vx:Math.sin(a)*sp,vz:Math.cos(a)*sp,vy:colm?R*(2.2+i*.5):R*(.8+Math.random()*1.2),size:R*(colm?.34:.2+Math.random()*.22),life:.9+Math.random()*.5,spin:(Math.random()-.5)*4})}
    for(let i=0;i<NS;i++){const a=Math.random()*6.283,sp=R*(1.5+Math.random()*2),m=add(new T.Mesh(G.oct,mk(i%2?0xffd9a0:0xffffff,1)));
      sparks.push({m,vx:Math.sin(a)*sp,vz:Math.cos(a)*sp,vy:R*(2.5+Math.random()*2.5),size:.07+Math.random()*.07,life:.6+Math.random()*.4});m.position.y=.3}
    mgAdd({T:light?1:1.6,u:(e,dt)=>{const t=e.t;
      if(flash){const k=t/.14;flash.visible=k<1;flash.scale.setScalar(R*(.3+k));flash.material.opacity=1-k;flash.material.transparent=true}
      if(dome){const k=eo(t/.3);dome.scale.setScalar(R*k*1.05);dome.material.opacity=.6*(1-cl01((t-.15)/.5));core.scale.setScalar(R*.7*k);core.material.opacity=.7*(1-cl01(t/.3))}
      rings.forEach((r,i)=>{const d=i?.7:.5,k=cl01(t/d);r.position.y=.12;r.scale.setScalar(R*(.4+(i?2.3:1.7)*eo(k)));r.material.opacity=.9*(1-k);r.visible=k<1});
      for(const q of puffs){q.g.position.x+=q.vx*dt;q.g.position.z+=q.vz*dt;q.g.position.y+=q.vy*dt;const dm=Math.exp(-2.8*dt);q.vx*=dm;q.vz*=dm;q.vy=q.vy*dm-2*dt;
        const grow=cl01(t/.18),shrink=Math.max(0,1-Math.max(0,t-q.life*.45)/(q.life*.55));q.g.scale.setScalar(Math.max(.0001,q.size*grow*shrink));q.g.rotation.y+=q.spin*dt}
      for(const q of sparks){q.m.position.x+=q.vx*dt;q.m.position.z+=q.vz*dt;q.m.position.y+=q.vy*dt;q.vy-=9*dt;q.m.rotation.x+=6*dt;q.m.rotation.y+=5*dt;q.m.scale.setScalar(Math.max(.0001,q.size*Math.max(0,1-t/q.life)))}
      return t<e.T},rm:()=>{scene.remove(grp);mats.forEach(m=>m.dispose())}});
    if(!light){fl=1;flashL.position.set(x,y+3,z);flashL.distance=R*8}
  }
  return{redBoom,
    update(dt){for(let i=MGL.length-1;i>=0;i--){const e=MGL[i];e.t+=dt;if(!e.u(e,dt)){if(e.rm)e.rm();MGL.splice(i,1)}}
      if(fl>0){fl=Math.max(0,fl-dt*2.6);flashL.intensity=fl*fl*9;if(!fl){flashL.intensity=0;flashL.position.y=-50}}},
    clear(){for(const e of MGL)if(e.rm)e.rm();MGL.length=0}}
})();
