# Branch Inventory (Phase 17.1)

| Branch | Latest Commit | Integration Status | Conflict vs `main` | Recommended Action |
| --- | --- | --- | --- | --- |
| `main` | `da6abfc` | Base branch (`30` commits behind `c9cf3c8`) | — | Target for controlled fast-forward/PR consolidation in Phase 17.2 |
| `feature/phase-1-initialization` .. `feature/phase-10-production-deployment` | `6cc9fb4` .. `f89796f` | Ancestors of `555ed42` (`origin/feature/phase-11-authentication`) | None | No separate merge needed |
| `feature/phase-11-authentication` | `555ed42` | Ancestor of `c9cf3c8` | None | Contained in `feature/phase-12-8-production-readiness` |
| `feature/phase-12-1` .. `feature/phase-12-7` | `555ed42` | Point to `555ed42`; Phase 12.1–12.8 code committed at `c9cf3c8` | None | Contained in `feature/phase-12-8-production-readiness` |
| `feature/phase-12-8-production-readiness` | `c9cf3c8` | Latest committed consolidation base (Phases 1–12.8) | Clean (`0` conflicts) | Recommended consolidation base commit |
| `feature/phase-16-multilingual-ui-ux` | `c9cf3c8` + uncommitted working tree | Holds all Phase 16 multilingual code locally | Clean | Commit Phase 16 changes in Phase 17.2 before consolidating |
| `feature/phase-13-*`, `14-*`, `15-*` | — | Not present as separate branches | — | Phase 13/14 partially in 12.3/12.8; Phase 15 ML training unimplemented |
