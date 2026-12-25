import { describe, it, expect, vi, afterEach } from 'vitest';
import { createCoachHandler } from '../../server/coach.mjs';
import { startServer, type RunningServer } from './serverHarness';

// The coach endpoint spends API credit, so each request is capped in size and
// each address in number. The Anthropic client is a stub: no network.

const HOUR = 60 * 60_000;
const T0 = Date.parse('2026-12-25T06:00:00Z');

let server: RunningServer;
let clock = T0;
let create: ReturnType<typeof vi.fn>;
let betaCreate: ReturnType<typeof vi.fn>;

async function start(opts: { rateLimit?: number } = {}) {
  create = vi.fn(async () => ({ model: 'test-model', stop_reason: 'end_turn', content: [{ type: 'text', text: 'Easy 6 km today.' }], usage: { input_tokens: 300, output_tokens: 20 } }));
  betaCreate = vi.fn();
  const client = { messages: { create }, beta: { messages: { create: betaCreate } } };
  type Options = Parameters<typeof createCoachHandler>[0];
  server = await startServer(() => ({
    coach: createCoachHandler({ model: 'test-model', getClient: () => client as unknown as ReturnType<Options['getClient']>, now: () => clock, ...opts }),
  }));
}

/** Asks as the given address, the way Render's proxy reports it. */
const ask = (ip: string, body: unknown = { question: 'What should I do today?', context: { weekKm: 12 } }) =>
  fetch(`${server.url}/api/coach`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });

afterEach(async () => {
  await server?.close();
  clock = T0;
});

describe('coach server', () => {
  it('uses the standard Messages API with a capped answer length', async () => {
    await start();
    const res = await ask('203.0.113.1');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ answer: 'Easy 6 km today.', tokensUsed: 320, model: 'test-model', truncated: false });

    expect(betaCreate).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledTimes(1);
    const params = create.mock.calls[0][0] as Record<string, unknown>;
    expect(params.model).toBe('test-model');
    expect(params.max_tokens).toBeGreaterThan(0);
    expect(params.max_tokens).toBeLessThanOrEqual(2048);
    expect(params).not.toHaveProperty('betas');
    expect(params).not.toHaveProperty('fallbacks');
  });

  it('answers 429 with a numeric Retry-After once an address passes 15 questions an hour', async () => {
    await start();
    for (let i = 0; i < 15; i++) expect((await ask('203.0.113.1')).status, `question ${i + 1}`).toBe(200);
    clock += 10 * 60_000;
    const res = await ask('203.0.113.1');
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toMatch(/^\d+$/);
    expect(Number(res.headers.get('Retry-After'))).toBe(50 * 60); // the first question leaves the window then
    expect(await res.json()).toEqual({ error: 'Too many coach questions this hour. Try again later.', retryAfter: 3000 });
    expect(create).toHaveBeenCalledTimes(15); // the refused question cost nothing
  });

  it('counts each address on its own, and lets it ask again as the hour passes', async () => {
    await start({ rateLimit: 1 });
    expect((await ask('203.0.113.1')).status).toBe(200);
    expect((await ask('203.0.113.1')).status).toBe(429);
    expect((await ask('203.0.113.2')).status).toBe(200);
    clock += HOUR;
    expect((await ask('203.0.113.1')).status).toBe(200);
  });

  it('refuses bad input before it counts or costs anything', async () => {
    await start({ rateLimit: 1 });
    for (const body of [[], { context: {} }, { question: 'Hi' }, { question: 'Hi', context: [] }, { question: 'x'.repeat(2001), context: {} }]) {
      expect((await ask('203.0.113.1', body)).status, JSON.stringify(body).slice(0, 40)).toBe(400);
    }
    expect(create).not.toHaveBeenCalled();
    expect((await ask('203.0.113.1')).status).toBe(200);
  });
});
