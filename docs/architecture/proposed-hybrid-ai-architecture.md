# Proposed hybrid architecture

Design only. The [actual workflow](current-ai-workflow.md) remains in use.

```mermaid
flowchart TD
 U[Upload and provider consent] --> V[Server validation and page limits]
 V --> D{Usable native page text and coordinates}
 D -->|yes| N[Native spans]
 D -->|no or image| O[Bounded OCR with rotation metadata]
 O --> S[Page spans and tables]
 N --> S
 S --> R{Ambiguous layout}
 R -->|yes and consented| A[Nemotron layout adapter]
 R -->|no| M[Node candidate mapping]
 A --> M
 M --> C[Registry and evidence checks]
 C --> F[Angular page highlights and editable rows]
 F --> B[Server verified sample revision]
 B --> Q[Question bank and optional Gemini personalization]
 Q --> G{Supported rules and sufficient context}
 G -->|no| W[Review required without doses]
 G -->|yes| E[Eligible catalog products]
 E --> L[Optional compatible ML ranking]
 L --> K[Deterministic credits, balance and restrictions]
 E -->|no model| K
 K -->|validated| X[Approved facts]
 K -->|unresolved| W
 X --> H[Gemini interpretation and explanation]
 H --> T[Check against facts]
 X --> P[Results and owner scoped snapshots]
 T --> P
 W --> P
 P --> PDF[History, dashboard and PDF]
```

## Domain boundaries

1. Inspect each page once. Use native text with location when readable, OCR only missing regions or pages. Retain page dimensions, origin and rotation transform. Merge overlapping spans by evidence identity. Do not treat disagreements as equivalent. Reject corrupt or over-budget inputs before analysis.
2. Keep the [provider interface](provider-migration-plan.md) separate from chemistry. Resolve candidates against one versioned registry derived from soil-report.constants.js. Each entry defines key, localized labels and aliases, symbol, physical bounds, compatible units, fraction and allowed bases. Generate Angular field definitions and validate them against shared examples. Distinguish measured, reference, dose, product and unknown roles. Preserve unknowns for review. Concentration and area rates require different context. Never assume an oxide basis from the canonical key.
3. Render all candidates for the selected sample, with linked page highlights and explicit conflict resolution. Store a review revision with original evidence, edited fields, user confirmation and registry version. Revalidate edits server-side, scope by owner and invalidate downstream plans on change. Keep raw documents ephemeral by default. Versioned verified storage requires a separately reviewed schema change.
4. Require a supported crop, stage, region, method, area, units, basis, prior inputs and rule provenance as applicable to an approved guideline. Unresolved inputs yield reasons and questions without rates. Validate product eligibility before and after ranking. Only a compatible trained model may reorder eligible products. No model means deterministic ordering with explicit status.
5. Use nutrient-credit.js and fertilizer-balancer.js only after coverage and independent mass-balance checks. Distinguish product mass from nutrient mass. Compute rates once from the verified balance, scale before rounding and publish immutable facts with rule versions. Gemini may explain these facts or ask questions. Reject ungrounded numerical claims. Render the same approved data in results, chat, saved snapshots and PDF. Never upgrade old experimental data on read.

See [placement](folder-structure.md) and [phase gates](../development/phase-12-roadmap.md).
