# Unsupported Scenarios & Safeguards

SoilSync withholds numerical fertilizer doses and returns structured `partial`, `unsupported_crop`, or `insufficient_data` statuses in the following cases:

1. **Missing Approved Agronomic Rule**: Returns `unsupported_crop` or `insufficient_data` without inventing crop nutrient standards. (Real-world Maharashtra crop rules require agronomist sign-off.)
2. **Missing Soil Nutrients**: Missing phosphorus/potassium/nitrogen values are excluded (`MISSING_SOIL_MEASUREMENT`) and never replaced with zero or estimates.
3. **Incompatible Chemical Basis**: Elemental `P` is not treated as `P2O5` (`INCOMPATIBLE_CHEMICAL_BASIS`).
4. **Pending-Review Fertilizers**: Products with `reviewStatus !== 'approved'` are excluded (`PENDING_PRODUCT_REVIEW`).
5. **Missing Field Area**: Positive area and unit are required before computing field totals.
