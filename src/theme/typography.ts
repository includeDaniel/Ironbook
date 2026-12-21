import type { TextStyle } from 'react-native';

import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';

/** Font files loaded at startup (see src/app/_layout.tsx). */
export const fontAssets = {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
};

/**
 * React Native picks a font file by family name, not by fontWeight,
 * so each weight is its own family.
 */
export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
} as const;

export const typography = {
  /** Screen titles ("Fichas"). */
  title: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  /** Section headers inside a screen. */
  heading: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  /** List item titles and primary body text. */
  body: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  /** Secondary lines under list items. */
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  /** Small labels (tab bar, chips). */
  label: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
  /** Large numbers in metrics. */
  metric: {
    fontFamily: fonts.semibold,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
