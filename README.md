# Raphie Outreach CLI

A small TypeScript CLI that generates tailored outreach through OpenAI and enforces the challenge's email rules before printing. It does not send email.

**Alpha proposal: human review and submission approval are pending.**

## Run

Requires Node.js 24+ and an OpenAI API key. Tested on Windows with Node 24.19.0.

```sh
npm ci
```

Create `.env` from `.env.example` and set `OPENAI_API_KEY`, or supply it through your environment. Do not overwrite an existing `.env` or commit credentials. The default model is `gpt-6-luna`; optional `OPENAI_MODEL` must support the Responses API and low reasoning effort, plus web search when claim review is requested.

```sh
npm start --silent
npm run verify
npm run evaluate
```

Enter recipient name (given name first), company name, a short description, and `direct` or `warm`. Unicode input is accepted; emails use ASCII spellings and a first-name greeting (`Zoë` becomes `Zoe`). Unsupported name conversions fail with an ASCII-spelling error; the helper still receives the original company name. Questions/diagnostics go to stderr; only the completed email goes to stdout. Exit codes: 0 success, 1 failure, 130 cancellation. `npm test` is offline; `npm run typecheck` checks strict types.

## Design

```text
Input -> helper context -> generate body -> assemble -> validate/repair -> email
```

Four core modules separate terminal/SDK wiring, helper analysis, composition, and pure rules; one optional module validates claim-review observations. At confidence >= 0.70, valid helper hints inform specific workflows. Below that threshold, hint values are withheld: live samples showed that labeling weak hints alone still influenced claims. This is a conservative policy, not a calibrated probability. The description takes precedence; helper failures fall back to it.

The complete email passes deterministic checks for bans, punctuation, sentence length and adjacent starters. Generation repairs invalid candidates within a fixed budget, otherwise fails without email output. Sentence counting uses English segmentation with abbreviation/lowercase-boundary handling; whitespace tokens containing letters/digits count as words, including contractions/hyphenated forms as one. Fixed greeting/signature are fragments; global bans still apply to them. API retries, deadlines, input/body sizes and output tokens are bounded.

Edit `prompts/email.json` to iterate on the writing brief and tone. Both tones require writer-perspective curiosity or a tentative observation, rather than a company-profile opening. Plain language and concise questions are explicit style goals. The prompt includes a sentence/paragraph editorial check and asks for two short paragraphs: one honest recognition question about a relevant task trade-off, then Raphie help addressing that same tension. Code independently enforces ASCII output and the challenge rules; naturalness and meaningful personalization still need review.

## Optional claim review

```sh
npm start --silent -- --verify-claims
```

Adds one bounded web-search review after generation. Every body sentence must be assessed; concrete company claims need supporting sources, while proposals are labeled `not_a_claim`. Source evidence goes to stderr. Contradicted/unresolved claims, uncertain company identity, or failed/incomplete research cause exit 1 with no email. No automatic rewriting or silent bypass occurs.

Code checks report completeness and consulted-source provenance; a model interprets the claims and evidence. This is not factual certification and can conservatively reject reasonable but uncited inferences. The flag adds research cost/latency; the default flow performs no web search. `--verify-facts` is not an alias.

## Verification and sample

Checked 2026-12-05: earlier clean `npm ci`; current strict typecheck and 175 offline tests. Tests carry requirement IDs and include paired valid/invalid boundary tables, malformed claim reports, and the real CLI/SDK through a network-blocking fixture. `npm run coverage` is available separately; coverage is measured execution, not exhaustive correctness. Windows interactive Unicode input and Ctrl+C were exercised; exit 130 is also tested through the cancellation seam.

Live `gpt-6-luna` access and a complete default CLI run succeeded. The public helper returned HTTP 503; real-service success remains unverified. Controlled helper fixtures with the real model covered company types, contradictory context and low confidence. Earlier prompt probes covered high/low and warm-payment cases. Historical illustrative body excerpts from identical direct inputs:

- **0.85, high KYC/volume:** “Automating routine verification and KYC answers can speed resolution and reduce repeat tickets during support spikes, while sensitive decisions stay with your team.”
- **0.15, same hints withheld:** “Workflow automation can speed up routine resolutions, reduce repeat tickets, and help agents focus on questions that need their attention.”

`npm run evaluate` runs five offline regression tests for the test-only copy rubric and archived samples. It flags stock phrases and repeated four-word sequences; the ten refreshed live bodies had zero such observations. These are advisory signals, not a naturalness or authorship score. The rubric also supplies requirement-linked manual questions for claim support, meaningful tailoring, tone and clarity.

What is verified: deterministic rules, failure handling, evidence filtering, and report/observer behavior on the tested cases. Live claim-review probes supported a basic public company claim and contradicted an intentionally false one. Strict end-to-end review withheld an email when a support-workflow inference remained unresolved. Source interpretation, naturalness and future model behavior are not guaranteed. Helper POST retries assume analysis is retry-safe; no idempotency guarantee was supplied.

## Generative testing harness

A **generative testing harness** checks generated content against semantic requirements that exact code rules cannot establish. Here, a separate evaluator prompt reviews saved emails for relevance, honest pain framing, flow, naturalness and solution fit, then returns structured, quote-backed observations.

| Layer | Responsibility |
|---|---|
| Deterministic tests | Enforce exact email rules; validate evaluator coverage, evidence and expected regression findings. |
| Generative evaluations | Simulate the intended reader and surface semantic or editorial concerns in actual copy. |
| Human review (HITL) | Adjudicate those observations and decide whether the copy serves the intended reader. |

```sh
npm run evaluate:reader -- docs/reviews/flow-comparison-2026-12-05T17-16-38-843Z/results.json
npm run evaluate:reader -- test/fixtures/reader-calibration.json
```

These opt-in paid calls use `OPENAI_API_KEY`; `READER_MODEL` selects the evaluator. The harness reviews saved cases and writes raw observations, prompt/model provenance and input hashes under `docs/reviews/`. It stays outside normal generation and `npm test`.

The cycle is **register a hypothesis -> freeze inputs/prompts -> calibrate the evaluator with positive and negative controls -> compare controlled variants -> review with a human**. Expected calibration labels are hidden from the model; missed findings and false positives fail the evaluator test. Simulated reactions are fallible editorial evidence, not actual thoughts, authorship detection or measured reader retention. No self-approval score or automatic prompt optimization is used.

[Hypotheses, controlled question-form results and next HITL worksheet](docs/EXPERIMENTS.md) record the evidence behind prompt decisions. The 18 simulated readings did not establish a universal winner; no automatic prompt rewrite followed.

## Alpha review

[Earlier ten-run cohort](docs/reviews/alpha-2026-12-05T16-57-13-265Z/HITL_REVIEW.md) preserves historical end-to-end evidence. [The later three-case cohort](docs/reviews/flow-comparison-2026-12-05T17-16-38-843Z/HITL_REVIEW.md) exercised the current recognition/helpful-if brief: all three passed mechanical checks and used helper fallback. Reader observations and human decisions are separate; quality approval remains pending. Original reviewer-found validator defects were fixed; grounding and naturalness still require judgment.

The earlier readability-only refactor preserved 68 captured behavior cases exactly, including prompt requests and CLI transcripts (elapsed timing excluded). Later U02 intentionally changes prompt, greeting and typography behavior. Each module keeps workflow decisions above leaf actions.

[Interview rationale and review findings](docs/RATIONALE.md) explains the trade-offs and likely probes. To create a new paid live batch with synthetic inputs and no fixtures, run `npm run test:live` with your API key configured; it writes a new timestamped folder under `docs/reviews/`. Live batches are excluded from `npm test` and `npm run verify`.

## Design notes

[Original challenge](docs/OBJECTIVE.md) · [Requirements](docs/REQUIREMENTS.md) · [Approach and risks](docs/PLAN_APPROACH.md) · [Contracts, TDD and prompt references](docs/PLAN_TECHNICAL.md) · [Agent agreement](AGENTS.md)
