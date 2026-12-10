import { isGoogleMapsHost } from '@/plugins/trips/shared';

const WEB = new Set(['https:', 'http:']);

/** The pasted link as a URL, or null unless it is http(s). */
export function startUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    return WEB.has(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

/**
 * Where a redirect may lead: the Location resolved against the current URL, only while it stays
 * on a Google Maps host (host includes any port, so google.com:8080 is refused). Null = stop.
 */
export function nextHop(current: string, location: string | null): URL | null {
  if (!location) return null;
  let next: URL;
  try {
    next = new URL(location, current);
  } catch {
    return null;
  }
  return WEB.has(next.protocol) && isGoogleMapsHost(next.host) ? next : null;
}
