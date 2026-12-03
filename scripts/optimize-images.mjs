/**
 * Optimisation des photos + génération du manifeste d'images.
 * -------------------------------------------------------------------------
 * Lancé automatiquement avant chaque build (`npm run build:web`, Vercel).
 *
 * 1. Redimensionne / recompresse chaque .webp de public/images/** qui dépasse
 *    la largeur maximale utile de son dossier (une photo de 4032 px affichée
 *    dans une carte de 350 px gaspillait jusqu'à 1,2 Mo).
 *    → Vous pouvez donc déposer vos photos telles quelles : le build
 *      s'occupe de les alléger.
 * 2. Écrit utils/imageManifest.ts : la liste des photos réellement présentes
 *    avec leurs dimensions. Le site ne demande ainsi JAMAIS une photo
 *    inexistante (plus de requêtes 404) et réserve la bonne place à l'écran.
 *
 * Usage : node scripts/optimize-images.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const MANIFEST = path.join(ROOT, 'utils', 'imageManifest.ts');

/** Largeur max (px) par dossier — ~2x la taille d'affichage réelle. */
const MAX_WIDTH = {
  restaurant: 1200,
  services: 1000,
  gallery: 640, // vignettes carrées (2 à 3 par rangée)
  menu: 640,
};
const DEFAULT_MAX_WIDTH = 1200;
const QUALITY = 64;
/**
 * Qualité réduite pour les photos affichées sous un voile sombre (Hero) :
 * la différence est invisible à l'écran, le fichier est ~2x plus léger.
 * Appliquée uniquement si la photo dépasse 80 Ko (évite de recompresser
 * la même image à chaque build).
 */
const QUALITY_OVERRIDE = { 'restaurant/hero.webp': 55 };
const OVERRIDE_ABOVE_BYTES = 100 * 1024;

/**
 * Variantes « mobile » (fichier .mobile.webp) pour les photos affichées dès
 * l'ouverture : un téléphone télécharge ~25 Ko au lieu de ~90 Ko.
 */
const MOBILE_VARIANTS = { 'restaurant/hero.webp': { width: 480, quality: 42 } };
/** Sous ce poids, une photo déjà à la bonne taille n'est pas recompressée. */
const SKIP_BELOW_BYTES = 250 * 1024;

/** Empreinte courte du fichier : sert de numéro de version dans l'URL (?v=…). */
function hashOf(file) {
  return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const manifest = {};
let saved = 0;

for (const file of walk(IMAGES_DIR).sort()) {
  if (!/\.(webp|jpe?g|png)$/i.test(file)) continue;
  if (/\.mobile\.webp$/i.test(file)) continue; // variantes générées ci-dessous
  const rel = path.relative(IMAGES_DIR, file).split(path.sep).join('/');
  const folder = rel.split('/')[0];
  const maxWidth = MAX_WIDTH[folder] ?? DEFAULT_MAX_WIDTH;

  // Les .jpg/.png déposés par erreur sont convertis en .webp.
  const isWebp = /\.webp$/i.test(file);
  const outFile = isWebp ? file : file.replace(/\.(jpe?g|png)$/i, '.webp');

  const input = fs.readFileSync(file);
  const meta = await sharp(input).rotate().metadata();
  const width = meta.autoOrient?.width ?? meta.width;
  const tooWide = width > maxWidth;

  const qualityOverride = QUALITY_OVERRIDE[rel];
  const needsOverride = qualityOverride && input.length > OVERRIDE_ABOVE_BYTES;

  if (!isWebp || tooWide || input.length > SKIP_BELOW_BYTES || needsOverride) {
    const out = await sharp(input)
      .rotate() // respecte l'orientation EXIF des photos de téléphone
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality: qualityOverride ?? QUALITY, effort: 6 })
      .toBuffer();
    if (!isWebp || out.length < input.length) {
      fs.writeFileSync(outFile, out);
      if (!isWebp) fs.unlinkSync(file);
      saved += input.length - out.length;
      console.log(`✔ ${rel}: ${(input.length / 1024) | 0} Ko → ${(out.length / 1024) | 0} Ko`);
    }
  }

  const variant = MOBILE_VARIANTS[rel];
  if (variant) {
    const mobileFile = outFile.replace(/\.webp$/i, '.mobile.webp');
    if (!fs.existsSync(mobileFile) || fs.statSync(mobileFile).mtimeMs < fs.statSync(outFile).mtimeMs) {
      await sharp(outFile)
        .resize({ width: variant.width, withoutEnlargement: true })
        .webp({ quality: variant.quality, effort: 6 })
        .toFile(mobileFile);
      console.log(`✔ ${rel} → variante mobile ${(fs.statSync(mobileFile).size / 1024) | 0} Ko`);
    }
    const mm = await sharp(mobileFile).metadata();
    const mobileKey = '/images/' + path.relative(IMAGES_DIR, mobileFile).split(path.sep).join('/');
    manifest[mobileKey] = [mm.width, mm.height, hashOf(mobileFile)];
  }

  const finalMeta = await sharp(outFile).metadata();
  const key = '/images/' + path.relative(IMAGES_DIR, outFile).split(path.sep).join('/');
  manifest[key] = [finalMeta.width, finalMeta.height, hashOf(outFile)];
}

const body = `// ⚠️ Fichier GÉNÉRÉ automatiquement par scripts/optimize-images.mjs.
// Ne pas modifier à la main : il est recréé à chaque build.
// Liste des photos présentes dans public/images : [largeur, hauteur, version].
// La version (empreinte du fichier) est ajoutée à l'URL (?v=…) : les photos
// peuvent ainsi être mises en cache 1 an, et une photo remplacée change d'URL.

export const imageManifest: Record<string, readonly [number, number, string]> = ${JSON.stringify(manifest, null, 2)};
`;
fs.writeFileSync(MANIFEST, body);

console.log(
  `\n${Object.keys(manifest).length} images dans le manifeste` +
    (saved > 0 ? ` — ${(saved / 1024 / 1024).toFixed(1)} Mo économisés.` : '.'),
);
