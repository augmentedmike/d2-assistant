# Changelog

## Unreleased

## 0.5.0 — 2026-12-07

- Added the Crafting tab: build offline test gear from any classic weapon, armor, or jewelry base with normal, magic, or rare quality, magic affixes, specific skill bonuses (for example +3 Fire Ball), sockets, and an ethereal toggle. Crafted records are validated by an encode/decode round trip, stored in the shared bank with full item data, and labeled as crafted test items.
- Added skill bonuses to crafted items through `item_singleskill` stats, with validation for unknown skills, level bounds, and duplicates.
- Consolidated every dropdown into one fuzzy-search select component, with keyboard navigation, across the bank filters, runeword filters, and the crafting screen.
- Named skill-tab affixes by their real tab (Fire Skills, Curses, Warcries, …) and added every tab to the affix filter.
- Named single-skill lines by skill (for example +3 to Fire Ball) and kept the skill id in stored metadata so search and display stay accurate.
- Fixed set-item appraisal metadata by reading the base code from SetItems.txt's `item` column.
- Recognized classic skull codes (skc/skf/sku/skl/skz) as gems.
- Added a dedicated crafting guide page to the product site and updated the main page feature list and metadata.
- The GitHub star prompt now appears on every fourth app open until the star is acknowledged; Later resets the counter. Scoped the opener URL permission and allowed window close so its buttons work.
- Expanded automated coverage across the TypeScript presentation/filter logic and the Rust parsers, bank, database, and Tauri command layer, including a mock-runtime harness that redirects app data to temp directories.

## 0.4.1 — 2026-12-05

- Fixed set-item appraisal metadata: the base item code now resolves from SetItems.txt's `item` column instead of only `code`.
- Recognized classic skull codes (skc/skf/sku/skl/skz) as gems in the frontend gem helpers.
- Expanded automated test coverage across the TypeScript presentation/filter logic and the Rust parsers, bank, database, and Tauri command layer, including a mock-runtime test harness that redirects app data to temp directories.

## 0.4.0 — 2026-12-04

- Hid the explainer-video section on the product site until the finished video is available.
- Expanded every in-app runeword card into a visible before/recipe/after view with base constraints, numbered rune order, required level, carried base-stat context, and the full bonus list.
- Clarified that D2 Assistant is intended to run on the same computer as original Diablo II/LoD and reads that computer's local saves. Removed duplicated-looking step numbering and added a contribution-guidelines link in the product-site footer.
- Updated contributor guidance to call for useful, focused agent PRs with relevant tests and validation evidence.
- Published the corrected setup copy and contribution link to the product site and verified the live page response.
- Added the live product/help site URL to the README.
- Capped versioned character-save history at the newest 20 versions per save path and pruned older app-managed snapshots automatically after a new backup is recorded.
- Added selected-item deletion for shared-bank records and character inventory/private stashes. Character deletions are guarded while Diablo II is running, validate the selected item fingerprints, and create a verified backup before editing the save. Duplicate-blocked deposits now explain how to delete the still-selected item.
- Reinstated the game-running lock for transfers into and out of character saves after live-session testing showed Diablo II could overwrite those edits on logout.
- Added a visible item-detail popover example to the character-storage illustration on the product site.
- Replaced the sparse, unbalanced character-storage screenshot on the product site with a responsive, clearly labeled inventory/stash illustration using classic item sprites. Updated the Stealth runeword example to show the base item, ordered rune sockets, preserved base stats, level requirement, and completed bonuses.
- Improved product-site SEO with canonical/Open Graph/Twitter metadata, SoftwareApplication structured data, and a sitemap referenced from robots.txt. Fixed responsive hero-logo distortion, added keyboard focus indicators, and increased mobile menu touch targets.
- Added a footer credit linking to AugmentedMike's GitHub profile.
- Added mobile-sized WebP variants and responsive `srcset` sources for the emblem and screenshots, plus a compact favicon; preserved PNG/JPEG fallbacks. The mobile emblem no longer stretches vertically.
- Removed the inline width style from the appraisal preview so it complies with the site's Content Security Policy.
- Added a responsive, no-build static product/help site in `site/` with feature explanations, quick-start safety guidance, real app screenshots, and links to downloads, contributions, and GitHub stars. It clearly limits this release to original Diablo II/LoD and describes Resurrected support as future work.
- Added an app-exit GitHub star prompt with Star on GitHub, Later, and Cancel actions. The prompt only records a star after the user confirms it; Later prompts again at the next app close.
- Added the Tauri opener plugin to launch the repository from the native app.
- Highlighted visual skill descriptions, prerequisites, and rank effects alongside respec and point reallocation on the product site.
- Added a visible refresh control to the character inventory and private-stash grids. If a transfer finds that a selected item changed since loading, the app refreshes both grids and asks the user to reselect from current save data.

## 0.3.4 — 2026-11-29

- Included the signed macOS `.app.tar.gz` updater bundles in release builds so the published update manifest covers both Apple Silicon and Intel Macs.

## 0.3.3 — 2026-11-29

- Added signed stable-release auto-updates: enabled by default, checked and downloaded in the background, with an install-and-restart prompt controlled from Features.
- Configured Tauri's updater for GitHub Releases and moved the update-signing private key into a GitHub Actions secret.
- Changed skill and attribute editing to save automatically after a brief pause, with verified backups and validation before each write.

## 0.3.2 — 2026-11-29

- Prevented the Windows game-status guard from flashing a console window on every refresh; reduced UI-only polling to five seconds while retaining an authoritative backend check before writes.
- Made the save-folder dialog start at the current selection and display its native title, with errors surfaced in the app.

## 0.3.1 — 2026-11-28

- Fixed small, medium, and large charm icons to use the item's actual randomly selected classic inventory graphic.
- Added read-only appraisal details to identified items in character inventory and private-stash hover cards, without requiring bank transfer.
- Included equipped items in direct character appraisal and identify class-specific skill bonuses that match the selected character.
- Removed the browser's native item-title tooltip so it no longer covers the custom item detail card.
- Expanded character item hover cards to fit the viewport and scroll when item details exceed the available height.

## 0.3.0 — 2026-11-28

- Added a Git-ignored local marketing workspace for project pitches, community outreach, and contributor/tester recruitment.
- Repositioned the README and v0.2.0 release copy around replacing the GoMule/ATMA/character-editor shuffle with one searchable offline workspace.
- Added an early offline appraisal preview for identified bank items: recognized magic affixes and named unique/set items, observed rolls, and source ranges/percentiles only where their mapping is unambiguous. Unidentified hidden stats remain undisclosed; full affix coverage, base evaluation, and gear suggestions remain planned.
- Required appraisal and gear suggestions to use shipped, versioned local data and deterministic rules with no runtime model/LLM or network dependency.
- Fixed skill-point reallocation so prerequisite skills with invested dependents can be reduced to one point; only removing the final required point is blocked.
- Added current-rank and next-rank skill effects to hover cards using locally bundled classic formulas, including Bone Armor absorption and Bone Wall/Bone Prison synergies.
- Resolved formula synergies through class skill IDs and allocated hard points; unsupported formulas remain uncalculated instead of guessed.
- Kept observed appraisal values outside a source range unscored instead of clamping them to a misleading percentile.

## 0.2.0 — 2026-11-27

- Locked character and stash file writes while Diablo II or D2R is running, with a visible read-only state and backend process checks; the game does not reliably expose which character is loaded, so the guard covers all saves.
- Expanded the README into a complete shipped-feature inventory and added an employer-facing engineering case study grounded in the repository's safeguards, quality harness, and Git history.
- Added a manual Windows/Linux installer validation workflow that uploads short-lived artifacts without publishing a release.
- Added a release command that updates version metadata, runs project quality gates, and commits, tags, and pushes a release; GitHub installer builds now wait for the same reusable quality workflow.
- Fixed bank searches to match terms at word boundaries, preventing `Mage` from matching `Damage`.
- Added a searchable affix filter to the bank and made affix text searchable in the main query, including short prefixes.
- Added a timed explainer video script with voiceover, shot directions, and footage accuracy safeguards.
- Fixed concatenated item stat labels across bank and character item details, including older stored records; skill bonuses resolve numeric layers to skill names.
- Fixed character-to-bank source keys for identical seed-zero items; batch deposits now skip only repeated nonzero fingerprints and move the rest, and the bank has a review utility for removing selected duplicate records.
- Corrected the vertical orientation of all classic item sprites and their DC6 conversion path; character-to-bank deposits now refresh the save data while preserving the current character subtab.
- Added hover and keyboard-focus detail cards to character inventory and private-stash items, including parsed quality, status, item level, socket contents, and decoded item, set, and runeword stats.
- Ordered character tabs as Overview, Skills & stats, Items, and Backups.
- Replaced one-point attribute plus/minus clicking with direct target-value fields, capped by the character's earned stat points.
- Changed bank search to update on each keystroke and match short terms at item-name/code word boundaries; added regression coverage for `tir`, `tal`, `eth`, item codes, and the “Crystal Sword” false match.
- Added dedicated character tabs for Overview, Items, Skills & stats, and Backups; the character view now uses more of the available width and keeps skill editing and backup history out of the overview.
- Reworked the global header into separate responsive navigation and page-action rows, and kept skill and attribute summaries stacked until there is enough room for two columns.
- Added 470 transparent classic inventory sprite PNGs with a version 96 item-code mapping. Bank cards, character inventory/stash boxes, and equipped-item rows now show the original item art. Documented game-art ownership and conversion inputs in `docs/ITEM-ICONS.md`.
- Kept storage grids close to the source sprites' native 28px cell size instead of stretching them across the full pane; removed forced pixelated enlargement.
- Added character inventory and private stash grids with per-item selection and selective moves into the shared bank. Deposits create a verified versioned backup, remove only selected records from the original save in place, validate the result, and check nonzero item seeds against the bank to avoid duplicate transfers.
- Made available bank items the default view and marked transferred history records as unavailable.
- Hardened the Tauri WebView with a restrictive production CSP, a separate localhost-only Vite development CSP, and prototype freezing. Removed unused Tauri SQL/log plugins and the unneeded SQL frontend permission. Upgraded rusqlite to 0.41.1 to resolve the bundled SQLite memory-disclosure advisory; documented the full security review and remaining upstream/release hardening items in `docs/SECURITY-REVIEW.md`.
- Refactored Rust persistence and bank transfer commands out of the Tauri entry module, extracted grid placement into a dedicated module, and removed unused parser fields/helpers.
- Extracted bank item metadata, attributes, compatibility, filtering, and gold validation from the main React component into tested pure functions; metadata is parsed once per bank refresh and reused by filters and cards.
- Added frontend tests for bank item presentation, compatibility, filtering, and gold caps plus Rust unit coverage for item bit parsing, labels/classification, grid placement boundaries, setting validation, and idempotent DB setup. CI now runs frontend/Rust tests, formatting, Clippy with warnings denied, clone detection, and reports function complexity.
- Added `docs/ENGINEERING-STANDARDS.md` to record the quality gates, baseline metrics, coverage limits, and remaining high-risk test gaps.
- Added all 210 classic skill tree icons, mapped from game data, to the Character Lab and documented the Blizzard artwork rights separately from the project license.
- Fixed the icon palette and asset output path so the bundled skill icons render with their original colors instead of corrupted colors.
- Persisted the selected game-save folder in the app's local SQLite settings, with one-time migration from the old WebView setting.
- Added classic LoD skill trees and skill/attribute editing with class starting values, skill-level gates, prerequisites, point conservation, respec-all, pre-write backups, validated in-place saves for version 96 characters, and a local Features toggle enabled by default.
- Changed character gold controls to inline editable carried/stash values with automatic caps and per-value Max out buttons.
- Changed gold editing to update the selected save in place after creating a verified versioned backup; no extra character file is created.
- Changed bank transfers to update the selected character file in place after creating a verified pre-change backup.
- Added separate carried (belt/inventory) and personal stash gold editing for classic LoD version 96 saves, with level/stash caps and a review prompt.
- Added default-on, local versioned character-save backups with 30-second background change detection. The first scan records a baseline without creating a version; the first observation only records a baseline, and a version is created only after contents change. Backup history shows the latest five first, with an option to expand.
- Added confirmed backup restore; the current save is preserved and the restored save is validated.

## 0.1.0 — Initial desktop release

- Added an offline character library and character overview for original Diablo II / Lord of Destruction saves.
- Added a local item bank with search, combined filters, persistent selection, and bulk transfers.
- Added supported version 96 `.d2x` stash import with byte-verified backup creation.
- Added `_d2a` character-save exports, prior-output backups, and save validation; original character files remain untouched.
- Added known class/level compatibility checks and explicit unknown states.
- Added offline runeword recipe browsing with ordered runes, base types, sockets, effects, and game availability labels.
- Added a local feature-set preference that hides D2R/Reign recipe references by default; this does not enable D2R save support.
- Added contribution guidance welcoming high-quality human- and agent-authored patches, plus GitHub Discussions voting for feature proposals.
- Added native macOS, Windows, and Linux build/release automation, the red-and-steel logo/icon set, and a Diablo-inspired ember palette. Installers are unsigned.
- Added an opt-in Features screen for extended recipe rulesets.

## Development history

See the repository history for earlier implementation work. Private save files, machine paths, and internal handoff notes are intentionally excluded from the public repository.
