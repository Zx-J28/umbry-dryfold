const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const links=all('nav a'), lang=$('#lang'), menu=$('#menu'), nav=$('nav');
function translate(cn){
 document.documentElement.lang=cn?'zh-Hans':'en';
 document.title=cn?'Dryfold — UmbrY 便携雨伞除水机':'Dryfold — Portable umbrella dryer by UmbrY';
 for(const el of all('[data-cn]')){
  if(!el.dataset.en)el.dataset.en=el.innerHTML;
  el.innerHTML=cn?el.dataset.cn:el.dataset.en;
 }
 lang.lang=cn?'en':'zh-Hans';
}
lang.onclick=()=>{
 const cn=document.documentElement.lang==='en';
 translate(cn);
 try{localStorage.setItem('umbry-lang',cn?'zh':'en')}catch{}
};
try{if(localStorage.getItem('umbry-lang')==='zh')translate(true)}catch{}
function toggleNav(show){
 menu.setAttribute('aria-expanded',show);nav.classList.toggle('visible',show)
}
menu.onclick=()=>toggleNav(menu.getAttribute('aria-expanded')!=='true');
function activeLink(){
 let index=links.map(a=>$(a.hash).getBoundingClientRect().top).filter(top=>top<=innerHeight*.34).length-1;
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)index=3;
 links.forEach((a,i)=>{
  a.classList.toggle('current',i===index);
  if(i===index)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
 })
}
addEventListener('scroll',activeLink,{passive:true});addEventListener('resize',activeLink);activeLink();
const pins=all('.pins button');
function clearPins(btn){pins.forEach(p=>{if(btn!==p)p.setAttribute('aria-expanded','false')})}
pins.forEach(p=>p.onclick=()=>{clearPins(p);p.setAttribute('aria-expanded',p.getAttribute('aria-expanded')!=='true')})
document.addEventListener('click',e=>{
 if(!menu.contains(e.target))toggleNav(false);
 if(!e.target.closest('.pins'))clearPins()
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggleNav(false);clearPins()}});
let slide=0;
function show(n){
 slide=(n+3)%3;
 all('.art img').forEach((el,j)=>el.classList.toggle('active',j===slide))
 all('.copy article').forEach((el,j)=>el.hidden=j!==slide);
 $('.pins').hidden=slide!==0;clearPins();
 $('#index').textContent='0'+(slide+1);
 $('.track b').style.width=100*(slide+1)/3+'%'
}
$('#next').onclick=()=>show(slide+1);
$('#prev').onclick=()=>show(slide-1);
$('.hero').onkeydown=e=>{if(e.key==='ArrowRight')show(slide+1);if(e.key==='ArrowLeft')show(slide-1)};
let start;
$('.hero').addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true})
$('.hero').addEventListener('touchend',e=>{
 const p=e.changedTouches[0],dx=p.clientX-start.clientX;
 if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(p.clientY-start.clientY))show(slide+(dx<0?1:-1))
},{passive:true});
const steps=all('.steps button')
steps.forEach((el,j)=>el.onclick=()=>{
 steps.forEach((b,i)=>{
  b.setAttribute('aria-expanded',j===i);b.nextElementSibling.hidden=i!==j
 })
 all('figure img').forEach((im,i)=>im.hidden=i!==j)
 if(matchMedia('(max-width:750px)').matches&&$('figure').getBoundingClientRect().bottom<110)
 $('figure').scrollIntoView({block:'start'})
})
const video=$('video')
all('[data-open]').forEach(b=>b.onclick=()=>{
 const dlg=$('#'+b.dataset.open);dlg.showModal();dlg.scrollTop=0;
 if(dlg.id==='film')video.play().catch(()=>{})
})
$('#film').onclose=()=>video.pause()
all('dialog').forEach(dlg=>dlg.onclick=e=>{
 let r=dlg.getBoundingClientRect()
 if(e.target.closest('[data-close]')||e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()
})
$('#print').onclick=()=>window.print()

