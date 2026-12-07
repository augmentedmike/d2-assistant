//! Local test-gear crafting.
//!
//! Builds a complete classic v96 item record from a base item and optional
//! magic affixes so an offline player can try gear without farming it.
//! Crafted items are clearly labeled and are never presented as legitimate drops.

use crate::bank::BankItem;
use crate::d2x::requirements_from_item_record;
use crate::database::open_app_db;
use crate::item_knowledge::{AffixKnowledge, magic_prefix, magic_suffix, property_stat_ids};
use crate::now_secs;
use ::d2s::{
    ExternalData, Item, ItemCode, ItemFlags, ItemQuality, QualityData, RareCraftData, Stat, StatId,
    TxtData, bits::BitWriter, data::GameTable,
};
use serde::{Deserialize, Serialize};

const CRAFTED_SOURCE: &str = "Crafted";
const CLASSIC_SKILL_CATALOG: &str = include_str!("../../src-ts/data/classic-skills-v96.json");
const CLASS_ORDER: [(&str, &str); 7] = [
    ("ama", "Amazon"),
    ("sor", "Sorceress"),
    ("nec", "Necromancer"),
    ("pal", "Paladin"),
    ("bar", "Barbarian"),
    ("dru", "Druid"),
    ("ass", "Assassin"),
];

#[derive(Debug, Clone, Deserialize)]
pub struct CraftSkill {
    pub id: u16,
    pub level: i64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CraftRequest {
    pub code: String,
    pub quality: String,
    pub prefix: Option<u16>,
    pub suffix: Option<u16>,
    pub sockets: u8,
    pub ethereal: bool,
    #[serde(default)]
    pub skills: Vec<CraftSkill>,
}

#[derive(Debug, Serialize)]
pub struct CraftBase {
    pub code: String,
    pub name: String,
    pub item_type: String,
    pub max_sockets: u8,
    pub level_req: i32,
}

#[derive(Debug, Serialize)]
pub struct CraftAffixOption {
    pub id: u16,
    pub name: String,
    pub required_level: u16,
    pub item_types: Vec<String>,
}

#[derive(Debug, Serialize)]
pub struct CraftSkillOption {
    pub id: u16,
    pub name: String,
    pub class: String,
}

#[derive(Debug, Serialize)]
pub struct CraftingCatalog {
    pub bases: Vec<CraftBase>,
    pub prefixes: Vec<CraftAffixOption>,
    pub suffixes: Vec<CraftAffixOption>,
    pub skills: Vec<CraftSkillOption>,
}

#[derive(Debug, Clone)]
struct BaseDetails {
    code: String,
    name: String,
    item_type: &'static str,
    type_code: String,
    type2_code: String,
    max_sockets: u8,
    is_weapon: bool,
    is_armor: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum AffixKind {
    Prefix,
    Suffix,
}

impl AffixKind {
    fn lookup(self, id: u16) -> Option<AffixKnowledge> {
        match self {
            AffixKind::Prefix => magic_prefix(id),
            AffixKind::Suffix => magic_suffix(id),
        }
    }

    fn describe(self) -> &'static str {
        match self {
            AffixKind::Prefix => "magic prefix",
            AffixKind::Suffix => "magic suffix",
        }
    }
}

fn cell<'a>(headers: &[&str], row: &'a [&str], name: &str) -> &'a str {
    headers
        .iter()
        .position(|header| *header == name)
        .and_then(|index| row.get(index))
        .copied()
        .unwrap_or("")
}

fn for_each_row(
    txt: &TxtData,
    table: GameTable,
    label: &str,
    mut visit: impl FnMut(&[&str], &[&str]),
) -> Result<(), String> {
    let contents = txt
        .table(table, 96)
        .map_err(|error| format!("could not read {label} table: {error}"))?;
    let mut lines = contents.lines();
    let Some(header) = lines.next() else {
        return Ok(());
    };
    let headers: Vec<&str> = header.split('\t').collect();
    for line in lines {
        if line.trim().is_empty() {
            continue;
        }
        let values: Vec<&str> = line.split('\t').collect();
        visit(&headers, &values);
    }
    Ok(())
}

/// Item tables that can hold craftable equipment.
const EQUIPMENT_TABLES: [(GameTable, &str, bool, bool, bool); 3] = [
    (GameTable::Weapons, "Weapon", true, false, false),
    (GameTable::Armor, "Armor", false, true, false),
    (GameTable::Misc, "Jewelry", false, false, true),
];

fn is_jewelry(code: &str) -> bool {
    matches!(code, "rin" | "amu" | "jew")
}

/// Prefer the app's curated short name (e.g. "Cap") over the raw table name ("Cap/hat").
fn display_base_name(code: &str, table_name: &str) -> String {
    crate::items::base_item_details(code)
        .map(|(name, _)| name.to_string())
        .unwrap_or_else(|| table_name.to_string())
}

fn find_base(code: &str, txt: &TxtData) -> Result<Option<BaseDetails>, String> {
    let mut found = None;
    for (table, label, is_weapon, is_armor, jewelry_only) in EQUIPMENT_TABLES {
        for_each_row(txt, table, label, |headers, row| {
            if found.is_some() {
                return;
            }
            let row_code = cell(headers, row, "code");
            if !row_code.eq_ignore_ascii_case(code) {
                return;
            }
            if jewelry_only && !is_jewelry(row_code) {
                return;
            }
            found = Some(BaseDetails {
                code: row_code.to_string(),
                name: display_base_name(row_code, cell(headers, row, "name")),
                item_type: label,
                type_code: cell(headers, row, "type").to_string(),
                type2_code: cell(headers, row, "type2").to_string(),
                max_sockets: cell(headers, row, "gemsockets").parse().unwrap_or(0),
                is_weapon,
                is_armor,
            });
        })?;
        if found.is_some() {
            break;
        }
    }
    Ok(found)
}

fn base_details(code: &str, txt: &TxtData) -> Result<BaseDetails, String> {
    let code = code.trim().to_lowercase();
    find_base(&code, txt)?.ok_or_else(|| format!("unknown base item code: {code}"))
}

fn affix_fits(affix: &AffixKnowledge, base: &BaseDetails) -> bool {
    affix.item_types.is_empty()
        || affix.item_types.iter().any(|item_type| {
            (item_type == "weap" && base.is_weapon)
                || (item_type == "armo" && base.is_armor)
                || item_type == &base.type_code
                || (!base.type2_code.is_empty() && item_type == &base.type2_code)
        })
}

#[derive(Debug, Deserialize)]
struct ClassicSkillClass {
    skills: Vec<ClassicSkill>,
}

#[derive(Debug, Deserialize)]
struct ClassicSkill {
    id: u16,
    name: String,
}

/// (skill id, skill name, class display name)
type ClassicSkillList = Vec<(u16, String, &'static str)>;

/// Every classic skill as (id, name, class display name), in class order.
fn classic_skills() -> Result<&'static [(u16, String, &'static str)], String> {
    static CACHE: std::sync::OnceLock<Result<ClassicSkillList, String>> =
        std::sync::OnceLock::new();
    CACHE
        .get_or_init(|| {
            let classes: std::collections::HashMap<String, ClassicSkillClass> =
                serde_json::from_str(CLASSIC_SKILL_CATALOG)
                    .map_err(|error| format!("built-in skill data is invalid: {error}"))?;
            let mut skills = Vec::new();
            for (code, class_name) in CLASS_ORDER {
                let Some(class) = classes.get(code) else {
                    continue;
                };
                for skill in &class.skills {
                    skills.push((skill.id, skill.name.clone(), class_name));
                }
            }
            Ok(skills)
        })
        .as_deref()
        .map_err(Clone::clone)
}

fn item_stat_id(txt: &TxtData, code: &str) -> Result<u16, String> {
    let mut found = None;
    for_each_row(txt, GameTable::ItemStatCost, "item stat", |headers, row| {
        if found.is_none() && cell(headers, row, "Stat") == code {
            found = cell(headers, row, "ID").parse().ok();
        }
    })?;
    found.ok_or_else(|| format!("item stat {code} is missing from ItemStatCost"))
}

fn random_seed() -> u32 {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.subsec_nanos())
        .unwrap_or(0);
    (nanos | 1).max(1)
}

/// Build a complete item record from a craft request. Pure: no files or database.
pub(crate) fn build_crafted_item(request: &CraftRequest, txt: &TxtData) -> Result<Item, String> {
    let base = base_details(&request.code, txt)?;
    let quality = match request.quality.as_str() {
        "normal" => ItemQuality::Normal,
        "magic" => ItemQuality::Magic,
        "rare" => ItemQuality::Rare,
        other => {
            return Err(format!(
                "unsupported craft quality: {other} (use normal, magic, or rare)"
            ));
        }
    };
    if request.sockets > base.max_sockets {
        return Err(format!(
            "{} allows at most {} socket(s), got {}",
            base.name, base.max_sockets, request.sockets
        ));
    }

    let prefix = request.prefix.filter(|id| *id != 0);
    let suffix = request.suffix.filter(|id| *id != 0);
    let mut affixes = Vec::new();
    for (kind, id) in [(AffixKind::Prefix, prefix), (AffixKind::Suffix, suffix)] {
        let Some(id) = id else { continue };
        let affix = kind
            .lookup(id)
            .ok_or_else(|| format!("unknown {} id: {id}", kind.describe()))?;
        if !affix_fits(&affix, &base) {
            return Err(format!("{} cannot appear on {}", affix.name, base.name));
        }
        affixes.push(affix);
    }

    let quality_data = match quality {
        ItemQuality::Magic => Some(QualityData::Magic {
            prefix: prefix.unwrap_or(0),
            suffix: suffix.unwrap_or(0),
        }),
        ItemQuality::Rare => Some(QualityData::RareCraft(RareCraftData {
            name_prefix: 0,
            name_suffix: 0,
            prefixes: [prefix.unwrap_or(0), 0, 0],
            suffixes: [suffix.unwrap_or(0), 0, 0],
        })),
        _ => None,
    };

    let mut item = Item {
        code: ItemCode::new(&base.code),
        quality,
        quality_data,
        version: 96,
        seed: random_seed(),
        level: affixes
            .iter()
            .filter_map(|affix| affix.level)
            .max()
            .unwrap_or(1) as u8,
        ..Item::default()
    };
    item.flags |= ItemFlags::IDENTIFIED;
    if request.ethereal {
        item.flags |= ItemFlags::ETHEREAL;
    }
    if request.sockets > 0 {
        item.flags |= ItemFlags::SOCKETED;
        item.sockets = vec![None; request.sockets as usize];
    }
    for affix in &affixes {
        for property in &affix.properties {
            let value = i64::from(property.maximum.or(property.minimum).unwrap_or(0));
            for (stat_id, _direct) in property_stat_ids(&property.code) {
                let stat =
                    Stat::with_layer(StatId(stat_id), property.parameter.unwrap_or(0), value);
                let duplicate = item
                    .stats
                    .iter()
                    .any(|existing| existing.id == stat.id && existing.layer == stat.layer);
                if !duplicate {
                    item.stats.push(stat);
                }
            }
        }
    }

    if !request.skills.is_empty() {
        let single_skill = item_stat_id(txt, "item_singleskill")?;
        let max_level = txt
            .stat_info(StatId(single_skill), 96)
            .map(|info| info.max_semantic_value())
            .unwrap_or(7);
        let known = classic_skills()?;
        let mut seen = std::collections::HashSet::new();
        for skill in &request.skills {
            let Some((_, name, _)) = known.iter().find(|(id, _, _)| *id == skill.id) else {
                return Err(format!("unknown skill id: {}", skill.id));
            };
            if !(1..=i64::from(max_level)).contains(&skill.level) {
                return Err(format!("{name} level must be between 1 and {max_level}"));
            }
            if !seen.insert(skill.id) {
                return Err(format!("{name} is listed more than once"));
            }
            item.stats.push(Stat::with_layer(
                StatId(single_skill),
                i32::from(skill.id),
                skill.level,
            ));
        }
    }

    // Never store a record that cannot be read back.
    let mut bytes = Vec::new();
    item.write(&mut BitWriter::new(&mut bytes), txt, 96)
        .map_err(|error| format!("could not encode crafted item: {error}"))?;
    let mut reader = ::d2s::bits::BitReader::new(&bytes);
    let decoded = Item::read(&mut reader, txt, 96)
        .map_err(|error| format!("crafted item failed validation: {error}"))?;
    if decoded.code_string() != base.code || decoded.quality != quality {
        return Err("crafted item failed validation: decoded fields differ".into());
    }
    Ok(item)
}

fn affix_options(kind: AffixKind, base: &BaseDetails) -> Vec<CraftAffixOption> {
    let mut options = Vec::new();
    let mut collect = |id: u16, affix: &AffixKnowledge| {
        if !affix_fits(affix, base) {
            return;
        }
        options.push(CraftAffixOption {
            id,
            name: affix.name.clone(),
            required_level: affix.required_level.unwrap_or(0),
            item_types: affix.item_types.clone(),
        });
    };
    match kind {
        AffixKind::Prefix => crate::item_knowledge::visit_magic_prefixes(&mut collect),
        AffixKind::Suffix => crate::item_knowledge::visit_magic_suffixes(&mut collect),
    }
    options
}

pub(crate) fn crafting_catalog(
    txt: &TxtData,
    base_code: Option<&str>,
) -> Result<CraftingCatalog, String> {
    let mut bases = Vec::new();
    for (table, label, _is_weapon, _is_armor, jewelry_only) in EQUIPMENT_TABLES {
        for_each_row(txt, table, label, |headers, row| {
            let code = cell(headers, row, "code");
            if code.is_empty() || (jewelry_only && !is_jewelry(code)) {
                return;
            }
            bases.push(CraftBase {
                code: code.to_string(),
                name: display_base_name(code, cell(headers, row, "name")),
                item_type: label.to_string(),
                max_sockets: cell(headers, row, "gemsockets").parse().unwrap_or(0),
                level_req: cell(headers, row, "levelreq").parse().unwrap_or(0),
            });
        })?;
    }
    bases.sort_by(|a, b| a.name.cmp(&b.name).then(a.code.cmp(&b.code)));

    let (prefixes, suffixes) = match base_code {
        Some(code) if !code.trim().is_empty() => {
            let base = base_details(code, txt)?;
            (
                affix_options(AffixKind::Prefix, &base),
                affix_options(AffixKind::Suffix, &base),
            )
        }
        _ => (Vec::new(), Vec::new()),
    };

    let skills = classic_skills()?
        .iter()
        .map(|(id, name, class)| CraftSkillOption {
            id: *id,
            name: name.clone(),
            class: class.to_string(),
        })
        .collect();

    Ok(CraftingCatalog {
        bases,
        prefixes,
        suffixes,
        skills,
    })
}

#[tauri::command]
pub fn crafting_options(base_code: Option<String>) -> Result<CraftingCatalog, String> {
    crafting_catalog(TxtData::embedded(), base_code.as_deref())
}

#[tauri::command]
pub fn craft_item<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    request: CraftRequest,
) -> Result<BankItem, String> {
    let txt = TxtData::embedded();
    let item = build_crafted_item(&request, txt)?;
    let base = base_details(&request.code, txt)?;
    let mut item_data = Vec::new();
    item.write(&mut BitWriter::new(&mut item_data), txt, 96)
        .map_err(|error| format!("could not encode crafted item: {error}"))?;
    let (level_req, class_req) = requirements_from_item_record(&item_data)?;

    let mut values = vec![
        format!("Type: {}", base.item_type),
        format!("D2 item code: {}", base.code),
        format!("Rarity: {:?}", item.quality),
        "Identified".to_string(),
        if request.ethereal {
            "Ethereal".to_string()
        } else {
            "Non-ethereal".to_string()
        },
        "Crafted test item".to_string(),
    ];
    for property in crate::item_knowledge::appraise(&item, 96, txt).properties {
        let layer = if property.layer == 0 {
            String::new()
        } else {
            format!(" (layer {})", property.layer)
        };
        values.push(format!("{} {:+}{layer}", property.stat, property.value));
    }
    for (kind, id) in [
        (AffixKind::Prefix, request.prefix),
        (AffixKind::Suffix, request.suffix),
    ] {
        let Some(id) = id.filter(|id| *id != 0) else {
            continue;
        };
        if let Some(affix) = kind.lookup(id) {
            let label = match kind {
                AffixKind::Prefix => "Prefix",
                AffixKind::Suffix => "Suffix",
            };
            values.push(format!("{label}: {}", affix.name));
        }
    }
    let metadata = serde_json::to_string(&values)
        .map_err(|error| format!("could not encode details: {error}"))?;

    let conn = open_app_db(&app)?;
    let now = now_secs()?;
    let source_key = format!("CRAFT:{}:{:08x}:{now}", base.code, item.seed);
    conn.execute(
        "INSERT INTO bank_items (base_item, affixes_json, level_req, class_req, sockets, icon_path, source_character, banked_at, updated_at, item_data, source_key, requirements_decoded)
         VALUES (?1, ?2, ?3, ?4, ?5, NULL, ?6, ?7, ?7, ?8, ?9, 1)",
        rusqlite::params![
            base.name,
            metadata,
            level_req,
            class_req,
            item.sockets.len() as i32,
            CRAFTED_SOURCE,
            now,
            item_data,
            source_key
        ],
    )
    .map_err(|error| format!("could not store crafted item: {error}"))?;
    let id = conn.last_insert_rowid();

    Ok(BankItem {
        id,
        base_item: base.name,
        affixes_json: metadata,
        level_req,
        class_req,
        sockets: item.sockets.len() as i32,
        icon_path: None,
        variable_gfx_id: item.variable_gfx_id,
        source_character: CRAFTED_SOURCE.into(),
        banked_at: now,
        updated_at: now,
        has_item_data: true,
        transferred_to: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use ::d2s::bits::BitReader;

    fn txt() -> &'static TxtData {
        TxtData::embedded()
    }

    fn request(code: &str, quality: &str) -> CraftRequest {
        CraftRequest {
            code: code.into(),
            quality: quality.into(),
            prefix: None,
            suffix: None,
            sockets: 0,
            ethereal: false,
            skills: Vec::new(),
        }
    }

    fn round_trip(item: &Item) -> Item {
        let mut bytes = Vec::new();
        item.write(&mut BitWriter::new(&mut bytes), txt(), 96)
            .unwrap();
        Item::read(&mut BitReader::new(&bytes), txt(), 96).unwrap()
    }

    #[test]
    fn normal_craft_produces_a_decodable_identified_record() {
        let item = build_crafted_item(&request("cap", "normal"), txt()).unwrap();

        assert_eq!(item.code_string(), "cap");
        assert_eq!(item.quality, ItemQuality::Normal);
        assert!(item.flags.contains(ItemFlags::IDENTIFIED));
        assert_ne!(item.seed, 0, "crafted items need a real fingerprint");
        assert_eq!(round_trip(&item).code_string(), "cap");
    }

    #[test]
    fn magic_craft_applies_affix_stats_with_the_parameter_as_layer() {
        let (id, affix) = (0..=1024u16)
            .find_map(|id| {
                magic_prefix(id)
                    .map(|affix| (id, affix))
                    .filter(|(_, affix)| {
                        affix.item_types.iter().any(|item_type| item_type == "amul")
                            && affix.properties.iter().any(|property| {
                                property.code == "skilltab"
                                    && property.parameter.is_some()
                                    && !property_stat_ids(&property.code).is_empty()
                            })
                    })
            })
            .expect("a skill-tab prefix for amulets exists");
        let property = affix
            .properties
            .iter()
            .find(|property| property.code == "skilltab")
            .unwrap();
        let stat_id = property_stat_ids(&property.code)[0].0;

        let mut craft = request("amu", "magic");
        craft.prefix = Some(id);
        let item = build_crafted_item(&craft, txt()).unwrap();

        assert_eq!(
            item.quality_data,
            Some(QualityData::Magic {
                prefix: id,
                suffix: 0
            })
        );
        assert!(
            item.stats
                .iter()
                .any(|stat| { stat.id.0 == stat_id && stat.layer == property.parameter.unwrap() })
        );
        assert_eq!(round_trip(&item).quality_data, item.quality_data);
    }

    #[test]
    fn rare_craft_stores_prefix_and_suffix_in_rare_slots() {
        let mut craft = request("amu", "rare");
        craft.prefix = Some(74); // Crimson: res-fire
        craft.suffix = Some(21); // of the Apprentice
        let item = build_crafted_item(&craft, txt()).unwrap();

        let Some(QualityData::RareCraft(data)) = &item.quality_data else {
            panic!("rare craft data expected");
        };
        assert_eq!(data.prefixes, [74, 0, 0]);
        assert_eq!(data.suffixes, [21, 0, 0]);
        assert_eq!(round_trip(&item).quality, ItemQuality::Rare);
    }

    #[test]
    fn craft_rejects_unknown_and_non_equipment_bases() {
        let error = build_crafted_item(&request("zzz", "normal"), txt()).unwrap_err();
        assert!(error.contains("unknown base item code: zzz"), "{error}");

        let error = build_crafted_item(&request("hp1", "normal"), txt()).unwrap_err();
        assert!(error.contains("unknown base item code: hp1"), "{error}");

        let error = build_crafted_item(&request("cap", "unique"), txt()).unwrap_err();
        assert!(error.contains("unsupported craft quality"), "{error}");
    }

    #[test]
    fn craft_bounds_sockets_by_the_base_and_sets_flags() {
        let base = base_details("cap", txt()).unwrap();
        assert!(base.max_sockets > 0, "Cap should allow sockets");

        let mut craft = request("cap", "normal");
        craft.sockets = base.max_sockets;
        craft.ethereal = true;
        let item = build_crafted_item(&craft, txt()).unwrap();
        assert_eq!(item.sockets.len(), base.max_sockets as usize);
        assert!(item.flags.contains(ItemFlags::SOCKETED));
        assert!(item.flags.contains(ItemFlags::ETHEREAL));

        craft.sockets = base.max_sockets + 1;
        let error = build_crafted_item(&craft, txt()).unwrap_err();
        assert!(error.contains("allows at most"), "{error}");
    }

    #[test]
    fn craft_rejects_unknown_and_inapplicable_affixes() {
        let mut craft = request("amu", "magic");
        craft.prefix = Some(9999);
        let error = build_crafted_item(&craft, txt()).unwrap_err();
        assert!(error.contains("unknown magic prefix id: 9999"), "{error}");

        let base = base_details("cap", txt()).unwrap();
        let id = (0..=1024u16)
            .find_map(|id| {
                magic_prefix(id)
                    .filter(|affix| !affix_fits(affix, &base))
                    .map(|_| id)
            })
            .expect("some prefix does not fit a Cap");
        craft = request("cap", "magic");
        craft.prefix = Some(id);
        let error = build_crafted_item(&craft, txt()).unwrap_err();
        assert!(error.contains("cannot appear on Cap"), "{error}");
    }

    #[test]
    fn catalog_lists_equipment_and_filters_affixes_for_a_base() {
        let catalog = crafting_catalog(txt(), None).unwrap();
        assert!(!catalog.bases.is_empty());
        assert!(catalog.prefixes.is_empty() && catalog.suffixes.is_empty());
        let cap = catalog
            .bases
            .iter()
            .find(|base| base.code == "cap")
            .unwrap();
        assert_eq!(cap.name, "Cap");
        assert_eq!(cap.item_type, "Armor");
        assert!(cap.max_sockets > 0);
        assert!(
            catalog
                .bases
                .windows(2)
                .all(|pair| pair[0].name <= pair[1].name),
            "bases are sorted by name"
        );

        let catalog = crafting_catalog(txt(), Some("cap")).unwrap();
        assert!(!catalog.prefixes.is_empty());
        let base = base_details("cap", txt()).unwrap();
        assert!(catalog.prefixes.iter().all(|option| {
            magic_prefix(option.id)
                .map(|affix| affix_fits(&affix, &base))
                .unwrap_or(false)
        }));
    }

    #[test]
    fn craft_item_command_stores_the_record_and_leaves_the_bank_on_failure() {
        let app = tauri::test::mock_app();
        let handle = app.handle().clone();
        let dir = crate::test_support::TempDir::new("craft-command");
        let _guard = crate::test_support::DataDirGuard::set(dir.path());

        let stored = craft_item(handle.clone(), request("cap", "normal")).unwrap();
        assert_eq!(stored.source_character, "Crafted");
        assert!(stored.has_item_data);
        assert_eq!(stored.base_item, "Cap");

        let conn = open_app_db(&handle).unwrap();
        let count: i64 = conn
            .query_row("SELECT count(*) FROM bank_items", [], |row| row.get(0))
            .unwrap();
        assert_eq!(count, 1);

        assert!(craft_item(handle.clone(), request("zzz", "normal")).is_err());
        let count: i64 = conn
            .query_row("SELECT count(*) FROM bank_items", [], |row| row.get(0))
            .unwrap();
        assert_eq!(count, 1, "a failed craft must not write a row");
    }

    fn skill_id(name: &str) -> u16 {
        classic_skills()
            .unwrap()
            .iter()
            .find(|(_, skill_name, _)| skill_name == name)
            .unwrap()
            .0
    }

    #[test]
    fn skill_bonuses_are_encoded_as_single_skill_stats() {
        let mut craft = request("cap", "normal");
        craft.skills = vec![
            CraftSkill {
                id: skill_id("Fire Ball"),
                level: 3,
            },
            CraftSkill {
                id: skill_id("Teleport"),
                level: 2,
            },
        ];

        let item = build_crafted_item(&craft, txt()).unwrap();

        let single_skill = item_stat_id(txt(), "item_singleskill").unwrap();
        let has = |id: u16, level: i64| {
            item.stats.iter().any(|stat| {
                stat.id.0 == single_skill && stat.layer == i32::from(id) && stat.value == level
            })
        };
        assert!(has(skill_id("Fire Ball"), 3));
        assert!(has(skill_id("Teleport"), 2));
        let decoded = round_trip(&item);
        assert_eq!(
            decoded
                .stats
                .iter()
                .filter(|stat| stat.id.0 == single_skill)
                .count(),
            2
        );
    }

    #[test]
    fn skill_bonuses_are_validated() {
        let fire_ball = skill_id("Fire Ball");
        let mut craft = request("cap", "normal");

        craft.skills = vec![CraftSkill { id: 9999, level: 1 }];
        let error = build_crafted_item(&craft, txt()).unwrap_err();
        assert!(error.contains("unknown skill id: 9999"), "{error}");

        craft.skills = vec![CraftSkill {
            id: fire_ball,
            level: 0,
        }];
        let error = build_crafted_item(&craft, txt()).unwrap_err();
        assert!(error.contains("level must be between 1 and"), "{error}");

        craft.skills = vec![CraftSkill {
            id: fire_ball,
            level: 99,
        }];
        assert!(build_crafted_item(&craft, txt()).is_err());

        craft.skills = vec![
            CraftSkill {
                id: fire_ball,
                level: 1,
            },
            CraftSkill {
                id: fire_ball,
                level: 2,
            },
        ];
        let error = build_crafted_item(&craft, txt()).unwrap_err();
        assert!(error.contains("more than once"), "{error}");
    }

    #[test]
    fn catalog_lists_every_classic_skill_with_its_class() {
        let catalog = crafting_catalog(txt(), None).unwrap();
        assert_eq!(catalog.skills.len(), 210);
        let fire_ball = catalog
            .skills
            .iter()
            .find(|skill| skill.name == "Fire Ball")
            .unwrap();
        assert_eq!(fire_ball.class, "Sorceress");
    }

    #[test]
    fn crafted_bank_metadata_includes_affix_names_for_search() {
        let app = tauri::test::mock_app();
        let handle = app.handle().clone();
        let dir = crate::test_support::TempDir::new("craft-affix-metadata");
        let _guard = crate::test_support::DataDirGuard::set(dir.path());

        let mut craft = request("cap", "magic");
        craft.prefix = Some(48); // Glimmering: +1 light radius
        let stored = craft_item(handle, craft).unwrap();

        assert!(
            stored.affixes_json.contains("Glimmering"),
            "bank metadata should carry the affix name: {}",
            stored.affixes_json
        );
    }

    #[test]
    fn crafted_skill_metadata_keeps_the_skill_layer_for_search() {
        let app = tauri::test::mock_app();
        let handle = app.handle().clone();
        let dir = crate::test_support::TempDir::new("craft-skill-metadata");
        let _guard = crate::test_support::DataDirGuard::set(dir.path());

        let fire_ball = skill_id("Fire Ball");
        let mut craft = request("8ws", "normal");
        craft.skills = vec![CraftSkill {
            id: fire_ball,
            level: 3,
        }];
        let stored = craft_item(handle, craft).unwrap();

        assert!(
            stored
                .affixes_json
                .contains(&format!("(layer {fire_ball})")),
            "skill lines need the skill id to render and search: {}",
            stored.affixes_json
        );
    }

    #[test]
    fn crafted_metadata_lists_every_skill_bonus() {
        let app = tauri::test::mock_app();
        let handle = app.handle().clone();
        let dir = crate::test_support::TempDir::new("craft-two-skills");
        let _guard = crate::test_support::DataDirGuard::set(dir.path());

        let fire_ball = skill_id("Fire Ball");
        let teleport = skill_id("Teleport");
        let mut craft = request("8ws", "normal");
        craft.skills = vec![
            CraftSkill {
                id: fire_ball,
                level: 3,
            },
            CraftSkill {
                id: teleport,
                level: 2,
            },
        ];
        let stored = craft_item(handle.clone(), craft).unwrap();

        assert!(
            stored
                .affixes_json
                .contains(&format!("(layer {fire_ball})")),
            "Fire Ball missing: {}",
            stored.affixes_json
        );
        assert!(
            stored.affixes_json.contains(&format!("(layer {teleport})")),
            "Teleport missing: {}",
            stored.affixes_json
        );
    }
}

#[cfg(test)]
mod timing_probe {
    #[test]
    fn payload_timing() {
        let txt = ::d2s::TxtData::embedded();
        for code in [None, Some("8ws")] {
            let start = std::time::Instant::now();
            let catalog = super::crafting_catalog(txt, code).unwrap();
            let build = start.elapsed();
            let start = std::time::Instant::now();
            let json = serde_json::to_string(&catalog).unwrap();
            eprintln!(
                "catalog({code:?}) build={build:?} json={:?} bytes={}",
                start.elapsed(),
                json.len()
            );
        }
    }
}
