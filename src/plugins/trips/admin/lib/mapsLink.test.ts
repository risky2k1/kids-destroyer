import { describe, expect, it } from 'vitest';
import { nextHop, startUrl } from './mapsLink';

describe('startUrl', () => {
  it('accepts http(s) links', () => {
    expect(startUrl(' https://maps.app.goo.gl/abc ')?.href).toBe('https://maps.app.goo.gl/abc');
    expect(startUrl('http://goo.gl/maps/x')?.host).toBe('goo.gl');
  });
  it('rejects other schemes and junk', () => {
    expect(startUrl('file:///etc/passwd')).toBeNull();
    expect(startUrl('javascript:alert(1)')).toBeNull();
    expect(startUrl('not a url')).toBeNull();
  });
});

describe('nextHop', () => {
  const from = 'https://maps.app.goo.gl/abc';
  it('follows a redirect to another Google Maps host', () => {
    expect(nextHop(from, 'https://www.google.com/maps/place/@21.0,105.8,15z')?.href).toBe(
      'https://www.google.com/maps/place/@21.0,105.8,15z',
    );
  });
  it('resolves a relative Location against the current URL', () => {
    expect(nextHop('https://www.google.com/maps/x', '/maps/place/@1,2,3z')?.href).toBe(
      'https://www.google.com/maps/place/@1,2,3z',
    );
  });
  it('refuses a redirect to a non-Google host', () => {
    expect(nextHop(from, 'http://169.254.169.254/latest/meta-data')).toBeNull();
    expect(nextHop(from, 'https://evil.example/maps')).toBeNull();
    expect(nextHop(from, 'https://www.google.com.evil.example/')).toBeNull();
    expect(nextHop(from, 'https://www.google.com@evil.io/')).toBeNull();
  });
  it('refuses a Google host on another port or scheme', () => {
    expect(nextHop(from, 'https://www.google.com:8080/maps')).toBeNull();
    expect(nextHop(from, 'ftp://www.google.com/maps')).toBeNull();
  });
  it('stops without a Location header', () => {
    expect(nextHop(from, null)).toBeNull();
  });
});
