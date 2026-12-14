/* Smashy Chase · models: buildings, cars, citizens (reused FBX/GLB assets, recombined for the new car table) */
const BUILDING_MODELS=Object.create(null),BUILDING_NAMES=Object.keys(BUILDING_FBX_DATA);let buildingModelCursor=0;
try{const l=new T.FBXLoader();for(const [n,b64]of Object.entries(BUILDING_FBX_DATA)){const raw=atob(b64),a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);BUILDING_MODELS[n]=l.parse(a.buffer,'')}}catch(e){console.warn('Building model load failed',e)}
function building(x,z,s,h,depth=s){
  const dep=depth,source=BUILDING_MODELS[BUILDING_NAMES[buildingModelCursor++%BUILDING_NAMES.length]];
  if(source){const g=T.SkeletonUtils.clone(source),tones=[0xe4c399,0xa9c8dc,0xd18e87,0xc9b9d8,0xd4d0c2,0xc39b78],tone=new T.Color(tones[(buildingModelCursor-1)%tones.length]),th={};tone.getHSL(th);let mi=0;
    g.traverse(o=>{if(o.isMesh){const tint=m=>{if(!m)return m;const q=m.clone(),bh={};if(q.color){q.color.getHSL(bh);const hue=(th.h+((mi%3)-1)*.035+1)%1,sat=Math.max(.18,Math.min(.52,Math.max(th.s,bh.s)));q.color.setHSL(hue,sat,Math.max(.22,Math.min(.8,bh.l*.7+th.l*.18)));if(q.emissive)q.emissive.setScalar(0)}mi++;return q};
      o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);o.castShadow=true;o.receiveShadow=true}});
    g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g),sz=b.getSize(new T.Vector3()),fit=Math.min(s/Math.max(sz.x,.001),dep/Math.max(sz.z,.001),h/Math.max(sz.y,.001));
    g.scale.multiplyScalar(fit);g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(g),c=bb.getCenter(new T.Vector3());
    g.position.x+=x-c.x;g.position.y+=.16-bb.min.y;g.position.z+=z-c.z;ADD(g);g.updateMatrixWorld(true);
    const fb=new T.Box3().setFromObject(g);return{x0:fb.min.x-.5,x1:fb.max.x+.5,z0:fb.min.z-.5,z1:fb.max.z+.5}}
  const t=wallTex.clone();t.needsUpdate=true;t.repeat.set(s/4,h/4);const sd=new T.MeshLambertMaterial({map:t,color:BP[rnd()*BP.length|0]});
  const m=new T.Mesh(UB,[sd,sd,ROOF,ROOF,sd,sd]);m.scale.set(s,h,dep);m.position.set(x,h/2+.16,z);m.castShadow=m.receiveShadow=true;ADD(m);
  return{x0:x-s/2,x1:x+s/2,z0:z-dep/2,z1:z+dep/2}}
const BP=[0xd6c9a8,0xb7c4ca,0xb88e85,0xaba0b2,0xb6b4a8,0xa88a66];

/* ---------- car table: shape + FBX variants + stats. Every stealable car beats the starter junker. ---------- */
const C_=(shape,models,mx,ac,tn,w,l,col)=>({shape,models,mx,ac,br:28,tn,w,l,col});
const CT={
  junker:C_('hatch',['NormalCar1'],31,12,1.55,1.7,3.3,[0x8a6a3a,0x6d7f88,0x8d3b32]),
  taxi:  C_('hatch',['Taxi'],37,14,1.7,1.8,3.8,[0xf2b632]),
  sedan: C_('hatch',['NormalCar2'],40,15,1.7,1.8,4.0,[0xd9d6cf,0x2b2b2f,0x7a4bd0,0x1fb5c9]),
  sport: C_('coupe',['SportsCar'],47,21,2.1,1.8,4.1,[0xd8222a,0xf4f2ee,0x2f6fd0,0xf2b632]),
  super: C_('coupe',['SportsCar2'],54,25,2.2,1.8,4.2,[0x1fb5c9,0xf2b632,0xd8222a]),
  suv:   C_('van',['SUV'],41,13,1.35,2.1,4.6,[0xf4f2ee,0x616a72,0x3aa57a]),
  cop:   C_('cop',['Cop'],43,18,1.9,1.8,4.1,[0x1d1d20]),
  swat:  C_('van',['SUV'],45,14,1.4,2.1,4.6,[0x1a1b1f]),
  fbi:   C_('hatch',['NormalCar2'],47,18,1.8,1.8,4.0,[0x14213d]),
  mil:   C_('van',['SUV'],38,10,1.1,2.3,5,[0x55603a])
};
const carFBXModels=Object.create(null),carVariantCount=Object.create(null),carModelChoices={coupe:['SportsCar','SportsCar2'],hatch:['NormalCar1','NormalCar2','Taxi'],van:['SUV'],cop:['Cop'],swat:['SUV'],fbi:['NormalCar2'],mil:['SUV']};
function applyCarFBX(c){const src=carFBXModels[c.assetName];if(!src||c.fbxModel)return;const model=src.clone(true);model.rotation.x=-Math.PI/2;model.updateMatrixWorld(true);let b=new T.Box3().setFromObject(model),sz=b.getSize(new T.Vector3());if(sz.x<.01||sz.y<.01||sz.z<.01)return;const fit=Math.min(c.C.w/sz.x,c.C.l/sz.z);model.scale.setScalar(fit);model.updateMatrixWorld(true);b.setFromObject(model);model.position.set(-(b.min.x+b.max.x)/2,-b.min.y+.14,-(b.min.z+b.max.z)/2);model.updateMatrixWorld(true);const wheels=[];model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}if(o!==model&&/(wheel|wheels|tire|tyre)/i.test(o.name))wheels.push(o)});c.shell.visible=false;if(wheels.length>=3){for(const g of c.wheelGroups)g.visible=false;c.wh=wheels;c.importedWheels=true}c.fbxModel=model;c.g.add(model);if(c.tint)tintCar(c)}
function loadCarFBX(){if(!T.FBXLoader){console.warn('Car models need FBXLoader; keeping built-in cars');return}const loader=new T.FBXLoader(),names=Object.keys(CAR_FBX_DATA);let at=0;const next=()=>{if(at>=names.length)return;const name=names[at++];try{const raw=atob(CAR_FBX_DATA[name]),bin=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bin[i]=raw.charCodeAt(i);carFBXModels[name]=loader.parse(bin.buffer,'');for(const c of cars)if(c.assetName===name)applyCarFBX(c)}catch(e){console.warn('Car model could not be loaded: '+name,e)}setTimeout(next,12)};next()}function mkCar(kind,x,z,yaw){const C=CT[kind],k=C.shape,G=mkCar.G,g=new T.Group(),body=C.col[rnd()*C.col.length|0],choices=C.models||[],assetName=choices.length?choices[(carVariantCount[kind]||0)%choices.length]:'';if(choices.length)carVariantCount[kind]=(carVariantCount[kind]||0)+1;
 const trim=0x2b2b2f,glass=0x39434d,lite=0xfff1bf,tail=0xe23b30;
 const PP=[];const p=(geo,x,y,z,hx,sx,sy,sz)=>PP.push([geo,x,y,z,hx,sx,sy,sz]);
 if(k==='coupe'||k==='cop'){
  p(UB,0,.57,0,body,C.w,.52,C.l);
  p(UB,0,.86,0,body,C.w-.05,.08,C.l-.3);
  p(UB,0,.93,-C.l*.27,body,C.w-.16,.16,C.l*.3);
  p(UB,0,.9,C.l*.3,body,C.w-.16,.13,C.l*.2);
  p(UB,0,1.07,.1,glass,C.w-.42,.34,C.l*.4);
  p(G.WS,0,1.05,-C.l*.13,glass,C.w-.48,.46,.09);
  p(G.WR,0,1.04,C.l*.18,glass,C.w-.48,.42,.09);
  p(UB,0,1.27,.08,body,C.w-.32,.07,C.l*.34);
  p(UB,0,.42,-C.l/2,trim,C.w+.08,.18,.16);p(UB,0,.42,C.l/2,trim,C.w+.08,.18,.16);
  p(UB,0,.66,-C.l/2-.04,trim,C.w*.5,.12,.06);
  p(UB,-C.w/2+.17,.68,-C.l/2-.02,lite,.2,.09,.05);p(UB,C.w/2-.17,.68,-C.l/2-.02,lite,.2,.09,.05);
  p(UB,-C.w/2+.15,.66,C.l/2+.02,tail,.18,.08,.05);p(UB,C.w/2-.15,.66,C.l/2+.02,tail,.18,.08,.05)}
 else if(k==='van'){
  p(UB,0,.72,0,body,C.w,1.14,C.l);
  p(UB,0,1.33,0,body,C.w-.06,.08,C.l-.06);
  p(G.WS,0,1.2,-C.l/2+.1,glass,C.w-.36,.42,.08);
  p(UB,-C.w/2-.01,1.2,.1,glass,.04,.28,C.l*.56);p(UB,C.w/2+.01,1.2,.1,glass,.04,.28,C.l*.56);
  p(UB,0,1.2,C.l/2+.02,glass,C.w-.44,.3,.05);
  p(UB,0,.62,0,trim,C.w+.02,.22,C.l*.99);
  p(UB,0,.4,-C.l/2,trim,C.w+.08,.2,.16);p(UB,0,.4,C.l/2,trim,C.w+.08,.2,.16);
  p(UB,-C.w/2+.2,.66,-C.l/2-.02,lite,.18,.1,.05);p(UB,C.w/2-.2,.66,-C.l/2-.02,lite,.18,.1,.05);
  p(UB,0,.62,C.l/2+.02,tail,.5,.1,.05)}
 else{
  p(UB,0,.58,0,body,C.w,.5,C.l*.92);
  p(UB,0,.88,-C.l*.3,body,C.w-.14,.14,C.l*.24);
  p(UB,0,1.02,.08,glass,C.w-.4,.42,C.l*.6);
  p(G.WS,0,1,-C.l*.22,glass,C.w-.46,.46,.09);
  p(UB,0,1,C.l*.42,glass,C.w-.44,.4,.07);
  p(UB,0,1.26,.06,body,C.w-.3,.07,C.l*.5);
  p(UB,0,.42,-C.l/2,trim,C.w+.08,.18,.16);p(UB,0,.42,C.l/2,trim,C.w+.08,.18,.16);
  p(UB,-C.w/2+.16,.64,-C.l/2-.02,lite,.18,.09,.05);p(UB,C.w/2-.16,.64,-C.l/2-.02,lite,.18,.09,.05);
  p(UB,-C.w/2+.14,.62,C.l/2+.02,tail,.16,.08,.05);p(UB,C.w/2-.14,.62,C.l/2+.02,tail,.16,.08,.05)}
 for(const sx of[-1,1]){p(UB,sx*(C.w/2+.04),.98,-C.l*.14,0x1d1d20,.1,.12,.2);p(UB,sx*(C.w/2+.005),.62,.1,0x1d1d20,.01,.5,.03)}p(UB,0,.55,-C.l/2-.04,0x151517,C.w*.5,.14,.04);
 if(k==='cop'){p(UB,-.34,1.36,.08,0xd8222a,.5,.1,.3);p(UB,.34,1.36,.08,0x2f6fd0,.5,.1,.3);p(UB,0,.62,0,0xf4f2ee,C.w+.03,.16,C.l*.55)}const bm=new T.Mesh(mg(PP),G.HM);bm.castShadow=true;bm.receiveShadow=true;g.add(bm);
 const c={g,C,x,z,yaw,s:0,hp:100,wh:[],wheelGroups:[],assetName,shell:bm};
 for(const sx of[-1,1])for(const sz of[-1,1]){const wg=new T.Group();wg.position.set(sx*(C.w/2+.01),.33,sz*(C.l/2-.72));wg.rotation.z=Math.PI/2;
  const wh=new T.Mesh(mg([[G.TY,0,0,0,0x1c1c1f,.33,.23,.33],[G.TY,0,0,0,0xcfd2d8,.16,.245,.16]]),G.HM);
  wg.add(wh);g.add(wg);c.wh.push(wh);c.wheelGroups.push(wg)}
 g.rotation.order='YXZ';scene.add(g);g.position.set(x,0,z);g.rotation.y=yaw;cars.push(c);applyCarFBX(c);return c}
{const W1=new T.BoxGeometry(1,1,1);W1.rotateX(.5);const W2=new T.BoxGeometry(1,1,1);W2.rotateX(-.62);
  mkCar.G={WS:W1,WR:W2,HM:new T.MeshLambertMaterial({vertexColors:true}),TY:new T.CylinderGeometry(1,1,1,12)};SHARED.add(mkCar.G.HM)}
function mg(parts){const Pp=[],Nn=[],Cc=[],Ii=[];let o=0;
 for(const[g0,x,y,z,hx,sx,sy,sz]of parts){const g=g0.clone();g.scale(sx,sy,sz);g.translate(x,y,z);const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(hx);
  for(let i=0;i<p.count;i++){Pp.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(n.getX(i),n.getY(i),n.getZ(i));Cc.push(c.r,c.g,c.b)}
  const ix=g.index;if(ix)for(let i=0;i<ix.count;i++)Ii.push(ix.getX(i)+o);else for(let i=0;i<p.count;i++)Ii.push(i+o);o+=p.count;g.dispose()}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(Pp,3));r.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));r.setAttribute('color',new T.Float32BufferAttribute(Cc,3));r.setIndex(Ii);return r}const citizenActors=[],citizenMaterials=Object.create(null);let citizenModel=null,viewArmRoot=null,viewArmMixer=null,vm=null;
const PLAYER_GOLD_MAT=new T.MeshPhongMaterial({color:0x76500a,specular:0x9a7624,shininess:85,emissive:0x201400,flatShading:true,skinning:true,side:T.DoubleSide});
const GOLD_AURA_TEX=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(255,230,130,.52)');g.addColorStop(.28,'rgba(255,205,55,.28)');g.addColorStop(.62,'rgba(255,176,20,.11)');g.addColorStop(1,'rgba(255,160,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function addGoldEffects(h){if(!h.gold)return;if(!h.goldGlow){h.goldGlow=new T.PointLight(0xffd04a,1.45,6,2);h.goldGlow.position.set(0,1.2,.15)}if(!h.goldAura){h.goldAura=new T.Sprite(new T.SpriteMaterial({map:GOLD_AURA_TEX,color:0xffd86b,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending}));h.goldAura.scale.set(2.5,3.1,1);h.goldAura.position.set(0,1.05,.13)}for(const o of[h.goldAura,h.goldGlow])if(o.parent!==h.g)h.g.add(o)}
function citizenMat(color){const k=color.toString(16);if(!citizenMaterials[k]){const e=new T.Color(color).multiplyScalar(.16);citizenMaterials[k]=new T.MeshLambertMaterial({color,emissive:e,flatShading:true,skinning:true,side:T.DoubleSide})}return citizenMaterials[k]}
function citizenInstall(h){if(!citizenModel||h.avatar)return;const root=T.SkeletonUtils.clone(citizenModel.scene);root.rotation.y=Math.PI;root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),height=Math.max(.001,b.max.y-b.min.y),scale=1.92/height;root.scale.multiplyScalar(scale);root.position.y-=b.min.y*scale;h.g.clear();if(h.posePivot){h.posePivot.clear();root.position.y-=.95;h.posePivot.add(root);h.g.add(h.posePivot)}else h.g.add(root);root.updateMatrixWorld(true);h.avatar=root;if(h.gold)addGoldEffects(h);root.traverse(o=>{if(o.isMesh){o.material=h.gold?PLAYER_GOLD_MAT:citizenMat(h.tint);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});if(h.lawMissionActor){h.lawXray=null;applyLawlessXray(h)}h.mixer=new T.AnimationMixer(root);h.actions=Object.create(null);for(const clip of citizenModel.animations){const name=clip.name.split('|').pop(),key=name[0].toUpperCase()+name.slice(1);if(!['Idle','Walk','Run','Death','Punch','Working','Jump'].includes(key))continue;const a=h.mixer.clipAction(clip);if(key==='Death'||key==='Punch'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}else a.setLoop(T.LoopRepeat,Infinity);h.actions[key]=a}const hand=root.getObjectByName('RightHand');if(hand&&h.aR){h.g.remove(h.aR);if(h.aR.userData.bodyMesh)h.aR.remove(h.aR.userData.bodyMesh);h.aR.position.set(0,0,0);h.aR.rotation.set(0,0,0);h.g.updateMatrixWorld(true);const ws=new T.Vector3();hand.getWorldScale(ws);h.aR.scale.set(1/(ws.x||1),1/(ws.y||1),1/(ws.z||1));for(const item of h.aR.children){item.position.set(0,-.02,-.08);item.rotation.set(0,0,0)}hand.add(h.aR)}h.setAnim(h.anim||'Idle',true)}
function makeFirstPersonArms(){}function applyLawlessXray(){}
function citizenLoad(){try{const raw=atob(CITIZEN_GLB_DATA),bin=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bin[i]=raw.charCodeAt(i);new T.GLTFLoader().parse(bin.buffer,'',gltf=>{citizenModel=gltf;for(const h of citizenActors)citizenInstall(h);makeFirstPersonArms()},err=>console.warn('Citizen model could not be read',err))}catch(err){console.warn('Citizen model could not be loaded',err)}}
function citizen(s){const G=citizen.G||(citizen.G=(()=>{const RD=0xe5171f,M=new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:true,emissive:0x5c0509,side:T.DoubleSide}),tp=(rt,rb,h,ss)=>new T.CylinderGeometry(rt,rb,h,ss),pf=[[.001,.9],[.16,.9],[.185,1],[.15,1.14],[.17,1.28],[.215,1.42],[.23,1.5],[.125,1.58],[.06,1.66],[.001,1.66]].map(p=>new T.Vector2(p[0],p[1])),LT=new T.LatheGeometry(pf,8),IC=new T.IcosahedronGeometry(1,1),I0=new T.IcosahedronGeometry(1,0),body=mg([[LT,0,0,0,RD,1,1,.62],[IC,0,1.82,0,RD,.105,.14,.115],[tp(.072,.082,.14,6),0,1.67,0,RD,1,1,1]]),arm=mg([[tp(.058,.046,.3,6),0,-.15,0,RD,1,1,1],[tp(.046,.032,.28,6),0,-.44,0,RD,1,1,1],[I0,0,-.64,0,RD,.04,.065,.03]]),leg=mg([[tp(.095,.066,.47,6),0,-.235,0,RD,1,1,1],[tp(.064,.04,.43,6),0,-.685,0,RD,1,1,1],[I0,0,-.92,-.04,RD,.05,.04,.115]]);return{M,body,arm,leg}})());const g=new T.Group();g.rotation.order='YXZ';g.scale.setScalar(s||.95+rnd()*.12);const bm=new T.Mesh(G.body,G.M);bm.castShadow=true;g.add(bm);const lm=(geo,x,y)=>{const q=new T.Group();q.position.set(x,y,0);const m=new T.Mesh(geo,G.M);q.add(m);g.add(q);return q},lL=lm(G.leg,-.1,.95),lR=lm(G.leg,.1,.95),aL=lm(G.arm,-.3,1.5),aR=lm(G.arm,.3,1.5);aR.userData.bodyMesh=aR.children[0];const h={g,lL,lR,aL,aR,tint:0xe5171f,avatar:null,mixer:null,actions:null,action:null,anim:'Idle'};h.setTint=function(c){this.tint=c;if(this.avatar)this.avatar.traverse(o=>{if(o.isMesh)o.material=this.gold?PLAYER_GOLD_MAT:citizenMat(c)})};h.setAnim=function(k,force=false){this.anim=k;if(!this.actions)return;const a=this.actions[k]||this.actions.Idle;if(!a)return;if(a===this.action){if(force||k==='Punch'&&!a.isRunning()){a.reset();a.play()}a.timeScale=k==='Punch'?Math.max(1.8,(a.getClip().duration||1)/.27):1;return}const prev=this.action;a.timeScale=k==='Punch'?Math.max(1.8,(a.getClip().duration||1)/.27):1;a.reset();a.fadeIn(k==='Punch'?.04:.12).play();if(prev)prev.fadeOut(.18);this.action=a};citizenActors.push(h);if(citizenModel)citizenInstall(h);return h}