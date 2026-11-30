import { afterEach, describe, expect, it, vi } from 'vitest';
import { publicOrigin } from './public-origin';

/** The address people reach the app at, not the one its server listens on. */

const internal = (headers: Record<string, string> = {}) =>
  new Request('https://localhost:13000/auth/confirm?x=1', { headers });

afterEach(() => vi.unstubAllEnvs());

describe('publicOrigin', () => {
  it("is the configured app URL's origin, whatever address the server listens on", () => {
    for (const value of [
      'https://app.example.com',
      'https://app.example.com/',
      ' https://app.example.com/some/path ',
    ]) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', value);
      expect(publicOrigin(internal()), value).toBe('https://app.example.com');
    }
  });

  it('never takes the address from a header the visitor can set', () => {
    const headers = { host: 'evil.example', 'x-forwarded-host': 'evil.example' };
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://app.example.com');
    expect(publicOrigin(internal(headers))).toBe('https://app.example.com');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    expect(publicOrigin(internal(headers))).toBe('https://localhost:13000');
  });

  it("is the request's own origin when the app URL is unset or isn't an http(s) URL", () => {
    for (const value of ['', '  ', 'app.example.com', 'javascript:alert(1)', 'https://%zz']) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', value);
      expect(publicOrigin(internal()), value).toBe('https://localhost:13000');
    }
  });
});
