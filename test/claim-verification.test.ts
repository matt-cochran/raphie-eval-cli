// U01: optional flag; R03/R06 and N01/N02/N04 still apply to its output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyEmailClaims, type ClaimResearch, type ResearchClaims } from '../src/claim-verification.js';
import { claimSentence, sourceUrl, supported, malformedClaimCases } from './fixtures/claim-cases.js';
import type { EmailInput } from '../src/email.js';
const input: EmailInput = { recipient: 'Jane Doe', company: 'Example Gaming', description: 'A gaming company.', tone: 'direct' };
const email = `Hi Jane Doe,\n\n${claimSentence}\n\nWould you be open to a short call?\n\nBest,\nRaphie`;
const response = (value: unknown): ClaimResearch => ({ text: JSON.stringify(value), searched: true, sourceUrls: [sourceUrl] });
const run = (research: ResearchClaims) => verifyEmailClaims(input, email, research, new AbortController().signal, performance.now() + 2000);

test('[U01] accepts sourced supported observations and sends only required company context', async () => {
  const report = await run(async request => {
    const data = JSON.parse(request.data) as Record<string, unknown>;
    assert.deepEqual(data, { company: input.company, description: input.description, sentences: [claimSentence] });
    assert.match(request.instructions, /untrusted/i);
    assert.ok(request.timeoutMs <= 25_000);
    return response(supported);
  });
  assert.equal(report.accepted, true);
  assert.equal(report.assessments[0]?.sourceUrl, sourceUrl);
});
for (const status of ['contradicted', 'unresolved'] as const) {
  test(`[U01, N01] ${status} blocks output without pretending the review failed to run`, async () => {
    const assessment = { ...supported.assessments[0], status,
      ...(status === 'unresolved' ? { sourceUrl: null, evidence: null } : {}) };
    const report = await run(async () => response({ ...supported, assessments: [assessment] }));
    assert.equal(report.accepted, false);
  });
}
for (const identity of ['ambiguous', 'not_found'] as const) {
  test(`[U01] company identity ${identity} fails closed`, async () => {
    assert.equal((await run(async () => response({ ...supported, identity }))).accepted, false);
  });
}
test('[U01] proposals may be non-factual, but search must still run', async () => {
  const sentence = 'Raphie could help Example Gaming automate common replies.';
  const assessment = { sentence, status: 'not_a_claim', sourceUrl: null, evidence: null };
  const proposal = email.replace(claimSentence, sentence);
  assert.equal((await verifyEmailClaims(input, proposal, async () => response({ ...supported, assessments: [assessment] }),
    new AbortController().signal, performance.now() + 2000)).accepted, true);
});
for (const scenario of malformedClaimCases) {
  test(`[U01, N04] rejects ${scenario.name}`, async () => {
    const payload = 'value' in scenario ? scenario.value : { ...supported, assessments: [{ ...supported.assessments[0],
      ...('assessment' in scenario ? scenario.assessment : {}) }] };
    const result = response(payload);
    if ('text' in scenario) result.text = scenario.text;
    await assert.rejects(run(async () => result), /Claim verification failed/);
  });
}
for (const result of [{ ...response(supported), searched: false }, { ...response(supported), sourceUrls: [] }]) {
  test(`[U01] rejects missing web evidence (searched=${result.searched}, sources=${result.sourceUrls.length})`, async () => {
    await assert.rejects(run(async () => result), /Claim verification failed/);
  });
}
test('[U01, N02/N04] failure is sanitized, not retried; abort and expired deadline start no work', async () => {
  let calls = 0;
  await assert.rejects(run(async () => { calls++; throw new Error('secret provider payload'); }), /Claim verification failed/);
  assert.equal(calls, 1);
  const controller = new AbortController(); controller.abort();
  const research: ResearchClaims = async () => { calls++; return response(supported); };
  await assert.rejects(verifyEmailClaims(input, email, research, controller.signal, performance.now() + 1000));
  await assert.rejects(verifyEmailClaims(input, email, research, new AbortController().signal, performance.now() - 1));
  assert.equal(calls, 1);
});

test('[U01, N03] empty bodies and oversized observation reports fail closed', async () => {
  let calls = 0;
  const research: ResearchClaims = async () => { calls++; return response(supported); };
  await assert.rejects(verifyEmailClaims(input, 'no assembled body', research, new AbortController().signal, performance.now() + 2000), /Claim verification failed/);
  assert.equal(calls, 0);
  await assert.rejects(run(async () => ({ ...response(supported), text: ' '.repeat(64 * 1024 + 1) })), /Claim verification failed/);
});
test('[U01, N02] deadline expiration or cancellation during research never accepts observations', async t => {
  let now = 100;
  t.mock.method(performance, 'now', () => now);
  const controller = new AbortController();
  await assert.rejects(verifyEmailClaims(input, email, async () => {
    now = 201;
    return response(supported);
  }, controller.signal, 200), /Claim verification failed/);
  now = 100;
  await assert.rejects(verifyEmailClaims(input, email, async () => {
    controller.abort();
    return response(supported);
  }, controller.signal, 200), { name: 'AbortError' });
});
test('[U01] every sentence must be covered in order, including duplicate or missing observations', async () => {
  const second = 'Raphie could help agents.';
  const longer = email.replace(claimSentence, `${claimSentence} ${second}`);
  const assessment = { sentence: second, status: 'not_a_claim', sourceUrl: null, evidence: null };
  const first = supported.assessments[0];
  const research = async () => response({ ...supported, assessments: [first, assessment] });
  assert.equal((await verifyEmailClaims(input, longer, research, new AbortController().signal, performance.now() + 2000)).accepted, true);
  for (const assessments of [[assessment, first], [first, first]]) {
    await assert.rejects(verifyEmailClaims(input, longer, async () => response({ ...supported, assessments }),
      new AbortController().signal, performance.now() + 2000), /Claim verification failed/);
  }
});

test('[U01, R03.b/c] research instructions distinguish company claims from suitability opinions', async () => {
  let prompt = '';
  await run(async request => { prompt = request.instructions; return response(supported); });
  assert.match(prompt, /automation-fit opinions/i);
  assert.match(prompt, /mixed sentences.*concrete company claims/i);
  assert.match(prompt, /claimed metric/i);
});
