# SoilSync recommendation API

## Generate a proposal

Send the confirmed `farmingContext` from `POST /api/questionnaire/complete` to `POST /api/recommendations/generate`. The aliases `POST /api/analyze` and `POST /api/agronomy/calculate` now use the same request and response. Include the crop, area in acres or hectares, location object and at least one verified reading. The backend strips unrecognized fields.

The [result contract](../../contracts/schemas/recommendation-result.schema.json) includes `provenance.selectionSource = gemini`, `explanation.summary`, `explanation.precautions` and `agronomy.fertilizers`. Products include name, grade, timing, method, reason, kgPerHectare, kgPerAcre and totalFieldKg. The status is `experimental` for proposed rates and `needs_review` for a qualitative response. Both have `actionable = false` because no independent agronomic approval occurred.

New reports use `field-plan-v2`. The server checks each `explanation.soilInsights` entry against its verified measurement key and order. Each `explanation.sections` entry has a stable id, a server-supplied title and Gemini text. The PDF includes the same field sections and interpretations. Older snapshots remain readable.

## Ask a follow-up

Send `analysisId` from the response and a trimmed `question` of up to 500 characters to `POST /api/recommendations/chat`. Include the same session cookie and `x-soilsync-request: 1`. Optional `language` accepts Auto, English, Hindi or Marathi. Optional `history` accepts up to four previous question and answer pairs. The server returns `data.answer` with up to 4500 characters. Generation and chat share a limit of 20 requests per IP every 15 minutes. Follow-ups explain the stored proposal without changing its quantities.

## Availability

Use `GET /api/recommendations/capabilities` for configuration flags and `POST /api/recommendations/validate` for input checks. Coverage routes return an empty local list and the Gemini provider. The old guideline lookup endpoint has been retired. See the [OpenAPI contract](../../contracts/openapi/soilsync.yaml) for response codes.
