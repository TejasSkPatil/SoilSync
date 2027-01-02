# Final SoilSync AI Architecture (Phase 12.7)

SoilSync enforces strict separation of responsibilities across all AI and deterministic layers:

```mermaid
flowchart TD
    Upload["Soil Report Upload"] --> OCR["Open-Source OCR<br/>(text, tables, [0,1] bboxes)"]
    OCR --> Nvidia["NVIDIA Nemotron<br/>(cell selection & structure)"]
    Nvidia --> Verify["Evidence Validation &<br/>Farmer Verification UI"]
    Verify --> Snapshot["Verified Soil Input Snapshot<br/>(SHA-256 snapshotHash)"]
    Snapshot --> Quest["Personalized Questionnaire<br/>(Deterministic + Gemini Wording)"]
    Quest --> Elig["Fertilizer Eligibility Engine<br/>(approved products & basis checks)"]
    Elig --> Calc["Deterministic Agronomy Engine<br/>(credits, DAP/Urea/MOP balance, area)"]
    Calc --> ML["Custom ML Service<br/>(ranking only when model_available)"]
    ML --> Val["Recommendation Safety Validator<br/>(blocks unauthorized doses)"]
    Val --> Gemini["Gemini Explanation & Chat<br/>(prose only, deterministic fallback)"]
```
