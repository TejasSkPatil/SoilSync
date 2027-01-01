# Phase 12 roadmap

**12.1 complete for audit and characterization.** Remote heads checked with git ls-remote. The latest application branch was feature/phase-11-authentication at 555ed420e8922d6572e16a00965239e921b73f7d01900c44a8cf7d22ce569605. Other known remote branches including main were ancestors. Local work uses feature/phase-12-1-architecture-audit. No runtime behavior changed.

Start with the [current diagram and rate trace](../architecture/current-ai-workflow.md), [chemical audit](../testing/extraction-baseline.md), [reuse and security review](../architecture/reusability-audit.md) and [regression matrix](../testing/regression-test-matrix.md). Historical production-readiness claims require reassessment against this branch.

## 12.2 entry requirements and acceptance tests

|Priority|Work and dependency|Completion evidence|
|---|---|---|
|P0|Make quantity approval explicit in recommendations, results, chat, historical views and document templates. Include /api/analyze and /api/agronomy/calculate aliases. Do not rely on model instructions or the current ready count.|A pH-only request, unresolved prior credits, unverified measurements and unsupported rules cannot produce rates or totals anywhere. Existing experimental snapshots remain recognizable without actionable numbers.|
|P0|Prevent reference values, doses, products and ambiguous duplicates from becoming measurements. Require verified sample ownership, resolved basis, fraction, role and compatible units before any calculation.|Cases 05, 07, 09, 10, 12 and 13 cannot silently populate a dose input. Test direct API submission and offline review as well as UI navigation.|
|P1|Define a versioned registry and neutral candidate contract using the [target architecture](../architecture/proposed-hybrid-ai-architecture.md). Review regional terminology and get independent agronomy approval for any rules.|JSON Schema, Zod, Angular, OpenAPI and fixtures agree. Tests cover aliases before bounds, empty results, duplicate sample indices, zero, unknowns, limits, unsupported roles and immutable originals.|
|P1|Wrap the legacy adapter first under the [migration plan](../architecture/provider-migration-plan.md). Retain existing public responses until clients opt in.|Run old and adapted mappings on synthetic inputs, explicitly documenting intended differences. No unconsented provider calls.|
|P1|Bind verified context to owner and revision. Scope temporary handles, redact URL and driver logs, bound multipart fields, AI quotas and processing queues.|Prove cross-owner and expired-revision rejection, deletion, cancellation, sanitized failures and repeat-request behavior. Preserve guest migration.|
|P2|Consolidate service error parsing and duplicated definitions using the [folder plan](../architecture/folder-structure.md). Add CI contract checks and browser regression coverage.|Compare baseline results. Profile memory, queue wait, query plans and requests per analysis before tuning.|
|P3|Consider richer source navigation and user-facing comparison of correction history after evidence identity is reliable.|Usability review across mobile, desktop and supported languages.|

## Later dependencies

1. Evaluate native spans, selective OCR and Nemotron in separate controlled steps. Add multi-table, rotated, low-resolution, handwritten and multilingual page fixtures with manually checked coordinates. Record precision, recall, false assignment and abstention per role and language. No accuracy claim from mocked data.
2. Enable calculations only for independently reviewed rules with dated source, crop and geographic coverage, confirmed area, product composition, prior application credits and mass-balance invariants. Verify agreement across API, PDF and UI before allowing Gemini explanations of approved facts.
3. ML remains optional. Require a permitted dataset, reproducible training, compatibility and held-out evaluation before allowing constrained ranking. Test unavailable and incompatible artifacts without changing eligibility.
4. Before deployment verify consent, provider retention and regional processing, live credentials in a separate approved environment, rollback, workload limits, browser accessibility and CI image builds.

**Readiness** Proceed to contract and safety work. Hold provider cutover and production dosing. The highest risk is an unvalidated rate reaching a farmer, even when marked experimental.
