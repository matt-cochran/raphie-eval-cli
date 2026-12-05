import { createHash } from 'node:crypto';
import writingPrompt from '../prompts/email.json' with { type: 'json' };
import { checkEmail, renderEmail, greetingFor, asciiName, type EmailParts, type Violation } from './email-rules.js';
import type { CompanyContext } from './company-analysis.js';

// R01/R03: validated user intent stays separate from model-generated wording.
export type EmailInput = {
  recipient: string;
  company: string;
  description: string;
  tone: 'direct' | 'warm';
};
export type GenerationRequest = {
  instructions: string;
  data: string;
  signal: AbortSignal;
  timeoutMs: number;
};
export type GenerateBody = (request: GenerationRequest) => Promise<string>;
type WritingBrief = {
  instructions: string;
  evidence: CompanyContext | { tier: 'suggested'; confidence: number };
};

// R03-R06: choose the brief, request a candidate, assemble it, then accept or repair.
export async function composeEmail(input: EmailInput, context: CompanyContext, generate: GenerateBody,
  signal: AbortSignal, deadline: number): Promise<string> {
  input = { ...input, recipient: asciiName(input.recipient), company: asciiName(input.company) };
  const brief = prepareWritingBrief(input, context);
  let previousBody = '';
  let violations: Violation[] = [];

  for (let attempt = 0; attempt < 3; attempt++) {
    const remaining = requireWorkflowTime(signal, deadline);
    const body = await requestBody(generate, {
      instructions: brief.instructions,
      data: JSON.stringify({ input, context: brief.evidence,
        ...(attempt ? { repair: { previousBody, violations } } : {}) }),
      signal,
      timeoutMs: Math.min(25_000, remaining),
    });
    requireWorkflowTime(signal, deadline);

    const parts = assembleEmail(input, body);
    violations = checkEmail(parts, input);
    if (!violations.length) return renderEmail(parts);
    previousBody = body;
  }

  throw new Error(`Email failed validation after three attempts: ${violations.map(v => v.rule).join(', ')}.`);
}

function prepareWritingBrief(input: EmailInput, context: CompanyContext): WritingBrief {
  // R05.a/F03: live samples leaked weak hints; withhold their values deterministically.
  const evidence = context.tier === 'suggested' ? { tier: context.tier, confidence: context.confidence } : context;
  // R04.b: turn known hint fields into concrete copy guidance, not another classifier.
  const focus: string[] = [];
  if (context.tier === 'trusted') {
    if (context.hints.kycAmlIntensity === 'high') focus.push('routine verification/KYC questions with human review for sensitive decisions');
    if (context.hints.isCryptoRelated) focus.push('wallet or crypto payout-status questions');
    if (context.hints.supportMotion === 'high_volume') focus.push('deflecting repeat tickets during support spikes');
    const roles: Record<string, string> = { operator: 'player account support', affiliate: 'tracking and commission support',
      supplier: 'partner integration support', b2b_supplier: 'partner integration support', platform: 'partner platform support',
      payments: 'payout and settlement support', payments_supplier: 'payout and settlement support' };
    const role = roles[context.hints.companyType ?? ''];
    if (role) focus.push(role);
  }
  // U02: stateless CLI runs need an explicit cue; a palette alone repeated one opener.
  const openingIndex = createHash('sha256').update(input.company).digest().readUInt32BE(0) % writingPrompt.openings.length;
  const openingCue = writingPrompt.openings[openingIndex];
  if (!openingCue) throw new Error('Configure at least one opening pattern.');
  const writingInstructions = `${writingPrompt.instructions.join('\n')}\n# Tone\n${writingPrompt.tones[input.tone]}\n# Opening cue\n${openingCue}`;
  const tailoredInstructions = focus.length
    ? `${writingInstructions}\nTailoring focus for this email: ${focus.join('; ')}. Include a specific relevant workflow from this focus beyond repeating the description, unless contradicted by the description.`
    : writingInstructions;
  return { instructions: tailoredInstructions, evidence };
}

async function requestBody(generate: GenerateBody, request: GenerationRequest): Promise<string> {
  try {
    return (await generate(request)).trim();
  } catch {
    request.signal.throwIfAborted();
    throw new Error('OpenAI generation failed; check credentials, model access and connectivity.');
  }
}

function assembleEmail(input: EmailInput, body: string): EmailParts {
  return {
    greeting: greetingFor(input.recipient),
    body,
    invitation: input.tone === 'direct'
      ? 'Would you be open to a short call?' : 'Would you have time for a short chat?',
    signature: 'Best,\nRaphie',
  };
}

function requireWorkflowTime(signal: AbortSignal, deadline: number): number {
  signal.throwIfAborted();
  const remaining = deadline - performance.now();
  if (remaining <= 0) throw new Error('Workflow deadline exceeded.');
  return remaining;
}

