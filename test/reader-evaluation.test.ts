// U02: deterministic tests of the advisory generative-evaluation harness, never a semantic oracle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readerBoundaries, readReaderReport, checkReaderExpectations } from './reader-evaluation.js';
const email = 'Hi Taylor,\n\nDocument answers matter. How do you keep them moving?\n\nRaphie could help draft those answers.\n\nWould you be open to a short call?\n\nBest,\nRaphie';
const boundaries = readerBoundaries(email);
const report = { readerContext: 'Operator support lead', openingRelevance: 'Document answers', painGrounding: 'Question, not claimed failure', solutionFit: 'Reply assistance', toneFit: 'Direct and concise', automationImpression: 'No formulaic wording observed', naturalness: 'Clear conversational wording', inferredFriction: 'Goal question, no claimed failure', closingReaction: 'I understand the call is about document replies.', issues: [], boundaries: boundaries.map(item => ({ id: item.id, quote: item.from, readerReaction: 'I recognize the document task and want to know how you could help.', expectedNext: 'Relevant next step', deliveredNext: 'Reply assistance', friction: '', revision: '' })) };
test('[U02] reader harness covers every prose sentence, paragraph and invitation transition', () => {
  assert.deepEqual(boundaries.map(item => item.kind), ['sentence', 'paragraph', 'invitation']);
  assert.equal(boundaries[0]?.from, 'Document answers matter.');
  assert.equal(boundaries.at(-1)?.to, 'Would you be open to a short call?');
  assert.throws(() => readerBoundaries('Not an assembled email'), /assembled/);
});
test('[U02] valid reader observations remain structured evidence without a flow score', () => {
  assert.deepEqual(readReaderReport(JSON.stringify(report), boundaries), report);
  assert.ok(!JSON.stringify(report).includes('score'));
});
for (const [label, change] of [
  ['missing case observation', { ...report, painGrounding: null }],
  ['missing transition', { ...report, boundaries: report.boundaries.slice(1) }],
  ['extra transition', { ...report, boundaries: [...report.boundaries, report.boundaries[0]] }],
  ['reordered transition', { ...report, boundaries: [...report.boundaries].reverse() }],
  ['invented evidence', { ...report, boundaries: report.boundaries.map(item => ({ ...item, quote: 'not actually in the email' })) }],
  ['empty expectation', { ...report, boundaries: report.boundaries.map(item => ({ ...item, expectedNext: '' })) }],
  ['missing reader reaction', { ...report, boundaries: report.boundaries.map(item => ({ ...item, readerReaction: null })) }],
  ['wrong friction type', { ...report, boundaries: report.boundaries.map(item => ({ ...item, friction: 10 })) }],
] as const) {
  test(`[U02] reader harness rejects ${label}`, () => assert.throws(() => readReaderReport(JSON.stringify(change), boundaries), /reader report/i));
}
test('[U02] reader harness rejects malformed JSON instead of accepting a failed evaluation', () => {
  assert.throws(() => readReaderReport('not JSON', boundaries));
});

test('[U02] deterministic regression checks fail when the generative evaluator misses required concerns', () => {
  const expected = { required: ['company_biography', 'unsupported_friction'], forbidden: [] };
  assert.equal(checkReaderExpectations({ ...report, issues: [] }, expected).length, 2);
  assert.deepEqual(checkReaderExpectations({ ...report, issues: [
    { category: 'company_biography', quote: boundaries[0]!.from, observation: 'Repeats the business description' },
    { category: 'unsupported_friction', quote: boundaries[0]!.from, observation: 'Invents a routing bottleneck' },
  ] }, expected), []);
});
test('[U02] deterministic regression checks also catch false-positive evaluator findings', () => {
  assert.equal(checkReaderExpectations({ ...report, issues: [{ category: 'unsupported_friction' }] },
    { required: [], forbidden: ['unsupported_friction'] }).length, 1);
});
