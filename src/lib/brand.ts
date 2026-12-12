/**
 * Raw copies of the design tokens in src/app/globals.css, for the few places CSS variables
 * cannot reach: emails, QR codes, map pins, the web app manifest and browser theme colour.
 * Change a colour in both files.
 */
export const BRAND = {
  blue50: '#EAF4FF',
  blue100: '#D6E9FF',
  blue500: '#1E88FF',
  blue600: '#1769E0',
  blue700: '#0F4FB8',
  yellow300: '#FFE45C',
  yellow400: '#FFD60A',
  yellow500: '#FFC400',
  ink: '#0B2A55',
  body: '#3A4F72',
  muted: '#566A8C',
  white: '#FFFFFF',
  rose100: '#FFE4EC',
  rose300: '#FF9DB9',
  rose500: '#FF5C8A',
  red500: '#DC2B26',
  surfaceSoft: '#F5FAFF',
} as const;
