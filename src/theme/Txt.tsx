import { Text, type TextProps } from 'react-native';
import { color, type, type TextVariant } from './tokens';

export interface TxtProps extends TextProps {
  variant?: TextVariant;
  tint?: string;
  center?: boolean;
}

/** All text in the app. Big type is capped a little lower so banners never break a layout. */
export function Txt({ variant = 'body', tint = color.bone, center, style, ...rest }: TxtProps) {
  const big = variant === 'banner' || variant === 'title';
  return (
    <Text
      maxFontSizeMultiplier={big ? 1.15 : 1.35}
      accessibilityRole={big ? 'header' : undefined}
      {...rest}
      style={[type[variant], { color: tint }, center && { textAlign: 'center' }, style]}
    />
  );
}
