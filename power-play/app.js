/* Power Play – demo concept by Hatch Dev. Slides = scroll scenes; the site behaves like a deck. */
(function(){
const H=document.documentElement;
const LITE=H.classList.contains('lite');
const MOB=H.classList.contains('tier-m');
const qs=(s,r=document)=>r.querySelector(s), qsa=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;

/* scene table: art, desktop/mobile focus (image coords, y down) start→end, zoom start→end, glow, scrim [side,strength] desktop/mobile, transition into next */
const SCENES=[
 {art:'hero',     f:[[.47,.5],[.56,.44]], fm:[[.66,.46],[.7,.42]], z:[1.06,1.24], glow:[0,0,0],      scr:[0,.62], scrm:[1,.82], mode:1},
 {art:'problem',  f:[[.5,.5],[.58,.46]],  fm:[[.6,.5],[.63,.45]],  z:[1.05,1.2],  glow:[.24,.565,.42],scr:[0,.62],  scrm:[1,.8],  mode:0},
 {art:'studio',   f:[[.55,.5],[.62,.43]], fm:[[.72,.42],[.74,.38]],z:[1.05,1.18], glow:[0,0,0],      scr:[0,.3],  scrm:[1,.3],  mode:0},
 {art:'gallery',  f:[[.5,.56],[.5,.55]],  fm:[[.5,.56],[.5,.55]],  z:[1.04,1.5],  glow:[0,0,0],      scr:[3,.55], scrm:[1,.7],  mode:1},
 {art:'orator',   f:[[.5,.5],[.44,.56]],  fm:[[.53,.5],[.57,.56]],  z:[1.04,1.16], glow:[0,0,0],      scr:[3,.3],  scrm:[3,.5],  mode:2},
 {art:'sky',      f:[[.5,.5],[.52,.48]],  fm:[[.5,.5],[.55,.48]],  z:[1.05,1.22], glow:[0,0,0],      scr:[2,.55], scrm:[1,.7],  mode:0},
 {art:'pedestals',f:[[.5,.56],[.5,.62]],  fm:[[.5,.6],[.5,.64]],   z:[1.04,1.12], glow:[0,0,0],      scr:[3,.5],  scrm:[3,.55], mode:1},
 {art:'library',  f:[[.55,.5],[.62,.45]], fm:[[.76,.45],[.78,.42]],z:[1.05,1.2],  glow:[.77,.2,.28], scr:[0,.32], scrm:[1,.3],  mode:0},
 {art:'unveil',   f:[[.5,.46],[.5,.44]],  fm:[[.52,.44],[.52,.42]],z:[1.0,1.04],  glow:[0,0,0],      scr:[1,.38], scrm:[1,.6],  mode:0},
];
const N=SCENES.length;
const slides=qsa('.slide'), pins=slides.map(s=>qs('.pin',s));
const vh=()=>window.innerHeight;

/* ---------------- layout ---------------- */
let tops=[],heights=[];
function layout(){
  const h=vh();
  slides.forEach(s=>{s.style.height=(parseFloat(s.dataset.tall||1.8)*h)+'px';});
  tops=slides.map(s=>s.offsetTop); heights=slides.map(s=>s.offsetHeight);
}

/* ---------------- HUD / ticks ---------------- */
const ticks=qs('#ticks');
slides.forEach((s,i)=>{const b=document.createElement('button');b.className='tick';b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-label',`Slide ${i+1}: ${s.dataset.title}`);b.title=`${i+1} · ${s.dataset.title}`;b.onclick=()=>goTo(i);ticks.appendChild(b);});
const tickEls=qsa('.tick'), slideNo=qs('#slideNo'), slideTitle=qs('#slideTitle');
let cur=-1;
function setCurrent(i){ if(i===cur)return; cur=i; slideNo.textContent=String(i+1).padStart(2,'0'); slideTitle.textContent=slides[i].dataset.title; tickEls.forEach((t,k)=>{t.classList.toggle('on',k===i);t.setAttribute('aria-selected',k===i);}); }

/* ---------------- scroll ---------------- */
let lenis=null;
if(!LITE&&window.Lenis){
  lenis=new Lenis({lerp:.075,smoothWheel:true,wheelMultiplier:.85,touchMultiplier:1.2});
  gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0);
  lenis.on('scroll',()=>window.ScrollTrigger&&ScrollTrigger.update());
}
const scrollY_=()=>lenis?lenis.scroll:window.scrollY;
function targetFor(i){ if(i<=0)return 0; return Math.round(tops[i]+(heights[i]-vh())*.28); }
function goTo(i){ i=clamp(i,0,N-1); const y=targetFor(i); if(lenis)lenis.scrollTo(y,{duration:1.5,easing:t=>1-Math.pow(1-t,3.2)}); else window.scrollTo({top:y,behavior:LITE?'auto':'smooth'}); }
qsa('[data-goto]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goTo(+a.dataset.goto);}));
addEventListener('keydown',e=>{
  const t=e.target, tag=(t.tagName||'').toLowerCase();
  if(['input','textarea','select'].includes(tag))return;
  if(!qs('#preview').hidden){ if(e.key==='Escape')closePreview(); return; }
  const fwd=['ArrowRight','ArrowDown','PageDown'].includes(e.key)||(e.key===' '&&!['button','summary','a'].includes(tag));
  const back=['ArrowLeft','ArrowUp','PageUp'].includes(e.key);
  if(fwd){e.preventDefault();goTo(cur+1);} else if(back){e.preventDefault();goTo(cur-1);}
  else if(e.key==='Home'){e.preventDefault();goTo(0);} else if(e.key==='End'){e.preventDefault();goTo(N-1);}
});
qs('#presentBtn').addEventListener('click',async()=>{
  try{ if(!document.fullscreenElement){await H.requestFullscreen();} else {await document.exitFullscreen();} }catch(_){ }
  toast(document.fullscreenElement?'Presenting · use ← → or space · Esc to exit':'Use ← → or space to move between slides');
});
document.addEventListener('fullscreenchange',()=>{H.classList.toggle('presenting',!!document.fullscreenElement);qs('#presentBtn').textContent=document.fullscreenElement?'Exit':'Present';setTimeout(()=>{layout();},200);});

/* ---------------- state from scroll ---------------- */
function state(){
  const y=scrollY_(), h=vh(), T=.9;
  let a=0; for(let i=0;i<N;i++){ if(tops[i]<=y+1)a=i; }
  let b=a,p=0;
  if(a<N-1){ const st=tops[a+1]-h*T; if(y>st){ b=a+1; p=clamp((y-st)/(h*T)); } }
  const loc=i=>clamp((y-tops[i])/Math.max(1,heights[i]-h));
  return {a,b,p,la:loc(a),lb:loc(b),y};
}
function cam(i,l){ const s=SCENES[i], f=MOB?s.fm:s.f; const e=l<.5?2*l*l:1-Math.pow(-2*l+2,2)/2; return [lerp(f[0][0],f[1][0],e),lerp(f[0][1],f[1][1],e),lerp(s.z[0],s.z[1],e)]; }

/* map image coords → screen px (mirror of shader cover()) */
function imgToScreen(i,cm,mx,my,u,v){
  const im=IMGS[i]; const W=innerWidth,Hh=vh(); const ra=W/Hh, ri=im.w/im.h;
  let sx,sy; if(ra>ri){sx=1;sy=ri/ra;}else{sx=ra/ri;sy=1;} sx/=cm[2]; sy/=cm[2];
  let fx=cm[0]+mx*.012*sx, fy=(1-cm[1])+my*.008*sy;
  let ox=clamp(fx-sx/2,0,1-sx), oy=clamp(fy-sy/2,0,1-sy);
  const gx=(u-ox)/sx, gy=((1-v)-oy)/sy; return [gx*W,(1-gy)*Hh];
}

/* ---------------- content: templates ---------------- */
const TPL=[
 {n:'Fresco',k:'pitch',h:`<div style="inset:0;background:#1b3a9e"></div><div class="m" style="left:8%;top:12%;color:#f3ebdd;font-size:2.2cqw">Seed round · 2027</div><div class="t" style="left:8%;top:28%;color:#f3ebdd;font-size:13cqw">Series<br><i>Alpha</i></div><div style="right:9%;top:24%;width:24cqw;height:24cqw;border-radius:50%;background:#f2c14e"></div><div style="left:8%;bottom:12%;width:30%;height:1px;background:#f3ebdd"></div>`},
 {n:'Ledger',k:'report',h:`<div style="inset:0;background:#f3ebdd"></div><div class="t" style="left:8%;top:10%;color:#141a3a;font-size:6.5cqw">Revenue, quarter<br>by quarter</div>${[28,38,34,52,70].map((v,i)=>`<div style="left:${10+i*15}%;bottom:12%;width:10%;height:${v}%;background:${i===4?'#f2c14e':'#1b3a9e'}"></div>`).join('')}<div style="left:8%;right:8%;bottom:12%;height:1px;background:#141a3a"></div>`},
 {n:'Oratory',k:'talk',h:`<div style="inset:0;background:#141a3a"></div><div class="t" style="left:10%;right:10%;top:30%;text-align:center;color:#f3ebdd;font-size:9cqw;font-style:italic">“Say less.<br>Mean more.”</div><div style="left:45%;width:10%;bottom:20%;height:2px;background:#f2c14e"></div>`},
 {n:'Meridian',k:'pitch',h:`<div style="inset:0;background:#f3ebdd"></div><div style="left:50%;top:0;bottom:0;right:0;background:#1b3a9e"></div><div class="t" style="left:7%;top:30%;color:#141a3a;font-size:7cqw">Why now</div><div class="m" style="left:7%;top:58%;color:#141a3a;font-size:2cqw;width:36%;line-height:1.6">Three shifts make this the moment</div><div class="t" style="left:58%;top:22%;color:#f2c14e;font-size:24cqw">3×</div>`},
 {n:'Vellum',k:'report',h:`<div style="inset:0;background:#efe5d2"></div><div class="t" style="left:8%;top:12%;color:#141a3a;font-size:6cqw">Roadmap</div><div style="left:8%;right:8%;top:60%;height:1px;background:#141a3a"></div>${[0,1,2,3,4].map(i=>`<div style="left:${10+i*19}%;top:calc(60% - 1.4cqw);width:2.8cqw;height:2.8cqw;border-radius:50%;background:${i===2?'#f2c14e':'#efe5d2'};border:1px solid #141a3a"></div><div class="m" style="left:${8+i*19}%;top:70%;color:#141a3a;font-size:1.8cqw">Q${i+1}</div>`).join('')}`},
 {n:'Atelier',k:'talk',h:`<div style="inset:0;background:#0f3b31"></div><div class="t" style="left:8%;top:18%;color:#f3ebdd;font-size:11cqw">The <i>craft</i><br>of attention</div><div style="right:10%;bottom:16%;width:14cqw;height:14cqw;background:#ff6a1f;border-radius:50% 50% 0 50%"></div><div class="m" style="left:8%;bottom:12%;color:#f3ebdd;font-size:2cqw">Keynote · 24 min</div>`},
 {n:'Orbit',k:'report',h:`<div style="inset:0;background:#1b3a9e"></div>${[60,44,28].map(s=>`<div style="left:calc(50% - ${s/2}cqw);top:calc(50% - ${s/2}cqw);width:${s}cqw;height:${s}cqw;border-radius:50%;border:1px solid rgba(243,235,221,.7)"></div>`).join('')}<div style="left:calc(50% + 12cqw);top:calc(50% - 8cqw);width:3cqw;height:3cqw;border-radius:50%;background:#f2c14e"></div><div class="m" style="left:6%;top:10%;color:#f3ebdd;font-size:2cqw">Market map</div>`},
 {n:'Encore',k:'talk',h:`<div style="inset:0;background:#f3ebdd"></div><div class="t" style="left:0;right:0;top:26%;text-align:center;color:#141a3a;font-size:16cqw">Thank you</div><div style="left:30%;right:30%;top:66%;height:.8cqw;background:#f2c14e"></div><div class="m" style="left:0;right:0;bottom:12%;text-align:center;color:#141a3a;font-size:1.8cqw">Questions welcome</div>`},
];
const row=qs('#tplRow');
TPL.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.className='tpl';b.dataset.k=t.k;b.innerHTML=`<div class="tpl-frame"><div class="mini" style="container-type:inline-size">${t.h}</div></div><div class="tpl-meta mono"><b>${t.n}</b><span>${t.k}</span></div>`;b.onclick=()=>{if(dragMoved)return;openPreview(t);};row.appendChild(b);});
qsa('.tpl-c .chip').forEach(c=>c.onclick=()=>{qsa('.tpl-c .chip').forEach(x=>x.classList.toggle('on',x===c));const f=c.dataset.f;
  const items=qsa('.tpl',row); const st=window.Flip?Flip.getState(items):null;
  items.forEach(el=>el.style.display=(f==='all'||el.dataset.k===f)?'':'none'); if(st)Flip.from(st,{duration:.6,ease:'power3.inOut',absolute:true,onEnter:e=>gsap.fromTo(e,{opacity:0,y:20},{opacity:1,y:0,duration:.5})}); userRow=performance.now(); row.scrollLeft=0;});
// drag to scroll
let dragMoved=false,userRow=0;{let down=false,sx=0,sl=0;row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;down=true;dragMoved=false;sx=e.clientX;sl=row.scrollLeft;});
 addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(Math.abs(dx)>4)dragMoved=true;row.scrollLeft=sl-dx;userRow=performance.now();});
 addEventListener('pointerup',()=>{down=false;setTimeout(()=>dragMoved=false,0);});
 row.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))userRow=performance.now();},{passive:true});
 row.addEventListener('touchstart',()=>userRow=performance.now(),{passive:true});}
row.setAttribute('data-lenis-prevent-touch','');
function openPreview(t){const p=qs('#preview');qs('#previewSlide').innerHTML=`<div class="mini" style="container-type:inline-size">${t.h}</div>`;p.hidden=false;if(lenis)lenis.stop();gsap.fromTo('#previewSlide',{scale:.9,opacity:0,rotateX:8},{scale:1,opacity:1,rotateX:0,duration:.6,ease:'power3.out'});qs('#previewClose').focus();}
function closePreview(){qs('#preview').hidden=true;if(lenis)lenis.start();}
qs('#previewClose').onclick=closePreview; qs('#preview').addEventListener('click',e=>{if(e.target.id==='preview')closePreview();});

/* ---------------- constellation ---------------- */
const STARS=[
 {t:'Presenter view',k:'Stage',d:'Your notes, the next slide and a clock on your screen; only the slide on theirs.',p:[.46,0.36],pm:[.28,.36]},
 {t:'Phone clicker',k:'Stage',d:'Open a link on your phone and it becomes your remote. No app, no dongle.',p:[.6,0.28],pm:[.7,.33]},
 {t:'Speaker timer',k:'Rehearse',d:'Set a target length; a quiet bar tells you if you are running long.',p:[.7,0.42],pm:[.82,.45]},
 {t:'Live Q&A',k:'Audience',d:'The room sends questions from their phones; you pick which ones go on screen.',p:[.58,0.54],pm:[.56,.52]},
 {t:'Rehearsal mode',k:'Rehearse',d:'Run the deck against the clock and see which slides you linger on.',p:[.68,0.68],pm:[.8,.6]},
 {t:'Export to PDF & .pptx',k:'Share',d:'Send a static copy when a client insists on attachments.',p:[.47,0.72],pm:[.36,.62]},
 {t:'Brand kit',k:'Design',d:'Upload your colours and fonts once; every new deck starts on-brand.',p:[.38,0.52],pm:[.18,.5]},
];
const LINKS=[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[6,0],[0,3]];
const con=qs('#constellation'), svg=qs('#conLines');
const starEls=STARS.map((s,i)=>{const b=document.createElement('button');b.type='button';b.className='star';b.setAttribute('aria-label',s.t);b.innerHTML=`<span class="lbl">${s.t}</span>`;
  const pick=()=>showStar(i);b.addEventListener('mouseenter',pick);b.addEventListener('focus',pick);b.addEventListener('click',pick);con.appendChild(b);return b;});
const lineEls=LINKS.map(()=>{const l=document.createElementNS('http://www.w3.org/2000/svg','line');svg.appendChild(l);return l;});
function placeStars(){const W=innerWidth,Hh=vh();svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  STARS.forEach((s,i)=>{const p=MOB?s.pm:s.p;const el=starEls[i];el.style.left=(p[0]*100)+'%';el.style.top=(p[1]*100)+'%';el.classList.toggle('flip',MOB?p[0]>.6:p[0]>.66);});
  LINKS.forEach(([a,b],i)=>{const pa=MOB?STARS[a].pm:STARS[a].p,pb=MOB?STARS[b].pm:STARS[b].p;const l=lineEls[i];l.setAttribute('x1',pa[0]*W);l.setAttribute('y1',pa[1]*Hh);l.setAttribute('x2',pb[0]*W);l.setAttribute('y2',pb[1]*Hh);});}
function showStar(i){starEls.forEach((e,k)=>e.classList.toggle('on',k===i));const s=STARS[i];qs('#starKick').textContent=s.k;qs('#starTitle').textContent=s.t;qs('#starText').textContent=s.d;}
showStar(0);

/* ---------------- pricing toggle ---------------- */
qsa('.bill .chip').forEach(c=>c.onclick=()=>{qsa('.bill .chip').forEach(x=>x.classList.toggle('on',x===c));const k=c.dataset.bill;
  qsa('.price span[data-m]').forEach(s=>{const v=s.dataset[k];gsap.to(s,{opacity:0,y:-8,duration:.18,onComplete:()=>{s.textContent=v;gsap.fromTo(s,{opacity:0,y:8},{opacity:1,y:0,duration:.3});}});});});

/* ---------------- FAQ connector wire ---------------- */
const faq=qs('#faq'), wire=qs('#faqWire');
qsa('details',faq).forEach(d=>d.addEventListener('toggle',()=>{ if(d.open)qsa('details',faq).forEach(o=>{if(o!==d)o.open=false;}); setTimeout(drawWire,10);}));
function drawWire(){const paper=qs('.faq-paper');const pr=paper.getBoundingClientRect();if(!pr.width)return;wire.setAttribute('viewBox',`0 0 ${pr.width} ${pr.height}`);
  const dots=qsa('details',faq).map(d=>{const r=d.getBoundingClientRect();return [r.left-pr.left+7.5,r.top-pr.top+(MOB?21.5:26.5),d.open];});
  let path='';for(let i=0;i<dots.length-1;i++){const [x,y]=dots[i],[,y2]=dots[i+1];path+=`M${x} ${y+5} L${x} ${y2-5} `;}
  wire.innerHTML=`<path d="${path}"/>`;}

/* ---------------- form + toast ---------------- */
let tt;function toast(m){const t=qs('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3200);}
qs('#signup').addEventListener('submit',e=>{e.preventDefault();toast('Demo form · nothing was sent');e.target.reset();});

/* ---------------- reveals per slide ---------------- */
const revealed=new Array(N).fill(false);
pins.forEach(p=>qsa('.label,.display:not(.spot-word),.lede,.body,.ctas,.problem-list li,.steps li,.chips,.tpl,.plan,.bill,.faq details,.signup,.star,.star-card',p).forEach(el=>el.classList.add('rv')));
function reveal(i){ if(revealed[i])return; revealed[i]=true; const els=qsa('.rv',pins[i]); if(LITE){els.forEach(e=>{e.style.opacity=1;e.style.transform='none';});return;}
  gsap.to(els,{opacity:1,y:0,duration:1.1,ease:'power3.out',stagger:.055,overwrite:true}); }
function unreveal(i){ if(!revealed[i]||LITE)return; revealed[i]=false; gsap.set(qsa('.rv',pins[i]),{opacity:0,y:30,overwrite:true}); }

/* ---------------- per-slide scroll motion ---------------- */
const heroTitle=qs('.hero-title'), laurel=qs('#laurel'), lw=qs('.laurel-wrap'), spotWord=qs('.spot-word'), mark=qs('#unveilMark');
function slideMotion(st){
  const L=i=>i===st.a?st.la:(i===st.b?st.lb:0);
  // hero: title drifts apart
  const l0=L(0); heroTitle.style.transform=`translate3d(0,${-l0*40}px,0)`; heroTitle.style.letterSpacing=`${-0.02+l0*0.03}em`;
  // gallery: pan template row with scroll unless the user is driving it
  if((st.a===3||st.b===3)&&performance.now()-userRow>2500){const max=row.scrollWidth-row.clientWidth; if(max>0)row.scrollLeft=lerp(0,max,ss(.1,.95,L(3)));}
  // constellation draws in
  const l4=st.a===4?Math.max(st.la,.0)+.0001:(st.b===4?.0001:0);
  lineEls.forEach((l,i)=>{const on=ss(i/LINKS.length*.7,i/LINKS.length*.7+.2,(st.a===4?st.la*1.4+.25:(st.b===4?st.p*.3:0)));l.style.opacity=on;});
  // spotlight laurel
  const l5=L(5); lw.style.transform=`translate(-50%,-50%) scale(${.86+l5*.24}) rotate(${(l5-.5)*14}deg)`; spotWord.style.transform=`translate(-50%,-50%) scale(${1+l5*.12})`;
}
function placeMark(st){
  if(!(st.a===8||st.b===8))return;
  const l=st.a===8?st.la:0; const c=cam(8,l); if(st.b===8&&st.a!==8){c[2]*=1+.06*(1-st.p);}
  const [x1,y1]=imgToScreen(8,c,M.x,M.y,.345,.135),[x2,y2]=imgToScreen(8,c,M.x,M.y,.70,MOB?.5:.75);
  const w=x2-x1,h=y2-y1; Object.assign(mark.style,{left:x1+'px',top:y1+'px',width:w+'px',height:h+'px'}); mark.style.setProperty('--mark',Math.min(w*.2,h*.36,innerWidth*(MOB?.16:.2))+'px');
}

/* ---------------- frame loop ---------------- */
const M={x:0,y:0,tx:0,ty:0};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){M.tx=(e.clientX/innerWidth)*2-1;M.ty=-((e.clientY/vh())*2-1);}});
let R=null, IMGS=[];
function applyPins(st){
  for(let i=0;i<N;i++){
    let o=0,ty=0;
    if(i===st.a&&i===st.b){o=1;}
    else if(i===st.a){o=1-ss(0,.5,st.p);ty=-50*st.p;}
    else if(i===st.b){o=ss(.5,1,st.p);ty=50*(1-st.p);}
    const pin=pins[i]; pin.style.opacity=o; pin.style.visibility=o>0.001?'visible':'hidden'; pin.style.pointerEvents=o>.6?'auto':'none';
    const c=qsa(':scope > .content, :scope > .constellation, :scope > .star-card',pin); c.forEach(el=>el.style.translate=`0 ${ty}px`);
    if(o>.5)reveal(i); else if(o===0)unreveal(i);
  }
  setCurrent(st.p<.5?st.a:st.b);
}
let last=performance.now(),acc=0,frames=0,slowStreak=0;
function frame(now){
  const dt=now-last; last=now;
  M.x=lerp(M.x,M.tx,.05); M.y=lerp(M.y,M.ty,.05);
  const st=state();
  applyPins(st); slideMotion(st); placeMark(st);
  if(R){
    const ca=cam(st.a,st.la), cb=cam(st.b,st.lb);
    if(st.p>0){ca[2]*=1+.05*st.p; cb[2]*=1+.06*(1-st.p);}
    const sa=SCENES[st.a],sb=SCENES[st.b];
    R.draw({a:st.a,b:st.b,p:st.b===st.a?0:st.p,mode:sa.mode,time:now/1000,camA:ca,camB:cb,glowA:sa.glow,glowB:sb.glow,
      scrA:[...(MOB?sa.scrm:sa.scr),0],scrB:[...(MOB?sb.scrm:sb.scr),0],mx:M.x,my:M.y});
    // adaptive resolution
    if(!window.__FREEZE){frames++;acc+=dt;if(frames===40){const avg=acc/frames;frames=0;acc=0;if(avg>26){if(++slowStreak>=2){R.degrade();slowStreak=0;}}else slowStreak=0;}}
  }
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
function liteBackgrounds(){
  pins.forEach((p,i)=>{const s=SCENES[i];const f=(MOB?s.fm:s.f)[0];const sc=MOB?s.scrm:s.scr;
    const g=sc[0]===0?'linear-gradient(90deg,rgba(10,20,66,.7),rgba(10,20,66,0) 65%)':sc[0]===1?'linear-gradient(0deg,rgba(10,20,66,.75),rgba(10,20,66,0) 60%)':sc[0]===3?'linear-gradient(180deg,rgba(10,20,66,.6),rgba(10,20,66,0) 55%)':'radial-gradient(ellipse at center,rgba(10,20,66,0) 30%,rgba(10,20,66,.6))';
    p.style.backgroundImage=`${g},url(assets/art/${s.art}${MOB?'-m':''}.webp)`;p.style.setProperty('--fx',(f[0]*100)+'%');p.style.backgroundPosition=`center, ${f[0]*100}% ${f[1]*100}%`;});
}
function onResize(){layout();placeStars();drawWire();if(R)R.resize();}
async function boot(){
  layout(); placeStars();
  laurel.src=`assets/art/laurel${MOB?'-m':''}.webp`;
  const bar=qs('#loader .loader-bar i'), pct=qs('#loadpct');
  if(LITE){ liteBackgrounds(); IMGS=SCENES.map(()=>({w:1920,h:1080})); finish(); return; }
  let done=0;
  const imgs=await Promise.all(SCENES.map(s=>new Promise(res=>{const im=new Image();im.decoding='async';im.onload=()=>{done++;bar.style.width=(done/N*100)+'%';pct.textContent=Math.round(done/N*100);res(im);};im.onerror=()=>{done++;res(null);};im.src=`assets/art/${s.art}${MOB?'-m':''}.webp`;})));
  try{
    R=PPGL(qs('#gl')); R.maxDpr=MOB?1.5:2; R.resize();
    imgs.forEach(im=>R.add(im));
    IMGS=R.textures.map(t=>({w:t.w,h:t.h}));
  }catch(err){ console.warn('WebGL unavailable, lite mode',err); R=null; H.classList.add('lite'); liteBackgrounds(); IMGS=SCENES.map(()=>({w:1920,h:1080})); }
  finish();
}
function finish(){
  addEventListener('resize',()=>{clearTimeout(window.__rz);window.__rz=setTimeout(onResize,120);});
  requestAnimationFrame(t=>{last=t;frame(t);});
  setTimeout(()=>{qs('#loader').classList.add('done');drawWire();window.__PP_READY__=true;},LITE?50:350);
  if(!LITE){gsap.from('.nav > *',{opacity:0,y:-14,duration:1,stagger:.08,delay:.5,ease:'power3.out'});gsap.from('.hud',{opacity:0,duration:1,delay:.9});}
}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(boot);else boot();
})();
