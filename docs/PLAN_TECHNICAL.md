# Technical contracts and TDD specifications

Status: Astra-authored design reviewed for consistency; application and requirement-linked executable tests now exist. The scenarios below remain the design specification; actual verification results are in [README](../README.md). [REQUIREMENTS.md](REQUIREMENTS.md) owns R-IDs; PLAN_APPROACH.md owns F-IDs. Exact implementation policies live here only.

## Structure and dependencies
One npm package; strict TypeScript ESM. Runtime dependency: openai. Development dependencies: typescript, tsx, @types/node. Use built-in readline, fetch, node:test/assert, environment loading and Intl.Segmenter. Verify supported Node/SDK compatibility before declaring engines. Commit lockfile. npm start runs the app; npm test is offline; npm run typecheck checks types; npm run verify combines checks. Document npm start --silent when clean stdout matters because npm can print its own banner.

Four core source modules plus claim-verification.ts for the user-requested optional review; matching tests and small named test fixtures. This extension is a separate responsibility, not a framework. No barrels, shared-utils module, classes or generic frameworks. Import direction:

    cli -> company-analysis
    cli -> email -> email-rules
    cli -> claim-verification -> email-rules

Email may type-import filtered context from company-analysis. Leaves import neither CLI nor SDK. Only CLI imports openai. Types stay with their owner; type-only dependencies must not introduce runtime cycles.

## Readability contract
Within each module, workflows call leaf actions; cross-module calls remain explicit. CLI orders stages and owns the success write; SDK/diagnostic actions perform the work. Composition selects a writing brief, requests a body, assembles and accepts or repairs. Rules group global, required-content and sentence checks. Helper analysis orders bounded attempts; parsing/filtering actions own external data. Claim review orders research, schema/provenance checks and acceptance. No extra policy layers, classes or dependencies are needed.

User intent selects tone and optional research in code. Writing copy is owned by prompts/email.json, imported relative to the module without a loader framework. Only the selected tone brief reaches generation; prompts request explicit Raphie value and concrete company-relevant openings. These semantic goals remain review criteria, not lexical proof.

## Contracts
Signatures below are declarative, not executable interfaces to copy mechanically.

| Owner | Contract | Behavior |
|---|---|---|
| cli.ts | main(input stream, output stream, diagnostic stream) -> exit status | Composition root; owns environment, SDK adapter, terminal I/O, cancellation and resource cleanup |
| company-analysis.ts | analyzeCompany(name, fetch operation, workflow signal, deadline) -> context plus optional fallback reason | Owns HTTP, narrowing, confidence tier and helper allowance; never writes terminal output |
| email.ts | composeEmail(input, context, generateBody operation, workflow signal, deadline) -> validated text or failure | Owns prompt, assembly, validation and bounded repair; no direct SDK/fetch/console |
| claim-verification.ts | verifyEmailClaims(input, email, research operation, signal, deadline) -> review | Owns complete sentence coverage, source provenance and accept/block policy; no direct SDK or terminal I/O |
| email-rules.ts | checkEmail(exact parts, required names) -> actionable violations | Pure checks; no rewriting or I/O; empty violations permits success |

Input: trimmed recipient/company/description and direct or warm tone. Reject blank fields and unsupported tone with the field named; preserve internal spaces, Unicode, apostrophes, hyphens and casing. Reject multiline names and unavoidable conflicts with global bans. No broad suspicious-content blacklist. U02 retains original inputs for helper identity but converts email display names to ASCII. Recheck the given-name greeting and ASCII company spelling in final text.

Context: trusted(hints), suggested(hints retained by the helper but withheld before generation), or none. Retain source/tier rather than inventing confidence. A helper-local failure returns none with a sanitized category; low confidence is not an outage. Global deadline/cancellation propagates as failure.

GenerateBody operation: receives instructions, separate input/context data, abort signal and remaining timeout; returns body text or provider failure. CLI adapts the official SDK to this narrow contract. Empty text is repairable. Explicit refusal, incomplete provider response, or transport failure ends generation. Select and smoke-check an available exact model ID and response extraction before fixing the default. No routing or silent model switch.

Email parts: exact greeting, generated body, invitation and signature, joined by blank lines. Return the exact representation checked, not an independently reconstructed version. Rules identify named failures and useful locations; do not create a rule-engine abstraction.

## ASCII presentation and connection (U02)
Accept original Unicode names for helper identity. Email display names replace curly quotes with straight quotes and common typographic hyphens with ASCII hyphens, normalize NFKD and remove combining marks. Reject a blank result or remaining non-ASCII name with an actionable ASCII-spelling error; do not silently delete an unsupported script. First-name assembly uses the converted first whitespace token. This is a deliberate user extension to exact input spelling, not an employer requirement or an authorship detector.

The final full-email gate rejects every remaining non-ASCII character (U02), alongside the unchanged bans and control-character rules. It requests repair rather than silently rewriting generated prose. Tests cover accents, decomposed accents, smart punctuation, hidden spaces, emoji, unsupported scripts and real CLI input/output; the helper still gets the original company name.

Prompt configuration requests a question-to-solution connection: one task-specific recognition question combining a desired outcome with a credible constraint, preceded by a required brief company-named observation in the same first paragraph, then relevant Raphie help for that same tension in paragraph two. No company-biography opening or question that asserts existing waste, failure, delay or frustration. The question may highlight possible friction by asking how the recipient achieves a meaningful goal while protecting a competing priority; this carries problem and agitation without a separate pressure sentence. No invented familiarity or specific source visits; company-level looking into is user-authorized. Two-paragraph quality and meaningful tailoring are reviewed semantically, not certified by a paragraph counter. The generation prompt explicitly requires a pre-return editorial revision at every sentence boundary, paragraph boundary and offer-to-fixed-invitation transition. It returns only the revised body. Offline review records exact excerpts on both sides, reader expectation versus delivered information, paragraph role and the smallest useful edit; no model-rated flow number or self-approval gate is added. The existing --verify-claims reviewer runs after drafting: it may validate claims but does not supply researched facts to the writer. Research-first generation remains a separate possible extension.

## CLI behavior
Check OPENAI_API_KEY before prompts/network. Ask recipient, company, description, tone in that order on stderr. Buffer lines so already-piped answers are preserved; EOF after four complete answers is normal. Readable function seams suffice; no terminal framework.

| Outcome | Exit | stdout | stderr |
|---|---|---|---|
| Success | 0 | One validated complete email and final newline | Questions and any safe helper warning |
| Invalid input, early EOF, missing configuration, deadline or generation failure | 1 | Empty | Concise field/stage/reason |
| User SIGINT | 130 | Empty | Optional concise cancellation notice |

Close input and timers on all exits. Distinguish cancellation from helper-local timeout; never fall back/retry after user cancellation. Prompts here means terminal questions, never SDK instructions or request dumps. Reject invalid input promptly rather than build an elaborate reprompt loop.

## Hint selection and time policy
POST https://code-challenge-basic-463015353641.us-central1.run.app/company-analysis with JSON content type and exactly { name: trimmedCompanyName }. Parse unknown JSON; require finite numeric confidence in [0,1]. Narrow useful fields independently; ignore unusable/unknown fields. Invalid confidence or no useful fields yields none.

At >=0.70, retain useful hints in trusted context; compatible guidance may suggest plausible workflows beyond the description. Below 0.70, classify the lookup as suggested but withhold all hint values before generation; use the description alone. Live paired samples showed that merely labeling weak hints still leaked verification themes. Deterministic abstention fixes that boundary without a classifier or semantic matcher. Explicit description takes precedence, including negation, hypotheticals and facts attributed to clients. Deterministic code selects tier; the existing generation instructions handle semantic compatibility. Do not add a keyword matcher, classifier or numerical scoring formula. The threshold is a conservative design heuristic, not a calibrated probability.

Start one monotonic 90-second deadline after valid input. Helper gets at most 10 seconds total including body reads/waits, <=2 requests, each capped at 5 seconds and remaining allowances. Retry network errors, attempt timeout, 408, 429 and 5xx once. Backoff is at least 250ms; honor valid Retry-After delta seconds/HTTP date if within the helper allowance, otherwise fall back rather than retry early. Ignore malformed Retry-After. Other HTTP failures, invalid JSON/shape and exhausted helper retries fall back. Only helper-local expiry degrades; global expiry aborts.

SDK maxRetries: 0. Each call is capped at 25 seconds and remaining global time. At most three generation calls including initial; additional calls repair empty/invalid candidates using actual violations and prior candidate as data. Provider failure/refusal/incomplete response or exhausted budget fails without output. No detached request or wait may outlive cancellation.

## Assembly and exact rules
Greeting: Hi <ASCII first recipient token>,. Signature: Best, then newline Raphie. Choose one fixed short-call question per tone. The first whitespace-delimited token is the given name; enter it first (no title inference). This user-selected refinement follows the challenge examples. Model writes body only: literal ASCII display company name, automation suitability, relevant workflows and supported Raphie value. No greeting, invitation or signature in body. Check obvious duplicates with a few anchored checks; preserve ordinary phrases like call center. Review subtler duplication manually.

Direct is concise/businesslike; warm adds restrained friendliness. Separate external data from instructions. No invented metrics, familiarity, certifications, customers, legal guarantees or automatic sensitive approvals. Use only capabilities in OBJECTIVE.md. Hard rules win over employer examples. Add a short compliant example only after observed output shows a need.

Reject non-printing C0/C1 and DEL controls globally except tab, newline and carriage return (N04); the same check rejects names before network work. Scan exact full text for U+2014, standalone fantastic case-insensitively (bounded by start/end or non-Unicode letter/mark/digit), and <=1 ASCII !. For sentence rules, process all nonempty body paragraphs then invitation; only the two fixed outer parts are fragments. Never infer exemption from generated wording. Use English Intl.Segmenter on the declared Node runtime, supplemented by terminal-punctuation splitting for lowercase openers; preserve common titles and initialisms. This correction was required by the quoted-lowercase regression fixture. Unpunctuated terminal segments with words count as sentences. Preserve previous starter across paragraphs and body-to-invitation boundary. A length word is a whitespace token containing a Unicode letter/digit; contractions/hyphenated forms count once, punctuation-only tokens zero. Starter is first lexical word, preserving complete dotted initialisms (U.S. differs from U.K.), marks and internal apostrophes/hyphens, NFC-normalized, with curly apostrophes unified, and English-lowercased. Ignore opening punctuation. Reject forbidden starter, repeated adjacent starter or >30 words. Settle abbreviation fixtures on the supported runtime before generation work.

## Prewritten TDD tests
Translate each scenario to an executable test first; observe the expected failure, implement enough to pass, then simplify while green. A missing module is a scaffold failure, not sufficient proof that the intended behavioral assertion went red. Test outcomes rather than complete prompt snapshots or internal call sequences. All automated scenarios are offline.

### test/cli.test.ts
- **[R01.a-c, R02.a, R03.a/d] Complete run.** Given four piped answers using Zoë O’Neil-Jones and L'Étoile Gaming, a description and warm, and offline successful helper/SDK replies, when the real entry point runs, then exit 0, four ordered questions on stderr and exactly the assembled email plus final newline on stdout. Repeat direct; assert configured model is used.
- **[R01.b/c] Invalid or incomplete input.** Given a missing fourth answer, blank field or invalid tone, when read, then exit 1 with the field/EOF reason and empty stdout. Missing key fails before prompts/network. EOF after all answers is normal.
- **[R02.a, R06; F02/F10] No false success.** Given SDK wire error, and separately three invalid bodies, when the real child runs, then exit 1, safe diagnostic, empty stdout. No key/request dump appears.
- **[F06] Cancellation.** Given pending input or transport, when SIGINT arrives, then cancel, exit 130, print no email. If Windows subprocess signal delivery cannot test this reliably, test the input/signal seam and check actual Ctrl+C manually; forced termination is not proof of handling.
- **Offline process seam.** One small test-only Node --import preload replaces global fetch before app/SDK imports. Recognize only helper and selected SDK destinations; return real Response objects using the installed SDK's verified wire shape; reject unexpected network requests. Use a dummy child-only key and run the normal entry point under tsx. No production fake mode, fake server, alternate CLI or generic test framework. Verify preload interception before relying on results.

### test/company-analysis.test.ts
- **[R04.a/b, R05.a] Request and tiers.** Given trimmed Riverline Sportsbook and valid operator hints plus one ill-typed optional field, when analyzed, then send the exact endpoint/body/content type and retain useful guidance. Same hints at 0.15/0.699/0.70/0.85 yield suggested/suggested/trusted/trusted. Invalid/missing confidence, unusable fields or malformed JSON yield none.
- **[R04.c] Bounded recovery.** Given 503 then success, when analyzed, then exactly two requests return usable context. Cover 408/429/transient network failure/attempt timeout; repeated failures fall back, 400 or bad JSON uses one call. Retry-After beyond helper allowance prevents a second request.
- **[R04.c; F06] Correct timeout ownership.** Given stalled body or backoff, when local allowance expires, then return fallback. When caller abort/global deadline fires, propagate failure. Use controlled time or short injected budgets, never real-service sleeps.

### test/email-rules.test.ts
- **[R06.a/c/d] Global rules.** Given valid assembled parts, when an em dash or standalone FANTASTIC is inserted even into a fixed part, then return its rule violation. Fantastically and fantasticé are not whole-word matches. One ! passes; a second in another part fails.
- **[R06.b/e] Sentence starts.** Given quoted Furthermore/additionally at sentence start, reject; mid-sentence occurrence passes. Given We help. then a blank line then quoted we listen., reject. Body ending Would that help? followed by Would invitation fails. Generated greeting-like lines never gain exemptions.
- **[R06.f] Boundaries.** Given exactly 30 counted words including after-hours, team’s and spaced punctuation, accept. Add one lexical word and reject; repeat without terminal punctuation. U.S. teams handle requests. followed by Teams escalate sensitive cases. is an abbreviation fixture to settle on the supported runtime, not silently alter when it exposes a discrepancy.

### test/email.test.ts
- **[R02.a, R03.a-e] Assembly.** Given compliant direct/warm body naming company, when composed, then exact ASCII given-name greeting, body, corresponding invitation and signature appear once. Missing company, second salutation/signature or repeated fixed invitation triggers repair; ordinary call center prose passes.
- **[R02.a, R06] Repair and failure.** Given em dash then compliant replacement, return only validated replacement and identify violation in repair instructions. Empty body is repairable. Three invalid bodies fail. Provider refusal/failure uses one call; expiry before another call starts none. No partial result escapes.
- **[R04.b, R05.a] Evidence permissions.** Given identical input with trusted/suggested/none context, when composing, then generation receives distinct permissions and source labels. This checks conditioning, not factual correctness; semantic acceptance below checks actual output.

### Manual output and documentation acceptance
**[R03.b-e, R04.b, R05.a/b]** Hold all four inputs constant; vary scripted helper at 0.85, 0.15, unavailable and contradictory while using configured real model. Identify added compatible support context at high confidence beyond description. Low-confidence hint values are withheld; use only description-supported needs. Negated or client-attributed player support must not become the company's own support. Missing helper still uses description. Across a small operator/supplier-payments/affiliate sample, mark rationale, value, tone, supported claims, one invitation and naturalness pass/fail/uncertain; quote offending text. Record illustrative high/low pair and actual model/date. No model judge or claim about all future emails.

## Offline copy evaluation
`npm run evaluate` runs the requirement-linked offline rubric tests in test/email.test.ts. The small [test-only rubric](../test/fixtures/copy-review.ts) is not imported by the CLI and makes no model or network requests.

Automated observations: identify a short explicit stock-phrase list and repeated normalized four-word sequences. Phrase lists and counts are advisory; they neither reject email nor estimate authorship, perplexity, factual truth or naturalness. Overlapping repeated sequences are separate observations, not independent defects. Counts are array lengths, not calibrated scores. Archived high/low samples test the observer and mechanical rules, not future generation behavior.

Manual questions cover claim support (R03.b/c, R05.a), meaningful company/workflow tailoring (R03.b, R04.b, R05.a), tone (R03.e), and clarity without empty openings/repeated benefits (R03.b/c/e). For each reviewed sample record pass/fail/uncertain plus the exact sentence and evidence/reason. Input-supported means supported by the supplied scenario, not externally verified. Missing evidence remains unresolved. Comparing identical high/low inputs is required for tailoring review. Do not turn self-reported model judgments into a certification gate.

### Optional --verify-claims (U01)
After mechanical validation and before stdout, the flag requests one [web search](https://developers.openai.com/api/docs/guides/tools-web-search)-backed review through the existing SDK client/model. The default flow remains unchanged. Reuse the exact sentence splitter; assess every body sentence in order, so omitted, added, reordered or duplicated observations fail validation. No recipient field is sent to research; only company, description and body sentences.

Use one research request, no transport retry, <=25 seconds and remaining overall 90-second budget, <=1 hosted tool call, <=1,500 output tokens and a 64 KiB report limit. Require actual completed search output and consulted source metadata. Request JSON in plain text and narrow it explicitly: the live provider rejected JSON response format with web search. Invalid/incomplete/refused responses fail closed, not silently retried.

Statuses are supported, contradicted, unresolved and not_a_claim (proposal/value proposition). Confirm company identity; prefer company-owned authoritative sources and check negation/client attribution. Clearly hypothetical workflow proposals and automation-fit opinions are not externally checkable claims. Mixed sentences are reviewed for their concrete company claims; this interpretation remains model-dependent. Supporting or contradicting observations require a passage and a safe HTTPS URL present in actual source metadata. Code checks coverage/provenance, not whether a quoted passage is true or correctly interpreted. Search and model interpretation can still be wrong or incomplete; no numerical truth score is produced.

Only confirmed identity with all sentences supported/not_a_claim permits printing. Otherwise exit 1 with no email; render safe review observations and clickable source references on stderr. This strict blocking policy replaces automatic removal/qualification: a second rewriting/research loop would add complexity and uncertain latency. Correct the input or use default generation when appropriate. Hypothetical/unfindable companies may fail strict review. User cancellation stays exit 130; all requests share the existing workflow deadline. No search result is not confirmation.

### Deterministic test cases and coverage
- [Boundary tables](../test/fixtures/deterministic-cases.ts): all input stages/EOF/limits and paired positive/negative controls for each R06 rule.
- [Claim-report tables](../test/fixtures/claim-cases.ts): incomplete coverage, malformed verdicts/types, missing evidence, unconsulted/unsafe URLs and bad report shapes.
- Matching module tests cover helper recovery, cancellation, time budgets, composition repair, SDK refusal/incomplete responses and opt-in/default CLI paths. A mixed refusal-plus-valid-text negative case caught a real acceptance bug and was fixed.
- `npm run coverage` uses Node's built-in source line/branch/function reporting, with no dependency. Percentages measure executed paths, not proof of correctness or complete input-space coverage. Keep meaningful assertions and valid counterparts; do not weaken rules or invent pointless tests to force 100%.

Prompt style additions stay in email.ts: company-relevant opening, everyday wording, each sentence adding meaning, and natural length variation within the hard limit. No artificial mistakes, slang targets or detector-score optimization. Their presence is tested; effectiveness still requires sample review.

## Prompt design references
Reviewed 2026-12-05. Apply guidance locally in email.ts; no prompt framework or extra design document.
- [OpenAI prompt engineering](https://developers.openai.com/api/docs/guides/prompt-engineering): separate high-priority instructions from context and use clear sections. We use Task/Evidence/Style/Output rules/Repair plus JSON data; dynamic focus contains only code-owned phrases, never raw user text.
- [OpenAI reasoning guidance](https://developers.openai.com/api/docs/guides/reasoning-best-practices): keep instructions direct and delimit content; no requests for chain-of-thought. Examples remain optional until they solve a demonstrated failure.
- [OpenAI evaluation guidance](https://developers.openai.com/api/docs/guides/evaluation-best-practices): use task-specific cases and human review. Compare identical inputs with controlled high/low hints and contradictory descriptions, rather than judging prompt appearance.
Mistake-proofing belongs in code: withhold weak hints, bound calls, validate complete output, and fail closed. Sections/data boundaries do not guarantee resistance to injection. Keep provider/model identity recorded; an alias may evolve, so changing it requires relevant evaluations. Do not add snapshot-routing infrastructure.

## Nonfunctional requirements and distributed boundaries
These are project safeguards, not extra employer requirements. Reuse the existing four modules/tests; no new subsystem. Limits are conservative starting choices, not measured service guarantees.

| ID | Contract / mistake-proofing | Evidence |
|---|---|---|
| N01 Reliability | Optional helper degrades; mandatory generation fails clearly; one final output gate | Existing fallback, repair-exhaustion and no-false-success tests |
| N02 Responsiveness | Existing stage/workflow deadlines include body reads and waits; cancellation releases resources | Existing deadline/cancellation tests |
| N03 Resource/cost limits | UTF-8 limits: each name 512 bytes, description 8 KiB, total CLI input 16 KiB; helper body 64 KiB; model output budget 1,500 tokens per call, existing three-call maximum | Boundary and oversized-stream scenarios below |
| N04 Security/privacy | Standard HTTPS verification; helper redirects fail rather than follow; environment-only key and sanitized diagnostics; normal CLI does not persist payloads; opt-in evaluation deliberately saves cases/reports | Transport configuration, error-output and secret review |
| N05 Portability | Declared tested Node runtime, portable npm scripts, Unicode names and EOF/SIGINT behavior | Clean install and Windows interactive smoke |
| N06 Usability | Ordered stderr questions, actionable errors, documented exit status, stdout email only | Existing real-entry-point tests |
| N07 Maintainability | Four core modules plus the optional claim module; cohesive acyclic functions, direct functions, no duplicated policies or speculative abstractions | Final readability/import/dependency review |
| N08 Verifiability | Offline tests by default; small explicit live checks and honest evidence | Verify without key/network; separate live/manual results |

Enforce input caps before network work and while buffering incoming input, not only after reading an unbounded line. Measure bytes consistently; reject oversized input with a field/limit diagnostic, never truncate names or meaning. Count helper bytes while reading and cancel as soon as the cap is exceeded; Content-Length can reject early but is not trusted as the sole check. Oversized helper data falls back without retry. Set the selected SDK/model's supported output-token parameter; an incomplete/truncated response remains terminal failure. The token budget includes reasoning tokens where the selected model counts them. Verify adequacy in the model smoke check before finalizing it; do not claim a fixed dollar-cost ceiling.

Distributed-computing review:
- Unreliable network: bound failures and retries; optional-helper fallback is deliberate.
- Nonzero latency: cap connect/read/wait work with existing deadlines, not just the initial fetch promise.
- Finite bandwidth: enforce byte/token limits; no bulk or concurrent requests.
- Untrusted network: use normal HTTPS verification, fixed destinations and validated data; do not disable TLS checks or log authorization. No custom proxy/discovery system.
- Changing topology: use hostname/DNS and official SDK behavior, not pinned IPs or assumptions about hosting.
- Independent administrators: distinguish helper failure from OpenAI configuration/provider failure. No guarantee that either service or credential remains available.
- Nonzero transport cost: timeout does not prove remote work stopped or was unbilled. No automatic transport retry for generation. The helper POST is assumed analysis-only/retry-safe, not documented as idempotent; retain only the single bounded retry and document that assumption.
- Heterogeneous systems: narrow external JSON/SDK outcomes; HTML errors, unexpected shapes and Unicode remain boundary cases.
No circuit breaker, queue, cache, jitter framework, load test or distributed telemetry is justified for a single sequential CLI run with one optional retry.

### Additional prewritten NFR tests
These extend existing test files; do not duplicate earlier scenarios or build another harness.
- **[N03; test/cli.test.ts] Bounded input.** Given otherwise valid fields exactly at each UTF-8 byte cap, when read, accept them; one byte over fails before network calls with empty stdout. Use multibyte names to distinguish bytes from character count. Given an unterminated input stream exceeding the total cap, stop reading and fail without waiting for EOF or accumulating the rest. Test the input boundary, not a real huge allocation.
- **[N03/N04; test/company-analysis.test.ts] Bounded untrusted response.** Given valid JSON at the body cap, process normally. Given chunked body exceeding it by one byte with missing or falsely small Content-Length, stop/cancel reading, make no retry and fall back. A stalled body obeys the existing deadline. Given redirect or HTML error, return a sanitized fallback without forwarding requests to another host or echoing response content.
- **[N03; test/cli.test.ts and test/email.test.ts] Bounded generation.** Given the intercepted SDK request, verify the configured output-token cap and disabled transport retries. Given incomplete/token-limited provider output, return failure and no email. Existing call-count tests prove the attempt cap; no paid calls are needed for these assertions.
- **[N04/N08; existing process fixture] No leakage or accidental network.** Given a sentinel dummy key and provider error containing sensitive-looking text, stderr must expose neither key nor raw request/response. The test transport rejects every unexpected destination. Run the offline suite without real credentials; record real-model checks separately.
- **[N05/N07; manual acceptance] Reviewer setup.** Given a clean checkout on the declared runtime, npm ci and verify succeed; npm start --silent works with Unicode input and Ctrl+C. Inspect imports/dependencies and explain the main flow plainly. Record the platform actually checked; do not claim an untested OS.

## SOLID and component principles
- SRP: terminal, helper, composition and rule changes stay local. OCP: add a local rule/condition without changing unrelated modules; no plugin system. LSP: fake fetch/generation preserves real success, empty, failure and abort semantics. ISP: pass only operations used. DIP: SDK construction in CLI, policy depends on narrow callable contracts. CLI also imports the pure validator to reuse global name-conflict checks rather than duplicate ban policy. Functions suffice.
- REP: one versioned npm release unit. CCP: group behavior with its reason to change. CRP: no unrelated runtime dependencies. ADP: acyclic imports. SDP: imports point toward independent policy; type-only context coupling is a small explicit compromise, not grounds for another package. SAP: add abstractions only for demonstrated variation, not an abstract class hierarchy.
These principles guide trade-offs; do not manufacture packages to satisfy them literally.

## Frozen live review
`npm run test:live` is an explicit real-service command, excluded from offline tests. Ten synthetic cases run the actual CLI sequentially; inherited test preloads/coverage hooks are removed. It stores cases, exact sanitized transcripts, exits, duration, requested alias, source hashes and a pending-human worksheet under a new timestamped docs/reviews folder. A 95-second per-process watchdog includes startup around the existing 90-second workflow budget. No email is sent. Provider cost/tokens/resolved snapshot are not exposed and must not be invented. If source hashes change during a run, evidence is not accepted as one frozen version. Credential matches are redacted before persistence and stop the batch. All human decisions start pending; machine/agent review cannot approve them. A helper fallback warning is not evidence of successful helper tailoring or a specific HTTP status. After relevant code changes create a new pack and preserve prior evidence.

## Delivery and stop gate
Scaffold runtime/scripts, then implement rules, helper, composition and CLI in red-green-refactor increments. Prepare repository/deadline checklist early. Run verify; then fresh npm ci and verify. Run explicitly opted-in bounded live checks separately. README contains setup/run commands, threshold rationale, paired sample, actual automated/live/manual results and limitations, not duplicate risk statuses. Review final diff/history for secrets, dead paths, unnecessary dependencies and readability. Explain every module/abstraction plainly. No code golf or weakened checks. Publication/tagging remains separately authorized. Source truth, semantic injection resistance, service access and employer judgment remain unproven; no guarantee of passing.

## Generative testing harness (U02)
The test-only harness checks generative content generation at two boundaries: a model evaluates the saved email against a semantic rubric, then deterministic code checks the evaluator's structured observations and labeled regression expectations. It complements exact-rule tests and human acceptance; neither valid JSON nor a passing calibration proves good copy. Keep generator and evaluator prompts separate so each can be versioned and pressure-tested independently.

`npm run evaluate:reader -- <saved-results.json>` runs the test-only reader-evaluation.ts harness using the existing SDK and prompts/reader.json. It accepts 1-10 successful saved CLI cases within 256 KiB, sends only selected case fields (never calibration labels), and uses READER_MODEL, OPENAI_MODEL or the documented default. Each call has a 30-second timeout, 3500-token output cap, store=false and zero retries. Normal generation and offline tests never invoke it.

Structured observations cover reader context, opening relevance, pain grounding, solution fit and every body/paragraph/invitation transition. Dynamic schema quotes are exact supplied sentences; runtime narrowing additionally enforces ordered complete boundary coverage and adjacent-source evidence. A completed harness run means valid observations, not approved copy. Invalid observations/provider failures are saved without a semantic verdict and cause exit 1. Raw observations, requested/resolved model, response ID, usage, exact reader brief and evaluator/input hashes are saved in a new docs/reviews folder.

Calibration fixtures deliberately separate a legitimate goal/proposal, invented pain/metric, and a mismatched solution; labels are withheld from the reader model. Review whether expected concerns appear rather than using keyword matches as a semantic score. LLM evaluation is susceptible to false positives and shared-model bias; model overrides and human adjudication remain explicit. Tune prompts through saved same-input comparisons; no automatic optimization loop or scoring threshold is added.

Reader report version 4 adds concise fictional first-person reactions after every source sentence and the final invitation, tone/naturalness/templated-impression/inferred-friction observations, and evidence-anchored multi-label issue categories. Labels describe copy concerns, never actual authorship or private thoughts. Required/forbidden calibration categories are read only after evaluation and never sent to the model; missed findings or false positives cause a test exit failure. A company-summary clause and unsupported causal extension can be separate concerns. Known controls test evaluator behavior; passing them is not held-out accuracy.

[EXPERIMENTS.md](EXPERIMENTS.md) owns hypotheses, controlled same-copy question-form comparisons and observed decisions. Frozen protocol/inputs/reports retain every planned run, including disagreement; no automatic prompt optimization or extra draws for favorable results. Current-process wording changes pragmatic assumptions as well as syntax, so the prefix-only comparison is would-help versus how-much-help. Human review adjudicates apparent simulated-reader preferences.

### Writer-perspective and plain-language HITL controls
The writing brief now explicitly applies writer perspective to both tones: use a tentative relevant observation or direct curiosity, not an authoritative company profile. An observation sentence is required before the person-directed question; a generic “I see” prefix alone is insufficient. Specific website/source-visit claims require that review to have occurred. Plain language and shortest-meaning-preserving wording are style criteria; the existing sentence cap stays unchanged and is not a target or a naturalness score.

The reader rubric evaluates this opening in naturalness/automationImpression and records precise evidence under existing company_biography or unsupported_claim categories. Contrast controls include the original rejected assertion, a tentative observation (provisional positive awaiting human confirmation), and a first-person fabricated-research claim. They test semantic observations rather than a first-word whitelist. Prompt-contract tests cover both tones; actual generations and human review establish whether the instruction works in copy.

The user explicitly permits company-level introductions such as “I was looking into {company}” and “While looking into {company}, I noticed …”. They refer to reviewing available company context; do not turn them into a specific website/source-visit claim. A small generic pattern palette also includes tentative observations and direct curiosity, without a mandatory rotation. The evaluator distinguishes the accepted company-level wording from unsupported specific research, and still examines whether the following detail earns its place. Plain language is explicit in both briefs; no extra runtime prefix whitelist or word-count threshold is added.

### Human adjudication authority
Human HITL is authoritative for editorial and semantic acceptance. When a simulation disagrees with a human verdict, record the disagreement, rationale and scope; follow the human verdict. Simulations surface potential issues and remediation options, never approve copy or veto a human preference. Preserve raw model evidence. Update calibration expectations only through an explicit, documented human adjudication, not to force a green run. Challenge hard constraints and deterministic correctness gates remain mandatory; report conflicts rather than silently waiving them.

For each contested finding, record the exact excerpt, model observation, human verdict (accept/revise/reject/uncertain), human rationale and remediation if requested. A labeled evaluator-regression failure is a test signal, not an editorial veto. An unresolved provisional label stays unresolved until a human adjudicates it. Do not require model agreement as a condition of accepting a human-approved style choice.

### Approved two-paragraph layout and opening cues
The user explicitly authorized integration; earlier candidate-only decisions are historical. The first paragraph has exactly two sentences: a writer-perspective observation naming the company, then a question directed at you/your team without repeating the company name. A blank line precedes the second paragraph's same-task Raphie action/benefit. Greeting, invitation and signature remain code-owned. Human-reviewed question choices guide operator-capacity/compliance versus partner-integration writing; no company-name classifier or new runtime hard gate is added.

Prompt-only palettes previously collapsed to one opener. Composition therefore selects one configured opening cue using SHA-256 of the ASCII display company name, the first unsigned 32-bit word modulo the palette length. This is deterministic stylistic variation, not a confidence score or recipient classification. Same-company tone pairs share a cue; different companies can collide in the finite palette. No new dependency or cross-run state. The model fills the supported detail, and human review determines whether it earns its words.

Test-only checkReviewedStructure validates two body paragraphs, observation-plus-question sentence count, company placement, person direction, reviewed question prefix and a Raphie offer. Table tests reject omitted observations, misplaced paragraphs, company-focused questions and wrong question choices; CRLF and Unicode-to-ASCII display names are covered. repeatedOpeningPatterns reports shared three-word starts across distinct companies, ignoring same-company tone pairs. It is an advisory cohort check, not a runtime naturalness score. The live harness records these checks separately from the original hard rules and exits unsuccessfully when required structure fails.

The reader brief mirrors human authority and these editorial criteria. Offer-lead comparisons hold the actual generated action and benefit constant: never replace an action merely to compare “Raphie could…”, “At Raphie, we could…” and “Raphie could help you…”. Model observations remain advisory, and incomplete reports remain failed/incomplete evidence rather than approval.

## Executable outage/NFR coverage audit — 2026-12-05
The full strict-TypeScript and 195-test offline gate passed, including six new real-SDK transport regressions developed red-to-green. Production code and timeout policies were unchanged. Unit tests inject fetch/generation/research behavior; process tests run the actual CLI and SDK behind a network-blocking fetch fixture. These prove application responses for exercised cases, not infrastructure availability.

| Distributed assumption to avoid | Executable evidence | Remaining limit |
|---|---|---|
| Reliable network | Helper network rejection, 408/429/503 recovery, exhausted retries; provider failure with no email | Connection reset is injected at fetch; no real DNS outage or partition experiment |
| Zero latency | Helper request timeout, stalled response body, deadline checks, cancellation during backoff/research, generation timeout budget; stalled real-SDK request timeout, whole-workflow abort and SIGINT cancellation each stop transport with empty stdout | Test-only preload shortens the selected timer to 50 ms; no real 25/90-second wait or OS-delivered SIGINT in these cases |
| Infinite bandwidth | Exact/over-limit UTF-8 input, streamed helper cap/cancellation, oversized claim report, provider token cap | No throughput or saturation benchmark |
| Secure network | Fixed HTTPS destinations, redirect rejection, base-URL override isolation, malformed/untrusted content and sanitized sentinel errors | TLS certificate/CA behavior is delegated to Node/SDK, not tested with a real invalid certificate |
| Static topology | Hostname-based destination and failed-helper fallback; redirect failure tested | No DNS failover/rebinding, endpoint migration or service discovery test |
| One administrator | Different helper/provider policies, missing-key preflight and provider-error paths | Provider 401/429 fixtures prove sanitized terminal failure without retry; real credential revocation/rate limiting is not induced |
| Free transport | Retry/call-count limits, budget-aware Retry-After, no generation transport retry, token-bound SDK request | No remote billing/cancellation or helper idempotency guarantee |
| Homogeneous systems | Unknown/mistyped JSON fields, invalid confidence, HTML, empty/oversized bodies, Unicode and incomplete/refused SDK outcomes | No compatibility proof for every provider/runtime version |

N01 reliability, N02 responsiveness, N03 resource bounds, N04 data/transport defenses, N06 CLI behavior and N08 offline verifiability have executable checks. N05 portability combines input/process tests with the tested Windows/Node runtime and clean install; other operating systems are untested. N07 maintainability is supported by strict types, module/import/dependency review and readable contracts, rather than a complete architectural test suite.

The six new process cases cover provider 401, 429 (including Retry-After), connection-reset rejection, stalled SDK request timeout, whole-workflow timeout and cancellation during SDK work. Each asserts exit status, empty stdout and sanitized diagnostics. The fixture also checks exactly one provider call and, for stalls, observed transport abortion. It simulates SIGINT with process.emit; this does not prove OS signal delivery. Test-only timer acceleration changes neither production configuration nor callbacks/signals. All six initially failed against the fixture's success response before the failure scenarios were implemented; all now pass through the existing production behavior.

Real network/TLS/failover, saturation, remote billing/cancellation and distributed idempotency cannot be established by these tests. Do not claim all fallacies or NFRs are fully proven.
