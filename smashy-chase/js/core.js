/* Smashy Chase · core: renderer, dark night lighting, helpers, noise, shared pools */
const T=THREE,UB=new T.BoxGeometry(1,1,1);
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const rnd=(s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(7);

/* ---------- hash + value noise, used by the biome field and prop placement ---------- */
const hs=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
function vn(x,z,seed){
  const n1=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,
    a=hs(xi+seed*13.1,zi+seed*7.7),b=hs(xi+1+seed*13.1,zi+seed*7.7),c=hs(xi+seed*13.1,zi+1+seed*7.7),d=hs(xi+1+seed*13.1,zi+1+seed*7.7),
    u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
  return n1(x,z)*.64+n1(x*2.11+9,z*2.11-5)*.36}
function sstep(a,b,x){const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)}

/* ---------- renderer / scene: dark, moody night ---------- */
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.46;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x0a0d14);scene.fog=new T.Fog(0x0a0d14,70,230);
const cam=new T.PerspectiveCamera(58,1,.1,400);

scene.add(new T.HemisphereLight(0x6f84bd,0x1b1a1e,.6),new T.AmbientLight(0x39425f,.22));
const sun=new T.DirectionalLight(0xa9bbff,.6);sun.position.set(-40,70,30);sun.target.position.set(0,0,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:180});sun.shadow.bias=-.0002;sun.shadow.normalBias=.02;sun.shadow.radius=2;
scene.add(sun,sun.target);
/* a soft warm light that follows the player/car, so the dark scene still reads */
const warm=new T.PointLight(0xffc27a,1.0,50,1.6);scene.add(warm);

/* ---------- shared materials pool (for cell disposal bookkeeping) + a couple of base materials ---------- */
const SHARED=new Set();
const L=c=>new T.MeshLambertMaterial({color:c});
const ROOF=L(0xe6e4df);SHARED.add(ROOF);
const wcv=document.createElement('canvas');wcv.width=wcv.height=64;const wg2=wcv.getContext('2d');
wg2.fillStyle='#d8d2c0';wg2.fillRect(0,0,64,64);wg2.fillStyle='#b9b2a0';wg2.fillRect(10,9,44,43);
const wglass=wg2.createLinearGradient(12,12,52,50);wglass.addColorStop(0,'#3c5a66');wglass.addColorStop(.48,'#1f353d');wglass.addColorStop(1,'#101e24');
wg2.fillStyle=wglass;wg2.fillRect(13,12,38,36);wg2.fillStyle='rgba(255,214,140,.5)';wg2.fillRect(15,14,3,32);wg2.fillStyle='#b9b2a0';wg2.fillRect(31,12,2,36);wg2.fillRect(13,29,38,2);
const wallTex=new T.CanvasTexture(wcv);wallTex.wrapS=wallTex.wrapT=T.RepeatWrapping;wallTex.anisotropy=4;

function resize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
