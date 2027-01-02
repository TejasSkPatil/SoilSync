# Source Highlighting Guide

`SourceHighlightComponent` (`frontend/src/app/shared/source-highlight/source-highlight.component.ts`) renders accessible SVG `<g role="button" tabindex="0">` overlays aligned to `(viewportWidth, viewportHeight)`:

- **Visual States**:
  - `active`: `#166534` (solid 2.5px stroke + subtle green tint)
  - `extracted`: `#15803D` (1.75px solid for value, dashed 1.25px for secondary `name`/`unit` roles)
  - `needs_review`: `#D97706` (amber)
  - `invalid`: `#DC2626` (red)
  - `corrected`: `#2563EB` (blue)
- **Keyboard Accessibility**: Each region includes an `aria-label` (e.g., `"View source for Nitrogen, 245 kg/ha, page 2"`) and activates on `click`, `Enter`, or `Space`.
