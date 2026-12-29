# SoilSync Engineering Standards (`AGENTS.md`)

Permanent engineering, architecture, security, testing, documentation, and Git conventions for all SoilSync development phases.

## General Development Principles
- Inspect existing code before implementing new functionality.
- Reuse existing components, services, models, and utilities.
- Follow DRY, SOLID, and separation-of-concerns principles.
- Prefer simple, maintainable implementations; avoid premature optimization and unnecessary abstraction.
- Avoid duplicating business logic or adding unnecessary dependencies.
- Preserve backward compatibility where practical.
- Use meaningful names, focused single-responsibility functions, and clear public interfaces.
- Avoid deeply nested conditionals, unexplained magic numbers, and hardcoded values.
- Centralize configuration and domain constants.
- Do not leave unfinished TODOs in completed functionality, mix unrelated changes, or silently ignore errors.

## Architecture Principles
- Organize application code by business feature (`frontend/src/app/features/*`, `backend/src/modules/*`).
- Keep global infrastructure (`core/`, `shared/`, `middleware/`, `integrations/`) separate from feature logic.
- Keep reusable UI components separate from feature pages, and domain calculations separate from UI rendering.
- Keep HTTP controllers thin; place business logic inside dedicated services and external provider calls inside `integrations/`.
- Centralize API contracts (`contracts/`) and schema validation.
- Prevent circular dependencies.

## Security Principles
- Never commit credentials, `.env` files, or private farmer data.
- Never expose backend secrets (API keys, `MONGODB_URI`) to the frontend, API responses, or logs.
- Validate all untrusted inputs and AI-generated outputs on the server.
- Treat uploaded documents as untrusted input; verify magic bytes, PDF structure/page limits, and image dimensions.
- Process uploads in bounded memory without saving executable files in public directories.
- Preserve HTTPS and TLS verification, rate limiting, and request size limits.
- Keep dependency lockfiles committed.
- Never silently replace failed live responses with mock or demo data.

## Testing Principles
- Write unit and integration tests for new functionality covering success, failure, and edge cases.
- Run relevant regression tests after changes.
- Verify frontend changes in an actual browser across desktop and mobile viewports.
- Clearly distinguish mocked tests from live API integrations.
- Never claim unexecuted tests have passed or weaken assertions to force a pass.

## Documentation Principles
- Update documentation when behavior, APIs, schemas, or folder structure change.
- Document environment variables without secret values.
- Keep setup and testing instructions reproducible.

## Git Principles
- Inspect `git status` before making changes and preserve unrelated user modifications.
- Use conventional commit messages (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`).
- Review staged changes for secrets or unwanted artifacts before committing.
- Never force-push or merge directly into `main` without review.
