# Regression matrix and execution record

Local run on 2026-12-31 against Phase 11 commit 555ed42 plus Phase 12.1 test additions. [Behavior and losses](extraction-baseline.md) describe what these tests characterize. A passing characterization can document an undesirable result.

## Execution

|Root command or check|Before additions|After additions|
|---|---|---|
|npm run test:backend|102 passed, 9 files|120 passed, 10 files|
|npm run test:frontend|21 passed, 11 files|23 passed, 12 files|
|npm run test:ml|3 passed|3 passed, same Starlette/httpx deprecation warning|
|npm run typecheck|Passed|Passed|
|frontend/node_modules/.bin/tsc --noEmit -p frontend/tsconfig.spec.json|Not run|Passed|
|npm run build|Production build passed after allowing font access. Initial bundle 446.17 kB, estimated transfer 110.38 kB.|No application changes. Same build used for browser check.|
|Schema review with Python jsonschema and referencing|12 schema definitions and example passed|14 mapped objects also passed, including the unsupported mapper result. Malformed fixture excluded from output validation and tested for HTTP 422.|
|docker compose config --quiet|Not run|Passed|
|PDF output|Existing integration tests passed|Sample generator produced 5494 bytes using an isolated temporary output directory. Synthetic proposal check below.|
|Lint|No configured lint script or Angular lint target|Not run. Formatting and type checks are separate.|

Initial sandbox trials failed on local socket binding (EPERM) and Google Fonts DNS resolution. Both checks passed on retry with appropriate access. No remaining test failures or newly introduced failures observed. No live Gemini, NVIDIA, OCR, production MongoDB, identity provider, model training, image builds or deployments were exercised. Node v26.4.0 locally differs from Node 22 in CI. The browser smoke check is separate from the automated suites.

## Reproduction

Use the root and package lockfiles with npm ci, npm --prefix backend ci and npm --prefix frontend ci on a fresh checkout. Existing installs were reused here. Create ml-model/.venv with Python 3.11 and install ml-model/requirements.txt there. Supply mongod on PATH with loopback ports 27099 and 27100 available or a disposable test-only MONGODB_TEST_URI. Suites modify test collections. Never use a farmer database. Run the commands above from repository root. Angular may fetch Google Fonts. Tests require no paid key. For the focused suite run `npm --prefix backend test -- tests/extraction-baseline.test.js`.

The backend test reads [fixtures/extraction](../../backend/tests/fixtures/extraction/) in name order. Each JSON includes provider input and expected status plus ordered rows or error code. Supertest sends a real synthetic PDF through Multer and file validation. Vitest mocks the Gemini SDK client. The PDF and its PNG raster represent case 01 only. Other cases vary the controlled reply independently of the uploaded bytes. This measures parsing, mapping and HTTP behavior, without evaluating a model's ability to read those documents.

|ID and input|Current expectation|Future acceptance criterion|
|---|---|---|
|01 standard English|Five core keys, decimal OC, canonical units, extracted|Link every row to evidence|
|02 Hindi|N and OC aliases resolve, needs review|Evaluate Devanagari document recognition separately|
|03 Marathi|pH, P, K resolve|Validate alternate labels and script digits|
|04 missing parameters|Null N present but missing, absent keys listed|Keep absent distinct from unreadable|
|05 missing units|N ambiguous with null unit|No implicit original unit|
|06 multiple samples|Independent N values, pages and indices|Reject ambiguous sample identity and retain drafts|
|07 duplicate measurements|Both returned, second ambiguous|Resolve conflict explicitly|
|08 zero values|Zero remains numeric with warning|Require confirmation, never impute|
|09 reference range columns|Reference row survives alongside measured pH|Separate evidence from readings|
|10 recommendation columns|Recommended N precedes measured N and shares key|Exclude recommendations before field selection|
|11 aliases|EC normalized, OM and OC separate|Present supported additional fields|
|12 oxide and elemental|Same canonical keys, preserved basis, duplicate warnings|Keep bases distinct through review and calculation|
|13 detection limit|Numeric limit plus qualifier, ND and trace invalid|Support censored values without exact substitution|
|14 malformed provider structure|422 INVALID_EXTRACTION_RESPONSE|Maintain fail-closed behavior|
|15 unsupported document|422 UNSUPPORTED_DOCUMENT|Reject unexpected types too|

## Test ownership

- New [backend suite](../../backend/tests/extraction-baseline.test.js) covers the 15 cases plus PNG with claimed PDF MIME, max-size plus one byte (413 before SDK), and review of scientific notation, corrected units and original zero. The suite uses 17 extraction requests under the existing 20-request limiter.
- New [Angular suite](../../frontend/src/app/pages/verify-report/verify-report.component.spec.ts) exercises the real verification component, state and serialization. It checks first-duplicate selection, edits, five-field validation payload, zero restoration, default unit substitution, confirmation reset and draft loss across samples.
- Existing backend/tests/soil-report.test.js covers consent, missing/empty/disguised/corrupt uploads, page limit, PDF/PNG, provider quota, unsupported output and review bounds. health.test.js covers mapped provider errors. frontend/src/app/services/soil-report.service.spec.ts checks mocked transport including failure without demo substitution.
- Existing backend/tests/auth-phase11.test.js and reports-mongodb.test.js cover session restoration, guest migration, independent users, cross-session denial, idempotency, report operations and PDF isolation. questionnaire.test.js, recommendations.test.js and result-chat.test.js cover controlled provider behavior. agronomy.test.js and phase9-audit.test.js include isolated math and legacy fixtures. ml-model/tests/test_health.py exercises FastAPI without a trained model.
- Browser smoke used Chrome headless at 390 and 1440 CSS pixels in separate frames with a local static production server, unauthenticated session response and contracts/examples/extraction-response.json as the upload reply. Select report.pdf at /upload, confirm consent and extract. Both reached /verify with 13 number inputs and no document-level horizontal overflow. This checks navigation and layout only. No committed browser E2E harness was found.
- **P0 reproduction** Call buildFieldResult with one pH reading, a two-acre synthetic farm and a schema-valid synthetic product rate of 100 kg/ha. Pass the experimental, actionable=false snapshot to generateSoilReportPdfBuffer with isDemo=false. Extracted PDF text contained 100 kg/ha, 40.4686 kg/acre and 80.9371 kg total. This isolated renderer experiment used no live provider. Add a negative test for all output channels when the policy changes.

### Repeat offline schema checks

The original Phase 12.1 command used the retired raw Gemini schema. Use the [current schema check](phase-12-2-test-results.md#offline-schema-validation) for the legacy response and new mapper results.
