# Design rationale and interview walkthrough

The core implements the challenge. Optional claim review (U01), ASCII/presentation refinements and the reader-evaluation harness (U02) were later user requests. They are separated from the baseline; do not claim total effort matched the challenge's 2–3-hour estimate.

## Five-minute walkthrough

Follow `src/cli.ts` main -> `src/company-analysis.ts` analyzeCompany -> `src/email.ts` composeEmail -> `src/email-rules.ts` checkEmail, then a paired boundary test. Show normal use and helper fallback before optional research or experiment history. Each module has a workflow and leaf actions; cross-module calls are explicit. There is one npm package and one runtime dependency, with no classes or framework hierarchy added to demonstrate SOLID.

## Why code and generation have different jobs

The user owns recipient, company context, tone and whether research runs. Code owns confidence routing, deadlines, retries, fixed greeting/invitation/signature, exact checks and the final stdout write. The model proposes wording and semantic observations. The latest human-approved writing brief requires a company-named observation plus a person-directed question in paragraph one and a connected Raphie offer in paragraph two. The test harness checks that layout; runtime hard gates enforce the original bans and the ASCII presentation extension. Prompt inclusion is not proof that the copy feels natural.

A small stable company-hash cue addresses reproduced opener collapse from a prompt-only palette. The model still supplies supported detail. The finite palette can collide, and same-company tone pairs share a cue; it is neither learning nor a confidence score. No cross-run service or state is needed.

## Helper confidence and failure boundaries

The threshold is a conservative eligibility heuristic, not calibrated truth. Tests exercise both sides of the boundary. Earlier controlled-helper/live-model probes showed weak hints leaking through a mere low-confidence label, so their values are now withheld before generation. Compatible trusted hints turn into concrete support-workflow guidance; descriptions, including negation and client attribution, take precedence.

The helper is optional because the description can satisfy baseline generation. Its local failures permit fallback; cancellation and workflow expiry propagate. Generation failures are terminal, invalid copy gets bounded repair, and no failed candidate reaches stdout. Optional claim review fails closed when explicitly requested because silently omitting it would misrepresent the requested behavior. Exact budgets live in PLAN_TECHNICAL.md. Client cancellation cannot guarantee remote work stopped or was unbilled; helper POST retry-safety remains an assumption.

## What optional claim review proves

The model assesses every generated body sentence. Code checks complete ordered coverage and source URLs against actual web-search metadata. A consulted URL does not establish quotation accuracy, entailment, correct company identity or complete extraction. Review runs after drafting, so it cannot supply newly researched facts to the writer. It remains off by default, adds cost/latency and may reject reasonable recommendations. Earlier probes supported a public claim, contradicted an intentionally false one and withheld an email for unresolved inference; these are examples, not factual certification.

## Generative evaluation and human authority

The test-only reader harness complements deterministic tests with quote-backed simulated reactions, grounding, flow, tone, naturalness and solution-fit observations. Expected positive/negative labels are withheld. Code checks report coverage, evidence and labeled regressions; human HITL determines editorial acceptance. A model preference cannot override that judgment or establish that a recipient would agree to a call.

Calibration exposed false positives on qualified goals, omitted overlapping issue labels and a paired judge preferring rejected copy. Failures were retained. Five known controls later passed; a newer provisional positive style control remains disputed rather than being relabeled to force a pass. This is calibration against known cases, not held-out accuracy. The [experiment ledger](EXPERIMENTS.md) retains hypotheses, controlled variants, model disagreement and human decisions. No score certifies naturalness, authorship or reader retention.

[Nielsen Norman Group's research](https://www.nngroup.com/articles/plain-language-experts/) supports plain language and eliminating unnecessary wording. Applying it to these emails is a design inference, not cold-email conversion evidence. Human reviewers preferred different question forms in different contexts; a universal formula was not established.

## Current evidence and limits

The README records the current offline gate. The [latest six-case cohort](reviews/approved-layout-2026-12-05T19-24-38-938Z/HITL_REVIEW.md) passed all hard rules; five followed the reviewed question choices. ClearReview direct used “Would it help…” instead of “How much would it help…”, so the harness exited 1. Human disposition remains pending. All six used helper fallback. A [subsequent helper check](reviews/helper-check-2026-12-05.md) returned 503 twice, reporting a retired upstream model; a successful live-helper example could not be obtained. Controlled fixtures exercise successful helper responses, not real-service availability.

An earlier independent review caught two validator defects: dotted initialisms could collide and terminal controls could pass. Both received failing regressions and fixes. Historical coverage percentages and test counts describe earlier sources, not the current gate. The older 68-case refactor characterization excluded elapsed time; subsequent prompt/presentation changes intentionally changed behavior. The final cleanup sweep records its own checks.

## Before handoff

Implementation, tests and review evidence were pushed to main in b271bc6; the reviewer-documentation follow-up was pushed in 497383c. GitHub confirmed that agould65 has read access to the private repository, with no pending invitation. No invitation was needed or sent during this check. Human copy acceptance remains pending. No reviewer notification or submission email has been sent. Confirm the actual deadline and requested reviewer tag from OBJECTIVE.md.

Be ready to explain and modify the code, reproduce a test and discuss what could be removed. AI assistance is disclosed, as the challenge permits. The candidate owns the result; this guide is not a substitute for understanding it. Next useful work is human copy adjudication and healthy-helper replay, rather than more infrastructure or an automatic tuning loop.
