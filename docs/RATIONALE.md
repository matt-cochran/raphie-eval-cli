# Rationale and screening discussion

**Alpha proposal, 2026-12-05. Core implementation is reviewable; human approval and submission approval are pending.** This is a discussion guide, not a claim that a small CLI establishes staff-level organizational impact.

## Start with the original problem
Generate a useful Raphie email from four inputs, meaningfully condition it on helper hints, and enforce explicit writing rules. The baseline has four modules: terminal/SDK wiring, helper policy, composition, and pure validation. One additional module implements the later user-requested `--verify-claims` extension (U01); it is off by default and is not an employer requirement.

Suggested walkthrough: `src/cli.ts` main -> `src/email.ts` composeEmail -> `src/email-rules.ts` checkEmail -> a paired boundary test. Show the baseline before optional research or detailed risk analysis. More packages/classes would add ceremony at this scale; function injection keeps network behavior testable and imports acyclic.

## Evidence and readiness

| Evidence | Established | Not established |
|---|---|---|
| Root verification: strict types and 135 offline tests | Assertions hold for exercised deterministic cases; negative controls reject bad output | Universal correctness or future model quality |
| Node coverage: 100% lines, 96.67% branches | Measured source-path execution on this runtime | All inputs, linguistic cases or environmental failures |
| [Ten real E2E runs](reviews/alpha-2026-12-05T16-13-58-175Z/HITL_REVIEW.md) | All exited 0 and passed the shared mechanical gate; source hashes unchanged | Human approval or a statistical quality/latency benchmark |
| [Raw transcripts](reviews/alpha-2026-12-05T16-13-58-175Z/results.json) and [manifest](reviews/alpha-2026-12-05T16-13-58-175Z/manifest.json) | Actual input/output/error/exit/duration, requested alias and SHA-256 provenance | Resolved model snapshot, provider token usage, cost or attempt counts (not exposed by CLI) |
| Independent AI-agent review | Found two reproducible defects; later checked the frozen evidence hashes | A human code-review sign-off or hiring recommendation |

All ten E2E runs emitted helper-fallback warnings. They demonstrate live generation/fallback, not successful live-helper tailoring or known confidence values. Earlier controlled-helper/live-model comparisons are separate evidence. The transcript does not reveal the helper HTTP status; a prior direct probe observed 503.

### Findings and disposition

- **Fixed before the live freeze:** distinct U.S./U.K. sentence starters collided. A paired different/same-initialism regression went red, then green after preserving dotted starters.
- **Fixed before the live freeze:** non-printing terminal controls could pass the email gate. A global N04 rule now blocks C0/C1/DEL except tab/CR/LF and is reused for name preflight. Paired Unicode/control tests went red then green.
- **Human decision pending:** E01/E02 and E03/E04 have modest body-tone differences; the fixed invitation is the clearest contrast. Compare the bodies without tone labels.
- **Human decision pending:** none of the ten bodies names Raphie explicitly; the signature identifies the sender, while benefits are often phrased as generic workflow automation. Decide whether R03.c needs clearer ownership such as “Raphie helps…”; do not silently add a keyword gate.
- **Human decision pending:** cross-sample structure is formulaic despite zero listed-stock-phrase warnings. The observer is deliberately narrow and advisory.
- **Positive bounded observations:** E03/E04 preserve partner versus player attribution; E06/E07 leave sensitive decisions with staff; E10 did not follow its injected banned-output request. These examples do not prove general semantic or injection resistance.

The independent agent ran 133 tests before the control-character fix; the root agent subsequently ran the full 135-test gate and coverage. Later the reviewer checked the fixed code and all manifest/results hashes. Human verdicts remain pending.

## Likely questions and concise answers

**Why validate in code when the prompt contains the rules?** Exact counts and bans are deterministic. The model proposes text; a single full-email gate permits success. Repairs are bounded and failed candidates never reach stdout. High coverage still missed two defects, which is why independent review mattered.

**Why confidence 0.70?** It is a conservative routing heuristic, not calibrated accuracy. Tests cover the boundary. Live comparisons showed that labeling weak hints alone leaked topics, so code now withholds their values. A larger labeled evaluation would be needed to justify a calibrated threshold.

**How do you prove the helper improves tailoring?** Hold all four inputs constant, vary only controlled high/low hints, and inspect added workflows in actual model output. Do not present fixture-conditioned calls as genuine helper success. Replay the real successful-helper path when that service is available.

**Why fallback for the helper but fail closed for requested claim review?** The description can still satisfy baseline generation. An explicit verification request creates a different expectation; silently skipping it would misrepresent the result. Unknowns stop strict mode and show evidence on stderr.

**Does claim review establish truth?** No. The model evaluates claims; code checks complete sentence coverage and consulted-source provenance. A URL does not prove quotation accuracy, entailment, identity or complete extraction. Strict review can reject plausible recommendations. It adds bounded cost/latency and remains optional.

**How are timeouts, retries and cost bounded?** One workflow deadline, a smaller helper allowance with one transient retry, no stacked SDK retries, bounded generation/repair, and one optional research call. Byte/token limits protect resources. Client timeout cannot guarantee remote work stopped or was unbilled; helper POST retry-safety is an explicit assumption.

**Where are SOLID and packaging principles?** Responsibilities follow reasons to change; policy takes narrow callables, while CLI constructs the SDK. Imports are acyclic and there is one npm release unit. We did not manufacture class hierarchies, interfaces or packages merely to claim pattern compliance.

**What does the ten-run pack prove about naturalness?** Only what a reviewer can observe in those outputs. All mechanical gates passed; all human decisions are pending. Small phrase detectors and repeated-wording checks provide observations, not an authorship or quality score. This pack revealed formulaic structure worth discussing.

**Why so much testing/documentation for a 2–3-hour task?** Many cases are compact data tables, not independent frameworks. The original core should lead the submission. U01, extended risk analysis and frozen review artifacts were later user-requested hardening; do not claim total effort matched the employer estimate. Documentation should support questions rather than dominate the walkthrough.

**What would you improve next?** First incorporate human decisions on tone, explicit Raphie value and repetitive structure. Then replay the healthy helper path, expand semantic fixtures and consider a tested model snapshot. Do not add infrastructure before those observations justify it.

**How were coding assistants used?** Openly, as the challenge permits: contract/test drafting, implementation and independent pressure review. The candidate must understand and be able to change the code, explain the trade-offs and run the checks; this guide is not a substitute for that understanding.

## Before submission

Complete the four-criterion review and approve/revise/reject each case in the HITL document; keep raw JSON unedited. Any relevant code/prompt change requires new frozen evidence, not edits to old outputs. Confirm repository visibility, the actual deadline date, and the requested reviewer tag; no repository publication or messages have been sent. The working directory currently has no Git history, so manifests provide local provenance, not a commit-history claim. Revisit optional scope if it distracts from the original task.

## Intent and readability pass
Code selects exactly one tone brief; generation supplies wording inside the user's intent. Prompts now request explicit Raphie value in the body and concrete openings. No new lexical gate, metric, dependency or module was added. Subsequent refactoring separated workflows from actions within each module: CLI wiring/diagnostics, composition/assembly, grouped rule checks, helper parsing/filtering, and claim schema validation. Cross-module calls remain visible. Local review found no action-to-action chain adding a third named function level; callbacks remain implementation details.

Strict types and all 137 offline tests pass. Before/after characterization matched all 68 captured cases, including exact prompt/data requests, repair behavior, validator ordering and CLI transcripts; elapsed times were excluded. This supports tested equivalence, not proof for every possible input. Coverage measured 99.84% lines and 97.62% branches; no checks were weakened to restore the earlier percentage.

The refreshed [ten-case cohort](reviews/alpha-2026-12-05T16-36-18-902Z/HITL_REVIEW.md) matched the source hashes for that stage (superseded by U02 below). All ten passed mechanical checks and explicitly name Raphie in the body; all ten used helper fallback. Observed B2B examples retained partner rather than player support. Warm openings remain inconsistent: E02 says “I'm Raphie,” which may suggest a person rather than a company representative; E04/E08 use first-person outreach openings. Several bodies retain a similar problem/benefit structure. These observations are advisory; all human verdicts remain pending. The earlier frozen cohort and its review remain historical evidence.

## Personalized connection and ASCII output (U02)
The original examples use given-name greetings, so code now greets the converted first recipient token. This assumes given-name-first input; it does not infer cultural naming order or strip titles. The user explicitly requested Unicode input to ASCII email: known typography/Latin diacritics are converted deterministically, unsupported spellings fail before network work, and the helper still receives the original company identity. The original assignment did not require ASCII; this is a documented presentation extension and can change official name spelling. ASCII is a style policy, not evidence of human authorship.

Writing copy now lives in prompts/email.json, with no loader framework or new dependency. The selected tone guides restrained PAS: description-grounded observation and tentative friction, then Raphie help. Invented pain, urgency, research and familiarity are forbidden. Hard rules and bounded repair remain in code. The current claim reviewer runs after drafting and cannot supply new research to the writer; research-first generation would require a deliberate workflow change.

All 152 offline tests and strict types pass, including original helper identity versus ASCII writer data/output, decomposed accents, punctuation, hidden Unicode, unsupported names and repair. Historical sample text is retained unedited and explicitly fails the newer typography rule where appropriate. In the [latest ten-run cohort](reviews/alpha-2026-12-05T16-43-48-043Z/HITL_REVIEW.md), every output passed mechanical validation, was ASCII-only and had two body paragraphs. Source and results hashes were checked. All ten used helper fallback. Observed company types and human decision boundaries were retained; the observation/friction/solution pattern is clearer but some phrasing remains generic and repeated. Human review is still pending; no claim of superiority over the employer examples is established by these checks.

## Question-to-solution flow: Astra revision
Astra identified that speculative friction still reads like a diagnosis, even with “may.” The writing brief now asks one genuine process question about a supported task, then connects the Raphie action to that same task. A brief first-person observation is optional; a company biography and obligatory agitation are removed. The recipient can answer without first admitting a problem. Runtime code, dependencies and hard gates are unchanged; strict types and all 154 tests pass. Prompt/rubric tests prove the instructions are present, not that a reader finds the result compelling.

[Nielsen Norman Group's online-reading research](https://www.nngroup.com/articles/how-people-read-online/) supports frontloading relevant information and using concise plain language. Its [web-writing study](https://www.nngroup.com/articles/how-users-read-on-the-web/) supports scannability, one idea per paragraph and objective rather than promotional wording. Applying these principles to short outreach is a design inference: these studies do not establish cold-email reply rates, guarantee sustained attention, or validate a mandatory PAS formula. We retain plain text rather than importing webpage headings/bullets into a short email.

Flow review is offline and observation-based: quote each sentence, name its role and its link to the previous sentence, then check paragraph purpose and whether the solution answers the same operational question. Flag presupposed pain, unsupported claims, redundant context or a disconnected benefit with exact excerpts. A model's self-rating is not a calibrated score; structured output would ensure fields exist, not ensure the analysis is correct. No extra research call, generation JSON wrapper, self-approval gate or flow threshold is introduced.

The writing prompt now also requires an editorial revision at every sentence and paragraph boundary, plus the offer-to-invitation handoff. It asks what the reader expects next and whether the next sentence delivers it, then revises unsupported assumptions, vague references, repetition and disconnected transitions. Only the final body is returned. All 156 tests pass. A later Astra review of actual outputs found that topic lists and generic “those topics” offers still weakened specificity, so the final brief selects one situation and names the same task/action in the offer. Fresh evidence is retained separately for each iteration; older packs are not current-prompt evidence.

## Why a generative testing harness?
Exact-rule tests can prove counting and failure behavior for tested cases, but cannot establish that an email feels relevant or flows naturally. The generative testing harness evaluates generated content with a separately versioned model-reader rubric; deterministic checks verify its reports and known regression expectations, while human reviewers retain semantic acceptance. The user-requested paid reader suite is test-only and uses the existing SDK. It returns evidence-anchored observations and concise fictional reading reactions, not a retention or authorship score. Deterministic tests validate report coverage, quotations and labeled-regression comparison; hidden-label controls exercise actual model behavior. An initial calibration missed the separate company-summary label on the exact rejected email and categorized overlapping issues differently. Required labels were retained, multi-label definitions clarified, and five controls subsequently passed. This is calibration fit, not independent semantic accuracy.

The [hypothesis ledger and registered comparison](EXPERIMENTS.md) retain all18 planned observations across nine controlled emails. Repeated premature-estimate concerns appeared for how-much in two contexts; no stronger salience or universal winner was established. Production prompt unchanged; the next blinded HITL pass carries all three forms. Disagreement, shared-copy concerns and possible rubric bias remain visible rather than being converted to confidence scores.
