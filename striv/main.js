(function(){
'use strict';
const HERO=window.STRIV_HERO||[];
const DPR=window.devicePixelRatio||1;
const TSCALE=Math.min(1,Math.max(.05,+(new URLSearchParams(location.search).get('ts')||1)));
const isTouch=matchMedia('(hover: none), (pointer: coarse)').matches;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:DPR<2,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.setClearColor(0x070707,1);
renderer.localClippingEnabled=true;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x070707,14,34);
const camera=new THREE.PerspectiveCamera(30,1,0.1,120);

/* ---------- timeline (units = screens of scroll) ---------- */
const TL={splitA:.08,splitB:.58,closeA:1.18,closeB:1.73,exitA:1.73,exitB:2.48,camA:1.63,camB:2.58,g0:2.63,gap:1.2,tubFadeA:.98,tubFadeB:1.43}; // original post-split timeline shifted 0.77 earlier
const gCenter=k=>TL.g0+k*TL.gap;
const TRACK_END=gCenter(HERO.length-1)+1.05;
document.getElementById('track').style.height=(TRACK_END*100)+'vh';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight(0xcfe6ff,0x1a0606,0.3));
const key=new THREE.DirectionalLight(0xffffff,1.6);key.position.set(4,6,7);scene.add(key);
const rim=new THREE.DirectionalLight(0x5aa9ec,1.6);rim.position.set(-6,2,-4);scene.add(rim);
const rim2=new THREE.DirectionalLight(0xa42325,1.1);rim2.position.set(6,-3,-3);scene.add(rim2);
const topL=new THREE.PointLight(0xffffff,0.8,20);topL.position.set(0,6,3);scene.add(topL);

/* ---------- backdrop ---------- */
const bgMat=new THREE.ShaderMaterial({depthWrite:false,fog:false,uniforms:{uTime:{value:0},uMix:{value:0},uA:{value:new THREE.Color(0xa42325)},uB:{value:new THREE.Color(0x5aa9ec)}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 vUv;uniform float uTime,uMix;uniform vec3 uA,uB;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 uv=vUv;float d=distance(uv,vec2(.5,.52));
  float fog=n(uv*3.+vec2(uTime*.03,-uTime*.02))*.6+n(uv*7.-uTime*.04)*.4;
  vec3 c=vec3(.027);
  c+=uA*(1.-smoothstep(.0,.55,distance(uv,vec2(.5+.12*sin(uMix*2.),.18))))*.28*(1.-uMix*.5);
  c+=uB*(1.-smoothstep(.0,.5,distance(uv,vec2(.5,.62))))*(.10+.12*uMix);
  c+=vec3(1.)*(1.-smoothstep(.0,.35,d))*.045*(1.+uMix);
  c*=.75+.5*fog;
  gl_FragColor=vec4(c,1.);}`});
const bg=new THREE.Mesh(new THREE.PlaneGeometry(1,1),bgMat);bg.renderOrder=-10;scene.add(bg);

/* ---------- dust particles ---------- */
const NP=isTouch?120:260;
const pg=new THREE.BufferGeometry();const pp=new Float32Array(NP*3),ps=new Float32Array(NP);
for(let i=0;i<NP;i++){pp[i*3]=(Math.random()-.5)*16;pp[i*3+1]=(Math.random()-.5)*10;pp[i*3+2]=(Math.random()-.5)*8-1;ps[i]=Math.random();}
pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('seed',new THREE.BufferAttribute(ps,1));
const pMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uScroll:{value:0},uPx:{value:1}},
 vertexShader:`attribute float seed;uniform float uTime,uScroll,uPx;varying float vA;
 void main(){vec3 p=position;p.y=mod(p.y+uTime*(.08+seed*.12)+uScroll*.9+5.,10.)-5.;p.x+=sin(uTime*.3+seed*20.)*.25;
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(1.5+seed*2.5)*(8./-mv.z);vA=.25+.45*seed;}`,
 fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(.85,.9,1.),vA*(1.-d*2.));}`});
const dust=new THREE.Points(pg,pMat);dust.frustumCulled=false;scene.add(dust);

/* ---------- TUB (scene 1, unchanged split) ---------- */
const loader=new THREE.TextureLoader();
const labelTex=loader.load(STRIV_TEX.label);labelTex.encoding=THREE.sRGBEncoding;labelTex.anisotropy=4;
const cutTex=loader.load(STRIV_TEX.cut);cutTex.encoding=THREE.sRGBEncoding;
const R=1;
const geoBody=new THREE.CylinderGeometry(R,R,2.7,128,1,true);
const geoBottom=new THREE.LatheGeometry([[0,-1.45],[.9,-1.45],[.97,-1.43],[.995,-1.39],[R,-1.35]].map(p=>new THREE.Vector2(p[0],p[1])),128);
const geoShoulder=new THREE.LatheGeometry([[R,1.35],[.985,1.41],[.96,1.45]].map(p=>new THREE.Vector2(p[0],p[1])),128);
const geoLid=new THREE.LatheGeometry([[0,1.96],[.98,1.96],[1.025,1.94],[1.04,1.9],[1.04,1.52],[1.025,1.47],[.96,1.45]].reverse().map(p=>new THREE.Vector2(p[0],p[1])),128);
const geoRing=new THREE.TorusGeometry(1.042,0.008,6,128);
const geoCap=new THREE.CircleGeometry(R*.999,128);
const CUTS=[-0.62,0.05],BANDS=[[-1.6,CUTS[0]],[CUTS[0],CUTS[1]],[CUTS[1],2.1]];
const GROUP_Y=-0.25;const bands=[];const tub=new THREE.Group();scene.add(tub);
const capMat=new THREE.MeshStandardMaterial({map:cutTex,roughness:1,metalness:0,color:0x8a847f});
BANDS.forEach((rng,i)=>{
  const lo=new THREE.Plane(new THREE.Vector3(0,1,0),0),hi=new THREE.Plane(new THREE.Vector3(0,-1,0),0),planes=[lo,hi];
  const mBody=new THREE.MeshStandardMaterial({map:labelTex,roughness:.7,metalness:.05,side:THREE.DoubleSide,clippingPlanes:planes});
  const mBlack=new THREE.MeshStandardMaterial({color:0x121214,roughness:.5,metalness:.1,side:THREE.DoubleSide,clippingPlanes:planes});
  const mLid=new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:.28,metalness:.25,side:THREE.DoubleSide,clippingPlanes:planes});
  const g=new THREE.Group();
  g.add(new THREE.Mesh(geoBody,mBody),new THREE.Mesh(geoBottom,mBlack),new THREE.Mesh(geoShoulder,mBlack),new THREE.Mesh(geoLid,mLid));
  for(let k=0;k<6;k++){const r=new THREE.Mesh(geoRing,mLid);r.rotation.x=Math.PI/2;r.position.y=1.56+k*.065;g.add(r);}
  if(i<2){const c=new THREE.Mesh(geoCap,capMat);c.rotation.x=-Math.PI/2;c.position.y=rng[1];g.add(c);}
  if(i>0){const c=new THREE.Mesh(geoCap,capMat);c.rotation.x=Math.PI/2;c.position.y=rng[0];g.add(c);}
  tub.add(g);bands.push({g,lo,hi,rng});
});

/* ---------- GARMENTS: floating cut-out cloth planes ---------- */
const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(.5,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const glowCols=[0xa42325,0x5aa9ec,0xa42325,0x5aa9ec,0xa42325,0x5aa9ec,0xa42325,0xd46a8a];
const garments=HERO.map((it,k)=>{
  const grp=new THREE.Group();grp.visible=false;scene.add(grp);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,
   uniforms:{map:{value:null},uTime:{value:0},uReveal:{value:0},uSeed:{value:k*1.7},uHW:{value:1},uGlow:{value:new THREE.Color(glowCols[k%glowCols.length])},uLight:{value:1}},
   vertexShader:`uniform float uTime,uSeed,uHW;varying vec2 vUv;varying float vShade;
    void main(){vUv=uv;vec3 p=position;float nx=p.x/uHW;
     float w1=sin(p.y*1.7+uTime*1.3+uSeed),w2=sin(p.x*2.2+uTime*1.05+uSeed*.7);
     p.z+=-0.32*nx*nx+w1*.055+w2*.035+sin((p.x+p.y)*3.1+uTime*1.7)*.012;
     vShade=1.-.16*nx*nx+.07*cos(p.y*1.7+uTime*1.3+uSeed)+.05*cos(p.x*2.2+uTime*1.05);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform sampler2D map;uniform float uReveal,uSeed,uLight;uniform vec3 uGlow;varying vec2 vUv;varying float vShade;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec4 c=texture2D(map,vUv);if(c.a<.02)discard;
     float nz=n(vUv*5.+uSeed)*.65+n(vUv*13.-uSeed)*.35;nz=nz*.85+(1.-vUv.y)*.15;
     float th=uReveal*1.25-.12;float m=smoothstep(nz-.025,nz+.025,th);
     float edge=m*(1.-smoothstep(nz,nz+.09,th))*step(uReveal,.999);
     vec3 col=c.rgb*vShade*uLight;
     col+=c.rgb*.10*smoothstep(.55,1.,vUv.y);
     col+=uGlow*edge*1.8;
     gl_FragColor=vec4(col,c.a*m);}`});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,1,1),mat);grp.add(mesh);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:0,fog:false}));
  sh.rotation.x=-Math.PI/2;scene.add(sh);
  return {it,k,grp,mesh,mat,sh,loaded:false,aspect:1,w:1,h:1,rx:0,ry:0};
});
function sizeGarment(g){
  const H=mobile?(g.aspect<.75?2.7:3.0):3.5,MAXW=mobile?3.1:3.9;
  let h=H,w=H*g.aspect;if(w>MAXW){w=MAXW;h=w/g.aspect;}
  g.w=w;g.h=h;g.mesh.geometry.dispose();g.mesh.geometry=new THREE.PlaneGeometry(w,h,mobile?28:44,mobile?34:54);
  g.mat.uniforms.uHW.value=w/2;
}
let loadQ=0;
function loadNext(){
  if(loadQ>=garments.length)return;const g=garments[loadQ++];
  loader.load(g.it.img,t=>{t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;
    g.mat.uniforms.map.value=t;g.aspect=t.image.width/t.image.height;sizeGarment(g);g.loaded=true;
    window.requestIdleCallback?requestIdleCallback(loadNext,{timeout:300}):setTimeout(loadNext,60);},undefined,()=>loadNext());
}

/* ---------- DOM overlays ---------- */
const gUI=document.getElementById('gUI');
const fmt=v=>'$'+v+' AUD';
HERO.forEach((it,k)=>{
  const d=document.createElement('div');d.className='gp';d.dataset.k=k;
  const meta=[it.colors.length?it.colors.join(' · '):'',].filter(Boolean).join('');
  d.innerHTML=`<div class="ln"><span class="ix num"><b>${String(k+1).padStart(2,'0')}</b> / ${String(HERO.length).padStart(2,'0')} · ${it.cat}</span></div>
   <div class="ln"><h2 class="h">${it.title}</h2></div>
   <div class="ln"><span class="pr num">${fmt(it.price)}${it.cmp?` <s>$${it.cmp}</s>`:''}</span></div>
   <div class="ln"><span class="meta">${meta}</span></div>
   <div class="ln"><span class="sz">${it.sizes.map(s=>`<span>${s}</span>`).join('')}</span></div>
   <div class="ln"><span><a class="btn" href="${it.url}">Shop ↗</a></span></div>`;
  gUI.appendChild(d);
});
const panels=[...gUI.children];
const tubUI=document.getElementById('tubUI');
const labs=[...tubUI.querySelectorAll('.lab')],nums=labs.map(l=>l.querySelector('.n')),targets=labs.map(l=>+l.dataset.t);
const svg=document.getElementById('leaders');svg.innerHTML=labs.map(()=>'<line/><circle r="3"/>').join('');
const lines=[...svg.querySelectorAll('line')],dots=[...svg.querySelectorAll('circle')];
const copy=tubUI.querySelector('.copy');
const progEl=document.getElementById('prog'),chapN=document.getElementById('chapN'),chapName=document.getElementById('chapName'),chapT=document.getElementById('chapT');
const scrollWord=document.getElementById('scrollWord'),hintTilt=document.getElementById('hintTilt');
chapT.textContent=String(HERO.length+1).padStart(2,'0');
const navA=[...document.querySelectorAll('.ui-nav a')];

/* ---------- smooth scroll ---------- */
let lenis=null;
if(window.Lenis&&!reduce){lenis=new Lenis({lerp:.085,smoothWheel:true,wheelMultiplier:.9,touchMultiplier:1.3});}
function go(where){
  let y=0;
  if(where==='apparel')y=gCenter(0)*innerHeight;
  else if(where==='shop')y=document.getElementById('shop').offsetTop;
  lenis?lenis.scrollTo(y,{duration:2.2}):scrollTo({top:y,behavior:'smooth'});
}
document.querySelectorAll('[data-go]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();go(a.dataset.go)}));

/* ---------- input: cursor / touch / gyro tilt ---------- */
let tx=0,ty=0,cx=0,cy=0;
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;},{passive:true});
addEventListener('touchmove',e=>{const t=e.touches[0];if(t){tx=t.clientX/innerWidth*2-1;ty=t.clientY/innerHeight*2-1;}},{passive:true});
let gyro=false;
function onOri(e){if(e.gamma==null)return;gyro=true;tx=clamp(e.gamma/30,-1,1);ty=clamp((e.beta-45)/30,-1,1);}
addEventListener('deviceorientation',onOri);
addEventListener('touchend',function req(){
  if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function'){
    DeviceOrientationEvent.requestPermission().catch(()=>{});}
  removeEventListener('touchend',req);},{passive:true});

/* ---------- resize ---------- */
let W=1,H=1,mobile=false;
function resize(){
  W=innerWidth;H=innerHeight;mobile=W<900;
  renderer.setPixelRatio(Math.min(DPR,mobile?1.5:1.75));
  renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();
  pMat.uniforms.uPx.value=renderer.getPixelRatio();
  garments.forEach(g=>{if(g.loaded)sizeGarment(g)});
}
addEventListener('resize',resize);resize();

/* ---------- camera poses ---------- */
const camA=()=>mobile?{p:[0,2.6,18.8],l:[0,-0.9,0]}:{p:[0,2.6,14.8],l:[0,0.4,0]};
const camB=()=>mobile?{p:[0,0.5,12.4],l:[0,-1.25,0]}:{p:[0,0.55,10.6],l:[0,-0.05,0]};
const vA=new THREE.Vector3(),vB=new THREE.Vector3(),look=new THREE.Vector3(),pv=new THREE.Vector3();

/* ---------- loop ---------- */
let Ts=0,last=performance.now(),time=0,shownLabs=null,activeK=-2,started=false;
let tubVis0=1;
window.__striv={lenis,TL,TRACK_END,gCenter,getT:()=>Ts,settle:()=>{Ts=scrollY/innerHeight}};
function frame(now){
  requestAnimationFrame(frame);
  if(lenis)lenis.raf(now);
  const dt=Math.min(.05,(now-last)/1000)*TSCALE;last=now;time+=dt;
  const T=scrollY/innerHeight;
  Ts+= (T-Ts)*Math.min(1,dt*7);
  const t=Ts;
  // fixed UI
  const docMax=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  progEl.style.width=(scrollY/docMax*100)+'%';
  document.documentElement.classList.toggle('in-shop',t>TRACK_END+.4);
  if(t>TRACK_END+.5){ // grid covers: stop drawing
    canvas.style.visibility=t>TRACK_END+1.2?'hidden':'visible';
    if(t>TRACK_END+1.2){chapName.textContent='Shop all';chapN.textContent=String(HERO.length+1).padStart(2,'0');tubUI.style.opacity=0;panels.forEach(p=>p.classList.remove('on'));return;}
  }else canvas.style.visibility='visible';

  // camera
  const cb=ease(sstep(TL.camA,TL.camB,t));const A=camA(),B=camB();
  const sway=(1-cb)*0;const px=cx*0.25,py=-cy*0.15;
  camera.position.set(lerp(A.p[0],B.p[0],cb)+px*cb,lerp(A.p[1],B.p[1],cb)+py*cb,lerp(A.p[2],B.p[2],cb));
  look.set(lerp(A.l[0],B.l[0],cb),lerp(A.l[1],B.l[1],cb),0);camera.lookAt(look);
  // backdrop always fills view
  const dist=camera.position.z+8;camera.getWorldDirection(pv);bg.position.copy(camera.position).addScaledVector(pv,dist);
  const vh=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*dist*1.15;bg.scale.set(vh*camera.aspect,vh,1);bg.lookAt(camera.position);
  bgMat.uniforms.uTime.value=time;
  pMat.uniforms.uTime.value=time;pMat.uniforms.uScroll.value=t;

  cx+=(tx-cx)*Math.min(1,dt*4);cy+=(ty-cy)*Math.min(1,dt*4);

  // ---- tub ----
  const pOpen=ease(sstep(TL.splitA,TL.splitB,t)), pClose=ease(sstep(TL.closeA,TL.closeB,t));
  const p=pOpen*(1-pClose);
  const ex=ease(sstep(TL.exitA,TL.exitB,t));
  tubVis0=1-sstep(TL.tubFadeA,TL.tubFadeB,t);
  tub.visible=ex<.999;
  if(tub.visible){
    const base=Math.PI+Math.sin(time*.25)*.35+cx*.25+ex*2.2;
    tub.rotation.x=.04+cy*.06-ex*.3;
    tub.position.set(mobile?-.8*Math.min(1,p*1.5):0,GROUP_Y+ex*7.5,0);
    tub.scale.setScalar(1-ex*.35);
    tub.updateMatrixWorld();
    bands.forEach((b,i)=>{const off=(i-1)*0.6*p;b.g.position.y=off;b.g.rotation.y=base+(i-1)*0.15*p;});
    tub.updateMatrixWorld(true);
    bands.forEach(b=>{ // world-space clip planes
      pv.set(0,b.rng[0],0);b.g.localToWorld(pv);b.lo.constant=-pv.y;
      pv.set(0,b.rng[1],0);b.g.localToWorld(pv);b.hi.constant=pv.y;});
  }
  const tubVis=tubVis0;
  tubUI.style.opacity=tubVis;tubUI.style.visibility=tubVis>0?'visible':'hidden';
  copy.style.opacity=mobile?Math.max(0,1-p*2.2):1;
  const on=p>0.12&&tubVis>.5;
  if(on!==shownLabs){labs.forEach(l=>l.classList.toggle('on',on));shownLabs=on;}
  if(tubVis>0){
    const labX=mobile?W*.56:W*.64;let prev=60;
    for(let j=0;j<3;j++){
      const i=2-j,b=bands[i];const mid=(b.rng[0]+b.rng[1])/2+(i===2?-.45:0);
      pv.set(0,mid,0);b.g.localToWorld(pv);pv.x=tub.position.x+1.02*tub.scale.x;pv.project(camera);
      const sx=(pv.x*.5+.5)*W,sy=(-pv.y*.5+.5)*H;const L=labs[j],lh=L.offsetHeight;
      const ly=Math.max(prev+10,Math.min(H-lh-70,sy-lh/2));prev=ly+lh;
      L.style.left=(labX+18)+'px';L.style.top=ly+'px';
      lines[j].setAttribute('x1',sx+8);lines[j].setAttribute('y1',sy);
      lines[j].setAttribute('x2',sx+8+(labX-sx-8)*Math.min(1,p*1.6));lines[j].setAttribute('y2',ly+(mobile?18:30));
      lines[j].style.opacity=dots[j].style.opacity=on?1:0;dots[j].setAttribute('cx',sx+8);dots[j].setAttribute('cy',sy);
      nums[j].textContent=Math.round(targets[j]*p);
    }
  }

  // ---- garments ----
  let act=-1,best=0;
  garments.forEach(g=>{
    const d=t-gCenter(g.k);
    const enter=sstep(g.k===0?-.75:-.62,-.12,d), leave=sstep(.38,.85,d);
    const pres=enter*(1-leave);
    const vis=pres>0.001&&g.loaded;
    g.grp.visible=vis;g.sh.visible=vis;
    if(pres>best){best=pres;act=g.k;}
    if(!vis)return;
    const e=1-enter,l=leave;
    const bob=Math.sin(time*1.15+g.k*1.3)*.13+Math.sin(time*.53+g.k)*.05;
    const gx=mobile?0:1.55, gy=(mobile?.35:.15)+bob - e*2.4*e + l*2.6*l;
    g.grp.position.set(gx+(mobile?0:-e*.6+l*.4),gy,-e*1.5-l*1.2);
    g.rx+=((-cy*.22)-g.rx)*Math.min(1,dt*5);g.ry+=((cx*.42)-g.ry)*Math.min(1,dt*5);
    g.grp.rotation.set(g.rx+Math.sin(time*.8+g.k)*.03-e*.25+l*.2, g.ry+Math.sin(time*.45+g.k*2.)*.14+d*.35+e*1.1-l*.9, Math.sin(time*.7+g.k)*.045+e*.08);
    const sc=(.78+.22*pres);g.grp.scale.setScalar(sc);
    g.mat.uniforms.uTime.value=time+g.k*3.;
    g.mat.uniforms.uReveal.value=sstep(0,.72,pres);
    g.mat.uniforms.uLight.value=.9+.1*Math.max(0,cx);
    const floorY=(mobile?-1.55:-1.95);
    g.sh.position.set(g.grp.position.x,floorY,g.grp.position.z+.2);
    const lift=clamp(gy-floorY-g.h/2*sc,0,3);
    g.sh.scale.set(g.w*sc*(1.05-lift*.12),g.w*sc*.32*(1.05-lift*.1),1);
    g.sh.material.opacity=.65*pres*clamp(1-lift*.35,0.15,1);
  });
  bgMat.uniforms.uMix.value+=(((act>=0&&best>.3)?(act%2?1:.2):0)-bgMat.uniforms.uMix.value)*Math.min(1,dt*2);

  // panels
  panels.forEach((pn,k)=>{
    const d=t-gCenter(k);
    const isOn=k===act&&d>-.3&&d<.5;
    pn.classList.toggle('on',isOn);pn.classList.toggle('off',!isOn&&d>=.5);
  });
  hintTilt.style.opacity=(!isTouch&&act>=0&&best>.8)?1:0;
  // chapter
  const ch=(act>=0&&best>.5)?act+1:0;
  if(ch!==activeK){activeK=ch;chapN.textContent=String(ch+1).padStart(2,'0');chapName.textContent=ch===0?'Nitric Shock':HERO[ch-1].cat;
    navA.forEach(a=>a.classList.toggle('on',(ch===0&&a.dataset.go==='pre')||(ch>0&&a.dataset.go==='apparel')));}
  scrollWord.textContent=t<.05?'Scroll':(t>TRACK_END-.3?'Shop all ↓':'Scrolling');

  renderer.render(scene,camera);
  if(!started){started=true;setTimeout(loadNext,150);document.documentElement.classList.add('ready');}
}
requestAnimationFrame(frame);
})();
