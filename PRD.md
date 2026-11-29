# D2 Assistant — Product Requirements

## Product

D2 Assistant is a local desktop item bank and transfer helper for offline characters in original Diablo II and Lord of Destruction. It prioritizes searchable bulk item management and safe save-file handling.

## Supported scope

- Original Diablo II / Lord of Destruction offline character saves.
- Version 96 `.d2x` stash item records for import.
- Local bank storage; no account, cloud sync, or game-server connection.
- D2R and Reign of the Warlock runeword data is optional reference content only. D2R save parsing and transfer are out of scope.
- No online characters, Battle.net integration, botting, or in-game automation.
- Android is a future feasibility item, not a supported platform.

## Core release features

1. Scan a user-selected local save folder and show character details.
2. Persist the selected save-folder path in app-local settings on disk and restore it at startup; a scan failure must not clear the saved path.
3. Back up and import items from supported stashes into a searchable local bank.
4. Filter by item type, rarity, class/level requirements, sockets, and transfer status.
5. Keep multi-selection while refining filters and transfer selected items to a chosen character inventory or personal stash.
6. Show each character's 10×4 carried inventory and 6×8 private stash as item grids; let users select individual item boxes and move only those items into the shared bank.
7. Back up the selected character save before any edit or item transfer, update that save in place, and validate the result to avoid generating duplicate character files.
8. Browse offline runeword recipes with ordered runes, sockets, valid bases, effects, and availability labels.
9. Let users opt into or out of optional feature sets locally through the Features screen. Extended D2R/Reign recipe references are off by default; safety behavior cannot be disabled.

## Safety requirements

- Show the selected source path and explain that a full stash import creates a verified backup and empties the selected stash after import.
- Character-to-bank deposits are selective: show inventory/stash grids, move only explicitly selected items, create a verified versioned backup, validate the updated save, and update the character in place.
- Gold edits and bank item transfers update the selected character save in place only after a verified backup. Restoring a backup requires confirmation and creates a verified pre-restore backup.
- Back up an existing app-generated file before replacing it.
- Validate generated saves before reporting success.
- Clearly show unknown item requirements instead of guessing.
- Never claim offline item ownership or uniqueness is verified. A user can restore or copy a previous save outside the app.

## Feature proposals and contributions

- Use GitHub Discussions for feature ideas and voting. Votes guide prioritization; the maintainer decides based on quality, safety, game compatibility, and maintenance cost.
- Welcome contributions from people and coding agents under the same quality bar. See `CONTRIBUTING.md`.
- Optional features are registered as local feature flags with a description, default state, and compatibility notes.

## Character backup history and restore

- Automatic versioned character-save backups default on.
- On app start, character-folder refresh, and every 30 seconds while the app is open, track selected `.d2s` saves by SHA-256. Establish a baseline without creating a version; create one timestamped, checksum-verified version only after file contents change. Repeated scans of unchanged saves create no versions.
- Create a verified pre-change backup before every app operation that writes or restores a character save.
- Show each character's backup history with timestamp, file size, and verification status; initially display the five newest versions and let users expand the list.
- Let users preview and restore a selected version with a clear confirmation. Before restoring over a save, preserve the current version, write atomically, and validate the restored save.
- Let users disable automatic versioned backups in local settings while keeping pre-restore safety backups mandatory.
- Keep snapshots local, provide a clear backup folder location, and document storage use and retention controls.

## Future work

- Add an optional auto-update setting for stable releases. Check signed update metadata from the project's release channel, select only a compatible OS/architecture build, show the version and release notes, and ask before applying an update. Do not silently install unsigned or prerelease builds. Respect platform package-manager ownership and clearly explain Linux formats that cannot self-update.
- Improve item-property and requirement decoding.
- Add user-controlled experimental feature sets.
- Invite community contributors with current D2R installs to design and validate separate D2R offline-save support.
- Explore a local item fingerprint and duplicate-screening utility for item data users provide, with confidence and false-positive limits shown.
- Assess Android only after desktop save workflows are stable.
- Keep the peer-to-peer offline LoD marketplace deferred under `MARKETPLACE-PRD.md`.

## Current editor — character gold

- Provide separate edit fields for carried gold (belt/inventory) and personal stash gold.
- Enforce the classic LoD limits: carried gold is capped by character level and stash gold at 2,500,000.
- Review the requested amounts and confirm before writing the selected save in place; create a verified versioned backup first.

## Current editor — skills and attributes

- Show the seven classic LoD skill trees with current hard-point levels, skill requirements, and prerequisites.
- Show each skill's locally bundled classic in-game description, current-rank and next-rank formula-backed effects, and allocation details in a hover/focus popover. Calculations must use shipped classic table data, show hard-point assumptions, and leave unsupported formulas uncalculated rather than guessing.
- Display the corresponding original classic skill icon for each skill, bundled locally with source and rights attribution.
- Let players edit and respec skill levels using only unspent plus already allocated skill points. Never increase the character's earned point total.
- Let players edit and respec strength, dexterity, vitality, and energy using only unspent plus already allocated stat points, while preserving class starting values and the earned total.
- Before a write, show the proposed allocations and unspent totals, require confirmation, create a verified versioned backup, update the selected save in place, and validate the result.
- Restrict writes to validated classic LoD version 96 saves until other formats have fixtures and separate validation.
- Register character editing as a local feature flag, enabled by default for this release and switchable off from Features.

## Next version — character editing

- Add saved build plans that compare skill/stat targets with the character's current allocations and the items/runes in the local bank.
- Add post-identification item appraisal. Decode an item's base, quality, affix IDs, and rolled properties; show applicable per-property minimum/maximum values and a percentile when the roll has a well-defined linear range. Identify special named items and valid runeword bases under the selected LoD ruleset.
- Make appraisal available by hovering or keyboard-focusing identified items in character equipment, inventory, private stash, and bank views; appraising must not require moving the item to the bank. Read-only inspection may run while Diablo II is open, but the UI must disclose that it sees the latest on-disk save rather than unsaved game memory.
- Identify class-specific skill bonuses from the item's stat layer and the selected character class; add broader build-specific usefulness only when supported by selected build data.
- Add explicit character/build-specific usefulness indicators only when supported by item stats and the selected build data; keep raw roll quality separate from character fit and explain each signal.
- Item appraisal and gear suggestions must be deterministic and entirely local, backed by versioned data shipped with the app. No model/LLM calls, network lookup, or remote inference may be required at runtime.
- Add build-aware gear suggestions using a loaded character's class, level, hard skill allocations, base attributes, equipped items, and selected or inferred build plan. Rank identified items in the character and bank as upgrades, situational alternatives, or poor matches, and explain each result using the build's skill/attribute targets and relevant thresholds.
- Keep build advice distinct from game facts: show the selected build profile and confidence, allow the user to choose or correct the archetype when skill allocations are ambiguous, and never imply there is one mandatory gear setup for a given stat distribution.
- Source and version the classic LoD item tables used for base eligibility, affixes, properties, unique/set items, and runewords. Validate each table against the supported game version before using it for appraisal; do not silently substitute D2R/Reign data.
- Keep original Diablo II + LoD as the supported baseline. Any D2R save support must be a separately versioned, opt-in capability with its own validation.

Community proposals may extend the supported game matrix. D2R work must use its own version-specific parser and fixtures. Battle.net duplicate analysis, if pursued, must remain a local utility unless a supported data source is established; it must not claim to authenticate ownership or prevent server-side duplication.
