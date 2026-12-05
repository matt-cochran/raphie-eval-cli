# Raphie Outreach CLI

A small TypeScript CLI using the official OpenAI SDK to generate outreach and check the challenge's email rules before printing. It does not send email.

**Strict TypeScript and 195 offline tests pass.** Live copy review and service limitations are recorded below.

## Run

Requires Node.js 24+ and an OpenAI API key. Tested on Windows with Node 24.19.0.

```sh
npm ci
```

Create `.env` from `.env.example` and set `OPENAI_API_KEY`, or use your environment. Keep credentials out of Git. The default model is `gpt-6-luna`; `OPENAI_MODEL` can select another compatible Responses API model supporting low reasoning effort.

```sh
npm start --silent
npm run verify
```

Enter recipient name (given name first), company, description and `direct` or `warm`. Questions and diagnostics use stderr; stdout contains only the successful email. Exit codes: 0 success, 1 failure, 130 cancellation. `npm test` and `npm run typecheck` are offline.

Unicode input is accepted. Emails use ASCII display spellings and a given-name greeting (`Zoë` becomes `Zoe`); unsupported name conversions request an ASCII spelling. The helper receives the original company name.

## Design

```text
Inputs -> helper -> filtered context -> generate -> assemble -> validate/repair -> email
```

Four core modules own terminal/SDK wiring, helper policy, composition and pure rules. One optional module handles claim review. The only runtime dependency is `openai`.

Helper confidence >= 0.70 permits compatible hints to guide specific support workflows. Below that threshold their values are withheld: earlier live probes showed that merely labeling weak hints still influenced the copy. The threshold is a conservative routing policy, not calibrated accuracy. The description takes precedence; helper-local failures fall back to it.

Historical same-input model probes with controlled helper responses illustrated the difference:

- **0.85:** routine verification/KYC replies and support spikes informed the offer.
- **0.15:** those hints were withheld and the offer stayed with the description.

The complete email passes code checks for bans, ASCII/control characters, sentence length and adjacent starters. Invalid candidates receive bounded repair; exhausted repair or provider failure prints no email. Requests, input/body sizes and output tokens are bounded. Exact counting and transport policies are in the technical plan.

Writing instructions live in `prompts/email.json`. The reviewed structure is a company-named observation and person-directed question, followed by a separate Raphie offer paragraph. Opening cues vary by company; the live harness checks the structure, while human review decides naturalness.

## Optional claim review

```sh
npm start --silent -- --verify-claims
```

Adds one bounded web-search review after drafting; it does not provide research to the writer. The selected model must support web search. Incomplete research, uncertain identity or contradicted/unresolved claims block email output. Evidence uses stderr. Code validates sentence coverage and consulted-source provenance; the model interprets evidence. This is not factual certification and can reject reasonable inferences. Default generation performs no web search; `--verify-facts` is not an alias.

## Optional copy evaluation

`npm run evaluate` checks an offline, advisory phrase/repetition rubric. `npm run evaluate:reader -- <saved-results.json>` makes paid model calls to review saved copy for relevance, flow and solution fit. Reports and hidden-label calibration controls are separate from production generation. Model observations surface issues; human review decides editorial acceptance. See [design rationale](docs/RATIONALE.md) for limitations.

## Verification and review

Checked 2026-12-05: strict types and **195 offline tests**; cases include negative/boundary tables and the real CLI/SDK behind a network-blocking fixture. The final handoff sweep also passed a clean `npm ci` and the six offline rubric tests. Coverage is optional via `npm run coverage`, not proof of correctness.

[Latest six direct/warm CLI emails](docs/reviews/approved-layout-2026-12-05T19-24-38-938Z/HITL_REVIEW.md) passed all hard rules; five followed the reviewed layout/question checks. ClearReview direct used “Would it help…” instead of the selected “How much would it help…”, so the live harness correctly exited 1. All six used helper fallback. A subsequent [two-request helper check](docs/reviews/helper-check-2026-12-05.md) returned HTTP 503 for both inputs; the service reports a retired upstream model. Successful live-helper tailoring remains unverified; controlled fixtures cover the successful-response path. Human acceptance and disposition of the question-style failure are pending. Older cohorts are historical evidence. The [final handoff sweep](docs/FINAL_REVIEW.md) records cleanup checks and outstanding submission steps.

`npm run test:live` creates a new paid, ten-case live batch with synthetic inputs; it is excluded from offline verification. No email is sent.

## Supporting notes

[Original challenge](docs/OBJECTIVE.md) · [Requirements](docs/REQUIREMENTS.md) · [Approach and risks](docs/PLAN_APPROACH.md) · [Contracts and TDD](docs/PLAN_TECHNICAL.md) · [Interview rationale](docs/RATIONALE.md) · [Hypotheses and evidence](docs/EXPERIMENTS.md) · [Agent agreement](AGENTS.md)
