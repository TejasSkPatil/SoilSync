# Gemini field recommendations

1. The review page submits the selected verified sample and farm answers to the questionnaire completion endpoint. Angular keeps the resulting context in memory and navigates to Results.
2. Results automatically requests a proposal. The backend validates and limits fields, omits the village and original document, and sends the selected sample, crop, area, district, growing conditions and previous inputs to Gemini. The API key stays on the server.
3. The orchestrator validates structured output, rejects duplicate products and invalid rates, and converts per-hectare estimates to field totals and per-acre equivalents. These checks cannot establish agricultural suitability. The local crop registry, ML predictions and fallback templates play no role in new proposals.
4. A session-scoped handle retains the proposal and its input context for follow-ups. Chat sends the proposal, detailed analysis, field context, current question, reply language and up to four recent exchanges to Gemini. The server treats client history as untrusted context. The browser retains prior messages only while the component is open.
5. The user can save a snapshot and export PDFs without additional model calls. Historical reports retain their original provenance. Legacy calculation fixtures under backend/tests are excluded from the application.

Provider failure leaves the field available for a manual retry. Resetting the analysis clears the pending input and result. See the [API reference](../api/recommendation-api.md).
