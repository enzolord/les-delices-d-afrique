/**
 * Génère components/ui/featherIcons.generated.ts : le tracé SVG des icônes
 * Feather réellement utilisées dans le code (≈ 40 sur 287).
 * -------------------------------------------------------------------------
 * Sur le web, les icônes sont ainsi dessinées en SVG directement dans le HTML
 * statique : visibles immédiatement, sans attendre le JavaScript ni la police
 * d'icônes Feather (55 Ko). Lancé automatiquement avant chaque build.
 */
import fs from 'node:fs';
import path from 'node:path';
import feather from 'feather-icons';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC_DIRS = ['app', 'components', 'data', 'utils', 'constants'];
const OUT = path.join(ROOT, 'components', 'ui', 'featherIcons.generated.ts');

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(tsx?|jsx?)$/.test(e.name) ? [p] : [];
  });
}

// Toute chaîne littérale du code qui correspond à un nom d'icône Feather
// (approche volontairement large : aucune icône utilisée ne peut manquer).
const used = new Set();
for (const file of SRC_DIRS.flatMap((d) => walk(path.join(ROOT, d)))) {
  if (file === OUT) continue;
  const code = fs.readFileSync(file, 'utf8');
  for (const m of code.matchAll(/['"`]([a-z0-9-]+)['"`]/g)) {
    if (feather.icons[m[1]]) used.add(m[1]);
  }
}

const map = Object.fromEntries([...used].sort().map((n) => [n, feather.icons[n].contents]));
fs.writeFileSync(
  OUT,
  `// ⚠️ Fichier GÉNÉRÉ par scripts/build-icons.mjs — ne pas modifier à la main.\n` +
    `// Tracés SVG (contenu de <svg viewBox="0 0 24 24">) des icônes Feather utilisées.\n\n` +
    `export const featherIcons: Record<string, string> = ${JSON.stringify(map, null, 2)};\n`,
);
console.log(`${used.size} icônes Feather incluses.`);
