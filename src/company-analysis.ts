import { setTimeout as pause } from 'node:timers/promises';
// R04-R05: only this module interprets the helper confidence signal.
export type CompanyHints = {
  vertical?: string;
  companyType?: string;
  operatingRegions?: string[];
  supportMotion?: string;
  isCryptoRelated?: boolean;
  kycAmlIntensity?: string;
};
export type CompanyContext =
  | { tier: 'none'; warning?: string }
  | { tier: 'trusted' | 'suggested'; confidence: number; hints: CompanyHints };
export type AnalysisOptions = {
  fetchImpl?: typeof fetch;
  signal: AbortSignal;
  deadline: number;
  budgetMs?: number;
  attemptMs?: number;
  backoffMs?: number;
};

const endpoint = 'https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis';
const MAX_BODY_BYTES = 64 * 1024; // N03: enforced during reading, not just via Content-Length.

export async function analyzeCompany(name: string, options: AnalysisOptions): Promise<CompanyContext> {
  const { signal, deadline, fetchImpl = fetch } = options;
  const helperEnd = Math.min(deadline, performance.now() + (options.budgetMs ?? 10_000));
  const fallback: CompanyContext = { tier: 'none', warning: 'Company helper unavailable or unusable; using description only.' };
  const checkWorkflow = () => {
    signal.throwIfAborted();
    if (performance.now() >= deadline) throw new Error('Workflow deadline exceeded.');
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    checkWorkflow();
    const remaining = helperEnd - performance.now();
    if (remaining <= 0) return fallback;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(options.attemptMs ?? 5000, remaining));
    const requestSignal = AbortSignal.any([signal, controller.signal]);
    let delay = options.backoffMs ?? 250;
    try {
      // R04.a: fixed origin; never forward a helper redirect to another host.
      const response = await fetchImpl(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }), redirect: 'error', signal: requestSignal,
      });
      checkWorkflow();
      if (response.ok) {
        try {
          const context = selectContext(await readJson(response, requestSignal));
          checkWorkflow();
          return context.tier === 'none' ? fallback : context;
        } catch {
          checkWorkflow();
          return fallback;
        }
      }
      await response.body?.cancel();
      if (![408, 429].includes(response.status) && response.status < 500) return fallback;
      const retryAfter = response.headers.get('Retry-After');
      if (retryAfter) {
        const ms = /^\d+(?:\.\d+)?$/.test(retryAfter) ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now();
        if (Number.isFinite(ms)) delay = Math.max(delay, ms);
      }
    } catch {
      checkWorkflow(); // R04.c: only helper-local failures degrade; user abort never does.
    } finally {
      clearTimeout(timer);
    }
    if (attempt === 1 || delay >= helperEnd - performance.now()) return fallback;
    await pause(delay, undefined, { signal });
  }
  return fallback;
}

function selectContext(value: unknown): CompanyContext {
  if (!value || typeof value !== 'object') return { tier: 'none' };
  const raw = value as Record<string, unknown>;
  if (typeof raw.confidence !== 'number' || !Number.isFinite(raw.confidence)
    || raw.confidence < 0 || raw.confidence > 1) return { tier: 'none' };
  const hints: CompanyHints = {};
  const allowed = {
    vertical: ['igaming', 'sports_betting', 'gaming', 'payments', 'risk', 'data', 'compliance'],
    companyType: ['operator', 'b2b_supplier', 'supplier', 'platform', 'affiliate', 'payments', 'payments_supplier', 'risk', 'data', 'compliance'],
    supportMotion: ['high_volume', 'mixed', 'b2b', 'b2c', 'low_volume', 'enterprise'],
    kycAmlIntensity: ['low', 'medium', 'high'],
  };
  for (const key of ['vertical', 'companyType', 'supportMotion', 'kycAmlIntensity'] as const) {
    const field = raw[key];
    if (typeof field === 'string' && allowed[key].includes(field)) hints[key] = field;
  }
  if (typeof raw.isCryptoRelated === 'boolean') hints.isCryptoRelated = raw.isCryptoRelated;
  if (Array.isArray(raw.operatingRegions)) {
    const regions = raw.operatingRegions.filter((v): v is string => typeof v === 'string' && /^[A-Z]{2,3}$/.test(v)).slice(0, 10);
    if (regions.length) hints.operatingRegions = regions;
  }
  if (!Object.keys(hints).length) return { tier: 'none' };
  // R05.a/b: a conservative eligibility threshold, not a calibrated probability.
  return { tier: raw.confidence >= 0.70 ? 'trusted' : 'suggested', confidence: raw.confidence, hints };
}

async function readJson(response: Response, signal: AbortSignal): Promise<unknown> {
  if (!response.body) throw new Error('Empty helper response');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    signal.throwIfAborted();
    for (;;) {
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) throw new Error('Oversized helper response');
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } finally {
    signal.removeEventListener('abort', cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

