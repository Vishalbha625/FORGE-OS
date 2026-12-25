/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import vercelJson from '../../vercel.json?raw';

// The Content-Security-Policy in vercel.json has to keep matching the page it
// protects: a changed inline script or a new font host would break the live app
// while everything still works in development.

const vercel = JSON.parse(vercelJson) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
const everyPath = vercel.headers.find((h) => h.source === '/(.*)');
const policy = everyPath?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
const csp = new Map(policy.split(';').map((d) => d.trim().split(/\s+/)).map(([name, ...sources]) => [name, sources]));

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`;
};

describe('Content-Security-Policy', () => {
  it('is sent for every path and locks down everything by default', () => {
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
  });

  it('allows only our own scripts, plus the inline theme script by its hash', async () => {
    const hashes = await Promise.all([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => sha256(m[1])));
    expect(hashes).toHaveLength(1);
    // After editing the inline script in index.html, put its new hash in vercel.json.
    expect(csp.get('script-src')).toEqual(["'self'", ...hashes]);
  });

  it('has no inline event handlers in the page, which a hash cannot allow', () => {
    expect(html).not.toMatch(/\son[a-z]+=/i);
  });

  it('allows the stylesheets and fonts the page loads', () => {
    const styles = [...html.matchAll(/href="(https:\/\/[^"/]+)\/css2/g)].map((m) => m[1]);
    expect(styles.length).toBeGreaterThan(0);
    for (const origin of styles) expect(csp.get('style-src')).toContain(origin);
    expect(csp.get('font-src')).toContain('https://fonts.gstatic.com');
  });

  it('lets the app reach Supabase and the coach server, and nothing else', () => {
    expect(csp.get('connect-src')).toEqual(["'self'", 'https://*.supabase.co', 'https://forge-os-coach.onrender.com']);
    expect(csp.get('img-src')).toEqual(["'self'", 'data:', 'blob:', 'https://*.supabase.co']);
  });
});
