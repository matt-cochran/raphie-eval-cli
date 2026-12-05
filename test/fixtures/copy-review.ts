import { proseSentences, asciiName } from '../../src/email-rules.js';
// R03-R05: offline advisory observations, not factual or authorship certification.
// Requirements: ../../docs/REQUIREMENTS.md. Never imported by the CLI.
export type ReviewQuestion = { id: string; requirements: readonly string[]; question: string };
export const semanticRubric: readonly ReviewQuestion[] = [
  { id: 'claim-support', requirements: ['R03.b', 'R03.c', 'R05.a'],
    question: 'Which company-specific claims have evidence? Quote contradictions, negation or client attribution; mark missing support unresolved.' },
  { id: 'tailoring', requirements: ['R03.b', 'R04.b', 'R05.a'],
    question: 'Does the workflow fit this company type, and does a compatible trusted hint add useful context beyond the same-input low-confidence example?' },
  { id: 'tone', requirements: ['R03.e'],
    question: 'Does direct sound concise and warm sound friendly, without invented familiarity or exaggerated praise?' },
  { id: 'clarity', requirements: ['R03.b', 'R03.c', 'R03.e'],
    question: 'Does the question reveal a relevant task trade-off the recipient can recognize without admitting poor performance, and does the solution address the same workflow? At every sentence and paragraph boundary, quote both sides: what does the reader expect next, what is delivered, and is there a disconnected benefit, repetition, vague reference or unsupported premise?' },
];

export function observeCopy(body: string): { stockPhrases: string[]; repeatedPhrases: string[] } {
  const words = body.normalize('NFC').toLocaleLowerCase('en').replace(/’/gu, "'")
    .match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? [];
  const normalized = ` ${words.join(' ')} `;
  const stockPhrases = ['hope this email finds you well', "i hope you're doing well", 'unlock your potential', 'game changing']
    .filter(phrase => normalized.includes(` ${phrase} `));
  const occurrences = new Map<string, number>();
  for (let i = 0; i + 4 <= words.length; i++) {
    const phrase = words.slice(i, i + 4).join(' ');
    occurrences.set(phrase, (occurrences.get(phrase) ?? 0) + 1);
  }
  return { stockPhrases, repeatedPhrases: [...occurrences].filter(([, count]) => count > 1).map(([phrase]) => phrase) };
}

// U02: verify the human-selected layout; semantic acceptance remains HITL.
export function checkReviewedStructure(body: string, company: string, questionStyle?: 'how_much' | 'how_do'): string[] {
  company = asciiName(company);
  const paragraphs = body.trim().split(/\r?\n\s*\r?\n/u);
  if (paragraphs.length !== 2) return ['paragraph-count'];
  const sentences = proseSentences(paragraphs[0] ?? '');
  const observation = sentences[0] ?? '';
  const question = sentences[1] ?? '';
  const issues: string[] = [];
  if (sentences.length !== 2 || !question.endsWith('?')) issues.push('observation-and-question');
  if (!observation.includes(company)) issues.push('observation-company');
  if (!/\b(?:you|your)\b/iu.test(question) || question.includes(company)) issues.push('person-directed-question');
  if (questionStyle === 'how_much' && !/^How much would it help\b/iu.test(question)
    || questionStyle === 'how_do' && !/^How do you\b/iu.test(question)) issues.push('question-choice');
  if (!/\bRaphie\b/u.test(paragraphs[1] ?? '')) issues.push('raphie-offer');
  return issues;
}

// Cohort observation only: no cross-run state or naturalness score in production.
export function repeatedOpeningPatterns(cases: readonly { company: string; body: string }[]): string[] {
  const counts = new Map<string, number>();
  const seenCompanies = new Set<string>();
  for (const row of cases) {
    const company = asciiName(row.company);
    if (seenCompanies.has(company)) continue;
    seenCompanies.add(company);
    const prefix = row.body.split(company).join('').toLowerCase().match(/[a-z]+/gu)?.slice(0, 3).join(' ') ?? '';
    if (prefix) counts.set(prefix, (counts.get(prefix) ?? 0) + 1);
  }
  return [...counts].filter(([, count]) => count > 1).map(([prefix]) => prefix);
}
