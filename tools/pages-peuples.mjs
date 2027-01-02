// Fabrique les pages par peuple (peuls.html, bambaras.html…) et leur version anglaise (en/fulani.html…) :  node tools/pages-peuples.mjs
// Contenu : tools/pages-peuples/donnees.mjs. Peuples sans quizz : questions et informations du jour dans tools/pages-peuples/sans-quizz.mjs. Carte : tools/pages-peuples/cartes/<peuple>.<langue>.html, fabriquée par cartes/generer.py. Vignettes : peuples/<vidéo>.jpg.
// Textes anglais : tools/pages-peuples/donnees-en.mjs.
// La page des Soninkés (soninkes.html) est écrite à part, car elle a aussi quatre mots par jour, relus par un Soninké.
// Sa version anglaise (en/soninke.html) est fabriquée ici : mots et sources sont lus dans soninkes.html.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import peuples from './pages-peuples/donnees.mjs';
import anglais, { SOURCES } from './pages-peuples/donnees-en.mjs';
import sansQuizz from './pages-peuples/sans-quizz.mjs';
import { style as couverture, credit, image } from './pages-peuples/couvertures.mjs';

const racine = new URL('..', import.meta.url), lire = f => readFileSync(new URL(f, racine), 'utf8');
const quizz = JSON.parse(lire('quizz-questions.json')).peuples, noms = Object.fromEntries(quizz.map(p => [p.id, p.nom]));
const pages = ['soninkes', ...Object.keys(peuples)];
const style = lire('soninkes.html').match(/<style>\s*:root[\s\S]*?<\/style>/)[0];
// Espaces insécables : pas de « ? » ni de guillemet seul en début de ligne.
const fr = x => typeof x === 'string' ? x.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : Array.isArray(x) ? x.map(fr) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fr(v)])) : x;
const quizzEn = JSON.parse(lire('quizz-questions-en.json')).peuples, nomsEn = Object.fromEntries(Object.entries(quizzEn).map(([k, v]) => [k, v.nom]));
for (const [id, p] of Object.entries(sansQuizz)) { if (noms[id]) throw new Error(`${id} a maintenant un quizz : le retirer de sans-quizz.mjs`); noms[id] = p.nom; nomsEn[id] = p.nomEn; }
const site = 'https://kalungoraxu.vercel.app', chemin = { fr: id => `/${id}.html`, en: id => `/en/${nomsEn[id].toLowerCase()}.html` };
const e = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');
const liens = l => l.map(([n, u]) => `<a href="${e(u)}">${n}</a>`).join(', ');

// Pages anglaises : « notranslate » seulement si le téléphone est en français, sinon Chrome les retraduit tout seul en français.
// Dans les autres langues (espagnol, portugais…), la traduction de Chrome reste possible.
// Tout ce qui est écrit dans la page en dehors du contenu.
const TEXTES = {
    fr: {
        locale: 'fr_FR', les: n => `Les ${n}`, titre: n => `Les ${n} : histoire, culture et quizz`, accueil: 'Accueil', lienAccueil: '/', autreLangue: 'Read this page in English', jouer: n => `Jouer au quizz des ${n}`, jouerSans: 'Jouer au quizz sur l’Afrique', suiteSans: 'Continuer avec le quizz', quizz: '/quizz.html',
        ou: 'Où vivent-ils ?', carte: 'Carte simplifiée, régions approximatives. Frontières et fleuves : Natural Earth. Relief : Terrain Tiles (Mapzen, AWS).', source: l => `Source${l.length > 1 ? 's' : ''} :`, sources: 'Sources :', info: "L'information du jour", mots: l => `Quatre mots en ${l}`,
        suite: 'Continuer le quizz', videos: n => `Nos vidéos sur les ${n}`, defiler: 'Vidéos, à faire défiler', autre: 'Continue avec un autre peuple', parler: "Envie d'en parler ?", chat: "Viens discuter avec d'autres peuples d'Afrique. L'arbre à palabre, c'est à 21 h, heure de Paris.", ouvrir: 'Ouvrir le chat',
        erreur: 'Une erreur sur cette page ? Écris à kalungoraxu@gmail.com', bon: 'Bonne réponse !', rate: 'Raté ! La réponse : ', point: '.', voirSource: 'Voir la source', voir: 'Voir la réponse',
        date: "t.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).replace(' 1 ',' 1er ')"
    },
    en: {
        locale: 'en_GB', les: n => `The ${n}`, titre: n => `The ${n}: history, culture and quiz`, accueil: 'Home', lienAccueil: '/?l=en', autreLangue: 'Lire cette page en français', jouer: n => `Play the ${n} quiz`, jouerSans: 'Play the Africa quiz', suiteSans: 'Go on with the quiz', quizz: '/quizz.html?l=en',
        ou: 'Where do they live?', carte: 'Simplified map, approximate regions. Borders and rivers: Natural Earth. Relief: Terrain Tiles (Mapzen, AWS).', source: l => `Source${l.length > 1 ? 's' : ''}:`, sources: 'Sources:', info: 'Fact of the day', mots: l => `Four words in ${l}`,
        suite: 'Continue the quiz', videos: n => `Our videos about the ${n}`, defiler: 'Videos, scroll sideways', autre: 'Continue with another people', parler: 'Want to talk about it?', chat: 'Come and chat with people from other African ethnic groups. The palaver tree meets at 9 pm, Paris time.', ouvrir: 'Open the chat',
        erreur: 'Found a mistake on this page? Write to kalungoraxu@gmail.com', bon: 'Correct!', rate: 'Not quite! The answer: ', point: '.', voirSource: 'See the source', voir: 'See the answer',
        date: "t.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})"
    }
};

function fabriquer(langue, id, p, carte) {
    const T = TEXTES[langue], autre = langue === 'fr' ? 'en' : 'fr', src = l => `<p class="src">${T.source(l)} ${liens(l)}</p>`;
    const sans = sansQuizz[id], Q = sans ? [] : quizz.find(x => x.id === id).questions, q = n => { const x = Q.find(y => y.n === n); if (!x || x.retiree) throw new Error(`${id} : question ${n} absente ou retirée`); return x; };
    const s1 = x => Array.isArray(x.source) ? x.source[0] : x.source;
    const traduite = !sans && langue === 'en' && quizzEn[id].questions.find(x => x.n === p.question);
    if (!sans && langue === 'en' && !traduite) throw new Error(`${id} : question ${p.question} absente en anglais`);
    const local = sans && (langue === 'en' ? sans.en : fr(sans.fr));
    const mini = sans ? { q: local[0], bonne: local[1], fausses: local[2], info: local[3], source: sans.source } : langue === 'en' ? { ...q(p.question), ...traduite } : fr(q(p.question));
    // Un numéro seul : la question du quizz sert d'information du jour. La réponse et son détail s'affichent ensuite.
    const phrase = x => x + (/[.!?»”]$/.test(x) ? ' ' : '. ');
    const jours = sans ? sans.jours.map(([s, f, a]) => [...(langue === 'en' ? a : fr(f)), s]) : p.jours.map(j => { if (typeof j !== 'number') return j; const x = langue === 'en' ? { ...q(j), ...quizzEn[id].questions.find(y => y.n === j) } : fr(q(j)); return [j, '', x.q, phrase(x.bonne) + (x.info || '')]; }).map(([n, texte, demande, reponse, mots]) => [texte, demande, reponse, typeof n === 'number' ? s1(q(n)) : n, ...(mots ? [mots] : [])]);
    const jouer = sans ? T.quizz : `${T.quizz}#peuple=${id}`;
    const html = `<!DOCTYPE html>
<!-- Page fabriquée par tools/pages-peuples.mjs : ne pas la modifier à la main. -->
<html lang="${langue}"><head><meta charset="utf-8">${langue === 'en' ? '<script>if(/^fr/i.test(navigator.language)){document.documentElement.translate=false;document.head.insertAdjacentHTML("beforeend","<meta name=google content=notranslate>")}</script>' : ''}<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<title>${T.titre(p.nom)} | Kalungoraxu</title>
<meta name="description" content="${e(p.description)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Kalungoraxu"><meta property="og:locale" content="${T.locale}">
<meta property="og:title" content="${T.titre(p.nom)}">
<meta property="og:description" content="${e(p.description)}">
<meta property="og:url" content="${site}${chemin[langue](id)}">
<meta property="og:image" content="https://kalungoraxu.vercel.app/peuples/fond-${id}.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${site}${chemin[langue](id)}">
<link rel="alternate" hreflang="fr" href="${site}${chemin.fr(id)}"><link rel="alternate" hreflang="en" href="${site}${chemin.en(id)}">
<meta name="theme-color" content="#FAF6F0"><link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/apple-touch-icon.png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap">
<link rel="preload" as="image" href="${image(id)}">
<link rel="stylesheet" href="/peuples/carte.css"><script defer src="/peuples/carte.js"></script>
${style}
<style>
header{border-bottom:2px solid var(--noir)}header .col{display:flex;align-items:center;gap:12px;padding-block:10px}header img{width:40px;border:2px solid;border-radius:11px}header b{flex:1;font:900 20px Fraunces,Georgia,serif}header .b{min-height:44px;padding:6px 14px;font-size:14px}
#haut{background:var(--peche);border-bottom:2px solid var(--noir)}#haut .f{font-size:25px;letter-spacing:4px;line-height:1.35;margin:6px 0 10px}#haut .g{font-size:18px;margin-bottom:18px}#haut .al{display:flex;align-items:center;justify-content:center;min-height:44px;margin:8px 0 -14px}
#noms{background:var(--terre);color:#fff;border-block:2px solid var(--noir)}#noms dl{margin:0;display:grid;gap:14px}#noms dt{font:900 23px/1.2 Fraunces,Georgia,serif}#noms dd{margin:2px 0 0}#noms .src,#noms a{color:#fff}
#jour{border-top:2px solid var(--noir);background:var(--foret);color:#fff}#jour .d{font-size:18px;margin:0 0 16px}#info{background:var(--ivoire);color:var(--noir);border:2px solid var(--noir);border-radius:14px;padding:16px}#info p:last-child{margin:0}#info .b{width:100%}
${p.motsJour ? '#jour h3{font:900 21px/1.2 Fraunces,Georgia,serif;margin:0 0 10px}#mj{color:var(--noir)}#jour #mj{margin-bottom:22px}#jour .src,#jour .src a{color:#fff}\n' : ''}#mots{border-top:2px solid var(--noir)}#mots ul,#mj{list-style:none;margin:0 0 14px;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:10px}#mots li,#mj li{background:var(--ivoire);border:2px solid var(--noir);border-radius:14px;padding:12px 14px}#mots li b,#mj li b{display:block;font:900 23px/1.2 Fraunces,Georgia,serif;color:var(--terre)}
#q{background:var(--peche);border-block:2px solid var(--noir)}#ch{display:grid;gap:11px;margin:16px 0}#ch .b{justify-content:space-between;text-align:left;width:100%}#ch .bon{background:var(--foret);color:#fff}#ch .faux{background:#FBE4E1;color:#7C1812;border-color:var(--rouge)}#ch .b:disabled{box-shadow:none;transform:none;cursor:default}
#vid{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px;padding:4px 16px 12px;scroll-padding:16px}#vid a{flex:0 0 200px;scroll-snap-align:start;color:var(--noir);text-decoration:none;font-weight:800;line-height:1.35}#vid img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;border:2px solid var(--noir);border-radius:14px;margin-bottom:8px}
#suite{border-top:2px solid var(--bord)}#suite nav{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-bottom:26px}
${couverture(id)}
</style></head><body>
<div id="page">
<header><div class="col"><img src="/icons/apple-touch-icon.png" alt="" width="40" height="40"><b>Kalungoraxu</b><a class="b" href="${T.lienAccueil}">${T.accueil}</a></div></header>
<section id="haut"><div class="col"><h1>${T.les(p.nom)}</h1><div class="f" role="img" aria-label="${p.pays}">${p.drapeaux}</div>
<p class="g">${p.accroche}</p>
<a class="b plein" href="${jouer}">${sans ? T.jouerSans : T.jouer(p.nom)}</a>
<a class="al" lang="${autre}" hreflang="${autre}" href="${chemin[autre](id)}">${T.autreLangue}</a></div></section>
${carte}
<div class="col"><h2>${T.ou}</h2>
${p.ou.map(t => `<p>${t}</p>`).join('\n')}
<p class="src">${T.carte}<br>${T.sources} ${liens(p.ouSource)}</p></div>
<section id="noms"><div class="col"><h2>${p.bloc.titre}</h2><dl>
${p.bloc.liste.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('\n')}</dl>
${src(p.bloc.source)}</div></section>
<div class="col"><h2>${p.recit.titre}</h2>
${p.recit.textes.map(t => `<p>${t}</p>`).join('\n')}
${src(p.recit.source)}</div>
<section id="jour"><div class="col"><h2>${p.motsJour ? p.motsJour.titre : T.info}</h2><p class="d" id="date"></p>${p.motsJour ? `<h3 id="theme"></h3><ul id="mj"></ul><h3>${T.info}</h3>` : ''}<div id="info"></div>${p.motsJour ? `<p class="src" id="sm"></p>` : ''}</div></section>
${p.mots ? `<section id="mots"><div class="col"><h2>${T.mots(p.langue)}</h2><ul>${p.mots.map(([a, b]) => `<li><b lang="${p.codeLangue}">${a}</b>${b}</li>`).join('')}</ul>
${p.motsNote ? `<p>${p.motsNote}</p>\n` : ''}${src(p.motsSource)}</div></section>
` : ''}<section id="q"><div class="col"><h2>${mini.q}</h2><div id="ch"></div>
<div id="rep" role="status"></div><a class="b plein" href="${jouer}${sans ? '' : `&amp;vu=${mini.n}`}">${sans ? T.suiteSans : T.suite}</a></div></section>
${p.videos.length ? `<div class="col"><h2>${T.videos(p.nom)}</h2><div id="vid" tabindex="0" aria-label="${T.defiler}">${p.videos.map(([v, t]) => `<a href="https://youtube.com/shorts/${v}"><img src="/peuples/${v}.jpg" alt="" width="432" height="768" loading="lazy">${t}</a>`).join('')}</div></div>` : ''}
<section id="suite"><div class="col"><h2>${T.autre}</h2><nav>${p.autres.map(a => `<a class="b" href="${pages.includes(a) ? chemin[langue](a) : `${T.quizz}#peuple=${a}`}">${(langue === 'en' ? nomsEn : noms)[a]}</a>`).join('')}</nav>
<h2>${T.parler}</h2><p>${T.chat}</p><a class="b" href="${T.lienAccueil}">${T.ouvrir}</a>
<p class="src" style="margin-top:22px">${T.erreur}</p>
<p class="src">${credit(id, langue)}</p></div></section>
</div>
<script>{
const $=i=>document.getElementById(i);
const R=${JSON.stringify(mini.bonne)},I=${JSON.stringify(mini.info)},S=${JSON.stringify(s1(mini))};
const C=${JSON.stringify([mini.bonne, ...mini.fausses])}.map(c=>[Math.random(),c]).sort((a,b)=>a[0]-b[0]).map(c=>c[1]);
$('ch').innerHTML=C.map(c=>\`<button class="b" type="button">\${c}</button>\`).join('');
const B=[...$('ch').children];
B.forEach((b,i)=>b.addEventListener('click',()=>{B.forEach((x,j)=>{x.disabled=true;if(C[j]===R)x.className='b bon'});if(C[i]!==R)b.className='b faux';
$('rep').innerHTML=\`<p><b>\${C[i]===R?'${T.bon}':'${T.rate}'+R+'${T.point}'}</b> \${I} <a href="\${S}">${T.voirSource}</a></p>\`}));
const J=[
${jours.map(j => JSON.stringify(j)).join(',\n')}];
let vu;
// Le jour change à minuit, à l'heure du visiteur. La liste J recommence quand elle est finie.
const show=()=>{const t=new Date();if(vu===t.toDateString())return;vu=t.toDateString();const N=J.length,d=J[((Math.round(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5)-20817)%N+N)%N];
const f=${T.date};$('date').textContent=f[0].toUpperCase()+f.slice(1);
${p.motsJour ? `$('theme').textContent=d[4][0];$('sm').innerHTML=d[4][2]||${JSON.stringify(p.motsJour.source)};$('mj').innerHTML=d[4][1].map(m=>\`<li><b lang="snk">\${m[0]}</b>\${m[1]}\`).join('');\n` : ''}$('info').innerHTML=\`\${d[0]&&'<p>'+d[0]+'</p>'}<p><b>\${d[1]}</b></p><button class="b" type="button" id="voir">${T.voir}</button>\`;
$('voir').addEventListener('click',()=>{const r=document.createElement('p');r.innerHTML=\`<b>\${d[2]}</b> <a href="\${d[3]}">${T.voirSource}</a>\`;r.tabIndex=-1;$('voir').replaceWith(r);r.focus()})};
show();document.addEventListener('visibilitychange',show);setInterval(show,60000);
}</script>
<!-- Statistiques de visites (Vercel Web Analytics, sans cookie) : seulement l'adresse de la page. -->
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va("beforeSend",e=>({...e,url:e.url.split(/[?#]/)[0]}));</script>
<script defer src="/_vercel/insights/script.js"></script><script>(function(){try{var R=navigator.webdriver===true||(/headless|bot\b|crawler|spider|lighthouse/i.test(navigator.userAgent)&&!/cubot/i.test(navigator.userAgent));if(R)return;fetch("https://amonxnflbvdjwoffcvpx.supabase.co/rest/v1/visits",{method:"POST",headers:{apikey:"sb_publishable_Co-l7VGy7VJnTNp74TZWxA_LPrFuYyC",Authorization:"Bearer sb_publishable_Co-l7VGy7VJnTNp74TZWxA_LPrFuYyC","Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({page:location.pathname}),keepalive:true}).catch(function(){});}catch(e){}})();</script></body></html>
`;
    writeFileSync(new URL(chemin[langue](id).slice(1), racine), html);
    console.log(`${chemin[langue](id).slice(1)} : ${Math.round(html.length / 1024)} Ko, ${jours.length} jours`);
}

// Le jour des mots de l'histoire a ses propres sources, comme dans la page française.
const motsHistoire = 'Words: ' + liens([...lire('soninkes.html').match(/'Tunka'\?'Mots : (.*?)':SM/)[1].matchAll(/href="([^"]+)">([^<]+)/g)].map(m => [m[2], m[1]]));
// Page des Soninkés : mots, sources et réglages lus dans la page française.
const page = lire('soninkes.html'), lu = (r, quoi) => { const m = page.match(r); if (!m) throw new Error(`soninkes.html : ${quoi} introuvable`); return m[1]; };
const J = new Function(`return ${lu(/const J=(\[[\s\S]*?\]);\nlet /, 'liste J')}`)(), V = new Function(`return ${lu(/const V=(\[.*?\]);\n/, 'liste V')}`)();
const hauts = [...page.matchAll(/<p class="src">[^\n]*?Source : <a href="([^"]+)">([^<]+)<\/a>/g)].map(m => [[m[2], m[1]]]);
if (hauts.length !== 3) throw new Error('soninkes.html : trois sources attendues (carte, noms, légende)');
const soninkes = {
    drapeaux: lu(/<div class="f"[^>]*>([^<]+)</, 'drapeaux'), ouSource: hauts[0], bloc: { source: hauts[1] }, recit: { source: hauts[2] }, question: 18,
    videos: V, autres: ['bambaras', 'peuls', 'wolofs', 'mandinkas']
};

const source = l => l.map(([n, u]) => [SOURCES[n] || n.replace(/«\s?/g, '“').replace(/\s?»/g, '”'), u.replace('whc.unesco.org/fr/', 'whc.unesco.org/en/')]);
const carte = (id, langue) => lire(`tools/pages-peuples/cartes/${id}.${langue}.html`).trim();
mkdirSync(new URL('en/', racine), { recursive: true });
for (const id of pages) {
    const base = peuples[id] || soninkes, t = anglais[id];
    if (peuples[id]) fabriquer('fr', id, fr(base), carte(id, 'fr'));
    const memes = (a, b, quoi) => { if (a.length !== b.length) throw new Error(`${id} : ${quoi}, le français et l'anglais n'ont pas le même nombre`); };
    memes(base.videos, t.videos, 'vidéos');
    const p = {
        ...base, ...t, nom: nomsEn[id], ouSource: source(base.ouSource), bloc: { ...t.bloc, source: source(base.bloc.source) }, recit: { ...t.recit, source: source(base.recit.source) },
        videos: base.videos.map(([v], i) => [v, t.videos[i]])
    };
    if (id === 'soninkes') {
        memes(J, t.trente, 'jours');
        p.motsJour = { titre: 'Today among the Soninke', source: 'Words: <a href="https://files.peacecorps.gov/multimedia/audio/languagelessons/mauritania/MR_Soninke_Language_Lessons.pdf">Soninke lessons, Peace Corps</a>' };
        p.jours = J.map((j, i) => { const [theme, mots, ...reste] = t.trente[i]; memes(j[1], mots, `mots du jour ${i + 1}`); return [j[5], ...reste, [theme, j[1].map(([m], k) => [m, mots[k]]), ...(j[1][0][0] === 'Tunka' ? [motsHistoire] : [])]]; });
    } else {
        memes(base.mots, t.mots, 'mots'); if (base.jours && typeof base.jours[0] !== 'number') memes(base.jours, Object.keys(t.jours), 'jours');
        p.mots = base.mots.map(([m], i) => [m, t.mots[i]]); p.motsSource = source(base.motsSource);
        p.jours = (base.jours || []).map(j => { if (typeof j === 'number') return j; const [n] = j; if (!t.jours[n]) throw new Error(`${id} : information ${n} absente en anglais`); return [n, ...t.jours[n]]; });
    }
    fabriquer('en', id, p, carte(id, 'en'));
}

// La page française des Soninkés est écrite à la main : seules sa carte, sa couverture et la source de l'image sont posées ici.
{
    let p = lire('soninkes.html');
    const poser = (nom, contenu) => { const r = new RegExp(`<!--${nom}-->[\\s\\S]*?<!--/${nom}-->`); if (!r.test(p)) throw new Error(`soninkes.html : repère ${nom} introuvable`); p = p.replace(r, () => `<!--${nom}-->${contenu}<!--/${nom}-->`); };
    poser('carte', carte('soninkes', 'fr')); poser('couverture', `<style>${couverture('soninkes')}</style>`); poser('credit', `<p class="src">${credit('soninkes', 'fr')}</p>`);
    writeFileSync(new URL('soninkes.html', racine), p);
}

// Page de tous les peuples (peuples.html, en/peoples.html) : une case pour chaque peuple de LISTE (« Peuple du jour », index.html), par ordre alphabétique.
// Images des cases : tools/pages-peuples/cases.py.
{
    const liste = new Function(`return ${lire('index.html').match(/const LISTE = (\[[\s\S]*?\n\s*\]);/)[1]}`)();
    const paysSoninkes = page.match(/class="f"[^>]*aria-label="([^"]+)"/)[1];
    const TP = {
        fr: { lang: 'fr', url: '/peuples.html', autreUrl: '/en/peoples.html', titre: 'Les peuples du site', titreSeo: 'Tous les peuples : histoire, carte et culture', desc: n => `${n} peuples d’Afrique à découvrir : où ils vivent, leur histoire, leurs mots et une information chaque jour.`, phrase: n => `Déjà <b>${n} peuples</b> à découvrir, par ordre alphabétique. D’autres arrivent.`, cherche: 'Chercher un peuple ou un pays', rien: 'Pas encore de page pour cette recherche.', absent: 'Ton peuple n’est pas là ?', dis: 'L’Afrique compte bien plus de peuples. Dis-nous lequel tu veux voir ici.', ecrire: 'Proposer un peuple', lien: '/proposer.html', sujet: 'Un peuple à ajouter sur Kalungoraxu', credit: 'L’auteur de chaque motif est indiqué en bas de la page du peuple.' },
        en: { lang: 'en', url: '/en/peoples.html', autreUrl: '/peuples.html', titre: 'Peoples on this site', titreSeo: 'All the peoples: history, map and culture', desc: n => `${n} African peoples to discover: where they live, their history, their words and a new fact every day.`, phrase: n => `Already <b>${n} peoples</b> to discover, in alphabetical order. More are coming.`, cherche: 'Search for a people or a country', rien: 'No page for this search yet.', absent: 'Is your people missing?', dis: 'Africa has many more peoples. Tell us which one you want to see here.', ecrire: 'Suggest a people', lien: '/en/propose.html', sujet: 'A people to add on Kalungoraxu', credit: 'The author of each pattern is named at the bottom of the people’s page.' }
    };
    for (const l of ['fr', 'en']) {
        const T = TP[l], G = TEXTES[l], cases = liste.map(([id, nom, drapeaux, en]) => ({ id, nom: l === 'en' ? en : nom, drapeaux, url: chemin[l](id), mots: [nom, en, id === 'soninkes' ? paysSoninkes : peuples[id].pays, anglais[id].pays || ''].join(' ') })).sort((a, b) => a.nom.localeCompare(b.nom, l));
        if (cases.length !== pages.length) throw new Error('LISTE (index.html) : il manque un peuple qui a une page');
        writeFileSync(new URL(T.url.slice(1), racine), `<!DOCTYPE html>
<!-- Page fabriquée par tools/pages-peuples.mjs : ne pas la modifier à la main. -->
<html lang="${l}"><head><meta charset="utf-8">${l === 'en' ? '<script>if(/^fr/i.test(navigator.language)){document.documentElement.translate=false;document.head.insertAdjacentHTML("beforeend","<meta name=google content=notranslate>")}</script>' : ''}<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<title>${T.titreSeo} | Kalungoraxu</title>
<meta name="description" content="${T.desc(cases.length)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Kalungoraxu"><meta property="og:locale" content="${G.locale}"><meta property="og:title" content="${T.titreSeo}"><meta property="og:description" content="${T.desc(cases.length)}"><meta property="og:url" content="${site}${T.url}"><meta property="og:image" content="${site}/partage.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${site}${T.url}"><link rel="alternate" hreflang="fr" href="${site}${TP.fr.url}"><link rel="alternate" hreflang="en" href="${site}${TP.en.url}">
<meta name="theme-color" content="#FAF6F0"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icons/apple-touch-icon.png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap">
${style}
<style>
header{border-bottom:2px solid var(--noir)}header .col{display:flex;align-items:center;gap:12px;padding-block:10px}header img{width:40px;border:2px solid;border-radius:11px}header b{flex:1;font:900 20px Fraunces,Georgia,serif}header .b{min-height:44px;padding:6px 14px;font-size:14px}
h1{font-size:clamp(34px,10vw,50px);margin-bottom:10px}#tete p{font-size:17px}#tete a{display:inline-flex;align-items:center;min-height:44px}
#ch{width:100%;font:inherit;font-size:17px;color:var(--noir);background:var(--ivoire);border:2px solid var(--noir);border-radius:14px;min-height:52px;padding:10px 16px}#ch::placeholder{color:#6B5D51;opacity:1}
#tete{padding-bottom:14px}#cases{list-style:none;margin:0;padding:0 0 6px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#cases li[hidden]{display:none}
#cases a{display:flex;flex-direction:column;justify-content:flex-end;height:128px;padding:10px 12px;border:2px solid var(--noir);border-radius:16px;box-shadow:0 4px 0 var(--noir);color:#fff;text-decoration:none;background:#2B1D14 center/cover;position:relative;overflow:hidden}#cases a:active{transform:translateY(3px);box-shadow:none}
#cases a::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(20,12,6,.12),rgba(20,12,6,.5) 45%,rgba(20,12,6,.9))}#cases b,#cases span{position:relative}
#cases b{font:900 clamp(18px,5.5vw,23px)/1.15 Fraunces,Georgia,serif;color:#FFD24A;text-shadow:0 2px 5px #000}#cases span{font-size:16px;line-height:1.5}
#liste .col{padding-top:0}#rien{font-size:17px;margin:6px 0 18px}#absent{background:var(--peche);border-top:2px solid var(--noir)}
@media(min-width:620px){.col{max-width:860px}#cases{grid-template-columns:repeat(4,minmax(0,1fr))}#cases b{font-size:21px}}
</style></head><body>
<div id="page">
<header><div class="col"><img src="/icons/apple-touch-icon.png" alt="" width="40" height="40"><b>Kalungoraxu</b><a class="b" href="${G.lienAccueil}">${G.accueil}</a></div></header>
<main><div class="col" id="tete"><h1>${T.titre}</h1><p>${T.phrase(cases.length)}</p>
<input id="ch" type="search" placeholder="${T.cherche}" aria-label="${T.cherche}" autocomplete="off" enterkeyhint="search">
<a lang="${l === 'fr' ? 'en' : 'fr'}" hreflang="${l === 'fr' ? 'en' : 'fr'}" href="${T.autreUrl}">${G.autreLangue}</a></div>
<div id="liste"><div class="col"><p id="rien" role="status"></p><ul id="cases">
${cases.map(c => `<li data-m="${e(c.mots)}"><a href="${c.url}" style="background-image:url(/peuples/case-${c.id}.webp)"><b>${c.nom}</b><span aria-hidden="true">${c.drapeaux}</span></a></li>`).join('\n')}
</ul></div></div></main>
<section id="absent"><div class="col"><h2>${T.absent}</h2><p>${T.dis}</p><a class="b plein" href="${T.lien}">${T.ecrire}</a><p class="src" style="margin-top:20px">${T.credit}</p></div></section>
</div>
<script>{const net=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').trim(),L=[...document.querySelectorAll('#cases li')],r=document.getElementById('rien'),c=document.getElementById('ch'),
f=()=>{const q=net(c.value);let n=0;for(const l of L){l.hidden=!net(l.dataset.m).includes(q);n+=!l.hidden}r.textContent=n?'':${JSON.stringify(T.rien)};r.hidden=!!n};c.addEventListener('input',f);f()}</script>
<!-- Statistiques de visites (Vercel Web Analytics, sans cookie) : seulement l'adresse de la page. -->
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va("beforeSend",e=>({...e,url:e.url.split(/[?#]/)[0]}));</script>
<script defer src="/_vercel/insights/script.js"></script><script>(function(){try{var R=navigator.webdriver===true||(/headless|bot\b|crawler|spider|lighthouse/i.test(navigator.userAgent)&&!/cubot/i.test(navigator.userAgent));if(R)return;fetch("https://amonxnflbvdjwoffcvpx.supabase.co/rest/v1/visits",{method:"POST",headers:{apikey:"sb_publishable_Co-l7VGy7VJnTNp74TZWxA_LPrFuYyC",Authorization:"Bearer sb_publishable_Co-l7VGy7VJnTNp74TZWxA_LPrFuYyC","Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({page:location.pathname}),keepalive:true}).catch(function(){});}catch(e){}})();</script></body></html>
`);
        console.log(`${T.url.slice(1)} : ${cases.length} peuples`);
    }
}
