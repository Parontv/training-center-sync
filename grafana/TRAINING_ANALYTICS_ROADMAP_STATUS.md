# Training Analytics roadmap status

| Phase | Status |
|---|---|
| A: API audit & contracts | Implemented; CI execution for latest commits not returned by the workflow-run connector; local execution was also blocked by unavailable outbound network access |
| A2: bounded complete-window aggregation | Implemented in branch; static checks wired, live schema not validated |
| B: provisional metric catalog | Draft; field semantics await live verification |
| C: normalized training summary and activity pagination | Implemented in branch; contract tests wired |
| D: Grafana panel scaffold | 8 panels mapped to explicit fields and endpoints; panel test corrected, Infinity parsing/import still unverified live; official plugin docs confirm explicit column mappings and the `time` type |
| E: privacy-safe dataset catalog | Implemented; static contract test wired |
| F: Grafana integration validation | Checklist; requires deployed Worker, read token and Grafana datasource access |

## Current checkpoint

- **Branch:** `feat/training-analytics-audit-phase-a`
- **PR:** #11 against `feat/grafana-automated-builder`
- **Latest work:** fixed the panel contract test to distinguish the summary endpoint from the paginated activity endpoint; added explicit Infinity column selectors/types for all eight panels; extended the contract test to require field mappings.
- **Known CI failure investigated:** the previous PR merge CI run failed in `test-dashboard-panels.mjs` because it incorrectly required panel 8 to use the summary API. The test was corrected. The subsequent commit runs have not yet been returned by the GitHub workflow-run connector.
- **Worker syntax sweep:** syntax-checked `src/index.js` and `src/date-validation.js` in the available JS runtime after normalizing module export syntax; both pass.
- **Adjacent regression suites:** inspected two failing legacy workflow runs, updated stale assertions to match the bounded full-range metrics API and the existing progressive dashboard candidate/verified-target structure.
- **CI test syntax sweep:** parsed all 12 relevant contract/regression scripts; found and corrected syntax defects in Phase A, Phase C, and Phase E tests. All 12 now parse successfully.
- **In-tool contract verification:** independently checked the current dashboard JSON against Worker API roots, field selectors, supported column types and endpoints: 36/36 assertions passed in the available execution environment. This is a targeted verification, not a substitute for the repository Node CI run.
- **Phase E completeness:** catalog response now discloses its 500-dataset source cap and exposes truncation flags; regression test and documentation updated.
- **Privacy hardening:** removed sample scalar values from `/dashboard-schema` introspection output and added a static regression check for its authenticated, metadata-only contract.
- **Additional API contract cleanup:** renamed the HR coverage count to `activities_with_avg_hr` (it counts activities, not individual HR samples) and aligned docs/test.
- **Remaining live gate:** Infinity datasource UID/configuration, actual JSON parser/column mapping behavior, bearer-token storage and deployed Worker/D1 schema cannot be validated from repository-only access.
- No Worker deployment, D1 changes or Grafana publishing were performed.
