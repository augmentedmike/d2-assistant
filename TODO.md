# D2 Assistant — Roadmap

This is the public project task list. Completed work is recorded in `CHANGELOG.md`.

## Release follow-up

- [x] Publish `site/` as a free Cloudflare Pages static site at https://d2-assistant.pages.dev/ using a Pages-scoped Wrangler token. Direct uploads avoid granting GitHub repository access; the next site update needs `wrangler pages deploy site --project-name d2-assistant --branch main`.
- [x] Add default-on stable-release auto-updates with background download, signature verification, and user-controlled install/restart; publish signed updater bundles for macOS, Windows, and Linux.
- [x] Split character details into Overview, Items, Skills & stats, and Backups tabs; show bundled classic item icons in character storage and equipment views.
- [x] Show a character's inventory and private stash as item grids; allow selecting individual items to deposit into the shared bank with a verified backup and in-place save update.
- [ ] Pin GitHub Actions to immutable commit SHAs and enable Dependabot for Bun, Cargo, and GitHub Actions.
- [ ] Add recurring secret and dependency vulnerability scans to CI, with an explicit policy for upstream unmaintained/unsound warnings.
- [ ] Verify production CSP and IPC/dialog/image behavior in macOS, Windows, and Linux bundles.
- [x] Start backend refactor by extracting SQLite/settings, bank transfer commands, and inventory-grid placement into focused Rust modules.
- [x] Add Rust unit coverage for item bit parsing, grid placement bounds, and repeatable database initialization; run tests and Clippy in CI.
- [x] Extract bank item display/filter rules into a pure module with focused unit tests.
- [ ] Add sanitized save fixtures and behavior tests for character edits, backup/restore, and bank import/export; add frontend component tests.
- [x] Add a repeatable code-clone metric with an initial 0% duplicate-line baseline (8-line/60-token minimum, 5% CI ceiling).
- [x] Record the engineering standards and measured quality baseline, including complexity hotspots and test limitations.
- [x] Save and restore the selected game-save folder in the app's local settings database, migrating the previous WebView preference.
- [ ] Improve decoding for magical, rare, set, unique, crafted, and runeword item requirements.
- [x] Bundle an initial versioned classic LoD item-data snapshot with documented provenance and patch scope.
- [x] Keep appraisal deterministic and offline using shipped data; make no runtime model, LLM, or network request.
- [x] Add an early post-identification bank appraisal for recognized magic affixes and named unique/set items; compare observed stats with a source range only when the mapping is unambiguous.
- [x] Show the same read-only appraisal data on identified items in the selected character's inventory and private stash without banking them.
- [x] Show read-only appraisal on equipped character items and preserve hover-card access while the game is open.
- [x] Preserve property layers so class-specific skill bonuses can be labeled and matched to the selected character.
- [ ] Add build-aware usefulness and keep/drop guidance, distinct from the item's raw affix roll percentiles.
- [ ] Expand appraisal for automatic/crafted affixes, broader stat mappings, runeword-base eligibility, and meaningful scoring across more item types.
- [ ] Add build-aware gear suggestions from a loaded character's skills, attributes, level, and current equipment; let users choose/correct ambiguous build profiles and explain every recommendation.
- [ ] Add a broader, sanitized fixture set for supported classic save formats.
- [ ] Invite current-release D2R players to help design/validate a separate D2R offline-save adapter and item tables.
- [ ] Design a local item fingerprint/duplicate-screening utility; specify inputs, collision limits, and confidence labels before implementation.
- [ ] Validate installers on real Windows and Linux machines.
- [ ] Capture approved product screenshots and add a short usage demo.
- [ ] Review accessibility, keyboard use, and small-window layouts.
- [ ] Add code signing and notarization if credentials become available.

## Character editing and backup recovery

- [x] Add explicit character item-grid refresh controls and automatically reload the grids after a stale-item transfer is rejected.

- [x] Lock save-changing operations while a Diablo II or D2R process is running; identify the loaded character if a reliable platform signal becomes available.

- [x] Add classic LoD skill trees with current allocations, prerequisites, and unspent points.
- [x] Add locally bundled original classic skill icons to the Character Lab skill trees.
- [x] Add hover/focus skill popovers with the classic in-game description, hard-point limit, allocation, level gate, and prerequisites.
- [x] Show table-calculated current-rank and next-rank skill effects where the bundled classic formula can be evaluated; identify calculations as hard-point-only and do not guess unsupported formulas.
- [x] Allow skill allocation only from unspent earned skill points; permit respec/reallocation of already spent points without increasing the earned total.
- [x] Allow attribute allocation only from unspent earned stat points; permit respec/reallocation of already spent points without increasing the earned total.
- [x] Allow direct target-value entry for attribute points, capped at the character's available earned points.
- [x] Add separate carried (belt/inventory) and stash gold fields with save-format limits and a review before writing.
- [x] Add a local feature flag for classic skill and attribute editing (on by default, switchable off); show a review and require confirmation before any write.
- [x] Back up and validate the selected save before gold edits and bank transfers; update the chosen character in place to avoid duplicate character files.
- [x] Add automatic, versioned character-save backups behind a local setting that defaults on.
- [x] Detect changed saves by SHA-256 on app start, folder refresh, and background checks while the app is open; establish an initial baseline without creating a version and save one verified snapshot only after file contents change.
- [x] Add character backup history with timestamps and verification status; show the newest five by default with an option to expand.
- [x] Add confirmed restore with a verified backup of the current save, atomic write, and post-restore validation.
- [ ] Add local retention controls and disclose backup storage location.
- [ ] Add saved build plans and compare their gear requirements with owned bank items.

## Future platform / product ideas

- [ ] Evaluate Android after the desktop file workflow is stable.
- [ ] Revisit invite-only peer trading for classic LoD offline saves after release; see `MARKETPLACE-PRD.md`.

## Scope guardrails

- D2R recipe reference entries do not imply D2R save support.
- No online character, Battle.net, or in-game automation support is planned.
- Never create an extra character file during a character edit or item transfer. Keep a verified recoverable backup before changing the selected save.
- Never claim offline item transfers are dupe-proof.
