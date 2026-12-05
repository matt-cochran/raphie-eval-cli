// Requirements: ../docs/REQUIREMENTS.md#r01 and #r02; N03/N04/N06/N08 cover the real process boundary.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Readable, PassThrough } from 'node:stream';
import { readInputs, main } from '../src/cli.js';
import { invalidInputCases } from './fixtures/deterministic-cases.js';

const recipient = 'Zoë O’Neil-Jones';
const company = "L'Étoile Gaming";
const lines = (tone = 'warm') => `${recipient}\n${company}\nA sportsbook with repetitive requests.\n${tone}\n`;
async function cli(answers: string, mode = 'success', key = 'sentinel-key-sample', extraEnv: NodeJS.ProcessEnv = {}, args: string[] = []) {
  const child = spawn(process.execPath, ['--import', 'tsx', '--import', './test/fixtures/transport.mjs', 'src/cli.ts', ...args], {
    cwd: process.cwd(), env: { ...process.env, OPENAI_API_KEY: key, OPENAI_MODEL: 'test-model', CLI_FIXTURE: mode, ...extraEnv },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stdout = ''; let stderr = '';
  child.stdout.setEncoding('utf8').on('data', (s: string) => { stdout += s; });
  child.stderr.setEncoding('utf8').on('data', (s: string) => { stderr += s; });
  child.stdin.on('error', () => {}); // Early exit may close stdin before the final input write.
  child.stdin.end(answers);
  return await new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(new Error('CLI test timed out')); }, 5000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('close', code => { clearTimeout(timer); resolve({ code, stdout, stderr }); });
  });
}
for (const tone of ['direct', 'warm']) {
  test(`[R01.b/c, R02.a, R03.a/d, N06] real ${tone} CLI prints only the validated email`, async () => {
    const result = await cli(lines(tone));
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout, `Hi Zoe,\n\n${"L'Etoile Gaming"} handles repetitive requests. Raphie helps agents automate replies and resolve cases faster.\n\n${tone === 'direct' ? 'Would you be open to a short call?' : 'Would you have time for a short chat?'}\n\nBest,\nRaphie\n`);
    assert.match(result.stderr, /Recipient.*Company.*Description.*Tone/s);
    assert.ok(!result.stderr.includes('sentinel-key-sample'));
  });
}
test('[R01.b/c, N06] invalid input and early EOF are actionable failures', async () => {
  for (const [answers, expected] of [['Jane\n', /EOF/], [lines('loud'), /Tone/], ['  \n', /Recipient/]] as const) {
    const result = await cli(answers);
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, expected);
  }
});
test('[R02.a, N04] missing key fails before questions or requests', async () => {
  const result = await cli(lines(), 'success', '');
  assert.equal(result.code, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /OPENAI_API_KEY/);
  assert.ok(!result.stderr.includes('Recipient'));
});
for (const mode of ['error', 'invalid', 'refusal', 'incomplete']) {
  test(`[R02.a, R06, N01/N04] ${mode} cannot produce success or expose payloads`, async () => {
    const result = await cli(lines(), mode);
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.ok(!result.stderr.includes('sentinel-key-sample'));
    assert.ok(!result.stderr.includes('private'));
    assert.match(result.stderr, /failed/i);
  });
}
test('[R04.c, N01] helper outage still permits description-only output', async () => {
  const result = await cli(lines(), 'helper-down');
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stderr, /helper.*description/i);
  assert.match(result.stdout, /Raphie/);
});
test('[N03] UTF-8 field caps accept exact limits and reject one byte over', async () => {
  for (const [name, description, shouldPass] of [
    ['é'.repeat(256), 'd'.repeat(8192), true], ['é'.repeat(256) + 'a', 'd', false], ['Jane', 'd'.repeat(8193), false],
  ] as const) {
    const read = readInputs(Readable.from([`${name}\nCompany\n${description}\ndirect\n`]), new PassThrough(), new AbortController().signal);
    if (shouldPass) assert.equal((await read).recipient, name);
    else await assert.rejects(read, /limit/i);
  }
});
test('[N03] caps unterminated input without waiting for EOF', async () => {
  const stream = new PassThrough();
  const read = readInputs(stream, new PassThrough(), new AbortController().signal);
  stream.write('x'.repeat(16 * 1024 + 1));
  await assert.rejects(read, /limit/i);
  stream.destroy();
});
test('[N02] caller cancellation while awaiting input returns 130 with no email', async () => {
  const controller = new AbortController();
  const output = new PassThrough();
  let printed = ''; output.on('data', chunk => { printed += chunk.toString(); });
  const running = main({ input: new PassThrough(), output, diagnostics: new PassThrough(),
    env: { OPENAI_API_KEY: 'dummy' }, signal: controller.signal });
  controller.abort();
  assert.equal(await running, 130);
  assert.equal(printed, '');
});

test('[N04] unrelated base URL environment cannot redirect the API key', async () => {
  const result = await cli(lines(), 'success', 'sentinel-key-sample', { OPENAI_BASE_URL: 'https://unexpected.invalid/v1' });
  assert.equal(result.code, 0, result.stderr);
});
test('[N04] raw input-stream errors are not printed as diagnostics', async () => {
  const stream = new PassThrough();
  const diagnostics = new PassThrough();
  let printed = ''; diagnostics.on('data', chunk => { printed += chunk.toString(); });
  const running = main({ input: stream, output: new PassThrough(), diagnostics, env: { OPENAI_API_KEY: 'dummy' } });
  stream.destroy(new Error('private sentinel-key-sample'));
  assert.equal(await running, 1);
  assert.ok(!printed.includes('sentinel-key-sample'));
  assert.match(printed, /Unable to read input/);
});

test('[R03.a/R06] unavoidable name bans fail before any API request', async () => {
  for (const name of ['Fantastic Gaming', 'Bad\u2014Name', 'Name!!']) {
    await assert.rejects(readInputs(Readable.from([`Jane\n${name}\nDescription\ndirect\n`]),
      new PassThrough(), new AbortController().signal), /Names conflict/);
  }
});

test('[U01] --verify-claims is optional; requested search succeeds with sourced observations', async () => {
  const result = await cli(lines(), 'claims-supported', 'dummy', {}, ['--verify-claims']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stderr, /Claim review/);
  assert.match(result.stderr, /\[source\]\(https:\/\/example.com\/about\)/);
  assert.match(result.stdout, /Raphie/);
});
for (const mode of ['claims-contradicted', 'claims-unresolved', 'claims-no-search', 'claims-error', 'claims-invalid', 'claims-no-source', 'claims-incomplete', 'claims-refusal']) {
  test(`[U01, N01/N04] ${mode} blocks email output`, async () => {
    const result = await cli(lines(), mode, 'dummy', {}, ['--verify-claims']);
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Claim verification failed/);
    assert.ok(!result.stderr.includes('private'));
  });
}
for (const flag of ['--unknown', '--verify-claims=false', '--verify-facts']) {
  test(`[U01, N06] rejects invalid option ${flag} before questions`, async () => {
    const result = await cli(lines(), 'success', 'dummy', {}, [flag]);
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Usage:/);
    assert.ok(!result.stderr.includes('Recipient name:'));
  });
}

for (const scenario of invalidInputCases) {
  test(`[R01.b/c, N03] input table: ${scenario.name}`, async () => {
    await assert.rejects(readInputs(Readable.from([scenario.answers]), new PassThrough(), new AbortController().signal), scenario.expected);
  });
}

test('[N04] terminal controls in names fail before any network work', async () => {
  await assert.rejects(readInputs(Readable.from(['Jane\u001b[2J\nCompany\nDescription\ndirect\n']),
    new PassThrough(), new AbortController().signal), /N04/);
});

test('[R03.a/R04.a, U02] Unicode input keeps original helper identity but prints only ASCII', async () => {
  const result = await cli(lines(), 'ascii-input');
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /^Hi Zoe,/);
  assert.match(result.stdout, /L'Etoile Gaming/);
  assert.doesNotMatch(result.stdout, /[^\x00-\x7f]/u);
});
test('[U02] unsupported name conversion fails before network with an actionable error', async () => {
  await assert.rejects(readInputs(Readable.from(['李明\nCompany\nDescription\ndirect\n']),
    new PassThrough(), new AbortController().signal), /ASCII spelling/);
});

// N01/N02/N04: real SDK transport failures must be terminal and keep stdout empty.
for (const [mode, code, diagnostic] of [
  ['provider-401', 1, /generation failed/i],
  ['provider-429', 1, /generation failed/i],
  ['connection-reset', 1, /generation failed/i],
  ['sdk-timeout', 1, /generation failed/i],
  ['workflow-timeout', 1, /Workflow deadline exceeded/],
  ['sdk-cancel', 130, /Cancelled/],
] as const) {
  test(`[N01/N02/N04] ${mode} stops the real SDK without email or leaked payloads`, async () => {
    const result = await cli(lines(), mode);
    assert.equal(result.code, code, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, diagnostic);
    assert.doesNotMatch(result.stderr, /sentinel-key-sample|private|ECONNRESET/);
  });
}
