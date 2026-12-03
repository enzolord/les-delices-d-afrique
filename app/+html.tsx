import { ScrollViewStyleReset } from 'expo-router/html';
import React from 'react';

/**
 * Ce fichier ne s'exécute que lors de l'export web statique
 * (`expo export --platform web`, output "static" dans app.json).
 * Il définit le document HTML racine, utilisé pour CHAQUE route
 * pré-rendue — d'où son importance pour le SEO technique (CdC §22).
 */
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#C9A227" />
        <meta name="robots" content="index, follow" />
        <meta name="author" content="KN WEB & TECHNOLOGY" />

        {/*
          Performance (CdC §26) : polices servies depuis le site et déclarées
          dans le HTML statique (font-display: swap) → le texte s'affiche sans
          attendre le JavaScript.
          - Manrope : UN SEUL fichier « variable » (25 Ko) pour les 4 graisses
            (au lieu de 4 fichiers / 55 Ko) ;
          - Fraunces : seule la graisse 600 (titres) est préchargée.
          Les deux préchargements suppriment la « chaîne de requêtes critiques »
          signalée par PageSpeed (polices découvertes seulement via le CSS).
        */}
        <link rel="preload" href="/fonts/Manrope-variable.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/Fraunces_600SemiBold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <style dangerouslySetInnerHTML={{ __html: fontFaces }} />

        {/*
          Reset du fond blanc par défaut de react-native-web sur le
          conteneur de scroll — évite un flash visuel au chargement.
        */}
        <ScrollViewStyleReset />

        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

/** Polices Fraunces statiques (une par graisse). */
const FRAUNCES = ['Fraunces_500Medium_Italic', 'Fraunces_600SemiBold'];

/**
 * Manrope variable : chaque nom de police utilisé dans le code pointe vers le
 * MÊME fichier, avec une graisse fixe (le navigateur ne le télécharge qu'une fois).
 */
const MANROPE: Record<string, number> = {
  Manrope_400Regular: 400,
  Manrope_500Medium: 500,
  Manrope_600SemiBold: 600,
  Manrope_700Bold: 700,
};

const fontFaces =
  FRAUNCES.map(
    (name) =>
      `@font-face{font-family:"${name}";src:url("/fonts/${name}.woff2") format("woff2");font-display:swap}`,
  ).join('') +
  Object.entries(MANROPE)
    .map(
      ([name, weight]) =>
        `@font-face{font-family:"${name}";src:url("/fonts/Manrope-variable.woff2") format("woff2");font-weight:${weight};font-display:swap}`,
    )
    .join('');

const responsiveBackground = `
  html, body, #root { background-color: #FBF6EC; }
  * { -webkit-tap-highlight-color: transparent; }
`;
