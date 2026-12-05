import OpenAI from 'openai';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import type { Readable, Writable } from 'node:stream';
import { analyzeCompany } from './company-analysis.js';
import { composeEmail, type EmailInput, type GenerateBody, type GenerationRequest } from './email.js';
import { checkEmail, asciiName } from './email-rules.js';
import { verifyEmailClaims, type ClaimResearch, type ClaimReview, type ResearchClaims } from './claim-verification.js';

type CliOptions = {
  input?: Readable;
  output?: Writable;
  diagnostics?: Writable;
  env?: NodeJS.ProcessEnv;
  signal?: AbortSignal;
  args?: string[];
};
type Configuration = { apiKey: string; model: string; verifyClaims: boolean } | { error: string };
type Stage = 'input' | 'helper' | 'generation' | 'verification';

// R01-R06/U01: the workflow owns ordering, failure policy and the single success write.
export async function main(options: CliOptions = {}): Promise<number> {
  const { input = process.stdin, output = process.stdout, diagnostics = process.stderr, env = process.env } = options;
  const configuration = readConfiguration(options.args ?? process.argv.slice(2), env);
  if ('error' in configuration) {
    diagnostics.write(configuration.error);
    return 1;
  }

  const userAbort = new AbortController();
  const cancel = () => userAbort.abort();
  process.once('SIGINT', cancel);
  const signal = AbortSignal.any([userAbort.signal, ...(options.signal ? [options.signal] : [])]);
  const workflowAbort = new AbortController();
  const workflowSignal = AbortSignal.any([signal, workflowAbort.signal]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stage: Stage = 'input';

  try {
    const details = await readInputs(input, diagnostics, signal);
    const deadline = performance.now() + 90_000;
    timer = setTimeout(() => workflowAbort.abort(), 90_000);

    stage = 'helper';
    const context = await analyzeCompany(details.company, { signal: workflowSignal, deadline });
    if (context.tier === 'none' && context.warning) diagnostics.write(`${context.warning}\n`);

    stage = 'generation';
    const client = new OpenAI({ apiKey: configuration.apiKey, baseURL: 'https://api.openai.com/v1', maxRetries: 0 });
    const generate: GenerateBody = request => generateBody(client, configuration.model, request);
    const email = await composeEmail(details, context, generate, workflowSignal, deadline);

    if (configuration.verifyClaims) {
      stage = 'verification';
      const research: ResearchClaims = request => researchClaims(client, configuration.model, request);
      const review = await verifyEmailClaims(details, email, research, workflowSignal, deadline);
      writeClaimReview(review, diagnostics);
      if (!review.accepted) throw new Error('Claim verification failed: company identity or claims remain contradicted/unresolved.');
    }

    workflowSignal.throwIfAborted();
    output.write(`${email}\n`);
    return 0;
  } catch (error) {
    return reportFailure(error, stage, signal, workflowAbort.signal, diagnostics);
  } finally {
    clearTimeout(timer);
    process.removeListener('SIGINT', cancel);
  }
}

function readConfiguration(args: string[], env: NodeJS.ProcessEnv): Configuration {
  let verifyClaims: boolean;
  try {
    verifyClaims = parseArgs({ args, allowPositionals: false,
      options: { 'verify-claims': { type: 'boolean', default: false } } }).values['verify-claims'] ?? false;
  } catch {
    return { error: 'Usage: npm start --silent -- [--verify-claims]\n' };
  }
  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey?.trim()) return { error: 'Set OPENAI_API_KEY before running the CLI.\n' };
  return { apiKey, model: env.OPENAI_MODEL?.trim() || 'gpt-6-luna', verifyClaims };
}

// R02/N03/N04: SDK actions do transport work, never decide whether email may be printed.
async function generateBody(client: OpenAI, model: string, request: GenerationRequest): Promise<string> {
  const response = await client.responses.create({
    model,
    instructions: request.instructions,
    input: request.data,
    max_output_tokens: 1500,
    reasoning: { effort: 'low' },
    store: false,
  }, { signal: request.signal, timeout: request.timeoutMs });
  if (response.status !== 'completed' || response.output.some(item =>
    item.type === 'message' && item.content.some(part => part.type === 'refusal'))) {
    throw new Error('Provider did not complete the email.');
  }
  return response.output_text;
}

// U01: no tools are attached to ordinary generation; research has its own bounded request.
async function researchClaims(client: OpenAI, model: string, request: GenerationRequest): Promise<ClaimResearch> {
  const response = await client.responses.create({
    model,
    instructions: request.instructions,
    input: request.data,
    tools: [{ type: 'web_search', search_context_size: 'low' }],
    tool_choice: 'required',
    max_tool_calls: 1,
    include: ['web_search_call.action.sources'],
    max_output_tokens: 1500,
    reasoning: { effort: 'low' },
    store: false,
  }, { signal: request.signal, timeout: request.timeoutMs });
  if (response.status !== 'completed' || response.output.some(item =>
    item.type === 'message' && item.content.some(part => part.type === 'refusal'))) {
    throw new Error('Incomplete or refused claim research.');
  }
  const searches = response.output.filter(item => item.type === 'web_search_call');
  return {
    text: response.output_text,
    searched: searches.some(call => call.status === 'completed'),
    sourceUrls: searches.flatMap(call => call.action.type === 'search'
      ? (call.action.sources ?? []).map(source => source.url) : []),
  };
}

function writeClaimReview(review: ClaimReview, diagnostics: Writable): void {
  diagnostics.write(`Claim review: identity ${review.identity}; model-assisted observations, not a guarantee.\n`);
  for (const claim of review.assessments) {
    const citation = claim.sourceUrl
      ? ` [source](${claim.sourceUrl.replace(/\(/gu, '%28').replace(/\)/gu, '%29')})` : '';
    diagnostics.write(`${claim.status}: ${JSON.stringify(claim.sentence)}${citation} ${JSON.stringify(claim.evidence)}\n`);
  }
}

function reportFailure(error: unknown, stage: Stage, signal: AbortSignal, workflowSignal: AbortSignal,
  diagnostics: Writable): number {
  if (signal.aborted) {
    diagnostics.write('Cancelled.\n');
    return 130;
  }
  if (workflowSignal.aborted) diagnostics.write('Workflow deadline exceeded.\n');
  else if ((stage === 'input' || stage === 'generation' || stage === 'verification') && error instanceof Error) {
    diagnostics.write(`${error.message}\n`);
  } else diagnostics.write('Company lookup failed.\n');
  return 1;
}

// R01.b/c, N03/N06: readline buffers piped answers; input bytes are capped before accumulation.
export async function readInputs(input: Readable, diagnostics: Writable, signal: AbortSignal): Promise<EmailInput> {
  signal.throwIfAborted();
  const inputLimit = new AbortController();
  const combined = AbortSignal.any([signal, inputLimit.signal]);
  let bytes = 0;
  const boundInput = (chunk: Buffer | string) => {
    bytes += Buffer.byteLength(chunk);
    if (bytes > 16 * 1024) {
      inputLimit.abort();
      input.pause();
    }
  };
  input.on('data', boundInput);
  const lines = createInterface({ input, crlfDelay: Infinity, terminal: false, signal: combined });
  const answers = lines[Symbol.asyncIterator]();
  const values: string[] = [];
  let inputError: string | undefined;
  try {
    for (const [label, limit] of [['Recipient name', 512], ['Company name', 512], ['Description', 8192], ['Tone (direct/warm)', 16]] as const) {
      diagnostics.write(`${label}: `);
      const next = await answers.next();
      signal.throwIfAborted();
      const value = next.value?.trim() ?? '';
      if (inputLimit.signal.aborted) inputError = 'Input limit is 16 KiB.';
      else if (next.done) inputError = `Premature EOF while reading ${label}.`;
      else if (!value) inputError = `${label} must not be blank.`;
      else if (Buffer.byteLength(value) > limit) inputError = `${label} limit is ${limit} UTF-8 bytes.`;
      if (inputError) throw new Error(inputError);
      values.push(value);
    }
  } catch {
    signal.throwIfAborted();
    throw new Error(inputError ?? 'Unable to read input.');
  } finally {
    lines.close();
    input.removeListener('data', boundInput);
    input.pause();
  }
  const [recipient = '', company = '', description = '', tone = ''] = values;
  if (tone !== 'direct' && tone !== 'warm') throw new Error('Tone must be direct or warm.');
  asciiName(recipient);
  asciiName(company);
  // R03.a/R06: reuse global rules to detect unavoidable name conflicts before API calls.
  const nameConflicts = checkEmail({ greeting: recipient, body: company, invitation: '', signature: '' }, { recipient, company })
    .filter(v => ['R06.a', 'R06.c', 'R06.d', 'N04'].includes(v.rule));
  if (nameConflicts.length) throw new Error(`Names conflict with email rules: ${nameConflicts.map(v => v.rule).join(', ')}.`);
  return { recipient, company, description, tone };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
