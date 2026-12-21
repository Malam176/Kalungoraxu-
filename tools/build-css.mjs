// Génère styles.css à partir des classes Tailwind utilisées dans index.html.
// À relancer après CHAQUE modification de classes dans index.html :
//   node tools/build-css.mjs [chemin/vers/tailwindcss]
// Nécessite le paquet tailwindcss v4 (npm i -D tailwindcss@4).
// Le rendu reproduit celui de l'ancien CDN Tailwind v3 (couleurs, arrondis, survol).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const twDir = resolve(process.argv[2] || join(root, 'node_modules/tailwindcss'));
const { compile } = await import(pathToFileURL(join(twDir, 'dist/lib.mjs')).href);

const input = `
@import "tailwindcss";

/* Survol comme en Tailwind v3 (aussi sur écrans tactiles) */
@custom-variant hover (&:hover);

@theme {
  --font-sans: "Plus Jakarta Sans", sans-serif;
  --font-serif: "Fraunces", serif;

  --color-ebony: #1D1611;
  --color-ebony-soft: #4F4238;
  --color-cream: #FAF6F0;
  --color-ivory-card: #FFFDF9;
  --color-peach-light: #FCEEE8;
  --color-ochre: #D97724;
  --color-terracotta: #C85A32;
  --color-forest: #1E7A4F;
  --color-border-warm: #DFD3C3;

  --shadow-ebony: 0 4px 0 0 #1D1611;
  --shadow-ebony-sm: 0 2px 0 0 #1D1611;

  /* Valeurs Tailwind v3 pour garder exactement le même rendu */
  --radius-sm: 0.125rem;
  --color-amber-50: #fffbeb;
  --color-amber-100: #fef3c7;
  --color-emerald-50: #ecfdf5;
  --color-emerald-100: #d1fae5;
  --color-emerald-400: #34d399;
  --color-emerald-800: #065f46;
  --color-red-700: #b91c1c;
  --color-stone-200: #e7e5e4;
  --color-stone-300: #d6d3d1;
  --color-orange-100: #ffedd5;
  --color-gray-200: #e5e7eb;
  --color-gray-400: #9ca3af;
}

/* Valeurs par défaut de Tailwind v3 */
@layer base {
  *, ::after, ::before, ::backdrop, ::file-selector-button { border-color: var(--color-gray-200, currentcolor); }
  input::placeholder, textarea::placeholder { color: var(--color-gray-400); }
  button:not(:disabled), [role="button"]:not(:disabled) { cursor: pointer; }
}
`;

const compiler = await compile(input, {
  base: root,
  loadStylesheet: async (id, base) => {
    const file = id === 'tailwindcss' ? join(twDir, 'index.css') : resolve(base, id.startsWith('tailwindcss/') ? join(twDir, id.slice(12)) : id);
    return { path: file, base: dirname(file), content: readFileSync(file, 'utf8') };
  },
});

const html = readFileSync(join(root, 'index.html'), 'utf8');
const candidates = [...new Set(html.split(/[\s"'`<>{}=;,()]+/).filter(Boolean))];
const css = compiler.build(candidates);
writeFileSync(join(root, 'styles.css'), '/* Généré par tools/build-css.mjs — ne pas modifier à la main */\n' + css);
console.log(`styles.css : ${(css.length / 1024).toFixed(1)} Ko, ${candidates.length} candidats analysés`);
