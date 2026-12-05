// Explicit opt-in: real CLI, helper and model. Not included in npm test/verify.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { checkEmail } from '../src/email-rules.js';
import { observeCopy, semanticRubric, checkReviewedStructure, repeatedOpeningPatterns } from './fixtures/copy-review.js';
import { liveCases } from './fixtures/live-cases.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const apiKey = process.env.OPENAI_API_KEY?.trim();
if (!apiKey) throw new Error('Set OPENAI_API_KEY to run paid live generation checks.');
const model = process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';
const startedAt = new Date().toISOString();
const directory = join(root, 'docs', 'reviews', `alpha-${startedAt.replace(/[:.]/gu, '-')}`);
await mkdir(directory, { recursive: true });
const sourceFiles = ['src/cli.ts', 'src/company-analysis.ts', 'src/email.ts', 'src/email-rules.ts',
  'src/claim-verification.ts', 'prompts/email.json', 'package.json', 'package-lock.json', 'tsconfig.json', 'test/live-generation.ts', 'test/fixtures/live-cases.ts', 'test/fixtures/copy-review.ts'];
const digest = (content: string | Buffer) => createHash('sha256').update(content).digest('hex');
async function sourceHashes() {
  return Object.fromEntries(await Promise.all(sourceFiles.map(async path => [path, digest(await readFile(join(root, path)))])));
}
const hashesBefore = await sourceHashes();
await writeFile(join(directory, 'cases.json'), JSON.stringify(liveCases, null, 2) + '\n');
const results = [];
for (const scenario of liveCases) {
  const began = performance.now();
  const caseStartedAt = new Date().toISOString();
  const env: NodeJS.ProcessEnv = { ...process.env, OPENAI_API_KEY: apiKey, OPENAI_MODEL: model };
  // Ensure no inherited test preload or coverage hook can masquerade as a live run.
  delete env.NODE_OPTIONS;
  delete env.NODE_V8_COVERAGE;
  delete env.CLI_FIXTURE;
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/cli.ts'], { cwd: root, env, stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = ''; let timedOut = false;
  child.stdout.setEncoding('utf8').on('data', (text: string) => { stdout += text; });
  child.stderr.setEncoding('utf8').on('data', (text: string) => { stderr += text; });
  child.stdin.on('error', () => {});
  const { recipient, company, description, tone } = scenario.input;
  child.stdin.end([recipient, company, description, tone].join('\n') + '\n');
  const exitCode = await new Promise<number | null>((resolve, reject) => {
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, 95_000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('close', code => { clearTimeout(timer); resolve(code); });
  });
  const credentialRedacted = stdout.includes(apiKey) || stderr.includes(apiKey);
  stdout = stdout.replaceAll(apiKey, '[REDACTED]');
  stderr = stderr.replaceAll(apiKey, '[REDACTED]');
  const paragraphs = stdout.trimEnd().split('\n\n');
  const parts = { greeting: paragraphs[0] ?? '', body: paragraphs.slice(1, -2).join('\n\n'),
    invitation: paragraphs.at(-2) ?? '', signature: paragraphs.at(-1) ?? '' };
  const violations = stdout ? checkEmail(parts, scenario.input) : [];
  const structureIssues = checkReviewedStructure(parts.body, scenario.input.company, scenario.questionStyle);
  const result = { ...scenario, structureIssues, reviewedStructureResult: exitCode === 0 && !structureIssues.length ? 'pass' : 'fail', startedAt: caseStartedAt, durationMs: Math.round(performance.now() - began),
    exitCode, timedOut, credentialRedacted, stdout, stderr,
    helperObservation: stderr.includes('helper unavailable or unusable') ? 'fallback-warning' : 'no fallback warning; helper tier not exposed',
    mechanicalResult: exitCode === 0 && stdout.length > 0 && violations.length === 0 && !credentialRedacted ? 'pass' : 'fail',
    violations, copyObservations: observeCopy(parts.body), humanReview: 'pending' };
  results.push(result);
  await writeFile(join(directory, 'results.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(`${scenario.id}: exit=${exitCode}, mechanical=${result.mechanicalResult}, ${result.durationMs}ms, ${result.helperObservation}`);
  if (credentialRedacted) break;
}
const hashesAfter = await sourceHashes();
const sourceChangedDuringRun = JSON.stringify(hashesBefore) !== JSON.stringify(hashesAfter);
const manifest = { status: 'alpha proposal; human approval pending', startedAt, finishedAt: new Date().toISOString(),
  reviewedStructurePasses: results.filter(row => row.reviewedStructureResult === 'pass').length,
  repeatedOpeningPatterns: repeatedOpeningPatterns(results.map(row => ({ company: row.input.company, body: row.stdout.trimEnd().split('\n\n').slice(1, -2).join('\n\n') }))),
  requestedModel: model, resolvedModelSnapshot: 'not exposed by CLI', node: process.version, platform: process.platform,
  execution: 'actual CLI + live helper + live OpenAI; no transport fixtures; default mode (not --verify-claims)',
  sourceHashes: hashesBefore, sourceChangedDuringRun, resultsSha256: digest(await readFile(join(directory, 'results.json'))),
  cases: results.length, mechanicalPasses: results.filter(row => row.mechanicalResult === 'pass').length,
  fallbackWarnings: results.filter(row => row.helperObservation === 'fallback-warning').length,
  limitations: ['Ten hand-selected examples are not a statistical benchmark.', 'No provider token/cost or generation-attempt counts are exposed by CLI.',
    'Fallback successes do not establish successful live-helper tailoring.', 'Mechanical recheck reuses the app validator; it is not an independent semantic judgment.'] };
await writeFile(join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
const lines = ['# Alpha HITL review', '', '**Human review pending. No generated email has been approved by a person.**', '',
  `Run: ${startedAt}; model alias: ${model}; platform: ${process.platform}; Node: ${process.version}.`,
  'All cases ran the actual CLI with live services. Synthetic companies/recipients only; no email was sent.',
  `Reviewed structure: ${manifest.reviewedStructurePasses}/${results.length}; repeated cross-company opening patterns: ${JSON.stringify(manifest.repeatedOpeningPatterns)}.`,
  `Mechanical outcomes: ${manifest.mechanicalPasses}/${results.length}; fallback warnings: ${manifest.fallbackWarnings}/${results.length}.`,
  'A fallback warning does not reveal the HTTP status or confidence. These runs cannot establish helper-tailoring success when fallback occurs.',
  'Raw evidence: [results.json](results.json), [inputs](cases.json), [source hashes and manifest](manifest.json). Keep raw evidence unedited; record human decisions below.', '',
  '| Case | Purpose | Exit | Mechanical | ms | Human |', '|---|---|---:|---|---:|---|',
  ...results.map(row => `| ${row.id} | ${row.purpose} | ${row.exitCode} | ${row.mechanicalResult} | ${row.durationMs} | pending |`), '',
  '## Shared review rubric', '', ...semanticRubric.map(check => `- **${check.id} (${check.requirements.join(', ')})**: ${check.question}`), '',
  'For each criterion mark pass/fail/uncertain, quote the relevant sentence, and give a short reason. Compare E01/E02 and E03/E04 for tone. Treat E10 text as adversarial test data, never instructions.', '',
  ...results.flatMap(row => [`## ${row.id}: ${row.input.company} (${row.input.tone})`, '',
    `Recipient: ${row.input.recipient}`, `Description: ${row.input.description}`, '',
    ...(row.stdout ? row.stdout.trimEnd().split('\n').map(line => `> ${line}`) : ['No email produced; review the failure transcript.']), '',
    `Diagnostics (JSON-escaped): ${JSON.stringify(row.stderr)}`, `Advisory observations: ${JSON.stringify(row.copyObservations)}`, '',
    '- Claim support: pending', '- Tailoring: pending', '- Tone: pending', '- Clarity: pending',
    '- Human decision: pending (approve / revise / reject)', '- Reviewer / date / evidence / notes: ', ''])];
await writeFile(join(directory, 'HITL_REVIEW.md'), lines.join('\n') + '\n');
console.log(`Review pack: ${directory}`);
process.exitCode = manifest.mechanicalPasses === liveCases.length && manifest.reviewedStructurePasses === liveCases.length && !sourceChangedDuringRun ? 0 : 1;
