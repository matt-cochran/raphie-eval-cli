// U02: machine-checkable HITL structure, not a naturalness or truth certificate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkReviewedStructure, repeatedOpeningPatterns } from './fixtures/copy-review.js';
const company = 'ClearReview Systems';
const observation = `While looking into ${company}, the case-status questions caught my attention.`;
const question = 'How much would it help if your team could answer those questions sooner?';
const offer = 'Raphie could help your team draft those replies.';
const body = `${observation} ${question}\n\n${offer}`;
test('[U02] accepts observation and person-question together, then a spaced Raphie offer', () => {
  assert.deepEqual(checkReviewedStructure(body, company, 'how_much'), []);
});
for (const [label, draft, expected] of [
  ['collapsed paragraphs', `${observation} ${question} ${offer}`, 'paragraph-count'],
  ['question in separate paragraph', `${observation}\n\n${question}\n\n${offer}`, 'paragraph-count'],
  ['missing observation', `${question}\n\n${offer}`, 'observation-and-question'],
  ['company missing from observation', `I noticed those questions. ${question}\n\n${offer}`, 'observation-company'],
  ['company addressed instead of person', `${observation} How does ClearReview Systems answer those questions?\n\n${offer}`, 'person-directed-question'],
  ['wrong question choice', `${observation} How do you answer those questions?\n\n${offer}`, 'question-choice'],
  ['offer lacks sender', `${observation} ${question}\n\nWe could help draft those replies.`, 'raphie-offer'],
] as const) {
  test(`[U02] reviewed structure catches ${label}`, () => assert.ok(checkReviewedStructure(draft, company, 'how_much').includes(expected)));
}
test('[U02] cohort review catches repeated opening patterns despite different company names', () => {
  assert.deepEqual(repeatedOpeningPatterns([{ company, body }, { company: 'Riverline', body: body.replace(company, 'Riverline') }]), ['while looking into']);
  assert.deepEqual(repeatedOpeningPatterns([{ company, body }, { company: 'Riverline', body: 'I noticed the support questions while looking into Riverline. How do you handle them?\n\nRaphie could help.' }]), []);
});

test('[U02] reviewed layout respects ASCII display names for Unicode company input', () => {
  const text = "While looking into L'Etoile Gaming, the account questions caught my attention. How do you answer those questions?\n\nRaphie could help with those replies.";
  assert.deepEqual(checkReviewedStructure(text, "L'Étoile Gaming", 'how_do'), []);
});
test('[U02] paragraph spacing accepts CRLF and rejects a single line break', () => {
  assert.deepEqual(checkReviewedStructure(body.replaceAll('\n', '\r\n'), company, 'how_much'), []);
  assert.ok(checkReviewedStructure(body.replace('\n\n', '\n'), company, 'how_much').includes('paragraph-count'));
});
test('[U02] cohort variation compares distinct companies, not paired tones for the same company', () => {
  assert.deepEqual(repeatedOpeningPatterns([{ company, body }, { company, body }]), []);
});
