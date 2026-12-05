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
