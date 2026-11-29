# Classic LoD reference tables

These are the version 1.13 Diablo II / Lord of Destruction text tables used as the initial offline reference dataset for item appraisal. The set is intentionally limited to item bases, item stat definitions, magic affixes, unique and set items, runewords, and character/skill definitions.

## Source and verification

The files come from [fabd/diablo2 `code/d2_113_data`](https://github.com/fabd/diablo2/tree/45112569deb9384738ccafe5c24ebbb71f41c7c9/code/d2_113_data), pinned for this import at repository commit `45112569deb9384738ccafe5c24ebbb71f41c7c9`. Row and column content was compared with the local ATMA 1.13 reference tables; all files present in both sources matched after trimming trailing whitespace. The upstream repository's MIT license applies to its code, not Blizzard's game tables.

The game tables remain Blizzard Entertainment intellectual property. Their presence here does not claim ownership or a license from Blizzard. Keep provenance visible, do not apply this repository's MIT license to these files, and review redistribution terms before publishing a release containing them. The project must never fetch them from a network service at runtime.

## Scope and limits

- This is a classic LoD 1.13 reference snapshot, not D2R or Reign of the Warlock data.
- Version 96 identifies the save/item serialization format. It does not by itself prove which patch-specific game tables produced every save.
- These tables cover affix eligibility and ranges, but correct display also requires interpreting `Properties.txt` through `ItemStatCost.txt` and respecting item type inheritance, affix level, version, spawnability, and affix group rules.
- `AutoMagic.txt`, localized string tables, and drop-probability tables are not included in this initial set. Do not claim complete coverage for automatic affixes, localized labels, or drop odds until those sources are separately verified and documented.
- When an item's property cannot be mapped unambiguously to a source range, show the raw stat and mark its range/percentile unavailable; never infer a range from community build guides.
