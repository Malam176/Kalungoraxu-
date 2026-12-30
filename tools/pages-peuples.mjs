// Fabrique les pages par peuple (peuls.html, bambaras.html…) :  node tools/pages-peuples.mjs
// Contenu : tools/pages-peuples/donnees.mjs. Carte : tools/pages-peuples/<peuple>.svg. Vignettes : peuples/<vidéo>.jpg.
// La page des Soninkés (soninkes.html) est écrite à part, car elle a aussi quatre mots par jour, relus par un Soninké.
import { readFileSync, writeFileSync } from 'node:fs';
import peuples from './pages-peuples/donnees.mjs';

const racine = new URL('..', import.meta.url), lire = f => readFileSync(new URL(f, racine), 'utf8');
const quizz = JSON.parse(lire('quizz-questions.json')).peuples, noms = Object.fromEntries(quizz.map(p => [p.id, p.nom]));
const pages = ['soninkes', ...Object.keys(peuples)];
const style = lire('soninkes.html').match(/<style>\s*:root[\s\S]*?<\/style>/)[0];
// Espaces insécables : pas de « ? » ni de guillemet seul en début de ligne.
const fr = x => typeof x === 'string' ? x.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : Array.isArray(x) ? x.map(fr) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fr(v)])) : x;
const e = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');
const liens = l => l.map(([n, u]) => `<a href="${e(u)}">${n}</a>`).join(', ');
const src = (l, avant = 'Source') => `<p class="src">${avant}${avant === 'Source' && l.length > 1 ? 's' : ''} : ${liens(l)}</p>`;

for (const [id, brut] of Object.entries(peuples)) {
    const p = fr(brut);
    const Q = quizz.find(x => x.id === id).questions, q = n => { const x = Q.find(y => y.n === n); if (!x || x.retiree) throw new Error(`${id} : question ${n} absente ou retirée`); return x; };
    const s1 = x => Array.isArray(x.source) ? x.source[0] : x.source, mini = fr(q(p.question));
    const jours = p.jours.map(([n, texte, demande, reponse]) => [texte, demande, reponse, s1(q(n))]);
    const jouer = `/quizz.html#peuple=${id}`;
    const html = `<!DOCTYPE html>
<!-- Page fabriquée par tools/pages-peuples.mjs : ne pas la modifier à la main. -->
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<title>Les ${p.nom} : histoire, culture et quizz | Kalungoraxu</title>
<meta name="description" content="${e(p.description)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Kalungoraxu"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="Les ${p.nom} : histoire, culture et quizz">
<meta property="og:description" content="${e(p.description)}">
<meta property="og:url" content="https://kalungoraxu.vercel.app/${id}.html">
<meta property="og:image" content="https://kalungoraxu.vercel.app/partage.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://kalungoraxu.vercel.app/${id}.html">
<meta name="theme-color" content="#FAF6F0"><link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/apple-touch-icon.png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap">
${style}
<style>
header{border-bottom:2px solid var(--noir)}header .col{display:flex;align-items:center;gap:12px;padding-block:10px}header img{width:40px;border:2px solid;border-radius:11px}header b{flex:1;font:900 20px Fraunces,Georgia,serif}header .b{min-height:44px;padding:6px 14px;font-size:14px}
#haut{background:var(--peche);border-bottom:2px solid var(--noir)}#haut .f{font-size:25px;letter-spacing:4px;line-height:1.35;margin:6px 0 10px}#haut .g{font-size:18px;margin-bottom:18px}
.carte{border-bottom:2px solid var(--noir);background:#BFD9DC}.carte svg{display:block;width:100%;max-width:760px;margin:auto}.v,.p{font-family:"Plus Jakarta Sans",sans-serif;font-weight:800;paint-order:stroke;stroke-linejoin:round}.v{font-size:19px;fill:#1D1611;stroke:#FFFDF9;stroke-width:5px}.p{font-size:16px;fill:#5B3A1C}
#noms{background:var(--terre);color:#fff;border-block:2px solid var(--noir)}#noms dl{margin:0;display:grid;gap:14px}#noms dt{font:900 23px/1.2 Fraunces,Georgia,serif}#noms dd{margin:2px 0 0}#noms .src,#noms a{color:#fff}
#jour{border-top:2px solid var(--noir);background:var(--foret);color:#fff}#jour .d{font-size:18px;margin:0 0 16px}#info{background:var(--ivoire);color:var(--noir);border:2px solid var(--noir);border-radius:14px;padding:16px}#info p:last-child{margin:0}#info .b{width:100%}
#mots{border-top:2px solid var(--noir)}#mots ul{list-style:none;margin:0 0 14px;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:10px}#mots li{background:var(--ivoire);border:2px solid var(--noir);border-radius:14px;padding:12px 14px}#mots li b{display:block;font:900 23px/1.2 Fraunces,Georgia,serif;color:var(--terre)}
#q{background:var(--peche);border-block:2px solid var(--noir)}#ch{display:grid;gap:11px;margin:16px 0}#ch .b{justify-content:space-between;text-align:left;width:100%}#ch .bon{background:var(--foret);color:#fff}#ch .faux{background:#FBE4E1;color:#7C1812;border-color:var(--rouge)}#ch .b:disabled{box-shadow:none;transform:none;cursor:default}
#vid{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px;padding:4px 16px 12px;scroll-padding:16px}#vid a{flex:0 0 200px;scroll-snap-align:start;color:var(--noir);text-decoration:none;font-weight:800;line-height:1.35}#vid img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border:2px solid var(--noir);border-radius:14px;margin-bottom:8px}
#suite{border-top:2px solid var(--bord)}#suite nav{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:26px}
</style></head><body>
<div id="page">
<header><div class="col"><img src="/icons/apple-touch-icon.png" alt="" width="40" height="40"><b>Kalungoraxu</b><a class="b" href="/">Accueil</a></div></header>
<section id="haut"><div class="col"><h1>Les ${p.nom}</h1><div class="f" role="img" aria-label="${p.pays}">${p.drapeaux}</div>
<p class="g">${p.accroche}</p>
<a class="b plein" href="${jouer}">Jouer au quizz des ${p.nom}</a></div></section>
<div class="carte">${lire(`tools/pages-peuples/${id}.svg`).trim()}</div>
<div class="col"><h2>Où vivent-ils ?</h2>
${p.ou.map(t => `<p>${t}</p>`).join('\n')}
<p class="src">Carte simplifiée. Fond : Natural Earth.<br>Sources : ${liens(p.ouSource)}</p></div>
<section id="noms"><div class="col"><h2>${p.bloc.titre}</h2><dl>
${p.bloc.liste.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('\n')}</dl>
${src(p.bloc.source)}</div></section>
<div class="col"><h2>${p.recit.titre}</h2>
${p.recit.textes.map(t => `<p>${t}</p>`).join('\n')}
${src(p.recit.source)}</div>
<section id="jour"><div class="col"><h2>L'information du jour</h2><p class="d" id="date"></p><div id="info"></div></div></section>
<section id="mots"><div class="col"><h2>Quatre mots en ${p.langue}</h2><ul>${p.mots.map(([a, b]) => `<li><b lang="${p.codeLangue}">${a}</b>${b}</li>`).join('')}</ul>
${p.motsNote ? `<p>${p.motsNote}</p>\n` : ''}${src(p.motsSource)}</div></section>
<section id="q"><div class="col"><h2>${mini.q}</h2><div id="ch"></div>
<div id="rep" role="status"></div><a class="b plein" href="${jouer}&amp;vu=${mini.n}">Jouer aux autres questions</a></div></section>
<div class="col"><h2>Nos vidéos sur les ${p.nom}</h2><div id="vid" tabindex="0" aria-label="Vidéos, à faire défiler">${p.videos.map(([v, t]) => `<a href="https://youtube.com/shorts/${v}"><img src="/peuples/${v}.jpg" alt="" width="432" height="768" loading="lazy">${t}</a>`).join('')}</div></div>
<section id="suite"><div class="col"><h2>Continue avec un autre peuple</h2><nav>${p.autres.map(a => `<a class="b" href="${pages.includes(a) ? `/${a}.html` : `/quizz.html#peuple=${a}`}">${noms[a]}</a>`).join('')}</nav>
<h2>Envie d'en parler ?</h2><p>Viens discuter avec d'autres peuples d'Afrique. L'arbre à palabre, c'est à 21 h, heure de Paris.</p><a class="b" href="/">Ouvrir le chat</a>
<p class="src" style="margin-top:22px">Une erreur sur cette page ? Écris à kalungoraxu@gmail.com</p></div></section>
</div>
<script>{
const $=i=>document.getElementById(i);
const R=${JSON.stringify(mini.bonne)},I=${JSON.stringify(mini.info)},S=${JSON.stringify(s1(mini))};
const C=${JSON.stringify([mini.bonne, ...mini.fausses])}.map(c=>[Math.random(),c]).sort((a,b)=>a[0]-b[0]).map(c=>c[1]);
$('ch').innerHTML=C.map(c=>\`<button class="b" type="button">\${c}</button>\`).join('');
const B=[...$('ch').children];
B.forEach((b,i)=>b.addEventListener('click',()=>{B.forEach((x,j)=>{x.disabled=true;if(C[j]===R)x.className='b bon'});if(C[i]!==R)b.className='b faux';
$('rep').innerHTML=\`<p><b>\${C[i]===R?'Bonne réponse !':'Raté ! La réponse : '+R+'.'}</b> \${I} <a href="\${S}">Voir la source</a></p>\`}));
const J=[
${jours.map(j => JSON.stringify(j)).join(',\n')}];
let vu;
// Le jour change à minuit, à l'heure du visiteur. La liste J recommence quand elle est finie.
const show=()=>{const t=new Date();if(vu===t.toDateString())return;vu=t.toDateString();const N=J.length,d=J[((Math.round(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5)-20817)%N+N)%N];
const f=t.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).replace(' 1 ',' 1er ');$('date').textContent=f[0].toUpperCase()+f.slice(1);
$('info').innerHTML=\`<p>\${d[0]}</p><p><b>\${d[1]}</b></p><button class="b" type="button" id="voir">Voir la réponse</button>\`;
$('voir').addEventListener('click',()=>{const r=document.createElement('p');r.innerHTML=\`<b>\${d[2]}</b> <a href="\${d[3]}">Voir la source</a>\`;r.tabIndex=-1;$('voir').replaceWith(r);r.focus()})};
show();document.addEventListener('visibilitychange',show);setInterval(show,60000);
}</script>
<!-- Statistiques de visites (Vercel Web Analytics, sans cookie) : seulement l'adresse de la page. -->
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va("beforeSend",e=>({...e,url:e.url.split(/[?#]/)[0]}));</script>
<script defer src="/_vercel/insights/script.js"></script></body></html>
`;
    writeFileSync(new URL(`${id}.html`, racine), html);
    console.log(`${id}.html : ${Math.round(html.length / 1024)} Ko, ${jours.length} jours`);
}
