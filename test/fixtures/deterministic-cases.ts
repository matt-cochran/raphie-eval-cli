import type { EmailParts, EmailRule } from '../../src/email-rules.js';
// R01/N03: field and EOF cases use the actual buffered-input boundary.
export const invalidInputCases = [
  { name: 'EOF before recipient', answers: '', expected: /EOF.*Recipient/ },
  { name: 'EOF before company', answers: 'Jane\n', expected: /EOF.*Company/ },
  { name: 'EOF before description', answers: 'Jane\nCompany\n', expected: /EOF.*Description/ },
  { name: 'EOF before tone', answers: 'Jane\nCompany\nDescription\n', expected: /EOF.*Tone/ },
  { name: 'blank company', answers: 'Jane\n \n', expected: /Company.*blank/ },
  { name: 'blank description', answers: 'Jane\nCompany\n \n', expected: /Description.*blank/ },
  { name: 'blank tone', answers: 'Jane\nCompany\nDescription\n \n', expected: /Tone.*blank/ },
  { name: 'unsupported tone', answers: 'Jane\nCompany\nDescription\nloud\n', expected: /Tone must/ },
  { name: 'oversized company', answers: `Jane\n${'x'.repeat(513)}\n`, expected: /Company.*limit/ },
  { name: 'oversized tone', answers: `Jane\nCompany\nDescription\n${'x'.repeat(17)}\n`, expected: /Tone.*limit/ },
] as const;
export const names = { recipient: 'Zoë O’Neil-Jones', company: "L'Étoile Gaming" };
// R06: each negative has a nearby positive control, not only a rejection assertion.
export const ruleBoundaryCases: readonly {
  name: string; rule: EmailRule; negative: Partial<EmailParts>; positive: Partial<EmailParts>;
}[] = [
  { name: 'dash type', rule: 'R06.a', negative: { signature: 'Best—Raphie' }, positive: { signature: 'Best-Raphie' } },
  { name: 'whole word vs longer word', rule: 'R06.c',
    negative: { body: `${names.company} offers fantastic support.` }, positive: { body: `${names.company} is fantastically named.` } },
  { name: 'two vs one exclamations', rule: 'R06.d',
    negative: { signature: 'Best!!\nRaphie' }, positive: { signature: 'Best!\nRaphie' } },
  { name: 'starter vs mid-sentence additionally', rule: 'R06.b',
    negative: { body: `${names.company} has queues. Additionally, replies repeat.` },
    positive: { body: `${names.company} additionally handles repeat requests.` } },
  { name: 'NFC-equivalent starting words', rule: 'R06.e',
    negative: { body: `${names.company} has queues. Équipe répond. E\u0301quipe écoute.` },
    positive: { body: `${names.company} has queues. Équipe répond. Agents écoutent.` } },
  { name: '31 vs 30 words', rule: 'R06.f',
    negative: { body: `${names.company} ${'word '.repeat(29)}.` },
    positive: { body: `${names.company} ${'word '.repeat(28)}.` } },
];
