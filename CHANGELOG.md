# Changelog

## 1.0.1 — 2027-01-02

- Added DeepSeek Harness `0.4.x` support to `engines.dsh`: `^0.3.0-rc.4 || ^0.4.0-rc.2`.
  The previous range (`^0.3.0-rc.4`) rejects `0.4.0-rc.2`, causing DSH to skip the bundle at startup.
- Re-checked the plugin on DSH Desktop `0.4.0-rc.2`: the sidebar entry renders the current motion library, the `xiaxia-motion` skill and both `xiaxia_motion_*` tools are registered, and the plugin-detail action occupies its slot.
- No source-level API changes were needed: `webServer.register`, `tools.register`, `skills.register`, `slots.register` / `inject` on `sidebar.panellist`, `main` and `plugins.detail.actions`, and `locale.register` keep their signatures. The 0.4 upgrade guides list no breaking change to these surfaces.
- Added a manifest regression test for the install surface and supported host versions.

## 1.0.0 — 2026-12-26

- First public release.
- Left-sidebar motion library panel: search and filter effects, read notes, AI recreation prompts, package README and local source / ZIP paths.
- Optional `xiaxia-motion` Agent skill with `xiaxia_motion_search` and `xiaxia_motion_read`.
- Manual download / update button: first-use shallow clone of the upstream library, then fast-forward `git pull --ff-only` with conflict and dirty-worktree guards.
- Portable default library location (`~/.dsh/xiaxia-motion-library`); no npm runtime dependencies or build scripts.
