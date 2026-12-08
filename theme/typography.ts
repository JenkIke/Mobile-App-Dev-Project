import type { TextStyle } from 'react-native';

export const type = {
  display: { fontSize: 34, fontWeight: '700', lineHeight: 40 }, // big numbers: "7 Iron", score
  title: { fontSize: 28, fontWeight: '700', lineHeight: 34 }, // screen titles: "My Bag"
  score: { fontSize: 44, fontWeight: '700', lineHeight: 52 }, // round score on Stats / Round details
  sectionTitle: { fontSize: 22, fontWeight: '600', lineHeight: 28 }, // header bars, sheet titles, big headings
  heading: { fontSize: 18, fontWeight: '600', lineHeight: 24 }, // section headings
  subtitle: { fontSize: 17, fontWeight: '400', lineHeight: 24 }, // line under a screen title
  body: { fontSize: 16, fontWeight: '400', lineHeight: 22 }, // normal text
  label: { fontSize: 16, fontWeight: '600', lineHeight: 20 }, // button labels
  small: { fontSize: 14, fontWeight: '500', lineHeight: 18 }, // form labels, stat labels, grid cells
  caption: { fontSize: 13, fontWeight: '500', lineHeight: 18 }, // small grey text
  micro: { fontSize: 11, fontWeight: '500', lineHeight: 14 }, // chart tooltips, map attribution
  badge: { fontSize: 11, fontWeight: '700', lineHeight: 14 }, // numbers on map markers
  overline: { fontSize: 12, fontWeight: '600', lineHeight: 16, letterSpacing: 1, textTransform: 'uppercase' }, // "CADDIE SUGGESTS"
} satisfies Record<string, TextStyle>;

export type TypeStyle = keyof typeof type;
