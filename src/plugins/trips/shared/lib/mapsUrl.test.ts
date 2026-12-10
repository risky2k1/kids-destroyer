import { describe, expect, it } from 'vitest';
import { isGoogleMapsHost, parseMapsUrl } from './mapsUrl';

describe('parseMapsUrl', () => {
  it('prefers !3d!4d over @', () => {
    expect(
      parseMapsUrl(
        'https://www.google.com/maps/place/%C4%90%C3%A8o+%C3%94+Quy+H%E1%BB%93,+Lai+Ch%C3%A2u/@22.35,103.77,14z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d22.3501!4d103.7712',
      ),
    ).toEqual({ lat: 22.3501, lng: 103.7712 });
  });
  it('reads q=', () => {
    expect(parseMapsUrl('https://maps.google.com/?q=21.0285,105.8542')).toEqual({
      lat: 21.0285,
      lng: 105.8542,
    });
  });
  it('reads @', () => {
    expect(parseMapsUrl('https://www.google.com/maps/@10.77,106.69,15z')).toEqual({
      lat: 10.77,
      lng: 106.69,
    });
  });
  it('reads a bare pair as copied from a right-click', () => {
    const at = { lat: 21.0285, lng: 105.8542 };
    expect(parseMapsUrl('21.0285, 105.8542')).toEqual(at);
    expect(parseMapsUrl(' 21.0285,105.8542 ')).toEqual(at);
    expect(parseMapsUrl('-8.5, -105')).toEqual({ lat: -8.5, lng: -105 });
    expect(parseMapsUrl('95, 105')).toBeNull();
    expect(parseMapsUrl('21.0285, 105.8542 Hà Nội')).toBeNull();
  });
  it('reads q= with a space after the comma', () => {
    const at = { lat: 21.0285, lng: 105.8542 };
    expect(parseMapsUrl('https://www.google.com/maps?q=21.0285,+105.8542')).toEqual(at);
    expect(parseMapsUrl('https://www.google.com/maps?q=21.0285%2C+105.8542')).toEqual(at);
    expect(parseMapsUrl('https://www.google.com/maps?q=21.0285,%20105.8542')).toEqual(at);
  });
  it('rejects non-maps and out-of-range', () => {
    expect(parseMapsUrl('https://example.com')).toBeNull();
    expect(parseMapsUrl('@95,200')).toBeNull();
  });
});

describe('isGoogleMapsHost', () => {
  it('allows google hosts only', () => {
    expect(isGoogleMapsHost('maps.app.goo.gl')).toBe(true);
    expect(isGoogleMapsHost('www.google.com.vn')).toBe(true);
    expect(isGoogleMapsHost('google.com.evil.io')).toBe(false);
    expect(isGoogleMapsHost('evilgoogle.com')).toBe(false);
  });
});
