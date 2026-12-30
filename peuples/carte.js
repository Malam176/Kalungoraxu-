// Cartes des pages par peuple : zoom depuis l'Afrique, puis lieux à toucher.
{const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,bo=x=>Math.min(1,Math.max(0,x));
for(const R of document.querySelectorAll('.carte')){
const $=s=>R.querySelector(s),z=$('.xz'),A=z.getAttribute('viewBox').split(' ').map(Number),L=[...R.querySelectorAll('.mi')],T=JSON.parse($('script').textContent),fiche=$('.fiche').firstChild,O=(e,v)=>e&&e.setAttribute('opacity',v);let n=0,charge=false,ou=0;
// Samsung Internet : son mode nuit change de force les couleurs des tracés, pas celles des images. Il reçoit la même carte en images (tools/pages-peuples/cartes/nuit.py).
if(/SamsungBrowser/i.test(navigator.userAgent)){const r=$('.reg'),h=r.dataset.h.slice(0,-5)+'-nuit',a=$('.afr'),im=(o,u,m)=>{const e=document.createElementNS(z.namespaceURI,'image');for(const k in m)e.setAttribute(k,m[k]);e.setAttribute('preserveAspectRatio','none');e.style.pointerEvents='none';e.dataset.h=h+u+'.webp';o.append(e)},v={width:560,height:470};
R.classList.add('images');R.querySelectorAll('mask').forEach(m=>m.style.maskType='alpha');r.dataset.h=h+'.webp';r.removeAttribute('mask');$('.xr>g').remove();
im($('.xl'),'-'+(document.documentElement.lang==='en'?'en':'fr'),v);$('.aj').replaceChildren();im($('.aj'),'-pays',Object.fromEntries(['x','y','width','height'].map(k=>[k,a.getAttribute(k)])))}
// Toutes les images se chargent dès l'ouverture de la page. Le zoom les attend, 2,5 secondes au plus.
const img=u=>new Promise(f=>{const i=new Image;i.onload=i.onerror=f;i.src=u}),suite=[...R.querySelectorAll('[data-h]')];
const tout=Promise.all([img($('.afr').getAttribute('href')),...suite.map(e=>{e.setAttribute('href',e.dataset.h);return img(e.dataset.h)})]),pret=Promise.race([tout,new Promise(f=>setTimeout(f,2500))]);
const pose=t=>{ou=t;const w=A[2]*Math.pow(560/A[2],t),u=(A[2]-w)/(A[2]-560),fin=t>=1,r=w/560;z.setAttribute('viewBox',[A[0]*(1-u),A[1]*(1-u),w,w*470/560].join(' '));L.forEach(m=>O(m,bo((m.dataset.r*1.1-r)/(m.dataset.r*.45))));const g=L[0]?+L[0].dataset.r:1.9;O($('.aj'),!charge?1:bo((r-g*.6)/(g*.3)));O($('.an'),1-bo((t-.12)/.2));O($('.xr'),bo((1.75-r)/.55));O($('.xl'),bo((t-.93)/.07));$('.xl').style.pointerEvents=fin?'':'none';$('.xb').style.opacity=fin?1:0;$('.xb').style.pointerEvents=fin?'':'none'};
const joue=async()=>{const m=++n;if(calme)return pose(1);let d;pose(0);await pret;const D=900+200*Math.log2(A[2]/560),f=x=>{if(m!==n)return;d??=x;const t=bo((x-d-600)/D);pose(t<.5?2*t*t:1-2*(1-t)**2);if(t<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
const P=[...R.querySelectorAll('.q')],va=i=>{P.forEach((p,j)=>p.classList.toggle('on',i==j));fiche.innerHTML=`<b>${T[i][0]}</b>${T[i][1]}`};
z.onclick=e=>{let b=-1,m=45;P.forEach((p,i)=>{for(const q of p.querySelectorAll('.o,text')){const c=q.getBoundingClientRect(),dx=Math.max(c.left-e.clientX,0,e.clientX-c.right),dy=Math.max(c.top-e.clientY,0,e.clientY-c.bottom),f=Math.hypot(dx,dy)+Math.hypot(e.clientX-(c.left+c.right)/2,e.clientY-(c.top+c.bottom)/2)*.15;if(f<m)m=f,b=i}});if(b>=0&&n&&$('.xl').style.pointerEvents!=='none')va(b)};
P.forEach((p,i)=>{p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();va(i)}}});va(+R.dataset.debut);
tout.then(()=>{charge=true;pose(ou)});pose(calme?1:0);$('.xb').onclick=joue;
if(!calme){const vu=new IntersectionObserver(e=>{if(e[0].isIntersecting){vu.disconnect();joue()}},{threshold:.6});vu.observe(z)}
}}
