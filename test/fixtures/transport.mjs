// N08: test-only preload. No request can escape to a real service.
import assert from 'node:assert/strict';
let calls = 0;
const mode = process.env.CLI_FIXTURE;
const stalled = ['sdk-timeout', 'workflow-timeout', 'sdk-cancel'].includes(mode);
let transportAborted = false;
// Shorten only the selected production timer; retain its actual callback and signal path.
const realSetTimeout = globalThis.setTimeout;
if (mode === 'sdk-timeout' || mode === 'workflow-timeout') globalThis.setTimeout = (callback, delay, ...args) =>
  realSetTimeout(callback, delay === (mode === 'sdk-timeout' ? 25_000 : 90_000) ? 50 : delay, ...args);
if (stalled || ['provider-401', 'provider-429', 'connection-reset'].includes(mode)) {
  process.on('exit', () => {
    if (calls !== 1 || (stalled && !transportAborted)) process.stdout.write('Transport contract failed');
  });
}
globalThis.fetch = async (url, init) => {
  const address = String(url);
  if (address === 'https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis') {
    if (mode === 'ascii-input') assert.equal(JSON.parse(init.body).name, "L'Étoile Gaming");
    if (mode === 'helper-down') return new Response('', { status: 400 });
    return Response.json({ companyType: 'operator', confidence: 0.85 });
  }
  assert.equal(address, 'https://api.openai.com/v1/responses', 'Unexpected destination');
  calls++;
  const request = JSON.parse(init.body);
  assert.equal(request.model, 'test-model');
  assert.equal(request.max_output_tokens, 1500);
  assert.equal(request.store, false);
  assert.equal(new Headers(init.headers).get('x-stainless-retry-count'), '0');
  if (mode === 'provider-401' || mode === 'provider-429') {
    return Response.json({ error: { message: 'private sentinel-key-sample' } },
      { status: mode === 'provider-401' ? 401 : 429, headers: { 'retry-after': '1' } });
  }
  if (mode === 'connection-reset') throw new TypeError('private ECONNRESET sentinel-key-sample');
  if (stalled) {
    if (mode === 'sdk-cancel') realSetTimeout(() => process.emit('SIGINT'), 50);
    return await new Promise((resolve, reject) => {
      const abort = () => { transportAborted = true; reject(new DOMException('Aborted', 'AbortError')); };
      if (init.signal.aborted) abort();
      else init.signal.addEventListener('abort', abort, { once: true });
    });
  }
  if (mode === 'error') {
    assert.equal(calls, 1, 'Provider failure must not retry');
    return Response.json({ error: { message: 'private sentinel-key-sample', type: 'server_error' } }, { status: 500 });
  }
  if (request.tools) {
    assert.equal(calls, 2, 'Research must run once, after generation');
    assert.equal(request.tools[0].type, 'web_search');
    assert.equal(request.tool_choice, 'required');
    assert.equal(request.max_tool_calls, 1);
    assert.equal(request.text, undefined, 'Hosted web search rejected JSON response format in the live compatibility check');
    if (mode === 'claims-error') return Response.json({ error: { message: 'private provider payload' } }, { status: 500 });
    const data = JSON.parse(request.input);
    const status = mode === 'claims-contradicted' ? 'contradicted' : mode === 'claims-unresolved' ? 'unresolved' : 'supported';
    const text = mode === 'claims-invalid' ? 'not JSON' : JSON.stringify({ identity: 'confirmed', assessments: data.sentences.map(sentence => ({
      sentence, status, sourceUrl: status === 'unresolved' ? null : 'https://example.com/about',
      evidence: status === 'unresolved' ? null : 'A supporting or contradicting source passage.',
    })) });
    return Response.json({ id: 'resp_claims', object: 'response', created_at: 0, status: mode === 'claims-incomplete' ? 'incomplete' : 'completed', model: request.model,
      output: [
        ...(mode === 'claims-no-search' ? [] : [{ type: 'web_search_call', id: 'ws_test', status: 'completed',
          action: { type: 'search', query: data.company, sources: mode === 'claims-no-source' ? [] : [{ type: 'url', url: 'https://example.com/about' }] } }]),
        { type: 'message', id: 'msg_claims', status: 'completed', role: 'assistant', content: [...(mode === 'claims-refusal' ? [{ type: 'refusal', refusal: 'private refusal payload' }] : []), { type: 'output_text', text, annotations: [] }] },
      ] });
  }
  assert.ok(!mode.startsWith('claims-') || calls === 1, 'Default generation has no tools');
  const data = JSON.parse(request.input);
  if (mode === 'ascii-input') {
    assert.equal(data.input.recipient, "Zoe O'Neil-Jones");
    assert.equal(data.input.company, "L'Etoile Gaming");
  }
  const body = `${data.input.company} handles repetitive requests. Raphie helps agents automate replies and resolve cases faster.`;
  const content = mode === 'refusal' ? [{ type: 'refusal', refusal: 'private refused content' }]
    : [{ type: 'output_text', text: mode === 'invalid' ? body + '\u2014' : body, annotations: [] }];
  if (mode === 'invalid') assert.ok(calls <= 3);
  return Response.json({ id: 'resp_test', object: 'response', created_at: 0,
    status: mode === 'incomplete' ? 'incomplete' : 'completed', model: request.model,
    output: [{ type: 'message', id: 'msg_test', status: 'completed', role: 'assistant', content }] });
};
