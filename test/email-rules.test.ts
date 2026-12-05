// Requirements: ../docs/REQUIREMENTS.md#r06 and #r03. Tests exercise the assembled email.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkEmail, renderEmail, asciiName, type EmailParts } from '../src/email-rules.js';

import { names, ruleBoundaryCases } from './fixtures/deterministic-cases.js';
const valid: EmailParts = {
  greeting: 'Hi Zoe,',
  body: `${asciiName(names.company)} handles repetitive support requests. Raphie helps agents resolve them faster.`,
  invitation: 'Would you be open to a short call?', signature: 'Best,\nRaphie',
};
function rules(changes: Partial<EmailParts> = {}) {
  return checkEmail({ ...valid, ...changes }, names).map(v => v.rule);
}

test('[R03.a, R06] accepts a complete compliant email and preserves exact names', () => {
  assert.deepEqual(rules(), []);
  assert.equal(renderEmail(valid), [valid.greeting, valid.body, valid.invitation, valid.signature].join('\n\n'));
});
for (const [text, rule] of [['Bad—copy.', 'R06.a'], ['FANTASTIC support.', 'R06.c'], ['Great!!', 'R06.d']] as const) {
  test(`[${rule}] rejects ${text} even in a fixed part`, () => {
    assert.ok(rules({ signature: text }).includes(rule));
  });
}
test('[R06.c/d] respects Unicode word boundaries and one exclamation globally', () => {
  assert.deepEqual(rules({ body: `${asciiName(names.company)} is fantastically named fantasticé!` }), ['U02']);
  assert.ok(rules({ body: `${asciiName(names.company)}!`, signature: 'Best!\nRaphie' }).includes('R06.d'));
});
for (const opener of ['“Furthermore, queues build.”', '“additionally, queues build.”']) {
  test(`[R06.b] rejects quoted sentence starter: ${opener}`, () => {
    assert.ok(rules({ body: `${asciiName(names.company)} has queues. ${opener}` }).includes('R06.b'));
  });
}
test('[R06.b] permits mid-sentence additionally', () => {
  assert.deepEqual(rules({ body: `${asciiName(names.company)} additionally handles requests.` }), []);
});
test('[R06.e] compares adjacent starters across paragraphs and assembly boundary', () => {
  assert.ok(rules({ body: `${asciiName(names.company)} has queues. We help.\n\n“we listen.”` }).includes('R06.e'));
  assert.ok(rules({ body: `${asciiName(names.company)} has queues. Would that help?` }).includes('R06.e'));
});
test('[R06.f] accepts 30 words and rejects 31, with or without terminal punctuation', () => {
  const sentence = [names.company, 'after-hours', 'team’s', ...Array<string>(26).fill('work'), ','].join(' ');
  assert.ok(!rules({ body: `${sentence}.` }).includes('R06.f'));
  for (const suffix of [' extra.', ' extra']) assert.ok(rules({ body: sentence + suffix }).includes('R06.f'));
});
test('[R06.e/f] treats U.S. as an abbreviation on the declared runtime', () => {
  assert.deepEqual(rules({ body: `${asciiName(names.company)} serves U.S. teams. Teams escalate sensitive cases.` }), []);
});
test('[R03.a] requires recipient in output and company specifically in body', () => {
  assert.ok(rules({ greeting: 'Hi someone,' }).includes('R03.a'));
  assert.ok(rules({ body: 'Support requests repeat.' }).includes('R03.a'));
});
test('[R03, F08] rejects empty or duplicated body structure, but permits call center', () => {
  for (const body of ['', `Hi Alex,\n${valid.body}`, `${valid.body}\nBest,`, `${valid.body}\n${valid.invitation}`]) {
    assert.ok(rules({ body }).some(r => r === 'body-empty' || r === 'body-structure'));
  }
  assert.deepEqual(rules({ body: `${asciiName(names.company)} runs a call center.` }), []);
});

test('[R06.e] detects a lowercase next sentence without treating U.S. as a boundary', () => {
  assert.ok(rules({ body: `${asciiName(names.company)} has queues. We help. we listen.` }).includes('R06.e'));
});

test('[R06.e] normalizes apostrophe typography and checks quoted lowercase sentences', () => {
  assert.ok(rules({ body: `${asciiName(names.company)} has queues. I’m helping. I'm listening.` }).includes('R06.e'));
  assert.ok(rules({ body: `${asciiName(names.company)} has queues. “We help.” “we listen.”` }).includes('R06.e'));
});

for (const scenario of ruleBoundaryCases) {
  test(`[${scenario.rule}] boundary table: ${scenario.name}`, () => {
    assert.ok(rules(scenario.negative).includes(scenario.rule), 'Negative example must be caught');
    assert.ok(!rules(scenario.positive).includes(scenario.rule), 'Nearby valid example must not be rejected');
  });
}

test('[R06.e] preserves distinct initialisms while rejecting the same initialism twice', () => {
  const prefix = `${asciiName(names.company)} serves operators.`;
  assert.ok(!rules({ body: `${prefix} U.S. customers ask questions. U.K. partners need replies.` }).includes('R06.e'));
  assert.ok(rules({ body: `${prefix} U.S. customers ask questions. U.S. partners need replies.` }).includes('R06.e'));
});

test('[N04] rejects terminal controls but preserves printable Unicode and normal whitespace', () => {
  for (const control of ['\u001b[2J', '\u0007', '\u0000', '\u007f', '\u009b']) {
    assert.ok(rules({ body: `${valid.body}${control}` }).includes('N04'));
  }
  assert.deepEqual(rules({ body: `${asciiName(names.company)}\thandles requests.\r\nRaphie helps agents.` }), []);
});

for (const extra of ['’', '“', '–', '…', '\u00a0', '\u200b', 'é', '🙂']) {
  test(`[U02] rejects generated non-ASCII ${JSON.stringify(extra)} in email output`, () => {
    assert.ok(rules({ body: `${valid.body}${extra}` }).includes('U02'));
    assert.deepEqual(rules(), []);
  });
}
test('[R03.a, U02] uses ASCII first-name/company spellings and rejects Unicode output', () => {
  assert.deepEqual(rules({ greeting: 'Hi Zoe,' }), []);
  assert.ok(rules({ greeting: 'Hi Someone,' }).includes('R03.a'));
  assert.deepEqual(rules({ body: "L'Etoile Gaming handles requests." }), []);
});

test('[U02] Unicode input becomes ASCII output without silently deleting unsupported names', () => {
  for (const [source, expected] of [["Zoë O’Neil-Jones", "Zoe O'Neil-Jones"], ["L'Étoile Gaming", "L'Etoile Gaming"], ['Jose\u0301', 'Jose']] as const) {
    assert.equal(asciiName(source), expected);
  }
  assert.throws(() => asciiName('李明'), /ASCII spelling/);
});
