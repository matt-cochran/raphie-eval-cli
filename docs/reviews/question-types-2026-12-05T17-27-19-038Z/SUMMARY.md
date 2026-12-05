# Question-form pressure test: findings and next HITL

**173 offline tests pass. Five live hidden-label calibration regressions pass. All 18 registered reader reports are complete. Human review remains pending.**

Start with [the blinded HITL worksheet](HITL_REVIEW.md) before reading the condition mapping or model findings. These are nine controlled, hand-authored direct-tone emails, not nine new live generations. Each was mechanically validated; no email was sent.

## Evidence-based disposition

| Hypothesis | Observation | Decision |
|---|---|---|
| H10 How much increases value salience | A Platform Works reaction found the proposed benefit clearer; another form also made drafting salient. | No demonstrated advantage; unresolved. |
| H11 How much requests a premature estimate | Both Riverline runs and both ClearReview runs raised an estimate-before-details concern. | Caution supported in those simulated contexts; do not make it a universal default. |
| H12 How currently feels administrative | Riverline's current-process form had no issue label in either run. Both Platform Works helpful-if readings questioned the manual-work premise. | Administrative-tone hypothesis not established; inspect the premise in each form. |
| H13 Reader judgments vary | The same Riverline how-much copy had no issue label in one run and friction/template labels in the other, despite an estimate concern in the first reaction. | Read the actual reactions, not only category counts. No numeric flow score or automatic selection. |

**Production writing prompt left unchanged. All three question forms are carried into HITL.** The consistent how-much concern is asking for a value estimate before the mechanism or scale is clear. It does not prove lower engagement, lower reply rates, or that a reader will stop.

## Example evidence

- Riverline/how-much: “asks me to estimate its value without quantifying the time or effort involved.”
- ClearReview/how-much: “asks for a value estimate without detail.”
- Platform Works/helpful-if: “I am being asked to accept that this describes our current workflow.”
- ClearReview's repeated company-summary/reviewer language was criticized across all six readings. That is shared-copy friction, not a prefix effect.

Each report includes concise fictional first-person reactions after every prose sentence, expectations/delivery at sentence and paragraph boundaries, a closing reaction, exact evidence, pain grounding, inferred friction, naturalness, templated feel, tone and solution fit. These are simulated editorial observations, not private thoughts, human subjects data or authorship detection.

## Evaluator regression controls

The [five fixtures](calibration-cases.json) include the user's exact rejected ClearReview email, a legitimate goal/proposal, a fabricated six-hour loss, a disconnected commission-reply offer and unnatural boilerplate. Expected labels are withheld from the model. Missing required findings and false positives cause an evaluation-test failure.

The [initial failed calibration](calibration-failed.json) caught routing friction but missed the separate business-summary label and classified some overlapping issues differently. Multi-label definitions were clarified; required labels were unchanged. The [subsequent calibration](calibration-passed.json) passed all five controls, including company_biography and unsupported_friction on the user's exact email. This is fit to known controls, not held-out evaluator accuracy.

## Reproducibility and limits

- [Preregistered hypotheses, mapping and decision rule](HYPOTHESES.json); [input trial 1](trial-1.json) and [reversed trial 2](trial-2.json).
- [Raw observations 1](observations-1.json), [raw observations 2](observations-2.json), [combined results](RESULTS.json), [frozen reader brief](reader-prompt.json), [evaluator source](reader-evaluator.ts).
- Input hashes, exact prompt equality and evaluator hashes were verified. All 18 planned calls are retained, with provider model/response/usage metadata. No extra samples were drawn to obtain a preferred result.
- Would/helpful versus how-much holds the if-clause and surrounding copy fixed. The how-currently control changes syntax and pragmatic premise. Two cases share a drafting scenario. The rubric explicitly permits helpful-if wording, which is a possible preference bias.
- Two stateless runs in reversed input order measure repeat observations, not pairwise position-bias removal. One evaluator model and three synthetic direct-tone contexts cannot establish a global optimal prompt.
- Astra independently reviewed the protocol and reports. It noted that proposed agent assistance need not assert that an agent role already exists; some reader objections may be too strict.

For HITL, mark the first phrase that makes you assume an unestablished workflow, estimate a benefit too early, or lose the question-to-solution link. Choose a preferred Q-ID or no preference per company. Record exact words and a short reason; then compare with the model findings.
