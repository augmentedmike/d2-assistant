//! Version-pinned, local-only classic LoD item knowledge.
//!
//! The tables here are used as source data; interpretation is explicit and
//! deterministic. Unknown property encodings must remain unknown in the UI.

use ::d2s::ExternalData;
use serde::Serialize;

const MAGIC_PREFIX: &str = include_str!("../data/classic-lod-113/MagicPrefix.txt");
const MAGIC_SUFFIX: &str = include_str!("../data/classic-lod-113/MagicSuffix.txt");
const UNIQUE_ITEMS: &str = include_str!("../data/classic-lod-113/UniqueItems.txt");
const SET_ITEMS: &str = include_str!("../data/classic-lod-113/SetItems.txt");
const PROPERTIES: &str = include_str!("../data/classic-lod-113/Properties.txt");
const ITEM_STAT_COST: &str = include_str!("../data/classic-lod-113/ItemStatCost.txt");

#[derive(Debug, Clone, Serialize)]
pub(crate) struct AffixKnowledge {
    pub id: usize,
    pub kind: &'static str,
    pub name: String,
    pub level: Option<u16>,
    pub max_level: Option<u16>,
    pub required_level: Option<u16>,
    pub group: Option<u16>,
    pub item_types: Vec<String>,
    pub properties: Vec<AffixProperty>,
}

#[derive(Debug, Clone, Serialize)]
pub(crate) struct AffixProperty {
    pub code: String,
    pub parameter: Option<i32>,
    pub minimum: Option<i32>,
    pub maximum: Option<i32>,
}

#[derive(Debug, Clone, Serialize)]
pub(crate) struct NamedItemKnowledge {
    pub id: usize,
    pub name: String,
    pub base_code: String,
    pub required_level: Option<u16>,
    pub properties: Vec<AffixProperty>,
}

#[derive(Debug, Clone, Serialize)]
pub(crate) struct AppraisedProperty {
    pub stat: String,
    pub layer: i32,
    pub value: i64,
    pub minimum: Option<i32>,
    pub maximum: Option<i32>,
    pub percentile: Option<f64>,
    pub range_status: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub(crate) struct ItemAppraisal {
    pub code: String,
    pub base_item: String,
    pub item_type: String,
    pub item_level: u8,
    pub quality: String,
    pub identified: bool,
    pub runeword: bool,
    pub named_item: Option<NamedItemKnowledge>,
    pub affixes: Vec<AffixKnowledge>,
    pub properties: Vec<AppraisedProperty>,
}

type TableRows<'a> = (Vec<&'a str>, Vec<(usize, Vec<&'a str>)>);

fn table_rows(table: &str) -> Option<TableRows<'_>> {
    let mut lines = table.lines();
    let headers = lines
        .next()?
        .trim_end_matches('\r')
        .split('\t')
        .collect::<Vec<_>>();
    let rows = lines
        .enumerate()
        .map(|(index, line)| (index, line.trim_end_matches('\r').split('\t').collect()))
        .collect();
    Some((headers, rows))
}

fn column(headers: &[&str], candidates: &[&str]) -> Option<usize> {
    headers.iter().position(|header| {
        candidates
            .iter()
            .any(|candidate| header.eq_ignore_ascii_case(candidate))
    })
}

fn field<'a>(row: &'a [&str], column: Option<usize>) -> &'a str {
    column
        .and_then(|index| row.get(index).copied())
        .unwrap_or("")
        .trim()
}

fn number(value: &str) -> Option<u16> {
    value.parse().ok()
}

fn affix_from_row(
    headers: &[&str],
    row: &[&str],
    id: usize,
    kind: &'static str,
) -> Option<AffixKnowledge> {
    let name = field(row, column(headers, &["Name"]));
    if name.is_empty() {
        return None;
    }

    let mut properties = Vec::new();
    for slot in 1..=3 {
        let code = field(row, column(headers, &[&format!("mod{slot}code")]));
        if code.is_empty() {
            continue;
        }
        properties.push(AffixProperty {
            code: code.to_string(),
            parameter: field(row, column(headers, &[&format!("mod{slot}param")]))
                .parse()
                .ok(),
            minimum: field(row, column(headers, &[&format!("mod{slot}min")]))
                .parse()
                .ok(),
            maximum: field(row, column(headers, &[&format!("mod{slot}max")]))
                .parse()
                .ok(),
        });
    }
    let item_types = (1..=7)
        .map(|slot| field(row, column(headers, &[&format!("itype{slot}")])))
        .filter(|value| !value.is_empty())
        .map(str::to_string)
        .collect();

    Some(AffixKnowledge {
        id,
        kind,
        name: name.to_string(),
        level: number(field(row, column(headers, &["level"]))),
        max_level: number(field(row, column(headers, &["maxlevel"]))),
        required_level: number(field(row, column(headers, &["levelreq"]))),
        group: number(field(row, column(headers, &["group"]))),
        item_types,
        properties,
    })
}

type AffixTable = Vec<Option<AffixKnowledge>>;

/// Parse an affix table once; rows keep their file index so ids stay stable.
fn affix_table(
    table: &str,
    kind: &'static str,
    cache: &'static OnceLock<AffixTable>,
) -> &'static [Option<AffixKnowledge>] {
    cache.get_or_init(|| {
        let Some((headers, rows)) = table_rows(table) else {
            return Vec::new();
        };
        rows.into_iter()
            .map(|(index, row)| affix_from_row(&headers, &row, index, kind))
            .collect()
    })
}

static MAGIC_PREFIX_TABLE: OnceLock<AffixTable> = OnceLock::new();
static MAGIC_SUFFIX_TABLE: OnceLock<AffixTable> = OnceLock::new();

pub(crate) fn magic_prefix(id: u16) -> Option<AffixKnowledge> {
    affix_table(MAGIC_PREFIX, "Prefix", &MAGIC_PREFIX_TABLE)
        .get(usize::from(id))?
        .clone()
}

pub(crate) fn magic_suffix(id: u16) -> Option<AffixKnowledge> {
    affix_table(MAGIC_SUFFIX, "Suffix", &MAGIC_SUFFIX_TABLE)
        .get(usize::from(id))?
        .clone()
}

pub(crate) fn visit_magic_prefixes(mut visit: impl FnMut(u16, &AffixKnowledge)) {
    for (id, affix) in affix_table(MAGIC_PREFIX, "Prefix", &MAGIC_PREFIX_TABLE)
        .iter()
        .enumerate()
    {
        if let Some(affix) = affix {
            visit(id as u16, affix);
        }
    }
}

pub(crate) fn visit_magic_suffixes(mut visit: impl FnMut(u16, &AffixKnowledge)) {
    for (id, affix) in affix_table(MAGIC_SUFFIX, "Suffix", &MAGIC_SUFFIX_TABLE)
        .iter()
        .enumerate()
    {
        if let Some(affix) = affix {
            visit(id as u16, affix);
        }
    }
}

pub(crate) fn named_unique(id: u16) -> Option<NamedItemKnowledge> {
    named_item_at(UNIQUE_ITEMS, usize::from(id), false)
}

pub(crate) fn named_set_item(id: u16) -> Option<NamedItemKnowledge> {
    named_item_at(SET_ITEMS, usize::from(id), true)
}

fn named_item_at(table: &str, id: usize, set_item: bool) -> Option<NamedItemKnowledge> {
    let (headers, rows) = table_rows(table)?;
    let row = rows.into_iter().find(|(index, _)| *index == id)?.1;
    let name = field(&row, column(&headers, &["index"]));
    if name.is_empty() {
        return None;
    }
    let mut properties = Vec::new();
    for slot in 1..=if set_item { 9 } else { 12 } {
        let code = field(&row, column(&headers, &[&format!("prop{slot}")]));
        if code.is_empty() {
            continue;
        }
        properties.push(AffixProperty {
            code: code.to_string(),
            parameter: field(&row, column(&headers, &[&format!("par{slot}")]))
                .parse()
                .ok(),
            minimum: field(&row, column(&headers, &[&format!("min{slot}")]))
                .parse()
                .ok(),
            maximum: field(&row, column(&headers, &[&format!("max{slot}")]))
                .parse()
                .ok(),
        });
    }
    Some(NamedItemKnowledge {
        id,
        name: name.to_string(),
        base_code: field(&row, column(&headers, &["code", "item"])).to_string(),
        required_level: number(field(&row, column(&headers, &["lvl req", "lvlreq"]))),
        properties,
    })
}

pub(crate) fn appraise(item: &::d2s::Item, version: u32, txt: &::d2s::TxtData) -> ItemAppraisal {
    let quality = format!("{:?}", item.quality);
    let identified = item.flags.contains(::d2s::ItemFlags::IDENTIFIED);
    let runeword = item.flags.contains(::d2s::ItemFlags::RUNEWORD);
    let mut affixes = Vec::new();
    let mut named_item = None;

    if identified {
        match &item.quality_data {
            Some(::d2s::QualityData::Magic { prefix, suffix }) => {
                if *prefix != 0
                    && let Some(affix) = magic_prefix(*prefix)
                {
                    affixes.push(affix);
                }
                if *suffix != 0
                    && let Some(affix) = magic_suffix(*suffix)
                {
                    affixes.push(affix);
                }
            }
            Some(::d2s::QualityData::RareCraft(data)) => {
                for id in data.prefixes.iter().copied().filter(|id| *id != 0) {
                    if let Some(affix) = magic_prefix(id) {
                        affixes.push(affix);
                    }
                }
                for id in data.suffixes.iter().copied().filter(|id| *id != 0) {
                    if let Some(affix) = magic_suffix(id) {
                        affixes.push(affix);
                    }
                }
            }
            Some(::d2s::QualityData::SetUnique { file_index }) => {
                named_item = if item.quality == ::d2s::ItemQuality::Unique {
                    named_unique(*file_index)
                } else {
                    named_set_item(*file_index)
                };
            }
            _ => {}
        }
    }

    let mut range_sources = Vec::new();
    if identified {
        for affix in &affixes {
            range_sources.extend(affix.properties.iter().cloned());
        }
        if let Some(named) = &named_item {
            range_sources.extend(named.properties.iter().cloned());
        }
    }
    let mut properties = Vec::new();
    for stat in item
        .stats
        .iter()
        .chain(item.runeword_stats.iter().flatten())
    {
        let info = match txt.stat_info(stat.id, version) {
            Ok(info) => info,
            Err(_) => continue,
        };
        let value = stat.value >> info.val_shift;
        let stat_name =
            stat_name(stat.id.0, version, txt).unwrap_or_else(|| format!("Stat {}", stat.id.0));
        let ranges = range_sources
            .iter()
            .filter_map(|source| {
                property_stat_ids(&source.code)
                    .into_iter()
                    .any(|(id, direct)| id == stat.id.0 && direct)
                    .then_some((source.minimum, source.maximum))
            })
            .collect::<Vec<_>>();
        let distinct = ranges
            .iter()
            .copied()
            .collect::<std::collections::HashSet<_>>();
        let (minimum, maximum, percentile, range_status) = if distinct.len() == 1 {
            let (minimum, maximum) = *distinct.iter().next().unwrap();
            if let (Some(minimum), Some(maximum)) = (minimum, maximum) {
                if value < i64::from(minimum) || value > i64::from(maximum) {
                    (
                        Some(minimum),
                        Some(maximum),
                        None,
                        "observed value outside source range",
                    )
                } else {
                    let percentile = if maximum > minimum {
                        Some(
                            (value as f64 - f64::from(minimum)) / f64::from(maximum - minimum)
                                * 100.0,
                        )
                    } else {
                        Some(100.0)
                    };
                    (Some(minimum), Some(maximum), percentile, "matched")
                }
            } else {
                (None, None, None, "range unavailable")
            }
        } else if distinct.len() > 1 {
            (None, None, None, "ambiguous source ranges")
        } else if !identified {
            (None, None, None, "identify item to inspect rolls")
        } else {
            (None, None, None, "no supported source range")
        };
        properties.push(AppraisedProperty {
            stat: stat_name,
            layer: stat.layer,
            value,
            minimum,
            maximum,
            percentile,
            range_status,
        });
    }

    ItemAppraisal {
        code: item.code_string(),
        base_item: String::new(),
        item_type: String::new(),
        item_level: item.level,
        quality,
        identified,
        runeword,
        named_item,
        affixes,
        properties,
    }
}

fn stat_name(id: u16, version: u32, txt: &::d2s::TxtData) -> Option<String> {
    let mut rows = txt
        .table(::d2s::GameTable::ItemStatCost, version)
        .ok()?
        .lines()
        .skip(1);
    rows.nth(usize::from(id))
        .map(|line| line.split('\t').next().unwrap_or("").trim().to_string())
}

pub(crate) fn property_stat_ids(code: &str) -> Vec<(u16, bool)> {
    let Some((headers, rows)) = table_rows(PROPERTIES) else {
        return Vec::new();
    };
    let Some(code_column) = column(&headers, &["code"]) else {
        return Vec::new();
    };
    let Some((_, row)) = rows.into_iter().find(|(_, row)| {
        row.get(code_column)
            .is_some_and(|value| value.trim() == code)
    }) else {
        return Vec::new();
    };
    let Some((stat_headers, stat_rows)) = table_rows(ITEM_STAT_COST) else {
        return Vec::new();
    };
    let id_column = column(&stat_headers, &["ID"]);
    let stat_column = column(&stat_headers, &["Stat"]);
    let stat_ids = stat_rows
        .into_iter()
        .filter_map(|(_, stat_row)| {
            let stat_name = field(&stat_row, stat_column);
            let id = field(&stat_row, id_column).parse().ok()?;
            (!stat_name.is_empty()).then_some((stat_name.to_string(), id))
        })
        .collect::<std::collections::HashMap<_, _>>();
    let mut mapped = Vec::new();
    for slot in 1..=7 {
        let stat = field(&row, column(&headers, &[&format!("stat{slot}")]));
        if stat.is_empty() {
            continue;
        }
        let func = field(&row, column(&headers, &[&format!("func{slot}")]))
            .parse::<i32>()
            .ok();
        let Some(id) = stat_ids.get(stat).copied() else {
            continue;
        };
        mapped.push((id, func == Some(1)));
    }
    mapped
}

use std::sync::OnceLock;

/// Builds a lookup from stat ID to affix level requirements by parsing
/// ItemStatCost.txt (stat ID → stat code) and MagicPrefix.txt/MagicSuffix.txt
/// Builds a lookup from stat ID to affix level requirements by parsing:
///   Properties.txt      → property code → stat code
///   ItemStatCost.txt    → stat code → stat ID
///   MagicPrefix.txt     → property code → levelreq/min/max
///   MagicSuffix.txt     → property code → levelreq/min/max
/// All three are combined once and cached.
type AffixLevelRequirements = std::collections::HashMap<i32, Vec<(i32, i32, i32)>>;

pub(crate) fn affix_level_requirements() -> &'static AffixLevelRequirements {
    static CACHE: OnceLock<AffixLevelRequirements> = OnceLock::new();
    CACHE.get_or_init(|| {
        // Step 1: property code → stat code from Properties.txt (included string)
        let property_to_stat_code: std::collections::HashMap<String, String> = {
            let mut map = std::collections::HashMap::new();
            for line in PROPERTIES.lines().skip(1) {
                if line.trim().is_empty() {
                    continue;
                }
                let cols: Vec<&str> = line.split('\t').collect();
                if cols.len() < 10 {
                    continue;
                }
                let prop_code = cols[0].trim();
                // Skip multi-stat properties (e.g. res-all maps to 4 resists) —
                // they inflate levelreq for individual stats. Only single-stat
                // properties give accurate per-affix levelreq.
                if cols.len() > 9 && !cols[9].trim().is_empty() {
                    continue;
                }
                // stat1 is column index 5 (0-indexed: code, *done, set1, val1, func1, stat1)
                let stat_code = cols[5].trim();
                if !prop_code.is_empty() && !stat_code.is_empty() {
                    map.insert(prop_code.to_string(), stat_code.to_string());
                }
            }
            map
        };

        // Step 2: stat code → stat ID from ItemStatCost.txt
        let stat_code_to_id: std::collections::HashMap<String, i32> = {
            let txt = ::d2s::TxtData::embedded();
            let Some(table) = txt.table(::d2s::GameTable::ItemStatCost, 96).ok() else {
                return std::collections::HashMap::new();
            };
            let mut map = std::collections::HashMap::new();
            for line in table.lines().skip(1) {
                if line.trim().is_empty() {
                    continue;
                }
                let cols: Vec<&str> = line.split('\t').collect();
                if cols.len() < 2 {
                    continue;
                }
                let code = cols[0].trim();
                if let Ok(id) = cols[1].trim().parse::<i32>()
                    && !code.is_empty()
                {
                    map.insert(code.to_string(), id);
                }
            }
            map
        };

        // Step 3: property code → levelreq/min/max from MagicPrefix/MagicSuffix
        // Only consider expansion (version 100) entries for LoD 1.13 accuracy.
        let mut map: std::collections::HashMap<i32, Vec<(i32, i32, i32)>> =
            std::collections::HashMap::new();
        for table in [MAGIC_PREFIX, MAGIC_SUFFIX] {
            let (headers, rows) = match table_rows(table) {
                Some(t) => t,
                None => continue,
            };
            let level_col = column(&headers, &["levelreq"]);
            let mod_cols = [
                (
                    column(&headers, &["mod1code"]),
                    column(&headers, &["mod1min"]),
                    column(&headers, &["mod1max"]),
                ),
                (
                    column(&headers, &["mod2code"]),
                    column(&headers, &["mod2min"]),
                    column(&headers, &["mod2max"]),
                ),
                (
                    column(&headers, &["mod3code"]),
                    column(&headers, &["mod3min"]),
                    column(&headers, &["mod3max"]),
                ),
            ];
            for (_index, row) in rows {
                let level = number(field(&row, level_col)).unwrap_or(0) as i32;
                for (code_col, min_col, max_col) in mod_cols {
                    let prop_code = field(&row, code_col);
                    if prop_code.is_empty() {
                        continue;
                    }
                    let min = field(&row, min_col).parse().ok();
                    let max = field(&row, max_col).parse().ok();
                    if let (Some(min), Some(max)) = (min, max) {
                        // Translate property code → stat code → stat ID
                        if let Some(stat_code) = property_to_stat_code.get(prop_code)
                            && let Some(&stat_id) = stat_code_to_id.get(stat_code)
                        {
                            map.entry(stat_id).or_default().push((level, min, max));
                        }
                    }
                }
            }
        }
        map
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use ::d2s::{
        Item, ItemCode, ItemFlags, ItemQuality, QualityData, RareCraftData, Stat, StatId, TxtData,
    };

    #[test]
    fn magic_prefix_reads_sturdy_and_rejects_blank_or_missing_rows() {
        let sturdy = magic_prefix(1).expect("classic Sturdy is prefix row 1");
        assert_eq!(sturdy.name, "Sturdy");
        assert_eq!(sturdy.kind, "Prefix");
        assert_eq!(sturdy.level, Some(4));
        assert_eq!(sturdy.required_level, Some(3));
        assert_eq!(sturdy.properties.len(), 1);
        assert_eq!(sturdy.properties[0].code, "ac%");
        assert_eq!(sturdy.properties[0].minimum, Some(20));
        assert_eq!(sturdy.properties[0].maximum, Some(30));
        assert!(
            sturdy
                .item_types
                .iter()
                .any(|item_type| item_type == "armo")
        );
        assert!(
            magic_prefix(0).is_none(),
            "the blank prefix row has no name"
        );
        assert!(magic_prefix(u16::MAX).is_none());
    }

    #[test]
    fn magic_suffix_reads_a_suffix_row() {
        let health = magic_suffix(0).expect("classic 'of Health' is suffix row 0");
        assert_eq!(health.name, "of Health");
        assert_eq!(health.kind, "Suffix");
        assert!(!health.properties.is_empty());
        assert!(magic_suffix(u16::MAX).is_none());
    }

    #[test]
    fn named_unique_and_set_items_resolve_known_rows_and_reject_unknown_ids() {
        let unique = named_unique(0).expect("classic unique row 0");
        assert_eq!(unique.name, "The Gnasher");
        assert!(!unique.base_code.is_empty());

        let set = named_set_item(0).expect("classic set item row 0");
        assert_eq!(set.name, "Civerb's Ward");
        assert_eq!(set.base_code, "lrg");

        assert!(named_unique(u16::MAX).is_none());
        assert!(named_set_item(u16::MAX).is_none());
    }

    #[test]
    fn stat_name_reads_item_stat_cost_rows_and_rejects_out_of_range_ids() {
        let txt = TxtData::embedded();
        assert_eq!(stat_name(39, 96, txt).as_deref(), Some("fireresist"));
        assert_eq!(
            stat_name(16, 96, txt).as_deref(),
            Some("item_armor_percent")
        );
        assert!(stat_name(u16::MAX, 96, txt).is_none());
    }

    #[test]
    fn property_stat_ids_translates_property_codes_and_ignores_unknown_ones() {
        let ids = property_stat_ids("ac%");
        assert!(ids.iter().any(|(id, _)| *id == 16), "{ids:?}");
        assert!(property_stat_ids("definitely-not-a-property").is_empty());
    }

    #[test]
    fn appraise_matches_a_magic_affix_range() {
        let txt = TxtData::embedded();
        let mut item = Item {
            code: ItemCode::new("amu"),
            quality: ItemQuality::Magic,
            quality_data: Some(QualityData::Magic {
                prefix: 74, // Crimson: res-fire 5-10
                suffix: 0,
            }),
            ..Item::default()
        };
        item.flags |= ItemFlags::IDENTIFIED;
        item.stats.push(Stat::new(StatId(39), 7));

        let appraisal = appraise(&item, 96, txt);

        assert_eq!(appraisal.code, "amu");
        assert_eq!(appraisal.quality, "Magic");
        assert!(appraisal.identified);
        assert_eq!(appraisal.affixes.len(), 1);
        assert_eq!(appraisal.affixes[0].name, "Crimson");
        let property = &appraisal.properties[0];
        assert_eq!(property.stat, "fireresist");
        assert_eq!(property.value, 7);
        assert_eq!(property.minimum, Some(5));
        assert_eq!(property.maximum, Some(10));
        assert_eq!(property.percentile, Some(40.0));
        assert_eq!(property.range_status, "matched");
    }

    #[test]
    fn appraise_flags_unidentified_and_out_of_range_items() {
        let txt = TxtData::embedded();
        let mut unidentified = Item {
            code: ItemCode::new("amu"),
            quality: ItemQuality::Magic,
            quality_data: Some(QualityData::Magic {
                prefix: 74,
                suffix: 0,
            }),
            ..Item::default()
        };
        unidentified.stats.push(Stat::new(StatId(39), 7));

        let appraisal = appraise(&unidentified, 96, txt);
        assert!(!appraisal.identified);
        assert!(appraisal.affixes.is_empty());
        assert_eq!(
            appraisal.properties[0].range_status,
            "identify item to inspect rolls"
        );

        let mut identified = unidentified;
        identified.flags |= ItemFlags::IDENTIFIED;
        identified.stats[0] = Stat::new(StatId(39), 99);
        let appraisal = appraise(&identified, 96, txt);
        assert_eq!(
            appraisal.properties[0].range_status,
            "observed value outside source range"
        );
        assert_eq!(appraisal.properties[0].percentile, None);
    }

    #[test]
    fn appraise_resolves_named_unique_items() {
        let txt = TxtData::embedded();
        let mut item = Item {
            quality: ItemQuality::Unique,
            quality_data: Some(QualityData::SetUnique { file_index: 0 }),
            ..Item::default()
        };
        item.flags |= ItemFlags::IDENTIFIED;

        let appraisal = appraise(&item, 96, txt);

        assert_eq!(
            appraisal.named_item.expect("named unique").name,
            "The Gnasher"
        );
    }

    fn identified(item: Item) -> Item {
        let mut item = item;
        item.flags |= ItemFlags::IDENTIFIED;
        item
    }

    #[test]
    fn appraise_reads_magic_suffix_and_rare_craft_affixes() {
        let txt = TxtData::embedded();
        let suffix = identified(Item {
            quality: ItemQuality::Magic,
            quality_data: Some(QualityData::Magic {
                prefix: 0,
                suffix: 21, // of the Apprentice
            }),
            ..Item::default()
        });
        let appraisal = appraise(&suffix, 96, txt);
        assert_eq!(appraisal.affixes.len(), 1);
        assert_eq!(appraisal.affixes[0].name, "of the Apprentice");
        assert_eq!(appraisal.affixes[0].kind, "Suffix");

        let rare = identified(Item {
            quality: ItemQuality::Rare,
            quality_data: Some(QualityData::RareCraft(RareCraftData {
                name_prefix: 0,
                name_suffix: 0,
                prefixes: [74, 0, 0],
                suffixes: [21, 0, 0],
            })),
            ..Item::default()
        });
        assert_eq!(appraise(&rare, 96, txt).affixes.len(), 2);
    }

    #[test]
    fn appraise_reports_percentile_100_for_a_fixed_affix_range() {
        let txt = TxtData::embedded();
        let mut item = identified(Item {
            quality: ItemQuality::Magic,
            quality_data: Some(QualityData::Magic {
                prefix: 665, // Crimson: res-fire 5-5
                suffix: 0,
            }),
            ..Item::default()
        });
        item.stats.push(Stat::new(StatId(39), 5));

        let property = &appraise(&item, 96, txt).properties[0];

        assert_eq!(property.minimum, Some(5));
        assert_eq!(property.maximum, Some(5));
        assert_eq!(property.percentile, Some(100.0));
        assert_eq!(property.range_status, "matched");
    }

    #[test]
    fn appraise_reports_ambiguous_ranges_when_affix_sources_disagree() {
        let txt = TxtData::embedded();
        let mut item = identified(Item {
            quality: ItemQuality::Rare,
            quality_data: Some(QualityData::RareCraft(RareCraftData {
                name_prefix: 0,
                name_suffix: 0,
                prefixes: [74, 358, 0], // res-fire 5-10 and 7-15
                suffixes: [0, 0, 0],
            })),
            ..Item::default()
        });
        item.stats.push(Stat::new(StatId(39), 8));

        let property = &appraise(&item, 96, txt).properties[0];

        assert_eq!(property.range_status, "ambiguous source ranges");
        assert_eq!(property.minimum, None);
    }

    #[test]
    fn appraise_reports_no_supported_range_and_skips_unknown_stats() {
        let txt = TxtData::embedded();
        let mut item = identified(Item {
            quality: ItemQuality::Normal,
            ..Item::default()
        });
        item.stats.push(Stat::new(StatId(39), 5));
        item.stats.push(Stat::new(StatId(9999), 5));

        let appraisal = appraise(&item, 96, txt);

        assert_eq!(appraisal.properties.len(), 1, "unknown stat is skipped");
        assert_eq!(
            appraisal.properties[0].range_status,
            "no supported source range"
        );
    }

    #[test]
    fn appraise_resolves_named_set_items_and_ignores_charm_quality_data() {
        let txt = TxtData::embedded();
        let set = identified(Item {
            quality: ItemQuality::Set,
            quality_data: Some(QualityData::SetUnique { file_index: 0 }),
            ..Item::default()
        });
        assert_eq!(
            appraise(&set, 96, txt).named_item.unwrap().name,
            "Civerb's Ward"
        );

        let charm = identified(Item {
            quality: ItemQuality::Normal,
            quality_data: Some(QualityData::NormalCharm {
                has_prefix: true,
                prefix: 1,
                suffix: 0,
            }),
            ..Item::default()
        });
        let appraisal = appraise(&charm, 96, txt);
        assert!(appraisal.affixes.is_empty());
        assert!(appraisal.named_item.is_none());
    }

    #[test]
    fn visiting_all_prefixes_matches_direct_lookups() {
        let mut ids = Vec::new();
        visit_magic_prefixes(|id, affix| {
            ids.push(id);
            assert_eq!(affix.id, id as usize);
        });
        assert!(ids.len() > 600, "classic prefix table is large");
        assert!(ids.contains(&1));
        assert_eq!(magic_prefix(1).unwrap().name, "Sturdy");
        assert!(magic_prefix(u16::MAX).is_none());
    }

    #[test]
    fn visiting_all_suffixes_uses_the_same_table_as_direct_lookups() {
        let mut first = None;
        visit_magic_suffixes(|id, affix| {
            if first.is_none() {
                first = Some((id, affix.name.clone()));
            }
        });
        let (id, name) = first.unwrap();
        assert_eq!(magic_suffix(id).unwrap().name, name);
        assert!(magic_suffix(u16::MAX).is_none());
    }
}
