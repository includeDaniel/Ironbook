import { Text, type TextProps } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/theme';

type TextTone = keyof typeof colors.text | 'accent';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: TextTone;
}

/** Text with the app's typography and colors. Use instead of React Native's Text. */
export function AppText({ variant = 'body', tone = 'primary', style, ...props }: AppTextProps) {
  const color = tone === 'accent' ? colors.accent.default : colors.text[tone];
  return <Text style={[typography[variant], { color }, style]} {...props} />;
}
