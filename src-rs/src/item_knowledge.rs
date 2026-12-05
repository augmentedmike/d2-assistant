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

fn affix_at(table: &str, id: usize, kind: &'static str) -> Option<AffixKnowledge> {
    let (headers, rows) = table_rows(table)?;
    let row = rows.into_iter().find(|(index, _)| *index == id)?.1;
    let name = field(&row, column(&headers, &["Name"]));
    if name.is_empty() {
        return None;
    }

    let mut properties = Vec::new();
    for slot in 1..=3 {
        let code = field(&row, column(&headers, &[&format!("mod{slot}code")]));
        if code.is_empty() {
            continue;
        }
        properties.push(AffixProperty {
            code: code.to_string(),
            parameter: field(&row, column(&headers, &[&format!("mod{slot}param")]))
                .parse()
                .ok(),
            minimum: field(&row, column(&headers, &[&format!("mod{slot}min")]))
                .parse()
                .ok(),
            maximum: field(&row, column(&headers, &[&format!("mod{slot}max")]))
                .parse()
                .ok(),
        });
    }
    let item_types = (1..=7)
        .map(|slot| field(&row, column(&headers, &[&format!("itype{slot}")])))
        .filter(|value| !value.is_empty())
        .map(str::to_string)
        .collect();

    Some(AffixKnowledge {
        id,
        kind,
        name: name.to_string(),
        level: number(field(&row, column(&headers, &["level"]))),
        max_level: number(field(&row, column(&headers, &["maxlevel"]))),
        required_level: number(field(&row, column(&headers, &["levelreq"]))),
        group: number(field(&row, column(&headers, &["group"]))),
        item_types,
        properties,
    })
}

pub(crate) fn magic_prefix(id: u16) -> Option<AffixKnowledge> {
    affix_at(MAGIC_PREFIX, usize::from(id), "Prefix")
}

pub(crate) fn magic_suffix(id: u16) -> Option<AffixKnowledge> {
    affix_at(MAGIC_SUFFIX, usize::from(id), "Suffix")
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
        base_code: field(&row, column(&headers, &["code"])).to_string(),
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

fn property_stat_ids(code: &str) -> Vec<(u16, bool)> {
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
pub(crate) fn affix_level_requirements() -> &'static std::collections::HashMap<i32, Vec<(i32, i32, i32)>> {
    static CACHE: OnceLock<std::collections::HashMap<i32, Vec<(i32, i32, i32)>>> = OnceLock::new();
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
                // stat1 is column index 4 (0-indexed: code, *done, set1, val1, func1, stat1)
                let stat_code = cols[4].trim();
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
                if let Ok(id) = cols[1].trim().parse::<i32>() {
                    if !code.is_empty() {
                        map.insert(code.to_string(), id);
                    }
                }
            }
            map
        };

        // Step 3: property code → levelreq/min/max from MagicPrefix/MagicSuffix
        let mut map: std::collections::HashMap<i32, Vec<(i32, i32, i32)>> =
            std::collections::HashMap::new();
        for table in [MAGIC_PREFIX, MAGIC_SUFFIX] {
            let (headers, rows) = match table_rows(table) {
                Some(t) => t,
                None => continue,
            };
            let level_col = column(&headers, &["level"]);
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
                        if let Some(stat_code) = property_to_stat_code.get(prop_code) {
                            if let Some(&stat_id) = stat_code_to_id.get(stat_code) {
                                map.entry(stat_id)
                                    .or_default()
                                    .push((level, min, max));
                            }
                        }
                    }
                }
            }
        }
        map
    })
}
