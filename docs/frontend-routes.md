# Frontend Routes & Guards

| Route | Component | Guard | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `HomeComponent` | None | Landing page, sample preview, FAQs, service status |
| `/upload` | `UploadReportComponent` | None | Drag-and-drop soil report upload & validation |
| `/manual-entry` | `ManualEntryComponent` | None | Reactive form for manual soil parameter entry |
| `/verify` | `VerifyReportComponent` | `verifyGuard` | Review/edit extracted or manual soil parameters |
| `/questionnaire` | `QuestionnaireComponent` | `questionnaireGuard` | 12-step farming questionnaire + Review screen |
| `/results` | `ResultsComponent` | `resultsGuard` | Soil health overview, charts, fertilizer plan |
| `/history` | `HistoryComponent` | None | Searchable, filterable previous reports |
| `/history/:id` | `ReportDetailComponent` | None | Individual report detail view |
| `/about` | `AboutComponent` | None | Project background & scope |
| `/help` | `HelpComponent` | None | Searchable FAQ & parameter guide |
| `/**` | `NotFoundComponent` | None | 404 fallback page |
