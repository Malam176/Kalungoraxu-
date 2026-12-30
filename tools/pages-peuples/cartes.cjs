// Dessine les cartes des pages par peuple. Nécessite : npm i world-atlas@2 topojson-client@3 (hors du dépôt).
// node tools/pages-peuples/cartes.cjs, puis node tools/pages-peuples.mjs
const t=require('topojson-client'),w=require('world-atlas/countries-50m.json'),fs=require('fs');
const G=t.feature(w,w.objects.countries).features;
function carte(o){const W=560,H=o.h,k=W/(o.x1-o.x0),ky=k/Math.cos(o.lat*Math.PI/180),P=(a,b)=>[(a-o.x0)*k,(o.y1-b)*ky];let s='';
 for(const f of G){const c=f.geometry.type=='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;let d='';
  for(const p of c)for(const r of p){const q=r.map(z=>P(...z));if(!q.some(z=>z[0]>-150&&z[0]<W+150&&z[1]>-150&&z[1]<H+150))continue;d+='M'+q.map(z=>z.map(v=>Math.max(-400,Math.min(1200,v)).toFixed(o.dec??1)).join(' ')).join('L')+'Z'}
  if(d)s+=`<path d="${d}" fill="${o.pays.includes(f.properties.name)?'#E9A15B':'#EFE3D2'}"/>`}
 const f=v=>v.toFixed(1);let z='';
 if(o.zone)z=`<path d="M${o.zone.map(p=>P(...p).map(f).join(' ')).join('L')}" fill="none" stroke="#A94722" stroke-opacity=".5" stroke-width="${o.ep}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const N=(o.noms||[]).map(([n,a,b])=>{const[x,y]=P(a,b);return `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" class="p">${n}</text>`}).join('');
 const V=o.villes.map(([n,a,b,dx,dy,an,c])=>{const[x,y]=P(a,b);return `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${c||'#1D1611'}" stroke="#FFFDF9" stroke-width="2"/><text x="${f(x+dx)}" y="${f(y+dy)}" text-anchor="${an}" class="v">${n}</text>`}).join('');
 fs.writeFileSync(o.out,`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.alt}"><g stroke="#1D1611" stroke-width="1.2" stroke-linejoin="round">${s}</g>${z}${N}${V}</svg>\n`)}
const D=__dirname+'/';
carte({out:D+'peuls.svg',h:320,x0:-18.5,x1:25,y1:24,lat:12,dec:0,pays:['Senegal','Mauritania','Gambia','Guinea','Guinea-Bissau','Mali','Burkina Faso','Niger','Nigeria','Benin','Cameroon','Chad'],alt:"Carte : des pays où l'on parle peul, du Sénégal au Tchad, avec cinq grandes régions de leur histoire",
 villes:[['Fouta-Toro',-14.2,16.2,-8,-13,'start'],['Fouta-Djalon',-12.2,11.2,-2,24,'middle'],['Macina',-4.6,14.3,11,7,'start'],['Sokoto',5.24,13.06,0,-12,'middle'],['Adamaoua',12.8,8.3,0,24,'middle']]});
carte({out:D+'bambaras.svg',h:330,x0:-12.8,x1:-0.5,y1:17.2,lat:13.5,pays:['Mali'],alt:'Carte du Mali : le pays bambara au bord du fleuve Niger, de Bamako à Ké-Macina, autour de Ségou',
 zone:[[-8,12.64],[-7.3,12.95],[-6.26,13.43],[-5.36,13.96]],ep:44,noms:[['MALI',-3.2,16],['CÔTE D’IVOIRE',-6,9.75],['BURKINA FASO',-2,12.3],['GUINÉE',-10.3,10.8]],
 villes:[['Bamako',-8,12.64,-10,16,'end'],['Ségou',-6.26,13.43,4,27,'start'],['Ké-Macina',-5.36,13.96,12,0,'start'],['Nioro',-9.59,15.23,0,-12,'middle','#1E7A4F']]});
carte({out:D+'wolofs.svg',h:330,x0:-18.6,x1:-11.4,y1:17.2,lat:15,pays:['Senegal','Gambia','Mauritania'],alt:'Carte : le pays wolof, dans l’ouest du Sénégal, avec les anciens royaumes du Waalo, du Djolof, du Cayor et du Baol',
 noms:[['MAURITANIE',-14.4,16.85],['SÉNÉGAL',-13.6,14.3]],
 villes:[['Dakar',-17.44,14.7,9,22,'start'],['Saint-Louis',-16.5,16.03,-10,-8,'end'],['Banjul',-16.58,13.45,10,18,'start'],['Waalo',-15.75,16.35,11,6,'start','#1E7A4F'],['Djolof',-15.1,15.4,11,6,'start','#1E7A4F'],['Cayor',-16.45,15.25,11,-2,'start','#1E7A4F'],['Baol',-16.1,14.72,11,6,'start','#1E7A4F']]});
carte({out:D+'mandinkas.svg',h:330,x0:-17.6,x1:-11.2,y1:14.9,lat:13,pays:['Gambia','Senegal','Guinea-Bissau','Mali'],alt:'Carte : le pays mandinka, le long du fleuve Gambie, en Casamance et en Guinée-Bissau, avec Kansala, ancienne capitale du Kaabu',
 noms:[['SÉNÉGAL',-14.4,14.35],['GUINÉE-BISSAU',-15,11.95],['MALI',-11.65,13.9]],
 villes:[['Juffureh',-16.38,13.34,-2,-12,'middle'],['Janjanbureh',-14.76,13.54,0,-12,'middle'],['Sédhiou',-15.56,12.71,-9,18,'end'],['Kansala',-14.2,12.55,11,6,'start','#1E7A4F']]});
carte({out:D+'dioulas.svg',h:380,x0:-10,x1:0.5,y1:14.7,lat:11,pays:['Ivory Coast',"Côte d'Ivoire",'Burkina Faso','Mali'],alt:'Carte : le pays dioula, entre le nord de la Côte d’Ivoire, le Burkina Faso et le Mali, avec Kong',
 noms:[['MALI',-7.5,12.6],['BURKINA FASO',-1.4,12.4],['CÔTE D’IVOIRE',-6.6,8.35]],
 villes:[['Kong',-4.61,9.15,-11,6,'end','#1E7A4F'],['Bobo-Dioulasso',-4.3,11.18,11,6,'start'],['Bondoukou',-2.8,8.04,11,6,'start'],['Djenné',-4.55,13.9,11,6,'start']]});
carte({out:D+'sereres.svg',h:340,x0:-17.75,x1:-14.9,y1:15.05,lat:14.3,pays:['Senegal','Gambia'],alt:'Carte : le pays sérère, dans le centre-ouest du Sénégal, avec Diakhao et Kahone, anciennes capitales du Sine et du Saloum',
 noms:[['SÉNÉGAL',-15.4,14.75],['GAMBIE',-15.45,13.52]],
 villes:[['Dakar',-17.44,14.7,2,26,'middle'],['Joal-Fadiouth',-16.83,14.16,-11,6,'end'],['Fatick',-16.41,14.34,-11,4,'end'],['Diakhao',-16.28,14.47,8,-8,'start','#1E7A4F'],['Kahone',-16.03,14.16,11,6,'start','#1E7A4F'],['Îles du Saloum',-16.62,13.82,14,6,'start']]});
carte({out:D+'malinkes.svg',h:350,x0:-12.8,x1:-5.2,y1:14,lat:11.5,pays:['Guinea','Mali','Ivory Coast',"Côte d'Ivoire",'Senegal'],alt:'Carte : le pays malinké, entre l’est de la Guinée et le sud du Mali, avec Kangaba et sa case sacrée',
 zone:[[-9.6,10.5],[-8.95,11.3],[-8.35,12.1]],ep:52,noms:[['GUINÉE',-11.6,11.1],['MALI',-6.4,13.2],['CÔTE D’IVOIRE',-6.4,9.75],['SÉNÉGAL',-12.25,13.45]],
 villes:[['Bamako',-8,12.64,11,-3,'start'],['Kangaba',-8.42,11.93,11,8,'start','#1E7A4F'],['Niagassola',-9.12,12.32,-10,-4,'end'],['Kouroussa',-9.88,10.65,-11,4,'end'],['Kankan',-9.31,10.39,8,20,'start']]});
carte({out:D+'diolas.svg',h:350,x0:-17.35,x1:-14.95,y1:13.6,lat:12.8,pays:['Senegal','Gambia','Guinea-Bissau'],alt:'Carte : le pays diola, en Casamance, au sud du Sénégal, avec Oussouye et Kabrousse',
 noms:[['GAMBIE',-15.75,13.38],['SÉNÉGAL',-15.35,12.95],['GUINÉE-BISSAU',-15.45,12.24]],
 villes:[['Banjul',-16.58,13.45,-9,-8,'end'],['Bignona',-16.23,12.81,11,-3,'start'],['Ziguinchor',-16.27,12.58,11,6,'start'],['Oussouye',-16.55,12.485,-6,-13,'end','#1E7A4F'],['Kabrousse',-16.72,12.35,-6,24,'end','#1E7A4F']]});
carte({out:D+'manjaks.svg',h:350,x0:-17.15,x1:-14.95,y1:12.85,lat:12.2,pays:['Senegal','Guinea-Bissau'],alt:'Carte : le pays manjak, sur la côte de la Guinée-Bissau, entre les fleuves Cacheu et Mansoa, avec Bassarel',
 zone:[[-16.18,12.1],[-15.98,12.06]],ep:58,noms:[['SÉNÉGAL',-15.7,12.72],['GUINÉE-BISSAU',-15.35,12.2]],
 villes:[['Ziguinchor',-16.27,12.58,-11,6,'end'],['Cacheu',-16.17,12.27,8,-8,'start'],['Bassarel',-16.18,12.12,-11,12,'end','#1E7A4F'],['Canchungo',-16.03,12.07,10,20,'start'],['Bissau',-15.6,11.86,11,6,'start']]});
