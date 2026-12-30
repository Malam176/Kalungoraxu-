// Couverture de chaque page de peuple : peuples/fond-<peuple>.webp (haut de la page et bord).
// Seulement de vraies photos d'un tissu, d'un lieu ou d'un objet du peuple, libres de droits, avec l'auteur et la licence.
// tissu : true = motif posé derrière le titre. Sinon, une photo en bandeau au-dessus du titre ; pos = cadrage.
const wiki = n => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replace(/ /g, '_'))}`;
const COUVERTURES = {
    manjaks: { tissu: true, fr: 'Pagne tissé manjak (British Museum)', en: 'Manjak woven cloth (British Museum)', auteur: 'Brigade Piron', licence: 'CC BY 3.0', url: wiki('Cabral textile, British Museum.jpg') },
    peuls: { tissu: true, fr: 'Couverture peule « kaasa »', en: 'Fulani “kaasa” blanket', auteur: 'Cleveland Museum of Art', licence: 'CC0', url: 'https://www.clevelandart.org/art/2024.72' },
    bambaras: { tissu: true, fr: 'Bogolan du Mali', en: 'Bogolan cloth from Mali', auteur: 'Rhodapenmarck', licence: 'CC BY-SA 4.0', url: wiki('Bògòlanfini.jpg') },
    soninkes: { pos: '40% 30%', fr: 'Femmes soninkées, région de Kayes (Mali), 1972', en: 'Soninke women, Kayes region (Mali), 1972', auteur: 'F. van der Kraaij, ASC Leiden', licence: 'CC BY-SA 4.0', url: wiki('ASC Leiden - F. van der Kraaij Collection - 01 - 053 - Six femmes Sarakolé (Soninké ou Marka) souriantes - Région de Kayes, Mali, 1972.tif') },
    wolofs: { pos: '50% 30%', fr: 'Ndaté Yalla, reine du Waalo, dessinée par l’abbé Boilat', en: 'Ndate Yalla, queen of Waalo, drawn by Abbe Boilat', auteur: '« Esquisses sénégalaises », 1853', auteurEn: '“Esquisses sénégalaises”, 1853', licence: 'domaine public', licenceEn: 'public domain', url: wiki('Senegal-reine-du-walo.jpg') },
    sereres: { pos: '65% 60%', fr: 'Fadiouth, l’île aux coquillages, 1982', en: 'Fadiouth, the island of shells, 1982', auteur: 'John Atherton', licence: 'CC BY-SA 2.0', url: wiki('Fadiouth from cemetery island, Senegal.jpg') },
    dioulas: { pos: '50% 70%', fr: 'La grande mosquée de Kong', en: 'The great mosque of Kong', auteur: 'Ivoire8', licence: 'CC BY-SA 3.0', url: wiki('Kong3.jpg') },
    malinkes: { pos: '50% 20%', fr: 'Kouroukan Fouga, à Kangaba (Mali), lieu de la Charte du Manden selon la tradition', en: 'Kurukan Fuga, in Kangaba (Mali), the place of the Manden Charter according to tradition', auteur: 'Lancine.kounfantoh.fofana', licence: 'CC BY-SA 4.0', url: wiki('ߞߙߎ߬ߞߊ߲߬ߝߎߥߊ߫ ߘߏ߲߬ߘߊ.jpg') },
    mandinkas: { pos: '50% 45%', fr: 'Une kora', en: 'A kora', auteur: 'Figlio di dio', licence: 'CC BY-SA 4.0', url: wiki('La Kora vu de face.jpg') },
    diolas: { pos: '35% 50%', fr: 'Dans les rizières de Kabrousse, en Casamance', en: 'In the rice fields of Kabrousse, in Casamance', auteur: 'Sembedekabrousse', licence: 'CC BY-SA 4.0', url: wiki('Les rizières.jpg') }
};
export const style = id => {
    const c = COUVERTURES[id], u = `url(/peuples/fond-${id}.webp)`;
    const titre = '#haut{position:relative;color:#fff;background-color:#1D1611}#haut .col{position:relative}#haut h1{color:#FFD24A;text-shadow:0 3px 0 #1D1611,0 0 16px rgba(0,0,0,.6)}#haut .g{text-shadow:0 1px 6px #000;font-weight:700}#haut .al{color:#fff}#haut .plein{border-color:#FFFDF9}';
    // Tissu : derrière tout le haut, et autour de la page. Photo : en bandeau au-dessus du titre, avec le fond habituel du site autour.
    return titre + (c.tissu
        ? `#haut{background:#1D1611 ${u} 50% 50%/cover}#haut:before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(20,12,6,.55),rgba(20,12,6,.74))}body{background:#1D1611 ${u} 50% 0/520px}`
        : `#haut{--h:clamp(210px,34vw,400px)}#haut:before{content:"";position:absolute;inset:0 0 auto;height:var(--h);background:linear-gradient(transparent 62%,#1D1611),${u} ${c.pos || '50% 50%'}/cover}#haut .col{padding-top:calc(var(--h) - 26px)}`);
};
export const credit = (id, l) => {
    const c = COUVERTURES[id], en = l === 'en';
    return `${en ? 'Cover image' : 'Image du haut'}${en ? '' : '\u00a0'}: ${en ? c.en : c.fr.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}. <a href="${c.url}">${(en && c.auteurEn) || c.auteur}</a>, ${(en && c.licenceEn) || c.licence}${en ? ', cropped.' : ', recadrée.'}`;
};
export const image = id => `/peuples/fond-${id}.webp`;
