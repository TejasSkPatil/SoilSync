# Phase 12.2 verification

Run on 2026-12-31 on feature/phase-12-2-unified-extraction-foundation. The starting point was commit 555ed42 plus the uncommitted [Phase 12.1 suite and audit](regression-test-matrix.md). Remote heads were checked again. No newer published application branch was present.

|Check from repository root|12.1|12.2|
|---|---|---|
|npm run test:backend|120|170 passed across 11 files|
|npm run test:frontend|23|27 passed across 12 files|
|npm run test:ml|3|3 passed, existing Starlette/httpx deprecation warning|
|npm run typecheck|Passed|Passed|
|frontend/node_modules/.bin/tsc --noEmit -p frontend/tsconfig.spec.json|Passed|Passed|
|npm run build|446.17 kB initial|Passed, 454.74 kB initial and 111.82 kB estimated transfer|
|JSON Schema|12 schemas|14 schemas, two examples, 14 successful mapped outputs passed|
|docker compose config --quiet|Passed|Passed|
|OpenAPI|—|YAML parsed with 22 paths. No full OpenAPI conformance check.|
|Lint|No target|No configured lint script or Angular target|

All 200 automated tests passed. Existing npm installs and Python 3.11 virtual environment were reused. See the [baseline setup](regression-test-matrix.md#reproduction) for dependencies and isolated MongoDB. Run backend tests with loopback access. The production build requires Google Fonts access in this environment. No paid AI calls, external database validation, live identity provider tests, Docker image builds, OCR or model training were performed.

## Coverage and intentional changes

- backend/tests/unified-extraction.test.js checks registered keys and multilingual aliases, contextual ambiguity, incompatible units, zero, decimal, null, legacy snapshots, mocked providers, aborts, invalid output, coordinate bounds, confidence, compact provenance and consent mismatch. backend/tests/extraction-baseline.test.js still exercises the live HTTP handlers with a mocked SDK. Two new checks cover unsolicited Gemini evidence and malformed JSON.
- All 15 Phase 12.1 cases remain. Case 06 uses a two-page synthetic PDF so page 2 is real. Cases 09 and 10 assert the original non-measurement rows separately in additionalParameters and verify the measured rows independently. Missing units in Angular now assert null before and after restoration. These changes replace historical characterizations of the defects. The initial offline schema harness attempted to validate case 15 as success. It correctly received 422. The current harness checks 13 successful baseline fixtures and the new acceptance fixture. Cases 14 and 15 remain negative HTTP tests.
- frontend/src/app/pages/verify-report/verify-report.component.spec.ts checks normalized display and original spelling after re-entry, sample isolation, preservation of basis and qualifier, evidence references, legacy available rows and stale-state cleanup. services/soil-report.service.spec.ts checks public provider metadata and multipart consent.
- In headless Chrome the production bundle ran at 390 and 1440 CSS pixels. A temporary local harness supplied anonymous session state, a synthetic processor and the [acceptance reply](../../contracts/examples/extraction-result.example.json). Review used the actual backend payload schema and validation function. Questionnaire start used the actual deterministic service. Both widths reached /questionnaire after upload, consent, editing zinc, restoring zero and confirming. There were 13 numeric inputs on /verify and no document-level horizontal overflow. The browser harness was temporary, separate from the committed test suites.

The [acceptance fixture](../../backend/tests/fixtures/acceptance-report.json) retained pH 7.2, available N 245 kg/ha, P2O5 24 kg/ha, zinc 0 mg/kg, organic carbon 0.65% and iron <0.5 mg/kg. DAP was excluded. Potassium and sulphur from the second sample stayed absent in the first. No coordinates or scores were invented. This checks structured input, not document-recognition accuracy.

## Offline schema validation

Run in Bash at repository root with Python jsonschema 4.18+ and referencing available. No network calls are required.

```bash
set -eo pipefail
node --input-type=module <<'JS' | python3 -c '
import json, pathlib, sys, jsonschema
from referencing import Registry, Resource
root = pathlib.Path("contracts/schemas")
schemas = {p.name: json.loads(p.read_text()) for p in root.glob("*.json")}
for schema in schemas.values():
    jsonschema.validators.validator_for(schema).check_schema(schema)
registry = Registry().with_resources((s["$id"], Resource.from_contents(s)) for s in schemas.values())
validator = jsonschema.Draft202012Validator(schemas["extraction-result.schema.json"], registry=registry)
validator.validate(json.loads(pathlib.Path("contracts/examples/extraction-response.json").read_text())["data"])
validator.validate(json.loads(pathlib.Path("contracts/examples/extraction-result.example.json").read_text()))
rows = json.load(sys.stdin)
assert len(rows) == 14
for row in rows:
    validator.validate(row)
print(len(schemas), "schemas, both examples and", len(rows), "mapped outputs passed")
'
import fs from 'node:fs';
import {runExtraction} from './backend/src/modules/soil-report/extraction/extraction-orchestrator.js';
const folder = 'backend/tests/fixtures/extraction/';
const rows = fs.readdirSync(folder).filter(f => f.endsWith('.json') && !/^(14|15)-/.test(f));
const results = [];
const sample = JSON.parse(fs.readFileSync('backend/tests/fixtures/acceptance-report.json'));
const acceptance = await runExtraction({document:{mimeType:'application/pdf',pageCount:1}},
  {name:'synthetic',extract:async()=>({data:sample})});
results.push(acceptance.extraction);
for (const name of rows) {
  const {provider:data} = JSON.parse(fs.readFileSync(folder+name));
  const result = await runExtraction({document:{mimeType:'application/pdf',pageCount:name.startsWith('06-')?2:1}},
    {name:'synthetic',extract:async()=>({data})});
  results.push(result.extraction);
}
console.log(JSON.stringify(results));
JS
```

## Remaining gates

For 12.3, collect permitted multi-page PDFs, scans and images with known page dimensions, orientation, script, cell coordinates and expected sample/role assignments. Define CPU, memory and cancellation budgets before integrating a native reader or OCR. Measure missing values, misassigned columns, evidence accuracy and abstention independently. Future 12.5 layout work needs reviewed table and handwriting cases, provider consent, bounded payloads and cross-provider comparisons. No live extraction accuracy or production dosing readiness follows from these tests. The [prior rate audit](../architecture/current-ai-workflow.md#quantity-authority-and-agronomy) still applies.
