# PRD — Crafting / Test Gear

Status: proposed
Owner: augmentedmike
Related: `AGENTS.md` (TDD workflow), `docs/ENGINEERING-STANDARDS.md`

## 1. Problem

Offline players and testers cannot try a build until the item drops. Farming a
specific base, affixes, and socket count can take many hours, which makes it
expensive to answer simple questions like "does this build work with this gear?"
or "is this runeword base worth keeping?".

D2 Assistant already stores complete item records and can export them into a
character save. That makes it the natural place to *build* a test item locally,
store it in the bank, and hand it to an offline character.

The same request also asked whether item fingerprints can be made "valid". That
research is summarized here because it constrains what crafting can claim.

## 2. Fingerprint research

Question: can source code for Diablo II be found on GitHub to generate valid
unique item fingerprints, and if not, should the fingerprint check be skipped?

Findings:

- The item "fingerprint" is the 32-bit item **seed**, assigned when the item is
  created. It starts at bit 111 of the item record.
  - `fw42/diablo2` `files/dupescan/README` (C dupe scanner for 1.09d): the
    fingerprint is a 32-bit identifier at bit 111, random per drop, and only
    extended items have one.
  - ATMA documentation: the fingerprint is the seed the game uses for variable
    mods; it is random enough to act as a unique ID.
  - `diasurgical/DevilutionX` issue #6660: duplicate detection should compare
    the item seed.
  - GoMule (Java) ships a dupe detector; its D2R dupe fork assigns a new
    randomized fingerprint when duplicating an item.
- Seed-zero items are exactly the ones without a fingerprint: potions, scrolls,
  tomes, gems, and runes (ATMA/PureDiablo). Two perfect gems are legitimately
  indistinguishable, so treating them as duplicates would be wrong.

Decision:

- D2 Assistant already uses `(item code, seed)` and already skips seed-zero
  items. That matches the documented behavior and is the correct "valid"
  fingerprint definition for local files.
- Do **not** invent a synthetic fingerprint for seed-zero items. Keep skipping
  them for uniqueness checks, and surface the reason in the UI/help text.
- Crafted items get a random non-zero seed so they behave like dropped items.

## 3. Crafting feature

### Goal

Let an offline player build a test item in the app, put it in the bank, export
it to a character, and try it in game before farming the real thing.

### Non-goals

- Creating items on online/Battle.net characters or claiming legitimacy.
- D2R save formats.
- Editing existing items.
- Generating runewords (the runeword browser already documents them; a base
  with sockets can be crafted and the runes inserted in game).
- Full stat editing (only stats produced by the chosen affixes).

### Supported v1

- Base item: any classic weapon, armor, or jewelry code from the embedded
  tables.
- Quality: `normal`, `magic`, `rare`.
- Magic: one prefix and/or one suffix.
- Rare: one prefix and one suffix (stored in the first rare slots).
- Socket count: 0..= the base type's normal maximum.
- Ethereal toggle.
- Stats: maximum roll of every property on the selected affixes, with the
  affix parameter used as the stat layer (e.g. skill tab).
- Destination: the shared bank, labeled `Crafted`, then the existing export
  flow can move it to a character.

### UX

New "Crafting" tab:

1. Pick a base item (searchable list, grouped by weapon/armor/jewelry).
2. Pick quality. Prefix/suffix pickers appear for magic/rare and only list
   affixes allowed on the selected base.
3. Set sockets (bounded by the base) and ethereal.
4. Preview the resulting item name, type, requirements, and stat lines.
5. "Add to bank" creates the record and shows it in the Bank tab.

The screen clearly states that crafted items are for offline testing and are
not legitimate drops.

### Backend API

`crafting_options() -> CraftingCatalog`

- `bases: [{ code, name, itemType, maxSockets, levelReq }]`
- `prefixes` / `suffixes: [{ id, name, requiredLevel, itemTypes }]`

`craft_item(request) -> BankItem`

```
CraftRequest {
  code: string,
  quality: "normal" | "magic" | "rare",
  prefix?: number,
  suffix?: number,
  sockets: number,
  ethereal: boolean,
}
```

Validation errors are returned as readable strings; nothing is written when
validation fails.

### Item construction

- `Item::default()` with `version = 96`, `code`, `quality`, `quality_data`,
  `flags` (identified, plus ethereal/socketed as requested), `sockets`.
- Stats come from each selected affix property:
  `property code -> stat id` via `item_knowledge`, `parameter` as the layer,
  `maximum` (fallback `minimum`) as the value, skipping properties that do not
  map.
- `item.level` = highest affix level involved (or 1 for normal items).
- The record is encoded with `Item::write` and decoded again with `Item::read`
  before it is stored; a mismatch aborts the craft.
- Requirements are computed with the same `d2x` helpers used by imports.

### Safety

- Crafted records are marked `source_character = "Crafted"`.
- The app never presents a crafted item as found or legitimate.
- The existing backup/verification rules apply unchanged when the item is later
  exported to a character.

## 4. TDD plan

Behavior list:

1. Normal craft: valid base produces a decodable v96 record with the base code.
2. Magic craft: prefix/suffix are stored and their max-roll stats are present.
3. Affix parameter becomes the stat layer (skill tab).
4. Rare craft stores prefix and suffix in rare slots.
5. Unknown base code is rejected.
6. Unsupported base type (e.g. potion) is rejected.
7. Socket count above the base maximum is rejected; sockets set the flag.
8. Ethereal sets the flag and is visible on the decoded item.
9. Affix that does not exist is rejected.
10. Affix not allowed on the base type is rejected.
11. Catalog lists weapons/armor with names and bounded sockets.
12. `craft_item` stores the record in the bank and returns it; a failed
    validation leaves the bank unchanged.

## 5. Milestones

- M1: Rust crafting core + catalog + tests.
- M2: `craft_item` command persisted to the bank.
- M3: Crafting tab UI and bank integration.
- M4: Help copy, screenshot validation, and release notes.
