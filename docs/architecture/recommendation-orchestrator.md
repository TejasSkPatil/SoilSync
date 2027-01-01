# Recommendation Orchestrator & Snapshot Control

`backend/src/modules/recommendations/recommendation-orchestrator.js` exposes `generateEvidenceBasedRecommendation()` alongside the legacy `generateUnifiedRecommendation()` flow:

1. **Snapshot Creation (`verified-snapshot.service.js`)**: Computes a canonical SHA-256 `snapshotHash` over `(sampleId, verificationRevision, verifiedParameters, area)`. Changes to field area or verified soil values invalidate prior recommendations via `isRecommendationStale()`.
2. **Deterministic Agronomy (`nutrient-calculation.service.js`)**: Evaluates approved crop rules (`reviewStatus === 'approved'`), withholds missing nutrients or incompatible chemical bases (`P` vs `P2O5`), applies post-sampling nutrient credits (`calculatePreviousApplicationCredits`), and balances DAP -> Urea -> MOP (`balanceFertilizerProducts`).
3. **ML Ranking (`feature-mapping.service.js`, `conflict-resolution.service.js`)**: Calls ML only when features/units/crops are compatible and `modelAvailable === true`; otherwise records `mlStatus: 'model_unavailable'`.
4. **Gemini Explanation (`explanation.service.js`, `recommendation.validator.js`)**: Uses `RECOMMENDATION_EXPLANATION_PROMPT` (zero rate-generation authority) and rejects any response containing unknown `productId`s or unauthorized numerical doses (`kg/ha`, `kg/acre`, `kg`, `bags`), falling back cleanly to `buildDeterministicFallbackExplanation()`.
