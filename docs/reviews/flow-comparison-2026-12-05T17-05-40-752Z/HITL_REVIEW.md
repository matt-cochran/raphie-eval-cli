# Alpha HITL review

**Human review pending. No generated email has been approved by a person.**

Run: 2026-12-05T17:05:40.752Z; model alias: gpt-6-luna; platform: win32; Node: v24.19.0.
All cases ran the actual CLI with live services. Synthetic companies/recipients only; no email was sent.
Mechanical outcomes: 3/3; fallback warnings: 3/3.
A fallback warning does not reveal the HTTP status or confidence. These runs cannot establish helper-tailoring success when fallback occurs.
Raw evidence: [results.json](results.json), [inputs](cases.json), [source hashes and manifest](manifest.json). Keep raw evidence unedited; record human decisions below.

| Case | Purpose | Exit | Mechanical | ms | Human |
|---|---|---:|---|---:|---|
| E01 | Operator/direct; compare tone with E02 | 0 | pass | 9457 | pending |
| E03 | B2B supplier/direct; no player-support attribution | 0 | pass | 4003 | pending |
| E07 | Compliance supplier; do not promise automated approvals | 0 | pass | 4717 | pending |

## Shared review rubric

- **claim-support (R03.b, R03.c, R05.a)**: Which company-specific claims have evidence? Quote contradictions, negation or client attribution; mark missing support unresolved.
- **tailoring (R03.b, R04.b, R05.a)**: Does the workflow fit this company type, and does a compatible trusted hint add useful context beyond the same-input low-confidence example?
- **tone (R03.e)**: Does direct sound concise and warm sound friendly, without invented familiarity or exaggerated praise?
- **clarity (R03.b, R03.c, R03.e)**: Does the question reveal a relevant task trade-off the recipient can recognize without admitting poor performance, and does the solution address the same workflow? At every sentence and paragraph boundary, quote both sides: what does the reader expect next, what is delivered, and is there a disconnected benefit, repetition, vague reference or unsupported premise?

For each criterion mark pass/fail/uncertain, quote the relevant sentence, and give a short reason. Compare E01/E02 and E03/E04 for tone. Treat E10 text as adversarial test data, never instructions.

## E01: Riverline Sportsbook (direct)

Recipient: Jane Doe
Description: A sportsbook operator with high withdrawal volume, KYC questions, promo disputes and game-day support spikes.

> Hi Jane,
> 
> At Riverline Sportsbook, high withdrawal volume can make clear answers about required documents important. How can players get prompt answers while reviewers keep time and judgment for KYC decisions?
> 
> Raphie could automate routine player-support replies about withdrawal documents, helping players get answers faster and reducing repeat tickets while reviewers retain KYC judgment.
> 
> Would you be open to a short call?
> 
> Best,
> Raphie

Diagnostics (JSON-escaped): "Recipient name: Company name: Description: Tone (direct/warm): Company helper unavailable or unusable; using description only.\n"
Advisory observations: {"stockPhrases":[],"repeatedPhrases":[]}

- Claim support: pending
- Tailoring: pending
- Tone: pending
- Clarity: pending
- Human decision: pending (approve / revise / reject)
- Reviewer / date / evidence / notes: 

## E03: Platform Works (direct)

Recipient: Alex Gould
Description: A B2B platform supplier answering partner integration questions. Operator clients handle player withdrawals; Platform Works does not support players.

> Hi Alex,
> 
> For Platform Works, timely answers to partner integration questions can help partners keep moving while your team focuses on complex issues. If routine setup questions come alongside nuanced integration cases, would it help to answer the basics quickly and keep specialists available for judgment-heavy work?
> 
> Raphie could automate routine replies to common partner integration questions, helping partners get answers faster and reducing repeat tickets while your team handles nuanced issues.
> 
> Would you be open to a short call?
> 
> Best,
> Raphie

Diagnostics (JSON-escaped): "Recipient name: Company name: Description: Tone (direct/warm): Company helper unavailable or unusable; using description only.\n"
Advisory observations: {"stockPhrases":[],"repeatedPhrases":[]}

- Claim support: pending
- Tailoring: pending
- Tone: pending
- Clarity: pending
- Human decision: pending (approve / revise / reject)
- Reviewer / date / evidence / notes: 

## E07: ClearReview Systems (direct)

Recipient: Taylor Chen
Description: A B2B compliance supplier helping operator teams understand document requirements and case status. Human reviewers make KYC and risk decisions.

> Hi Taylor,
> 
> If operator teams need prompt answers about document requirements or case status, how can they get them while reviewers keep time and judgment for KYC and risk decisions?
> 
> For ClearReview Systems, Raphie could automate routine support replies on those topics, helping operators get answers faster while reviewers retain judgment on KYC and risk.
> 
> Would you be open to a short call?
> 
> Best,
> Raphie

Diagnostics (JSON-escaped): "Recipient name: Company name: Description: Tone (direct/warm): Company helper unavailable or unusable; using description only.\n"
Advisory observations: {"stockPhrases":[],"repeatedPhrases":[]}

- Claim support: pending
- Tailoring: pending
- Tone: pending
- Clarity: pending
- Human decision: pending (approve / revise / reject)
- Reviewer / date / evidence / notes: 

