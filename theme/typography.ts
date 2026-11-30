// typography.ts — type scale from the Figma Design Tokens board
// Uses the phone's system font. To use Inter like the Figma file:
//   npx expo install expo-font @expo-google-fonts/inter
// then load the fonts in app/_layout and add fontFamily to these styles.
import type { TextStyle } from 'react-native';

export const type = {
  display:  { fontSize: 34, fontWeight: '700', lineHeight: 40 }, // big numbers: "7 Iron", score
  title:    { fontSize: 28, fontWeight: '700', lineHeight: 34 }, // screen titles: "My Bag"
  heading:  { fontSize: 18, fontWeight: '600', lineHeight: 24 }, // section headings
  body:     { fontSize: 16, fontWeight: '400', lineHeight: 22 }, // normal text
  label:    { fontSize: 16, fontWeight: '600', lineHeight: 20 }, // button labels
  caption:  { fontSize: 13, fontWeight: '500', lineHeight: 18 }, // small grey text
  overline: { fontSize: 12, fontWeight: '600', lineHeight: 16, letterSpacing: 1, textTransform: 'uppercase' }, // "CADDIE SUGGESTS"
} satisfies Record<string, TextStyle>;

export type TypeStyle = keyof typeof type;
