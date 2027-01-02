# Dynamic Verification Form (Phase 12.5)

The verification page (`frontend/src/app/pages/verify-report/verify-report.component.ts`) is composed from modular standalone Angular components inside `frontend/src/app/features/soil-report/components/`:

- `VerificationSummaryComponent`: Displays live counts (`Total Registered`, `Extracted`, `Missing`, `Needs Review`, `Modified / Manual`) and filter tabs (`All Parameters`, `Extracted`, `Missing`, `Needs Review`, `Modified`).
- `SampleSelectorComponent`: Displays multi-sample buttons when an extraction contains multiple samples.
- `ParameterGroupComponent`: Renders registry-driven category sections (`Soil Properties`, `Primary Nutrients`, `Secondary Nutrients`, `Micronutrients`) using `SoilParameterFieldComponent` (with `Clear` and `Restore` actions, accessible labels, chemical symbol, qualifier/basis tags, and inline validation errors).
- `AdditionalParametersComponent`: Displays unrecognized/additional laboratory parameters (e.g., `Silicon`), allows excluding extracted rows, and supports manually adding/removing supplementary parameters.
