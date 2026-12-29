# Questionnaire Architecture

```mermaid
flowchart LR
  UI["Angular QuestionRenderer + State"] -->|POST /api/questionnaire/next| Ctrl["QuestionnaireController"]
  Ctrl --> Sel["QuestionSelectorService"]
  Sel --> Rules["DependencyRules (Layer 1 & 2)"]
  Sel --> AI["QuestionnaireAiService (Layer 3)"]
  AI -->|Fallback on error| Rules
  Ctrl -->|POST /complete| Ctx["FarmingContextService + Normalizer"]
```

## Extending the Questionnaire
1. **Add a question:** Add an entry to the relevant `backend/src/modules/questionnaire/question-bank/*.questions.js` file with a unique `id`, `type`, `priority`, and optional declarative `dependencies`.
2. **Add a conditional rule:** Add `dependencies` (`equals`, `notIn`, or `hasAnyOtherThan`) on the dependent question; `pruneObsoleteAnswers()` automatically removes stale answers when parent answers change.
3. **Add a question type:** Add the type to `QuestionRendererComponent` in `frontend/src/app/features/questionnaire/components/question-renderer/`.
