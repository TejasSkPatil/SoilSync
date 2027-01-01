# Document Viewer Usage Guide

`DocumentViewerComponent` (`frontend/src/app/shared/document-viewer/document-viewer.component.ts`) is soil-chemistry-agnostic and can be reused in future report history or preview features:

```html
<app-document-viewer
  [file]="selectedFile"
  [previewUrl]="previewUrl"
  [pageNumber]="currentPage"
  [zoom]="zoom"
  [rotation]="rotation"
  [highlights]="highlightRegions"
  [activeEvidenceId]="activeEvidenceId"
  [activeReadingId]="activeReadingId"
  (pageChanged)="onPageChange($event)"
  (zoomChanged)="zoom = $event"
  (rotationChanged)="rotation = $event"
  (regionSelected)="onRegionSelected($event)"
/>
```

- Supports `PDF` (via `pdfjs-dist`), `JPG`, `JPEG`, and `PNG`.
- Displays a non-blocking fallback message if the original `File` is unavailable (e.g., after a browser refresh).
