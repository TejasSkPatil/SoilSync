# Evidence Selection Architecture (Phase 12.6)

`EvidenceSelectionService` (`frontend/src/app/features/soil-report/services/evidence-selection.service.ts`) maintains feature-scoped reactive signals for two-way synchronization:

- **Indexed Lookups**: Builds `regionsByReadingId` and `regionByEvidenceId` computed `Map`s whenever sample parameters change, avoiding linear scans on every click.
- **Loop Prevention**: Tracks `SelectionOrigin` (`'field' | 'document' | 'issue_nav' | 'sample_switch' | null`) and performs equality checks before emitting selection updates.
- **Multi-Sample Isolation**: Calling `indexParameters(parameters, sampleId)` on sample switches clears stale selections from the previous sample.
- **Multi-Region Priority**: `selectFromField(readingId)` prefers `role === 'value'` as the primary highlight while still rendering secondary `name` and `unit` regions on the document.
