// Fabrique question-du-jour.json (lu par l'accueil) à partir des questions du quizz.
// À relancer après chaque changement de quizz-questions(.en).json ou de tools/questions-prevues.json :
//   node tools/question-du-jour.mjs
// questions-prevues.json : { des: heure de sortie de la vidéo, p: peuple, n: numéro de la question posée à la fin }.
import fs from "node:fs";
const lire = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));
const fr = lire("../quizz-questions.json").peuples, en = lire("../quizz-questions-en.json").peuples;
function fiche(p, n) {
    const a = fr.find(x => x.id === p), b = en[p], q = a?.questions.find(x => x.n === n), e = b?.questions.find(x => x.n === n);
    if (!q || q.retiree || !e) throw new Error(`Question introuvable, retirée ou sans anglais : ${p} ${n}`);
    const t = (x, nom) => ({ nom, q: x.q, choix: [x.bonne, ...x.fausses], info: x.info }); // la bonne réponse est toujours la première
    return { p, n, ...(q.short && { short: q.short }), fr: t(q, a.nom), en: t(e, b.nom) };
}
const prevues = lire("./questions-prevues.json").sort((a, b) => Date.parse(a.des) - Date.parse(b.des)).map(x => {
    if (!Date.parse(x.des)) throw new Error("Date illisible : " + x.des);
    return { des: x.des, ...fiche(x.p, x.n) };
});
// Réserve : les questions reliées à un Short, un peuple différent chaque jour, sans les questions « Dans quel pays… », trop simples pour donner envie.
const files = fr.map(p => p.questions.filter(q => q.short && !q.retiree && !/^(Dans|De) quels? pays/.test(q.q)).map(q => [p.id, q.n])).filter(l => l.length), reserve = [];
for (let i = 0; files.some(l => l[i]); i++) for (const l of files) if (l[i]) reserve.push(fiche(...l[i]));
fs.writeFileSync(new URL("../question-du-jour.json", import.meta.url), JSON.stringify({ prevues, reserve }));
console.log(`${prevues.length} prévues, ${reserve.length} en réserve`);
