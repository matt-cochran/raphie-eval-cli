// Requirements: ../docs/REQUIREMENTS.md#r04 and #r05; N01-N04 guard the network boundary.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCompany, type AnalysisOptions } from '../src/company-analysis.js';

const hints = { companyType: 'operator', supportMotion: 'high_volume', confidence: 0.85 };
function options(fetchImpl: typeof fetch, overrides: Partial<AnalysisOptions> = {}): AnalysisOptions {
  return { fetchImpl, signal: new AbortController().signal, deadline: performance.now() + 2000,
    budgetMs: 300, attemptMs: 100, backoffMs: 1, ...overrides };
}

test('[R04.a/b] sends only the entered company name and keeps valid optional fields', async () => {
  const context = await analyzeCompany('Riverline Sportsbook', options(async (url, init) => {
    assert.equal(url, 'https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis');
    assert.equal(init?.method, 'POST');
    assert.equal(new Headers(init?.headers).get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(String(init?.body)), { name: 'Riverline Sportsbook' });
    assert.equal(init?.redirect, 'error');
    return Response.json({ ...hints, operatingRegions: 7, isCryptoRelated: false, ignored: 'noise' });
  }));
  assert.deepEqual(context, { tier: 'trusted', confidence: 0.85,
    hints: { companyType: 'operator', supportMotion: 'high_volume', isCryptoRelated: false } });
});
for (const [confidence, tier] of [[0.15, 'suggested'], [0.699, 'suggested'], [0.70, 'trusted'], [0.85, 'trusted']] as const) {
  test(`[R05.a] maps confidence ${confidence} to ${tier}`, async () => {
    const context = await analyzeCompany('Company', options(async () => Response.json({ ...hints, confidence })));
    assert.equal(context.tier, tier);
  });
}
for (const payload of [{}, { ...hints, confidence: '0.85' }, { ...hints, confidence: -1 },
  { ...hints, confidence: 1.1 }, { confidence: 0.9, companyType: 'unknown' }, null]) {
  test(`[R05.a] rejects unusable payload ${JSON.stringify(payload)}`, async () => {
    assert.equal((await analyzeCompany('Company', options(async () => Response.json(payload)))).tier, 'none');
  });
}
for (const status of [408, 429, 503]) {
  test(`[R04.c] retries ${status} once and recovers`, async () => {
    let calls = 0;
    const context = await analyzeCompany('Company', options(async () => ++calls === 1
      ? new Response('', { status }) : Response.json(hints)));
    assert.equal(calls, 2);
    assert.equal(context.tier, 'trusted');
  });
}
test('[R04.c] retries network failure once, but never retries malformed JSON or 400', async () => {
  let calls = 0;
  const context = await analyzeCompany('Company', options(async () => {
    if (++calls === 1) throw new TypeError('network unavailable');
    return Response.json(hints);
  }));
  assert.equal(context.tier, 'trusted');
  assert.equal(calls, 2);
  for (const response of [new Response('broken'), new Response('private error', { status: 400 })]) {
    calls = 0;
    const fallback = await analyzeCompany('Company', options(async () => { calls++; return response; }));
    assert.equal(fallback.tier, 'none');
    assert.equal(calls, 1);
    assert.ok(!JSON.stringify(fallback).includes('private error'));
  }
});
test('[R04.c, N02] respects helper allowance and Retry-After instead of starving generation', async () => {
  let calls = 0;
  const context = await analyzeCompany('Company', options(async () => {
    calls++;
    return new Response('', { status: 503, headers: { 'Retry-After': '10' } });
  }));
  assert.equal(calls, 1);
  assert.equal(context.tier, 'none');
});
test('[R04.c, N02] local request timeout falls back after at most two calls', async () => {
  let calls = 0;
  const context = await analyzeCompany('Company', options((_url, init) => new Promise((_resolve, reject) => {
    calls++;
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
  }), { attemptMs: 10 }));
  assert.equal(context.tier, 'none');
  assert.equal(calls, 2);
});
test('[N02] caller cancellation/global expiry propagate, never fallback', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(analyzeCompany('Company', options(async () => Response.json(hints), { signal: controller.signal })));
  await assert.rejects(analyzeCompany('Company', options(async () => Response.json(hints), { deadline: performance.now() - 1 })));
});
test('[N03/N04] accepts exactly 64 KiB but cancels an oversized body without retry', async () => {
  const json = JSON.stringify(hints);
  const exact = json.padEnd(64 * 1024, ' ');
  assert.equal((await analyzeCompany('Company', options(async () => new Response(exact)))).tier, 'trusted');
  let calls = 0;
  let cancelled = false;
  const oversized = new ReadableStream<Uint8Array>({
    start(c) { c.enqueue(new TextEncoder().encode(exact)); c.enqueue(new Uint8Array([32])); },
    cancel() { cancelled = true; },
  });
  const fallback = await analyzeCompany('Company', options(async () => {
    calls++;
    return new Response(oversized, { headers: { 'Content-Length': '1' } });
  }));
  assert.equal(fallback.tier, 'none');
  assert.equal(calls, 1);
  assert.equal(cancelled, true);
});
test('[N02/N04] stalled body expires and HTML/redirects degrade without exposing payloads', async () => {
  let cancelled = false;
  const stream = new ReadableStream({ cancel() { cancelled = true; } });
  assert.equal((await analyzeCompany('Company', options(async () => new Response(stream), { attemptMs: 10 }))).tier, 'none');
  assert.equal(cancelled, true);
  for (const response of [new Response('<html>private</html>'), new Response('', { status: 302 })]) {
    const result = await analyzeCompany('Company', options(async () => response));
    assert.equal(result.tier, 'none');
    assert.ok(!JSON.stringify(result).includes('private'));
  }
});

test('[N02] cancellation during retry backoff propagates without a second call', async () => {
  const controller = new AbortController();
  let calls = 0;
  const running = analyzeCompany('Company', options(async () => {
    calls++;
    setTimeout(() => controller.abort(), 5);
    return new Response('', { status: 503 });
  }, { signal: controller.signal, backoffMs: 100 }));
  await assert.rejects(running, { name: 'AbortError' });
  assert.equal(calls, 1);
});
test('[R04.c, N02] exhausted server errors stop at two calls; date Retry-After is bounded', async () => {
  let calls = 0;
  assert.equal((await analyzeCompany('Company', options(async () => {
    calls++;
    return new Response('', { status: 503 });
  }))).tier, 'none');
  assert.equal(calls, 2);
  calls = 0;
  assert.equal((await analyzeCompany('Company', options(async () => {
    calls++;
    return new Response('', { status: 503, headers: { 'Retry-After': new Date(Date.now() + 60_000).toUTCString() } });
  }))).tier, 'none');
  assert.equal(calls, 1);
});

test('[R04.b/R05.a] narrows region arrays and useful fields independently', async () => {
  const result = await analyzeCompany('Company', options(async () => Response.json({ ...hints,
    vertical: 'igaming', kycAmlIntensity: 'high', operatingRegions: ['US', 7, 'UK', 'bad'],
  })));
  assert.deepEqual(result, { tier: 'trusted', confidence: 0.85, hints: { vertical: 'igaming', companyType: 'operator',
    supportMotion: 'high_volume', kycAmlIntensity: 'high', operatingRegions: ['US', 'UK'] } });
});
test('[R05.a, N03] rejects overflowing numeric confidence and empty response bodies', async () => {
  for (const response of [new Response('{"confidence":1e309,"companyType":"operator"}'), new Response(null)]) {
    assert.equal((await analyzeCompany('Company', options(async () => response))).tier, 'none');
  }
});
test('[R04.c, N02] no remaining helper allowance starts no request', async () => {
  let calls = 0;
  const result = await analyzeCompany('Company', options(async () => { calls++; return Response.json(hints); }, { budgetMs: 0 }));
  assert.equal(result.tier, 'none');
  assert.equal(calls, 0);
});
test('[R04.c] invalid Retry-After falls back to the bounded default wait', async () => {
  let calls = 0;
  const result = await analyzeCompany('Company', options(async () => ++calls === 1
    ? new Response('', { status: 503, headers: { 'Retry-After': 'invalid' } }) : Response.json(hints)));
  assert.equal(result.tier, 'trusted');
  assert.equal(calls, 2);
});
