/**
 * Static country lookup for the geography breakdown: ISO alpha-2 code + an
 * approximate [longitude, latitude] centroid. The map view draws real country
 * shapes (see components/charts/worldMap.ts); the centroid places a dot for
 * places too small to have a shape at that scale (Hong Kong, Singapore).
 */
interface CountryInfo {
  code: string; // ISO 3166-1 alpha-2
  lng: number;
  lat: number;
}

const COUNTRIES: Record<string, CountryInfo> = {
  'United States': { code: 'US', lng: -98, lat: 39 },
  Japan: { code: 'JP', lng: 138, lat: 36 },
  'United Kingdom': { code: 'GB', lng: -2, lat: 54 },
  China: { code: 'CN', lng: 104, lat: 35 },
  Canada: { code: 'CA', lng: -106, lat: 56 },
  France: { code: 'FR', lng: 2, lat: 46 },
  Germany: { code: 'DE', lng: 10, lat: 51 },
  Switzerland: { code: 'CH', lng: 8, lat: 47 },
  Australia: { code: 'AU', lng: 134, lat: -25 },
  Netherlands: { code: 'NL', lng: 5, lat: 52 },
  India: { code: 'IN', lng: 79, lat: 22 },
  Taiwan: { code: 'TW', lng: 121, lat: 24 },
  'South Korea': { code: 'KR', lng: 128, lat: 36 },
  Sweden: { code: 'SE', lng: 15, lat: 62 },
  Italy: { code: 'IT', lng: 12, lat: 42 },
  Spain: { code: 'ES', lng: -4, lat: 40 },
  Denmark: { code: 'DK', lng: 10, lat: 56 },
  'Hong Kong': { code: 'HK', lng: 114, lat: 22 },
  Brazil: { code: 'BR', lng: -51, lat: -10 },
  Ireland: { code: 'IE', lng: -8, lat: 53 },
  Finland: { code: 'FI', lng: 26, lat: 64 },
  Belgium: { code: 'BE', lng: 4, lat: 50 },
  Norway: { code: 'NO', lng: 9, lat: 61 },
  Singapore: { code: 'SG', lng: 104, lat: 1.3 },
  Israel: { code: 'IL', lng: 35, lat: 31 },
  'New Zealand': { code: 'NZ', lng: 174, lat: -41 },
  Mexico: { code: 'MX', lng: -102, lat: 23 },
  'South Africa': { code: 'ZA', lng: 24, lat: -29 },
  'Saudi Arabia': { code: 'SA', lng: 45, lat: 24 },
  'United Arab Emirates': { code: 'AE', lng: 54, lat: 24 },
  Portugal: { code: 'PT', lng: -8, lat: 39 },
  Austria: { code: 'AT', lng: 14, lat: 47 },
  Poland: { code: 'PL', lng: 19, lat: 52 },
  Thailand: { code: 'TH', lng: 101, lat: 15 },
  Indonesia: { code: 'ID', lng: 113, lat: -0.8 },
  Malaysia: { code: 'MY', lng: 102, lat: 4 },
  Turkey: { code: 'TR', lng: 35, lat: 39 },
  Greece: { code: 'GR', lng: 22, lat: 39 },
  Luxembourg: { code: 'LU', lng: 6, lat: 49.8 },
  Chile: { code: 'CL', lng: -71, lat: -30 },
};

/** Aliases that map common source spellings to the canonical key above. */
const ALIASES: Record<string, string> = {
  US: 'United States',
  USA: 'United States',
  'U.S.': 'United States',
  UK: 'United Kingdom',
  'Great Britain': 'United Kingdom',
  Korea: 'South Korea',
  'Korea, Republic of': 'South Korea',
  UAE: 'United Arab Emirates',
  'Republic of Korea': 'South Korea',
  // Natural Earth (world map) and other source spellings.
  'United States of America': 'United States',
  Czechia: 'Czech Republic',
  'Russian Federation': 'Russia',
  Türkiye: 'Turkey',
  Macedonia: 'North Macedonia',
  'Bosnia and Herz.': 'Bosnia and Herzegovina',
  'Dominican Rep.': 'Dominican Republic',
  'Dem. Rep. Congo': 'Democratic Republic of the Congo',
  'Central African Rep.': 'Central African Republic',
  'Eq. Guinea': 'Equatorial Guinea',
  'S. Sudan': 'South Sudan',
  'Solomon Is.': 'Solomon Islands',
  'Falkland Is.': 'Falkland Islands',
  'W. Sahara': 'Western Sahara',
  eSwatini: 'Eswatini',
};

/** The app's spelling of a country name (aliases resolved; unknown names unchanged). */
export const canonicalCountry = (name: string): string => ALIASES[name.trim()] ?? name.trim();

const lookup = (name: string): CountryInfo | undefined => COUNTRIES[canonicalCountry(name)];

/** Emoji flag for a country name, or '' if unknown. */
export function countryFlag(name: string): string {
  const code = lookup(name)?.code;
  if (!code) return '';
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((c) => 0x1f1e6 + (c.charCodeAt(0) - 65)),
  );
}

/** Approximate [lng, lat] centroid for a country name, or undefined if unknown. */
export function countryCentroid(name: string): [number, number] | undefined {
  const info = lookup(name);
  return info ? [info.lng, info.lat] : undefined;
}
