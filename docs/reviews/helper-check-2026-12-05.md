# Live helper availability check

Checked 2026-12-05 at 19:30:20 UTC. Two sequential real POST requests used the challenge endpoint, JSON `{ "name": company }`, redirect rejection and a 10-second timeout per request. No transport fixture or OpenAI credential was involved.

| Company | HTTP status | Duration |
|---|---:|---:|
| Riverline Sportsbook | 503 | 339 ms |
| Big Bet Sports | 503 | 140 ms |

Both response bodies reported: `Failed to analyze company go-to-market hints`, followed by an upstream 404 reporting that `claude-sonnet-4-5-20250929` was retired on 2026-11-30. This is the helper's reported cause, not independently verified provider status. The diagnostic is recorded without request identifiers.

No successful live-helper example was obtained. Further immediate retries were not justified by the repeated reported configuration failure. Existing application fallback remains unchanged. Successful-response behavior is covered by controlled tests; these requests do not prove live tailoring. Earlier fallback warnings did not expose their causes and must not be retroactively attributed to this failure.
