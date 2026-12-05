# Approach: minimal code, maximum utility

Status: implementation present; actual checks and remaining limitations are recorded in ../README.md. The risk register remains design rationale, not a claim that every risk is eliminated.

## Mission
Meet OBJECTIVE.md with a small TypeScript CLI that a reviewer can understand in one reading. Optimize requirement coverage, reliable behavior, and explainable decisions. Line count is a warning signal, not a target: never compress readable code or remove necessary validation to make it shorter.

## Operating concept
Collect inputs; obtain optional helper context; deterministically filter hints; generate a body; assemble greeting, body, invitation, and signature; validate the complete email; repair within a fixed budget; print only a valid result. Helper failure permits conservative fallback. Generation failure produces a clear error.

## Generative testing concept
Use complementary layers: deterministic code enforces exact constraints, a test-only generative harness observes semantic quality in saved outputs, and HITL determines editorial acceptance. Human judgment takes precedence when it conflicts with simulated preferences; simulations are advisory issue-discovery and remediation aids. The harness evaluates the generator's content; it is separate from the generator's own editorial instructions and does not approve production output. Calibrate it with known good/bad cases, including actual rejected copy; keep expected labels hidden and test its reports deterministically. Record hypotheses before comparisons, freeze evidence, retain disagreements and stop at the agreed experimental bound. Model-reader observations are proxies, not measured human behavior. Contracts live in PLAN_TECHNICAL.md; hypotheses and findings live in EXPERIMENTS.md.

## Document ownership
- OBJECTIVE.md: preserved employer requirements; credential redacted. Do not silently modify it.
- REQUIREMENTS.md: vetted employer obligations and canonical R-IDs.
- ../AGENTS.md: agent conduct, scope discipline, and evidence integrity.
- PLAN_APPROACH.md: mission, risk register, trade-offs, and stop rule.
- PLAN_TECHNICAL.md: sole authority for implementation policies and numeric limits.
- ../README.md (created with implementation): actual usage, confidence rationale, sample output, verification results and limitations; no duplicate risk-status ledger.
Explicit user decisions can revise plans; flag any conflict with employer requirements. Higher-priority platform instructions still apply.

## Complexity budget
Four core source modules plus one opt-in claim-review module, one runtime dependency, straightforward functions. The user-requested extension has independent evidence validation; isolating it avoids complicating the ordinary generator. No extra classifier, model-generated confidence, scoring formula, general model-judge pipeline, telemetry service, generic retry framework, alternate generator, or anti-slop dependency. Extraction becomes eligible only after a reproducible failure shows that it improves the baseline enough to justify its cost. Avoid classes, factories, interface-per-function designs, catch-all utilities, and speculative configuration. Keep canonical requirements in REQUIREMENTS.md and contracts/prewritten TDD scenarios in PLAN_TECHNICAL.md; no further planning documents are needed.

## Authoritative risk register
H: can invalidate submission, expose credentials, or violate authorization. M: materially harms usefulness/reviewability. L: limited inconvenience. Likelihood H means structurally expected without a control; M means plausible; L means bounded by a demonstrated control. These are judgments, not measured rates. Controls below are proposed design rationale, not a live status ledger. Record concise actual check results in README; do not claim effectiveness without evidence.

| ID | Failure / cause -> effect | Initial severity / likelihood | Prevention or detection; observable evidence | Remaining limitation |
|---|---|---|---|---|
| F01 | Scope growth, generated boilerplate -> unreadable or unfinished submission | H/H | Four-module budget; map every addition to R01-R06/U01 or a reproduced failure; remove dead paths; final readability/diff review | Human review still needed |
| F02 | Prompt breaks exact rules -> invalid success | H/H | Single complete-email gate and bounded repair; rule fixtures and invalid-output-never-printed test | Parser conventions require review |
| F03 | Guessing, bad extraction, false corroboration -> unsupported personalization | H/M | No generated confidence/classifier; source-aware hint eligibility, unknown allowed, description precedence; contradiction/negation samples | Semantic uncertainty remains Medium |
| F04 | Generic prose or omitted content -> misses central requirement | H/H | Structural assembly, name checks, paired scenario rubric; inspect complete emails, not just prompts | Manual review cannot guarantee future outputs |
| F05 | Schema or quote matching mistaken for truth -> false assurance | H/M | Distinguish valid shape from accurate meaning; do not add observation scoring; adversarial review | Source facts may be wrong |
| F06 | Dependency failure or multiplied retries -> hang/crash | H/M | Per-stage failure policy and one bounded budget; cancellation, call-count, timeout, and fallback tests | External outage can prevent generation |
| F07 | Overrestrictive names or ambiguous counting -> rejects valid input or accepts bad output | H/M | Only justified input restrictions; ordinary Unicode names and sentence boundary fixtures; documented conventions | Hidden evaluator conventions unknown |
| F08 | Duplicate fixed/generated content -> awkward email | M/M | One owner per structural element; no greeting/CTA/signature in generated body; complete-sample review | Model may need repair |
| F09 | Mocks hide SDK/setup/model mismatch -> reviewer cannot run | H/M | Lockfile, declared runtime, fresh install and real model smoke; report exact model tested | Account access may differ |
| F10 | Secret exposure, injection, destructive or unauthorized action -> unsafe submission | H/M | AGENTS boundaries, data separation, sanitized stderr, final tracked-file/history review | Injection defense is incomplete; impact remains High |
| F11 | Fake completion, weakened tests, stale documents -> false readiness | H/H | One policy owner, requirement coverage, actual check evidence and final consistency review | Evidence expires after relevant changes |
| F12 | Cost or submission logistics discovered late -> failed delivery | H/M | Offline tests, bounded opt-in live calls, early repository/deadline checklist; publication separately authorized | Employer judgment is outside control |

## Practical contradiction resolutions
- Exactness versus natural prose: separation of responsibility; code owns structure/rules, model owns contextual wording (F02/F04/F08).
- Reliability versus code/latency: limited action; bounded retry and repair, then explicit fallback or failure (F01/F06).
- Tailoring versus factual safety: separation by evidence source; preserve uncertain/unknown rather than manufacture confidence (F03/F05).
- Verification versus time/cost: preliminary action; offline boundary tests first, small live sample last (F09/F12).
- Traceability versus document sprawl: one owner per policy, one design risk register, concise verification results (F11).

## Review and stopping rule
Established mechanisms: validation gates, runtime guards, cancellation, offline tests. Adapted/unverified here: hint eligibility, segmentation, repair effectiveness. Uncertain: naturalness, source truth, semantic injection resistance, screening outcome.
Stop design iteration when every R-ID has an owner/check, every F-ID has a proportionate control, and no added mechanism lacks a concrete need. Proceed incrementally; do not seek certainty through more documents or LLM judges. Completion requires actual automated, clean-install, live, semantic, and secret-review evidence. Retain residual uncertainty honestly; no guarantee of passing.
