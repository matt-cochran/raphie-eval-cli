// U01 negative cases: observations are model output, never inherently trusted.
export const claimSentence = 'Example Gaming operates a sportsbook.';
export const sourceUrl = 'https://example.com/about';
export const supported = { identity: 'confirmed', assessments: [
  { sentence: claimSentence, status: 'supported', sourceUrl, evidence: 'We operate a sportsbook.' },
] };
export const malformedClaimCases = [
  { name: 'invalid JSON', text: 'not JSON' },
  { name: 'null report', value: null },
  { name: 'missing identity', value: { assessments: [] } },
  { name: 'missing assessments', value: { identity: 'confirmed' } },
  { name: 'omitted body sentence', value: { ...supported, assessments: [] } },
  { name: 'extra assessment', value: { ...supported, assessments: [...supported.assessments, ...supported.assessments] } },
  { name: 'invented sentence', assessment: { sentence: 'Different company.' } },
  { name: 'unknown verdict', assessment: { status: 'probably' } },
  { name: 'unsupported source', assessment: { sourceUrl: 'https://unconsulted.example/about' } },
  { name: 'unsafe source scheme', assessment: { sourceUrl: 'javascript:alert(1)' } },
  { name: 'malformed HTTPS URL', assessment: { sourceUrl: 'https://' } },
  { name: 'wrong source type', assessment: { sourceUrl: 1 } },
  { name: 'source credentials', assessment: { sourceUrl: 'https://user:password@example.com/about' } },
  { name: 'source control characters', assessment: { sourceUrl: 'https://example.com/\u001b[31m' } },
  { name: 'missing supporting source', assessment: { sourceUrl: null } },
  { name: 'missing supporting evidence', assessment: { evidence: null } },
  { name: 'empty supporting evidence', assessment: { evidence: ' ' } },
  { name: 'wrong evidence type', assessment: { evidence: 1 } },
  { name: 'non-object assessment', value: { ...supported, assessments: [null] } },
] as const;
