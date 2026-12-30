// Thème de chaque page de peuple : peuples/fond-<peuple>.webp, en haut, autour de la page et dans les cadres.
// Soit la vraie photo d'un tissu ou d'une matière du peuple, soit un motif fabriqué pour la page à partir d'une chose sûre
// (photo, dessin ancien, alphabet) : dans ce cas le crédit le dit, on ne le présente jamais comme un tissu traditionnel.
const wiki = n => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.replace(/ /g, '_'))}`;
const COUVERTURES = {
    manjaks: { fr: 'Pagne tissé manjak (British Museum)', en: 'Manjak woven cloth (British Museum)', auteur: 'Brigade Piron', licence: 'CC BY 3.0', url: wiki('Cabral textile, British Museum.jpg') },
    peuls: { fr: 'Couverture peule « kaasa »', en: 'Fulani “kaasa” blanket', auteur: 'Cleveland Museum of Art', licence: 'CC0', url: 'https://www.clevelandart.org/art/2024.72' },
    bambaras: { fr: 'Bogolan du Mali', en: 'Bogolan cloth from Mali', auteur: 'Rhodapenmarck', licence: 'CC BY-SA 4.0', url: wiki('Bògòlanfini.jpg') },
    soninkes: { fr: 'Motif dessiné pour cette page, inspiré des tissus cousus et teints à l’indigo par les femmes soninkées', en: 'Pattern drawn for this page, inspired by the cloth stitched and dyed with indigo by Soninke women' },
    wolofs: { fr: 'Motif fait pour cette page avec le portrait de Ndaté Yalla, reine du Waalo, par l’abbé Boilat', en: 'Pattern made for this page with the portrait of Ndate Yalla, queen of Waalo, by Abbe Boilat', auteur: '« Esquisses sénégalaises », 1853', auteurEn: '“Esquisses sénégalaises”, 1853', licence: 'domaine public', licenceEn: 'public domain', url: wiki('Senegal-reine-du-walo.jpg') },
    sereres: { fr: 'Coquillages de Joal-Fadiouth', en: 'Shells of Joal-Fadiouth', auteur: 'AdjoEsse', licence: 'CC BY-SA 4.0', url: wiki('Le Cimetière mixte de Joal-Fadiouth 02.jpg') },
    dioulas: { fr: 'Motif fait pour cette page avec une photo de la grande mosquée de Kong', en: 'Pattern made for this page with a photo of the great mosque of Kong', auteur: 'Ivoire8', licence: 'CC BY-SA 3.0', url: wiki('Kong3.jpg') },
    malinkes: { fr: 'Motif fait pour cette page avec le mot « N’Ko », écrit dans l’alphabet de Solomana Kanté', en: 'Pattern made for this page with the word “N’Ko”, written in Solomana Kante’s alphabet' },
    mandinkas: { fr: 'Motif fait pour cette page avec la photo d’une vraie kora', en: 'Pattern made for this page with the photo of a real kora', auteur: 'Figlio di dio', licence: 'CC BY-SA 4.0', url: wiki('La Kora vu de face.jpg') },
    diolas: { fr: 'Les fibres de palmier du Kumpo, masque diola de Casamance', en: 'The palm fibres of the Kumpo, a Jola mask from Casamance', auteur: 'KONE IF', licence: 'CC BY 4.0', url: wiki('Kumpo,Masques Diola de la Casamance.jpg') },
    yorubas: { fr: 'Sac de devin yoruba, brodé de perles', en: 'Yoruba diviner’s bag, embroidered with beads', auteur: 'Cleveland Museum of Art', licence: 'CC0', url: 'https://www.clevelandart.org/art/1993.234' },
    kongos: { fr: 'Coiffe de chef kongo « mpu », en raphia', en: 'Kongo chief’s cap “mpu”, in raffia', auteur: 'Cleveland Museum of Art', licence: 'CC0', url: 'https://www.clevelandart.org/art/1997.180' },
    dogons: { fr: 'Porte de grenier dogon en bois sculpté', en: 'Carved wooden Dogon granary door', auteur: 'Mickey Mystique', licence: 'CC BY-SA 4.0', url: wiki('Barn door, Dogon people, 01.jpg') },
    fons: { fr: 'Bas-relief d’une maison d’Abomey, photographié en 1930', en: 'Bas-relief on a house in Abomey, photographed in 1930', auteur: 'Frédéric Gadmer', licence: 'CC BY-SA 4.0', url: wiki("Bas-relief d'une résidence du quartier de Gbécon-Hounli, non loin du palais princier de Guézo, figure du cavalier acrobate Aloukiki - A63609S.jpg") },
    igbos: { fr: 'Motif dessiné pour cette page, inspiré de l’« uli », l’art du dessin des femmes igbos', en: 'Pattern drawn for this page, inspired by “uli”, the drawing art of Igbo women' },
    soussous: { fr: 'Motif dessiné pour cette page, inspiré du balafon', en: 'Pattern drawn for this page, inspired by the balafon' },
    lubas: { fr: 'Motif dessiné pour cette page, inspiré du lukasa, la planche de mémoire en bois et en perles', en: 'Pattern drawn for this page, inspired by the lukasa, the memory board made of wood and beads' },
    toucouleurs: { fr: 'Motif fait pour cette page avec un marabout toucouleur dessiné par l’abbé Boilat', en: 'Pattern made for this page with a Tukulor marabout drawn by Abbe Boilat', auteur: '« Esquisses sénégalaises », 1853', auteurEn: '“Esquisses sénégalaises”, 1853', licence: 'domaine public', licenceEn: 'public domain', url: wiki('MaraboutToucouleur.jpg') },
    bamilekes: { fr: 'Motif fait pour cette page avec la photo des perles d’un masque éléphant bamiléké', en: 'Pattern made for this page with a photo of the beads on a Bamileke elephant mask', auteur: 'Cleveland Museum of Art', licence: 'CC0', url: 'https://www.clevelandart.org/art/1985.1082' }
};
export const style = id => {
    const u = `url(/peuples/fond-${id}.webp)`, voile = (c, o) => `linear-gradient(rgba(${c},${o}),rgba(${c},${o})),${u} 50% 0/460px`;
    return `body{background:#1D1611 ${u} 50% 0/460px}body #page{background:${voile('250,246,240', '.92')}}header{background:rgba(250,246,240,.6)}
body #haut,body #noms,body #jour{background:${voile('20,12,6', id === 'mandinkas' ? '.5' : '.66')};color:#fff}body #q{background:${voile('252,238,232', '.9')}}
body #haut h1,body #noms h2,body #noms dt,body #jour h2,body #jour h3{color:#FFD24A;text-shadow:0 2px 6px #000}body #haut h1{text-shadow:0 3px 0 #1D1611,0 0 16px rgba(0,0,0,.6)}body #haut .g,body #noms dd,body #noms .src,body #jour .d,body #jour .src{text-shadow:0 1px 5px #000}body #haut .g{font-weight:700}body #haut .al,body #noms .src a,body #jour .src a{color:#fff}body #haut .plein{border-color:#FFFDF9}
body #mots li,body #mj li,body #info{border:9px solid transparent;background:linear-gradient(#FFFDF9,#FFFDF9) padding-box,${u} 50% 50%/300px border-box;box-shadow:0 0 0 2px #1D1611}body #jour #mots li,body #jour #mj li,body #info{box-shadow:0 0 0 2px #FFFDF9}body #vid img{border:7px solid transparent;background:${u} 50%/300px border-box;box-shadow:0 0 0 2px #1D1611}`;
};
export const credit = (id, l) => {
    const c = COUVERTURES[id], en = l === 'en', auteur = c.auteur ? `. <a href="${c.url}">${(en && c.auteurEn) || c.auteur}</a>, ${(en && c.licenceEn) || c.licence}, ${en ? 'edited' : 'retouché'}` : '';
    return `${en ? 'Page theme:' : 'Thème de la page\u00a0:'} ${en ? c.en : c.fr.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}${auteur}.`;
};
export const image = id => `/peuples/fond-${id}.webp`;
