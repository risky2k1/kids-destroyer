const NUM = '(-?\\d+(?:\\.\\d+)?)';
const PATTERNS = [
  new RegExp(`!3d${NUM}!4d${NUM}`),
  new RegExp(`@${NUM},${NUM}`),
  new RegExp(`[?&](?:q|ll|query)=${NUM}(?:,|%2C)(?:\\+|%20|\\s)*${NUM}`),
  new RegExp(`^\\s*${NUM}\\s*,\\s*${NUM}\\s*$`), // "21.0285, 105.8542" from a right-click
];

/** Coordinates from a Google Maps link (!3d!4d, then @lat,lng, then q/ll/query) or a bare pair. */
export function parseMapsUrl(url: string): { lat: number; lng: number } | null {
  for (const re of PATTERNS) {
    const m = re.exec(url);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    return null;
  }
  return null;
}

const HOSTS = new Set(
  ['maps.app.goo.gl', 'goo.gl'].concat(
    ['google.com', 'google.com.vn'].flatMap((d) => [d, `www.${d}`, `maps.${d}`]),
  ),
);
// www.google.com / maps.google.com / google.com (and .vn) plus the goo.gl short links.
export const isGoogleMapsHost = (host: string): boolean => HOSTS.has(host);
