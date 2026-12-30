# Contributing to SoilSync

Thank you for contributing to SoilSync! Please follow the engineering standards in [AGENTS.md](AGENTS.md).

## Development Workflow

1. Create a feature branch from the latest active development branch (`git checkout -b feat/<short-name>`).
2. Keep frontend feature code in `frontend/src/app/features/*`, backend modules in `backend/src/modules/*`, and external providers in `backend/src/integrations/*`.
3. Never commit `.env` files, API keys, `MONGODB_URI`, or real farmer soil reports.
4. Preserve deterministic agronomic calculations as the sole authority for fertilizer dosages.
5. Run the full validation suite before opening a pull request:
   ```bash
   npm run validate
   ```
6. Use conventional commit messages (`feat:`, `fix:`, `refactor:`, `perf:`, `test:`, `docs:`, `build:`, `ci:`).
