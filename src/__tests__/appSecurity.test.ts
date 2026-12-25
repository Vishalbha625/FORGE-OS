import { describe, it, expect, afterEach } from 'vitest';
import { startServer, type RunningServer } from './serverHarness';

let server: RunningServer;
afterEach(() => server?.close());

const PATHS = ['/api/health', '/api/push/config', '/api/nothing-here', '/missing.js'];

describe('server security headers', () => {
  it('locks down browser features and DNS prefetching on every response', async () => {
    server = await startServer(() => ({}));
    for (const path of PATHS) {
      const res = await fetch(server.url + path);
      expect(res.headers.get('Permissions-Policy'), path).toBe('camera=(), microphone=(), geolocation=()');
      expect(res.headers.get('X-DNS-Prefetch-Control'), path).toBe('off');
      expect(res.headers.get('X-Content-Type-Options'), path).toBe('nosniff');
      expect(res.headers.get('X-Frame-Options'), path).toBe('DENY');
    }
  });

  it('sends HSTS only when the visitor came in over https', async () => {
    server = await startServer(() => ({}));
    for (const path of PATHS) {
      const secure = await fetch(server.url + path, { headers: { 'x-forwarded-proto': 'https' } });
      expect(secure.headers.get('Strict-Transport-Security'), path).toBe('max-age=31536000; includeSubDomains');
      expect((await fetch(server.url + path)).headers.get('Strict-Transport-Security'), path).toBeNull();
      expect((await fetch(server.url + path, { headers: { 'x-forwarded-proto': 'http' } })).headers.get('Strict-Transport-Security'), path).toBeNull();
    }
  });

  it('answers 400 to a malformed request URL and keeps running', async () => {
    server = await startServer(() => ({}));
    const res = await fetch(`${server.url}//`); // "//" has no host, so it can't be parsed
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Malformed request URL.' });
    expect((await fetch(`${server.url}/api/push/config`)).status).toBe(200);
  });

  it('serves no files when no app folder is set (the Render server)', async () => {
    server = await startServer(() => ({ distDir: undefined }));
    expect((await fetch(`${server.url}/`)).status).toBe(404);
    expect((await fetch(`${server.url}/package.json`)).status).toBe(404);
  });
});
