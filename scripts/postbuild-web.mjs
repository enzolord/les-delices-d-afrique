/**
 * Post-traitement du site exporté (dist/), lancé après `expo export`.
 * -------------------------------------------------------------------------
 * Le JavaScript de l'application (~330 Ko compressés) n'est utile qu'à
 * l'interactivité (panier, menu mobile, filtres…) : tout le contenu est déjà
 * dans le HTML statique. Sur une connexion mobile lente, le télécharger en
 * même temps que la page retardait l'affichage des photos de ~2 secondes.
 *
 * On le charge donc juste APRÈS l'affichage de la page (événement `load`),
 * ou dès le premier toucher / clic / défilement si le visiteur est plus
 * rapide. Les liens de navigation fonctionnent même avant (vraies balises <a>).
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'dist');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

const SCRIPT_RE = /<script src="(\/_expo\/static\/js\/web\/[^"]+\.js)" defer><\/script>/g;

let count = 0;
for (const file of walk(DIST)) {
  const html = fs.readFileSync(file, 'utf8');
  const srcs = [...html.matchAll(SCRIPT_RE)].map((m) => m[1]);
  if (srcs.length === 0) continue;

  const loader =
    `<script>(function(){var d=false,s=${JSON.stringify(srcs)};` +
    `function go(){if(d)return;d=true;s.forEach(function(u){var e=document.createElement('script');e.src=u;e.async=false;document.body.appendChild(e)});` +
    `['pointerdown','keydown','scroll','touchstart'].forEach(function(t){removeEventListener(t,go,true)})}` +
    `['pointerdown','keydown','scroll','touchstart'].forEach(function(t){addEventListener(t,go,{capture:true,passive:true,once:true})});` +
    `if(document.readyState==='complete')setTimeout(go,0);else addEventListener('load',function(){setTimeout(go,0)})})();</script>`;

  let out = html.replace(SCRIPT_RE, '');
  out = out.replace('</body>', `${loader}</body>`);
  fs.writeFileSync(file, out);
  count++;
}
console.log(`JavaScript différé dans ${count} pages HTML.`);
