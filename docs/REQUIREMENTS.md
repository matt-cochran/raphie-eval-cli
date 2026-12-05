# Challenge requirements

OBJECTIVE.md preserves the employer instructions. These vetted IDs identify obligations, not additional features. Technical choices and acceptance scenarios live in PLAN_TECHNICAL.md. References such as R06.f identify the subrequirement; links may target the parent heading.

## R01
Source: Challenge sections 1-2.
- R01.a: Initialize an npm Node.js application.
- R01.b: Prompt for recipient name, company name, short company description, and tone.
- R01.c: Accept direct and warm tones.

## R02
Source: Challenge section 3, OpenAI SDK.
- R02.a: Use the official openai package to generate outreach using the supplied context.

## R03
Source: Challenge section 3, context and required content.
- R03.a: Include recipient and company names.
- R03.b: Explain why the described space is suitable for support automation.
- R03.c: State a clear Raphie value proposition: support workflow automation, resolution time, repetitive ticket deflection, or agent assistance.
- R03.d: Suggest a short call or meeting.
- R03.e: Reflect the chosen tone.

## R04
Source: Challenge sections 4-5.
- R04.a: POST the entered company name as the single JSON field name to the supplied company-analysis endpoint.
- R04.b: Use relevant successful helper hints to tailor company type and support workflows beyond the description alone.
- R04.c: Handle slow responses and occasional 503 errors.

## R05
Source: Challenge section 4, reliability and confidence.
- R05.a: Handle low-confidence hints differently from high-confidence hints.
- R05.b: Document the chosen threshold and reasoning in README or a code comment.

## R06
Source: Challenge section 6.
- R06.a: No em dashes.
- R06.b: No sentence-initial Furthermore or Additionally.
- R06.c: No standalone word fantastic.
- R06.d: At most one exclamation mark in the entire email.
- R06.e: Adjacent sentences must start with different words.
- R06.f: No sentence may exceed 30 words.

## Review and delivery
The employer prioritizes clean, organized code and thoughtful dynamic prompting; the stated effort is 2-3 hours. TypeScript is a project choice compatible with Node.js, not an employer requirement. The examples illustrate tone and tailoring but contain overlong sentences; explicit constraints take precedence. Original GitHub/tagging/deadline instructions remain in OBJECTIVE.md; do not infer the date behind 'today'. Publication and messaging require separate authorization.

## Traceability convention
Use readable test titles such as '[R06.f] rejects a 31-word sentence'. Link test-file header documentation to the relevant heading here when useful; do not annotate every line or maintain a duplicate status table. Requirement IDs describe employer obligations. F-IDs in PLAN_APPROACH.md describe design risks; exit codes, budgets, and assembly are project decisions.

## U01 — Optional claim review (user extension)
Source: user's subsequent request; not an employer requirement.
- U01.a: `--verify-claims` opts into web-backed review; default generation makes no search request. Reject unknown/invalid options; the unreleased `--verify-facts` name is not an alias.
- U01.b: Assess each body sentence as supported, contradicted, unresolved, or not_a_claim; check company identity.
- U01.c: Validate report completeness and source provenance against actual completed web search; supported/contradicted observations need a consulted HTTPS URL and evidence passage.
- U01.d: Contradicted/unresolved claims, uncertain identity, provider failure/refusal, malformed evidence, or missing search block output with exit 1. Print review evidence on stderr, never in the email.
- U01.e: Keep research opt-in and bounded; no confidence percentage, factual-certification promise, automatic redraft, new dependency or unlimited retry.

## U02
Source: later user-directed presentation refinement, not an employer hard rule.
- Accept Unicode input but emit ASCII-only email, including deterministic Latin-name conversion. Preserve original company spelling for the helper POST. Unsupported name conversion fails with an actionable request for ASCII spelling.
- Use the first whitespace-delimited recipient token as the given-name greeting, consistent with the challenge examples; enter the desired given name first.
- Keep writing instructions editable in prompts/email.json. Request two short paragraphs: a required grounded company-named observation and a separate person-directed recognition question about a relevant task trade-off, then Raphie help for that same tension. No invented research, pain or urgency.
- Generated non-ASCII triggers bounded repair; conversion does not bypass the original bans. Semantic relevance and naturalness remain human-review criteria.

U02 evaluation extension: a generative testing harness checks generated content through an opt-in paid simulated-reader review of saved cases, alongside deterministic checks and human acceptance. Observations cover sentence/paragraph/invitation transitions, recognizable evidence-grounded task tensions, and same-task solution fit. A concrete helpful-if question may replace the process question. No authorship, retention or numerical flow guarantee. Deterministic tests validate the harness; labeled semantic calibration and human review assess model observations.

U02 HITL refinement: openings must express writer-perspective curiosity or a grounded tentative observation, not tell the recipient what their business does. Apply to both tones; adding a first-person prefix does not itself establish relevance. Use plain language and the shortest natural question preserving meaning. Do not invent a website visit, research or familiarity to sound personal. Question-form preferences are context-specific human feedback, not a universal default or a new numeric readability gate.

U02 authority: human HITL determines editorial/semantic acceptance and resolves conflicts with simulated preferences. Model reviews surface possible issues and remediation suggestions. Preserve disagreements and human rationale; challenge hard rules remain mandatory.

U02 approved integration supersedes the earlier candidate-only decision: the first body paragraph contains a supported company-named observation and a separate person-directed question; the second contains the connected Raphie offer, separated by a blank line. For reviewed operator-capacity/compliance contexts use “How much would it help…”, and for partner integration use “How do you…”. Vary the opening cue across companies; no forced agreement, invented role or automatic model approval. Solution leads may be “Raphie could…”, “At Raphie, we could…” or “Raphie could help you…”. Human review decides their naturalness.
