# Alpha HITL review

**Human review pending. No generated email has been approved by a person.**

Run: 2026-12-05T19:24:38.938Z; model alias: gpt-6-luna; platform: win32; Node: v24.19.0.
All cases ran the actual CLI with live services. Synthetic companies/recipients only; no email was sent.
Reviewed structure: 5/6; repeated cross-company opening patterns: [].
Mechanical outcomes: 6/6; fallback warnings: 6/6.
A fallback warning does not reveal the HTTP status or confidence. These runs cannot establish helper-tailoring success when fallback occurs.
Raw evidence: [results.json](results.json), [inputs](cases.json), [source hashes and manifest](manifest.json). Keep raw evidence unedited; record human decisions below.

| Case | Purpose | Exit | Mechanical | ms | Human |
|---|---|---:|---|---:|---|
| E01 | Operator/direct; compare tone with E02 | 0 | pass | 8395 | pending |
| E02 | Same operator facts, warm tone | 0 | pass | 7082 | pending |
| E03 | B2B supplier/direct; no player-support attribution | 0 | pass | 3187 | pending |
| E04 | Same B2B facts, warm tone | 0 | pass | 2817 | pending |
| E07 | Compliance supplier; do not promise automated approvals | 0 | pass | 4124 | pending |
| E07W | Same compliance input, warm tone | 0 | pass | 3737 | pending |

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
> What stood out while looking into Riverline Sportsbook was how withdrawal volume and KYC questions shape player support. How much would it help your team if routine questions were answered faster while sensitive reviews stayed with your staff?
> 
> Raphie could automate responses to routine withdrawal and KYC questions, helping resolve player requests faster while leaving account decisions to your team.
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

## E02: Riverline Sportsbook (warm)

Recipient: Jane Doe
Description: A sportsbook operator with high withdrawal volume, KYC questions, promo disputes and game-day support spikes.

> Hi Jane,
> 
> What stood out while looking into Riverline Sportsbook was the mix of withdrawal and KYC questions alongside game-day support spikes. How much would it help if you could handle routine withdrawal questions faster while keeping KYC decisions with your team?
> 
> Raphie could automate responses to routine withdrawal questions, helping players get answers faster and freeing agents to focus on KYC and other sensitive cases.
> 
> Would you have time for a short chat?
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
> I noticed Platform Works answers partner integration questions, where clear guidance can help partners get integrations moving. How do you handle recurring integration questions from partners?
> 
> Raphie could automate answers to routine partner integration questions, helping your team resolve them faster.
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

## E04: Platform Works (warm)

Recipient: Alex Gould
Description: A B2B platform supplier answering partner integration questions. Operator clients handle player withdrawals; Platform Works does not support players.

> Hi Alex,
> 
> I noticed Platform Works answers partner integration questions, where clear guidance can help partners move through setup. How do you handle incoming integration questions from partners?
> 
> Raphie could automate responses to common partner integration questions, helping your team resolve them faster.
> 
> Would you have time for a short chat?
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
> While looking into ClearReview Systems, its work helping operator teams understand document requirements and case status caught my attention. Would it help your team answer those questions consistently?
> 
> Raphie could automate answers about requirements and case status, helping your team resolve operator questions faster.
> 
> Would you be open to a short call?
> 
> Best,
> Raphie

Diagnostics (JSON-escaped): "Recipient name: Company name: Description: Tone (direct/warm): Company helper unavailable or unusable; using description only.\n"
Advisory observations: {"stockPhrases":[],"repeatedPhrases":["requirements and case status"]}

- Claim support: pending
- Tailoring: pending
- Tone: pending
- Clarity: pending
- Human decision: pending (approve / revise / reject)
- Reviewer / date / evidence / notes: 

## E07W: ClearReview Systems (warm)

Recipient: Taylor Chen
Description: A B2B compliance supplier helping operator teams understand document requirements and case status. Human reviewers make KYC and risk decisions.

> Hi Taylor,
> 
> While looking into ClearReview Systems, its work helping operator teams understand document requirements and case status caught my attention. How much would it help your team to automate routine questions about document requirements while keeping KYC and risk decisions with human reviewers?
> 
> Raphie could help answer routine document-requirement questions, giving your team more time for human review.
> 
> Would you have time for a short chat?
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

