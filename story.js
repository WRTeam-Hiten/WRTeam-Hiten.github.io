(()=>{
const $=q=>document.querySelector(q),el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
document.head.insertAdjacentHTML('beforeend',`<style>
.row{display:flex;justify-content:space-between;align-items:center;gap:24px;margin-bottom:12px}
.slot{position:relative;flex:none;height:330px;padding-top:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;margin:0 40px}
.slot img{height:275px;width:auto;display:block}
.slot span,#say{position:static;translate:none;display:inline-block;white-space:nowrap;background:#111114;color:#fff;border-radius:16px;padding:8px 14px;font-size:.9rem;font-weight:600;margin-bottom:10px}
#say{position:absolute;translate:-50% 0}
.contact .slot{margin:16px 0 0}
#fly{position:fixed;z-index:70;pointer-events:none;display:none}
#dn{position:fixed;left:50%;top:14px;translate:-50% 0;z-index:80;font:inherit;font-weight:600;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:20px;padding:8px 16px;cursor:pointer}
body,.intro,#form,.chips button{transition:background-color .6s,color .6s}
html.night{--bg:#10142b;--panel:#1b2040;--line:#323864;--text:#f4f3ff;--dim:#b7b9d6}
html.night body{background:var(--bg);color:var(--text)}
html.night .slot img,html.night #me img,html.night #fly{filter:brightness(.85) drop-shadow(0 0 18px #6f7cff66)}
html.night input,html.night select,html.night textarea{background:#242a52;color:#fff}
</style>`);
document.head.insertAdjacentHTML('beforeend',`<style>
.row{position:relative;border-radius:28px;padding:28px 40px;color:#fff;gap:32px;margin:56px 0 32px;min-height:300px;isolation:isolate}
.row h2,.row h3,.row p{color:#fff!important}
.row .title::after{background:#fff!important}
.row.blue{background:linear-gradient(120deg,#3b4bff,#6a5cff)}
.row.dark{background:linear-gradient(120deg,#17171c,#3a2a55)}
.row .filters button[aria-pressed=false]{background:#ffffff22;color:#fff;border-color:#ffffff44}
.row .slot{align-self:flex-end;height:380px;margin:-108px 20px -28px 0;padding-bottom:18px}
.row .slot img{height:315px}
.slot::before{content:"";position:absolute;z-index:-1;bottom:10px;left:50%;translate:-50% 0;width:270px;height:270px;border-radius:50%;background:#ffffff26;animation:ring 3.5s ease-in-out infinite}
@keyframes ring{50%{scale:1.08}}
.contact .slot{background:linear-gradient(140deg,#e8470c,#ff8a3d);border-radius:28px;height:400px;margin-top:20px;padding:20px 0 16px;isolation:isolate}
.contact .slot img{height:310px}
.go{font:inherit;font-weight:700;display:inline-block;background:#fff;color:#111114;border-radius:20px;padding:10px 18px;text-decoration:none;margin-top:8px}
.spark{position:fixed;z-index:69;pointer-events:none;border-radius:50%}
.star{position:fixed;z-index:0;width:3px;height:3px;border-radius:3px;background:#fff;opacity:0;pointer-events:none}
html.night .star{animation:tw 2.4s ease-in-out infinite}
@keyframes tw{50%{opacity:.8}}

@media(max-width:760px){.row{flex-direction:column;align-items:flex-start;padding:22px;margin-top:24px}.row .slot{align-self:center;margin:0 0 -22px;height:330px}.row .slot img{height:260px}.slot::before{width:220px;height:220px}#dn{top:auto;bottom:14px;left:14px;translate:none}.intro #me{width:190px}}
</style>`);
for(let i=0;i<50;i++){const st=el('i','star');st.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;animation-delay:${Math.random()*2}s`;document.body.prepend(st)}
function slot(src,text){const s=el('div','slot',`<span>${text}</span><img src="media/${src}.webp" alt="">`);return s}
function row(sec,n,s){const r=el('div','row'),t=el('div','');[...sec.children].slice(0,n).forEach(c=>t.append(c));r.append(t,s);sec.prepend(r)}
const apps=slot('me_desk','I build Flutter apps'),work=slot('me_castle','I build 3D worlds too'),talk=slot('me_wave','Let us talk!');
row($('#apps'),3,apps);row($('#work'),2,work);apps.parentNode.classList.add('blue');work.parentNode.classList.add('dark');apps.previousSibling.insertAdjacentHTML('beforeend','<a class=go href="#contact">I want an app like this</a>');$('#contact>div').append(talk);
const calm=()=>{try{return localStorage.getItem('anim')==='off'}catch(e){return false}};
$('#meBtn').addEventListener('click',()=>{$('#say').textContent='Let us work together!';calm()||$('#me img').animate([{scale:'1 1'},{scale:'1.04 .94'},{translate:'0 -26px'},{translate:'0 0',scale:'1 1'}],{duration:600})});
const stops=[$('#me img'),apps.querySelector('img'),work.querySelector('img'),talk.querySelector('img')];
const fly=el('img','');fly.id='fly';document.body.append(fly);
let cur=0,from,start=0;
const mid=e=>{const r=e.getBoundingClientRect();return Math.abs(r.top+r.height/2-innerHeight/2)};
function frame(now){
  let best=cur;stops.forEach((s,i)=>{if(mid(s)<mid(stops[best]))best=i});
  if(calm()&&best!==cur){cur=best;start=0;fly.style.display='none';stops.forEach((s,i)=>s.style.visibility=i===cur?'visible':'hidden')}
  if(!calm()&&best!==cur&&mid(stops[best])<innerHeight*.55){
    from=fly.style.display==='block'?fly.getBoundingClientRect():stops[cur].getBoundingClientRect();
    fly.src=stops[cur].src;cur=best;start=now;fly.style.display='block';
    stops.forEach(s=>s.style.visibility='hidden')}
  if(start&&Math.random()<.7){const b=fly.getBoundingClientRect(),p=el('i','spark'),z=5+Math.random()*9;
    p.style.cssText=`left:${b.left+Math.random()*b.width}px;top:${b.top+b.height*(.5+Math.random()*.5)}px;width:${z}px;height:${z}px;background:${['#ff7a2f','#3b4bff','#ffc531'][Math.random()*3|0]}`;
    document.body.append(p);p.animate([{opacity:1,scale:1},{opacity:0,scale:.1,translate:'0 40px'}],800).onfinish=()=>p.remove()}
  if(start){
    const t=Math.min(1,(now-start)/1100),k=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,to=stops[cur].getBoundingClientRect();
    if(t>.5&&fly.src!==stops[cur].src)fly.src=stops[cur].src;
    const L=(a,b)=>a+(b-a)*k;
    fly.style.left=L(from.left+from.width/2,to.left+to.width/2)+'px';
    fly.style.top=L(from.top,to.top)-Math.sin(Math.PI*t)*90+'px';
    fly.style.height=L(from.height,to.height)+'px';
    fly.style.translate='-50% 0';fly.style.rotate=Math.sin(Math.PI*t*2)*10+'deg';
    fly.style.scale=`${Math.abs(Math.cos(Math.PI*t))*.85+.15} 1`;
    if(t===1){start=0;fly.style.display='none';stops[cur].animate([{scale:'1.12 .86'},{scale:'.96 1.05'},{scale:'1 1'}],{duration:420,easing:'ease-out'});stops.forEach((s,i)=>s.style.visibility=i===cur?'visible':'hidden')}
  }
  requestAnimationFrame(frame)}
stops.forEach((s,i)=>s.style.visibility=i?'hidden':'visible');requestAnimationFrame(frame);
calm()||stops.forEach(s=>s.animate([{translate:'0 0'},{translate:'0 -8px'},{translate:'0 0'}],{duration:3000,iterations:Infinity,easing:'ease-in-out'}));
const d=el('button','','🌙 Night');d.id='dn';document.body.append(d);
d.onclick=()=>{const n=document.documentElement.classList.toggle('night');d.textContent=n?'☀️ Day':'🌙 Night'};
})();
document.head.insertAdjacentHTML('beforeend','<style>#dn{top:auto!important;left:auto!important;right:14px;bottom:62px!important;translate:none!important}</style>');
