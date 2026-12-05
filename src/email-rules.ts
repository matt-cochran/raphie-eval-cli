// R03.a, R06 and N04: deterministic policy; requirements are in ../docs/REQUIREMENTS.md.
export type EmailParts = {
  greeting: string;
  body: string;
  invitation: string;
  signature: string;
};
export type RequiredNames = { recipient: string; company: string };
export type EmailRule =
  | 'R03.a' | 'R06.a' | 'R06.b' | 'R06.c' | 'R06.d' | 'R06.e' | 'R06.f'
  | 'body-empty' | 'body-structure' | 'N04' | 'U02';
export type Violation = { rule: EmailRule; message: string };

// The workflow makes scope explicit: global text, required content, then prose sentences.
export function checkEmail(parts: EmailParts, names: RequiredNames): Violation[] {
  names = { recipient: asciiName(names.recipient), company: asciiName(names.company) };
  const fullEmail = renderEmail(parts);
  const sentences = proseSentences(`${parts.body}\n\n${parts.invitation}`);
  return [
    ...checkGlobalRules(fullEmail),
    ...checkRequiredContent(parts, names, fullEmail, greetingFor(names.recipient)),
    ...checkTypography(fullEmail),
    ...checkSentenceRules(sentences),
  ];
}

export function renderEmail(parts: EmailParts): string {
  return [parts.greeting, parts.body, parts.invitation, parts.signature].join('\n\n');
}

function checkGlobalRules(text: string): Violation[] {
  const violations: Violation[] = [];
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(text)) {
    violations.push({ rule: 'N04', message: 'Remove non-printing control characters.' });
  }
  if (text.includes('\u2014')) {
    violations.push({ rule: 'R06.a', message: 'Remove every em dash.' });
  }
  if (/(?:^|[^\p{L}\p{M}\p{N}])fantastic(?=$|[^\p{L}\p{M}\p{N}])/iu.test(text)) {
    violations.push({ rule: 'R06.c', message: 'Remove the standalone word fantastic.' });
  }
  if ((text.match(/!/g) ?? []).length > 1) {
    violations.push({ rule: 'R06.d', message: 'Use at most one exclamation mark.' });
  }
  return violations;
}

function checkRequiredContent(parts: EmailParts, names: RequiredNames, fullEmail: string, greeting: string): Violation[] {
  const violations: Violation[] = [];
  if (!fullEmail.includes(greeting) || !parts.body.includes(names.company)) {
    violations.push({ rule: 'R03.a', message: 'Use the recipient given-name greeting and include the exact company name in the body.' });
  }
  if (!parts.body.trim()) {
    violations.push({ rule: 'body-empty', message: 'Write a nonempty email body.' });
  }
  if (/^\s*(?:(?:hi|hello|dear)\b[^\n]*[,!:]|(?:best|regards|warm regards|sincerely|raphie)[,.!]?)\s*$/imu.test(parts.body)
    || parts.body.includes(parts.invitation)) {
    violations.push({ rule: 'body-structure', message: 'Write only the body; omit greeting, invitation and signature.' });
  }
  return violations;
}

function checkSentenceRules(sentences: readonly string[]): Violation[] {
  const violations: Violation[] = [];
  let previousStartingWord = '';
  let sentenceNumber = 0;

  for (const sentence of sentences) {
    sentenceNumber++;
    const wordCount = sentence.split(/\s+/u).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
    const startingWord = (sentence.match(/(?:\p{L}\.){2,}|[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’\-][\p{L}\p{M}\p{N}]+)*/u)?.[0] ?? '')
      .normalize('NFC').replace(/’/gu, "'").toLocaleLowerCase('en');
    if (startingWord === 'furthermore' || startingWord === 'additionally') {
      violations.push({ rule: 'R06.b', message: `Sentence ${sentenceNumber} starts with ${startingWord}.` });
    }
    if (startingWord && startingWord === previousStartingWord) {
      violations.push({ rule: 'R06.e', message: `Sentence ${sentenceNumber} repeats starter ${startingWord}.` });
    }
    if (wordCount > 30) {
      violations.push({ rule: 'R06.f', message: `Sentence ${sentenceNumber} has ${wordCount} words; maximum is 30.` });
    }
    previousStartingWord = startingWord;
  }
  return violations;
}

// Shared by mechanical checks and claim review: no second sentence parser (R06, U01).
export function proseSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
  return text.split(/\n\s*\n/u).flatMap(paragraph => [...segmenter.segment(paragraph)].flatMap(({ segment }) => {
    // ICU may merge lowercase openers; preserve titles and initialisms such as U.S.
    return segment.replace(/(\S+[.!?][”"’']*)\s+(?=["“‘']*[\p{L}\p{N}])/gu, (boundary, token: string) =>
      /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)\.|(?:[A-Za-z]\.){2,})$/iu.test(token.replace(/[”"’']+$/u, ''))
        ? boundary : `${token}\u0000`).split('\u0000');
  })).map(sentence => sentence.trim()).filter(sentence => /[\p{L}\p{N}]/u.test(sentence));
}

// R03.a/U02: examples use given names; preserve the entered spelling rather than transliterate.
export function greetingFor(recipient: string): string {
  return `Hi ${recipient.trim().split(/\s+/u)[0]},`;
}

// U02: output is ASCII, including deterministic Latin-name conversion.
function checkTypography(text: string): Violation[] {
  return /[^\x00-\x7f]/u.test(text)
    ? [{ rule: 'U02', message: 'Use ASCII only; replace smart punctuation and hidden Unicode spaces.' }]
    : [];
}

// U02: convert known typography/diacritics; never silently erase an unsupported script.
export function asciiName(value: string): string {
  const name = value.replace(/[‘’]/gu, "'").replace(/[“”]/gu, '"').replace(/[‐‑–]/gu, '-')
    .normalize('NFKD').replace(/\p{M}/gu, '');
  if (!name.trim() || /[^\x00-\x7f]/u.test(name)) {
    throw new Error('Names conflict with ASCII spelling; enter a transliteration for unsupported characters.');
  }
  return name;
}
