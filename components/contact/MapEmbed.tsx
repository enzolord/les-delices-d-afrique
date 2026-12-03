import React, { useState } from 'react';
import { View, Text, StyleSheet, Platform, Pressable } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { restaurant } from '@/data/restaurant';
import { buildMapsEmbedSrc } from '@/utils/contact';
import { PlaceholderImage } from '@/components/ui/PlaceholderImage';

interface MapEmbedProps {
  height?: number | '100%';
  rounded?: boolean;
}

/**
 * Carte Google Maps « à la demande ».
 * -------------------------------------------------------------------------
 * Une carte Google intégrée télécharge 1 à 2 Mo de scripts : trop lourd pour
 * une connexion mobile. On affiche d'abord un aperçu léger (adresse + repère)
 * et la vraie carte ne se charge que lorsque le visiteur la demande.
 */
export function MapEmbed({ height = 340, rounded = true }: MapEmbedProps) {
  const [showMap, setShowMap] = useState(false);
  const radius = rounded ? radii.lg : 0;

  if (Platform.OS !== 'web') {
    return (
      <View style={[styles.wrap, { height, borderRadius: radius }]}>
        <PlaceholderImage label="Carte Google Maps" icon="map" ratio={1.6} rounded={false} />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { height, borderRadius: radius }]}>
      {showMap ? (
        // @ts-ignore élément DOM natif sur web uniquement
        <iframe
          src={buildMapsEmbedSrc()}
          style={{ width: '100%', height: '100%', border: 0 }}
          title="Localisation Les Délices d'Afrique sur Google Maps"
        />
      ) : (
        <Pressable
          onPress={() => setShowMap(true)}
          style={({ hovered }: any) => [styles.facade, hovered && styles.facadeHover]}
          accessibilityRole="button"
          accessibilityLabel="Afficher la carte Google Maps"
        >
          <View style={styles.pin}>
            <Feather name="map-pin" size={26} color={colors.charcoal} />
          </View>
          <Text style={styles.place}>
            {restaurant.district}, {restaurant.city}
          </Text>
          <Text style={styles.landmark}>Juste {restaurant.landmark}</Text>
          <View style={styles.cta}>
            <Feather name="map" size={16} color={colors.gold} />
            <Text style={styles.ctaText}>Afficher la carte</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: colors.charcoalSoft,
  },
  facade: {
    flex: 1,
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(201,162,39,0.25)',
    // motif léger « plan de ville » en pur CSS (aucune image à télécharger)
    backgroundImage:
      'linear-gradient(rgba(201,162,39,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(201,162,39,0.07) 1px, transparent 1px)',
    backgroundSize: '28px 28px',
    cursor: 'pointer',
  } as any,
  facadeHover: { borderColor: colors.gold },
  pin: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  place: { fontFamily: fonts.display, fontSize: 20, color: colors.textOnDark, textAlign: 'center' },
  landmark: { fontFamily: fonts.body, fontSize: 14, color: colors.textOnDarkMuted, textAlign: 'center' },
  cta: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  ctaText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.gold },
});
