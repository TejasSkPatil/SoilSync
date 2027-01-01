# Deterministic Agronomy Engine & Eligibility

- **Catalog (`backend/src/modules/agronomy/fertilizers/fertilizer-catalog.js`)**: Defines product grades (`Urea 46-0-0`, `DAP 18-46-0`, `MOP 0-0-60`, `NPK 10:26:26`, `NPK 12:32:16`, `NPK 19:19:19`, plus `pending_review` products `SSP` and `AS`).
- **Eligibility (`backend/src/modules/agronomy/services/eligibility.service.js`)**: Excludes unapproved products (`PENDING_PRODUCT_REVIEW`), missing soil measurements (`MISSING_SOIL_MEASUREMENT`), incompatible chemical bases (`INCOMPATIBLE_CHEMICAL_BASIS`), unsupported crops (`UNSUPPORTED_CROP_CONTEXT`), and incompatible fertigation formulations (`INCOMPATIBLE_IRRIGATION_METHOD`).
- **Balancing (`fertilizer-balancer.js` & `nutrient-credit.js`)**: Prevents nitrogen double-counting between DAP and Urea, prevents pre-sampling fertilizer double-counting, and converts area rates once via `convertArea()`.
