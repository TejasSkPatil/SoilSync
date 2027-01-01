# Interactive Document Viewer Architecture (Phase 12.6)

SoilSync's interactive document verification viewer pairs `DocumentViewerComponent` (`frontend/src/app/shared/document-viewer/document-viewer.component.ts`) and `SourceHighlightComponent` (`frontend/src/app/shared/source-highlight/source-highlight.component.ts`) with `EvidenceSelectionService` (`frontend/src/app/features/soil-report/services/evidence-selection.service.ts`).

## Two-Way Synchronization Architecture

```mermaid
flowchart LR
    Field["SoilParameterField<br/>(Focus / View Source)"] -->|readingId| Sel["EvidenceSelectionService<br/>(byReadingId, byEvidenceId)"]
    Sel -->|pageNumber + activeEvidenceId| Viewer["DocumentViewerComponent<br/>(pdfjs-dist / Image)"]
    Viewer -->|viewportWidth, viewportHeight| Overlay["SourceHighlightComponent<br/>(SVG Overlay Layer)"]
    Overlay -->|regionSelected(evidenceId)| Sel
    Sel -->|parameterKey + activeFilter='all'| Form["VerifyReportComponent<br/>(Scroll & Focus Input)"]
```

## Key Properties

- **Zero AI/OCR Calls on Interaction**: All highlighting, zooming, page switching, and rotation operate exclusively on local browser `File`/`Blob` URLs and pre-extracted `SourceEvidence` references.
- **Local Worker Bundling**: `pdfjs-dist@6.5.438` worker (`pdf.worker.min.mjs`) is bundled into `/assets/pdfjs/` via `angular.json` with zero external CDN requests.
- **Resource Cleanup**: Cancels in-flight `RenderTask` instances on rapid navigation and destroys loaded `PDFDocumentProxy` instances in `ngOnDestroy`.
