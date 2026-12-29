# Agricultural Source Registry

| Source ID | Publisher | Scope | Key Parameters | Review Status |
| :--- | :--- | :--- | :--- | :--- |
| `icar-shc-soil-classification-v1` | ICAR / Soil Health Card Scheme (India) | Soil Test Rating Thresholds | N (<240 / 240–480 / >480 kg/ha), P₂O₅ (<11 / 11–22 / >22 kg/ha), K₂O (<110 / 110–280 / >280 kg/ha), OC (<0.5% / 0.5–0.75% / >0.75%), pH (<6.5 / 6.5–7.5 / >7.5) | Researched |
| `maharashtra-maize-mpkv-v1` | Mahatma Phule Krishi Vidyapeeth (MPKV), Rahuri | Maize (Maharashtra, Kharif/Rabi) | RDF 120:60:40 kg/ha (N:P₂O₅:K₂O) + stage splits | `pending_review` |
| `maharashtra-wheat-mpkv-v1` | Mahatma Phule Krishi Vidyapeeth (MPKV), Rahuri | Irrigated Wheat (Maharashtra, Rabi) | GRDF 120:60:40 kg/ha (N:P₂O₅:K₂O) + basal/CRI split | `pending_review` |

> **Note:** Guidelines marked `pending_review` require formal local agronomist sign-off before releasing actionable production fertilizer quantities (`actionable: false` in `POST /api/agronomy/calculate`).
