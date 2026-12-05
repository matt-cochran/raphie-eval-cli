// U02: paid, opt-in generative counterpart to deterministic tests. Never imported by src.
import OpenAI from 'openai';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import readerPrompt from '../prompts/reader.json' with { type: 'json' };
import { proseSentences } from '../src/email-rules.js';

type Boundary = { id: string; kind: 'sentence' | 'paragraph' | 'invitation'; from: string; to: string };
const observationFields = ['readerContext', 'openingRelevance', 'painGrounding', 'solutionFit', 'toneFit', 'automationImpression', 'naturalness', 'inferredFriction', 'closingReaction'] as const;
const issueCategories = ['company_biography', 'unsupported_friction', 'unsupported_claim', 'solution_mismatch', 'weak_connection', 'unnatural_language', 'templated_language', 'tone_mismatch'] as const;
type Expectations = { required: string[]; forbidden: string[] };
const boundaryFields = ['id', 'quote', 'readerReaction', 'expectedNext', 'deliveredNext', 'friction', 'revision'] as const;


export async function evaluateReaders(resultsPath: string): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey?.trim()) throw new Error('Set OPENAI_API_KEY for paid reader evaluations.');
  const inputBytes = await readFile(resultsPath);
  if (inputBytes.byteLength > 256 * 1024) throw new Error('Reader input limit is 256 KiB.');
  const cases: unknown = JSON.parse(inputBytes.toString('utf8'));
  if (!Array.isArray(cases) || !cases.length || cases.length > 10) throw new Error('Supply 1-10 saved successful CLI cases.');
  const model = process.env.READER_MODEL?.trim() || process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';
  const client = new OpenAI({ apiKey, baseURL: 'https://api.openai.com/v1', maxRetries: 0 });
  const run = new Date().toISOString();
  const directory = fileURLToPath(new URL(`../docs/reviews/reader-${run.replace(/[:.]/gu, '-')}/`, import.meta.url));
  await mkdir(directory);
  await writeFile(join(directory, 'cases.json'), inputBytes);
  await writeFile(join(directory, 'evaluator.ts'), await readFile(new URL(import.meta.url)));
  const evidence: unknown[] = [];
  let failed = false;
  const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
  const metadata = { reportVersion: 4, run, requestedModel: model, sourceResults: resolve(resultsPath), sourceResultsSha256: hash(inputBytes),
    readerPrompt, readerPromptSha256: hash(JSON.stringify(readerPrompt)), evaluatorSha256: hash(await readFile(new URL(import.meta.url))),
    status: 'AI advisory simulation; human review pending; no readership or conversion claim' };

  for (const candidate of cases) {
    const { expectations, ...details } = prepareReaderCase(candidate);
    const row = { ...details, boundaries: readerBoundaries(details.email) };
    try {
      const response = await client.responses.create({ model, store: false, reasoning: { effort: 'low' },
        instructions: readerPrompt.instructions.join('\n'), input: JSON.stringify(row), max_output_tokens: 3500,
        text: { format: { type: 'json_schema', name: 'reader_observations', strict: true, schema: readerSchema(row.boundaries) } },
      }, { timeout: 30_000, signal: AbortSignal.timeout(30_000) });
      const rawText = response.output_text;
      // Keep exact provider output, including invalid/incomplete observations, for review.
      const record = { id: row.id, responseId: response.id, resolvedModel: response.model,
        providerStatus: response.status, usage: response.usage, rawText, boundaries: row.boundaries };
      try {
        if (response.status !== 'completed') throw new Error('Incomplete reader response.');
        const report = readReaderReport(rawText, row.boundaries);
        const regressionFailures = expectations ? checkReaderExpectations(report, expectations) : [];
        if (regressionFailures.length) failed = true;
        evidence.push({ ...record, report, expectations, regressionFailures, evaluationStatus: 'complete' });
        console.log(`${row.id}: reader observations complete; ${regressionFailures.length ? 'regression FAIL' : expectations ? 'regression pass' : 'advisory'}`);
      } catch {
        failed = true;
        evidence.push({ ...record, evaluationStatus: 'invalid or incomplete observations' });
        console.log(`${row.id}: reader observations invalid/incomplete`);
      }
    } catch {
      failed = true;
      evidence.push({ id: row.id, evaluationStatus: 'provider unavailable; no semantic verdict' });
      console.log(`${row.id}: reader provider unavailable`);
    }
    await writeFile(join(directory, 'observations.json'), JSON.stringify({ ...metadata, evidence }, null, 2) + '\n');
  }
  console.log(`Reader evidence: ${directory}`);
  if (failed) process.exitCode = 1; // Incomplete reports or labeled evaluator regressions; never a production email gate.
}

function prepareReaderCase(value: unknown) {
  if (!value || typeof value !== 'object') throw new Error('Invalid saved reader case.');
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.stdout !== 'string' || row.exitCode !== 0
    || !row.input || typeof row.input !== 'object') throw new Error('Invalid saved reader case.');
  const input = row.input as Record<string, unknown>;
  if (typeof input.company !== 'string' || typeof input.description !== 'string'
    || (input.tone !== 'direct' && input.tone !== 'warm')) throw new Error('Invalid saved reader case.');
  const expectations = row.expectations;
  if (expectations !== undefined) {
    if (!expectations || typeof expectations !== 'object') throw new Error('Invalid reader expectations.');
    for (const field of ['required', 'forbidden']) {
      const values = (expectations as Record<string, unknown>)[field];
      if (!Array.isArray(values) || values.some(value => typeof value !== 'string' || !issueCategories.includes(value as typeof issueCategories[number]))) throw new Error('Invalid reader expectations.');
    }
  }
  return { expectations: expectations as Expectations | undefined, id: row.id, company: input.company, description: input.description, tone: input.tone,
    email: row.stdout };
}

export function readerBoundaries(email: string): Boundary[] {
  const paragraphs = email.trim().split(/\n\s*\n/u);
  if (paragraphs.length < 4) throw new Error('Expected an assembled email.');
  const prose = paragraphs.slice(1, -1).flatMap((text, paragraph) =>
    proseSentences(text).map(sentence => ({ sentence, paragraph })));
  if (prose.length < 2) throw new Error('Expected assembled body and invitation.');
  return prose.slice(1).map((next, index) => {
    const previous = prose[index]!;
    return { id: `S${index + 1}-S${index + 2}`, from: previous.sentence, to: next.sentence,
      kind: index === prose.length - 2 ? 'invitation' : previous.paragraph === next.paragraph ? 'sentence' : 'paragraph' };
  });
}

export function readReaderReport(text: string, boundaries: Boundary[]): Record<string, unknown> {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object') throw new Error('Invalid reader report.');
  const raw = value as Record<string, unknown>;
  if (Object.keys(raw).length !== observationFields.length + 2
    || observationFields.some(field => typeof raw[field] !== 'string' || !raw[field].trim())
    || !Array.isArray(raw.issues) || !Array.isArray(raw.boundaries) || raw.boundaries.length !== boundaries.length) throw new Error('Invalid reader report.');
  for (const [index, item] of raw.boundaries.entries()) {
    if (!item || typeof item !== 'object') throw new Error('Invalid reader report.');
    const observation = item as Record<string, unknown>;
    const boundary = boundaries[index]!;
    if (Object.keys(observation).length !== boundaryFields.length
      || boundaryFields.some(field => typeof observation[field] !== 'string')
      || observation.id !== boundary.id || typeof observation.quote !== 'string' || !observation.quote.trim()
      || (!boundary.from.includes(observation.quote) && !boundary.to.includes(observation.quote))
      || !(observation.readerReaction as string).trim() || !(observation.expectedNext as string).trim() || !(observation.deliveredNext as string).trim()) throw new Error('Invalid reader report.');
  }
  for (const item of raw.issues) {
    if (!item || typeof item !== 'object') throw new Error('Invalid reader report.');
    const issue = item as Record<string, unknown>;
    if (Object.keys(issue).length !== 3 || !issueCategories.includes(issue.category as typeof issueCategories[number])
      || typeof issue.quote !== 'string' || !issue.quote.trim() || typeof issue.observation !== 'string' || !issue.observation.trim()
      || !boundaries.some(boundary => boundary.from.includes(issue.quote as string) || boundary.to.includes(issue.quote as string))) throw new Error('Invalid reader report.');
  }
  return raw;
}

export function checkReaderExpectations(report: Record<string, unknown>, expected: Expectations): string[] {
  const observed = new Set((report.issues as { category: string }[]).map(issue => issue.category));
  return [...expected.required.filter(category => !observed.has(category)).map(category => `Missed required concern: ${category}`),
    ...expected.forbidden.filter(category => observed.has(category)).map(category => `False positive: ${category}`)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const resultsPath = process.argv[2];
  if (!resultsPath) { console.error('Usage: npm run evaluate:reader -- <saved-results.json>'); process.exitCode = 1; }
  else try { await evaluateReaders(resultsPath); }
  catch { console.error('Reader evaluation failed: check input, key, model access and connectivity.'); process.exitCode = 1; }
}

function readerSchema(boundaries: Boundary[]) {
  const sentences = [...new Set(boundaries.flatMap(boundary => [boundary.from, boundary.to]))];
  return {
    type: 'object', additionalProperties: false, required: [...observationFields, 'boundaries', 'issues'],
    properties: {
      ...Object.fromEntries(observationFields.map(name => [name, { type: 'string', minLength: 1 }])),
      issues: { type: 'array', items: { type: 'object', additionalProperties: false,
        required: ['category', 'quote', 'observation'], properties: {
          category: { type: 'string', enum: [...issueCategories] }, quote: { type: 'string', enum: sentences },
          observation: { type: 'string', minLength: 1 },
        } } },
      boundaries: { type: 'array', items: {
        type: 'object', additionalProperties: false, required: [...boundaryFields],
        properties: { ...Object.fromEntries(boundaryFields.map(name => [name, { type: 'string' }])),
          quote: { type: 'string', enum: sentences } },
      } },
    },
  };
}
