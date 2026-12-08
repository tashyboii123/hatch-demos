(function(){
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const tabs=[...document.querySelectorAll('.tab')],cards=[...document.querySelectorAll('#agrid .card')];
tabs.forEach(t=>t.addEventListener('click',()=>{
  tabs.forEach(x=>{x.classList.toggle('on',x===t);x.setAttribute('aria-selected',x===t)});
  const f=t.dataset.f;let k=0;
  cards.forEach(c=>{const show=f==='all'||c.dataset.cat===f;c.classList.toggle('hide',!show);c.classList.remove('pop');
    if(show){c.style.animationDelay=Math.min(k++,12)*35+'ms';void c.offsetWidth;c.classList.add('pop');}});
  const s=document.getElementById('shop');const y=s.querySelector('.tabs').getBoundingClientRect().top+scrollY-0;
  if(window.__striv&&window.__striv.lenis&&scrollY>y)window.__striv.lenis.scrollTo(y,{duration:.8});
}));
if(fine){
  cards.forEach(c=>{
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      c.style.transform=`rotateX(${(.5-y)*12}deg) rotateY(${(x-.5)*14}deg)`;c.style.setProperty('--gx',x*100+'%');c.style.setProperty('--gy',y*100+'%');});
    c.addEventListener('pointerleave',()=>{c.style.transform='';});
  });
}else{
  // touch: lift the touched card; also lift cards as they cross the screen centre
  cards.forEach(c=>c.addEventListener('touchstart',()=>{cards.forEach(o=>o!==c&&o.classList.remove('lift'));c.classList.add('lift');},{passive:true}));
  const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('lift',e.isIntersecting)),{rootMargin:'-42% 0px -42% 0px'});
  cards.forEach(c=>io.observe(c));
}
})();
