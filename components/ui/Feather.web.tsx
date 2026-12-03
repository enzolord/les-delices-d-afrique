import React from 'react';
import { StyleSheet } from 'react-native';
import { featherIcons } from './featherIcons.generated';

interface FeatherProps {
  name: string;
  size?: number;
  color?: string;
  style?: any;
}

/**
 * Version web des icônes Feather : un <svg> inline rendu dans le HTML
 * statique. Remplace la police d'icônes (55 Ko, chargée seulement après le
 * JavaScript) : les icônes apparaissent instantanément.
 * Même API que `@expo/vector-icons/Feather` (name, size, color, style).
 */
function Feather({ name, size = 12, color = 'currentColor', style }: FeatherProps) {
  const contents = featherIcons[name];
  const flat = style ? StyleSheet.flatten(style) : undefined;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      // inline-block comme la police d'icônes d'origine (rendue en texte)
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...(flat as object) }}
      dangerouslySetInnerHTML={contents ? { __html: contents } : undefined}
    />
  );
}

// Compatibilité avec les types `keyof typeof Feather.glyphMap` utilisés dans le code.
Feather.glyphMap = featherIcons as Record<string, string>;

export default Feather;
