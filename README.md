# Raphie Outreach CLI

A small TypeScript CLI using the official OpenAI SDK to generate outreach and check the challenge's email rules before printing. It does not send email.

**Implementation verified; final sample HITL and submission approval remain pending.**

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

Edit `prompts/email.json` for writing changes. The first body paragraph contains a company-named observation and a separate question to “you” or “your team”; the second contains the connected Raphie offer, separated by a blank line. Operator-capacity/compliance questions use “How much would it help…”, and partner integration uses “How do you…”. A stable company-based opening cue provides variation, with possible collisions. The live harness checks layout and question choices; these are not additional runtime hard gates or guarantees of natural copy.

## Optional claim review

```sh
npm start --silent -- --verify-claims
```

Adds one bounded web-search review after drafting; it does not provide research to the writer. The selected model must support web search. Incomplete research, uncertain identity or contradicted/unresolved claims block email output. Evidence uses stderr. Code validates sentence coverage and consulted-source provenance; the model interprets evidence. This is not factual certification and can reject reasonable inferences. Default generation performs no web search; `--verify-facts` is not an alias.

## Generative testing harness

Deterministic tests check exact rules and failure behavior. A separate model-reader rubric checks saved copy for relevance, flow, honest pain framing, naturalness and solution fit. It returns quote-backed observations and concise simulated reactions; **human HITL determines editorial acceptance**, including disagreements with the model. Hard challenge rules still apply.

```sh
npm run evaluate
npm run evaluate:reader -- docs/reviews/approved-layout-2026-12-05T18-58-29-624Z/results.json
npm run evaluate:reader -- test/fixtures/reader-calibration.json
```

`evaluate` is an offline, advisory phrase/repetition rubric. `evaluate:reader` makes opt-in paid calls using `OPENAI_API_KEY`; `READER_MODEL` can select the evaluator. It saves raw reports, input snapshots, prompts/model metadata and hashes under `docs/reviews/`. Hidden-label positive/negative controls check the evaluator; missing expected concerns fail the test. One provisional style label remains unresolved and may fail calibration. Model observations do not measure authorship, actual thoughts, readership or conversion. No automatic prompt tuning or approval score is used.

## Verification and review

Checked 2026-12-05: strict types and **195 offline tests**; cases include negative/boundary tables and the real CLI/SDK behind a network-blocking fixture. The final handoff sweep also passed a clean `npm ci` and the six offline rubric tests. Coverage is optional via `npm run coverage`, not proof of correctness.

[Latest six direct/warm CLI emails](docs/reviews/approved-layout-2026-12-05T19-24-38-938Z/HITL_REVIEW.md) passed all hard rules; five followed the reviewed layout/question checks. ClearReview direct used “Would it help…” instead of the selected “How much would it help…”, so the live harness correctly exited 1. No rerun concealed that drift. All six used helper fallback; successful live-helper tailoring remains unverified. Human acceptance and disposition of the question-style failure are pending. Older cohorts are historical evidence. The [final handoff sweep](docs/FINAL_REVIEW.md) records cleanup checks and outstanding submission steps.

`npm run test:live` creates a new paid, ten-case live batch with synthetic inputs; it is excluded from offline verification. No email is sent.

## Supporting notes

[Original challenge](docs/OBJECTIVE.md) · [Requirements](docs/REQUIREMENTS.md) · [Approach and risks](docs/PLAN_APPROACH.md) · [Contracts and TDD](docs/PLAN_TECHNICAL.md) · [Interview rationale](docs/RATIONALE.md) · [Hypotheses and evidence](docs/EXPERIMENTS.md) · [Agent agreement](AGENTS.md)
