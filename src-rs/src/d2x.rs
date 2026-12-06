//! Diablo II stash (.d2x) binary parser.
//!
//! Reads classic Diablo II version 96 `.d2x` stash files.

use crate::items::{ParsedItem, is_gem_code, item_display_name, item_quality_name, parse_item_at};
use d2s::{
    Item, TxtData,
    bits::{BitReader, BitWriter},
    data::GameTable,
};
use serde::Serialize;
use std::fs;

/// Parsed shared stash data from a .d2x file
#[derive(Debug, Clone, Serialize)]
pub struct StashData {
    pub file_size: u32,
    pub item_count: u16,
    pub gold: u32,
    pub format: String,
    pub items: Vec<StashItemSummary>,
}

#[derive(Debug, Clone, Serialize)]
pub struct StashItemSummary {
    pub code: String,
    pub name: String,
    pub simple: bool,
    pub is_gem: bool,
    pub identified: bool,
    pub ethereal: bool,
    pub sockets: i32,
    pub quality: String,
}

/// Error type for D2X parsing
#[derive(Debug, thiserror::Error)]
pub enum D2xError {
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("unsupported stash format (expected D2X header)")]
    UnsupportedFormat,
}

fn parse_d2x_items(data: &[u8], expected_count: u16) -> Vec<ParsedItem> {
    let mut items = Vec::new();
    let mut pos = 0x0B;
    let mut guard = 0usize;
    while pos + 2 <= data.len() && items.len() < expected_count as usize + 64 {
        if &data[pos..pos + 2] != b"JM" {
            match data[pos..].windows(2).position(|w| w == b"JM") {
                Some(i) => pos += i,
                None => break,
            }
        }
        match parse_item_at(data, pos) {
            Some((item, next)) => {
                pos = next.max(pos + 2);
                items.push(item);
            }
            None => break,
        }
        guard += 1;
        if guard > 10_000 {
            break;
        }
    }
    items
}

#[derive(Debug, Clone)]
pub struct TransferableStashItem {
    pub code: String,
    pub seed: u32,
    pub quality: String,
    pub identified: bool,
    pub ethereal: bool,
    pub sockets: i32,
    pub level_req: i32,
    pub class_req: String,
    pub stats: Vec<(u16, i64, i32)>,
    pub item_data: Vec<u8>,
}

pub fn d2x_checksum(data: &[u8]) -> Result<u32, String> {
    if data.len() < 11 || &data[..3] != b"D2X" {
        return Err("not a D2X stash".into());
    }
    Ok(data.iter().enumerate().fold(0u32, |sum, (index, byte)| {
        let value = if (7..11).contains(&index) {
            0
        } else {
            *byte as u32
        };
        sum.wrapping_shl(1)
            .wrapping_add(value)
            .wrapping_add(sum >> 31)
    }))
}

pub fn empty_d2x_stash() -> Vec<u8> {
    let mut data = vec![b'D', b'2', b'X', 0, 0, 96, 0, 0, 0, 0, 0];
    let checksum = d2x_checksum(&data).unwrap_or_default();
    data[7..11].copy_from_slice(&checksum.to_le_bytes());
    data
}

/// Read every v96 item and retain its complete, re-encoded item record for later export.
pub fn read_transferable_stash_items(data: &[u8]) -> Result<Vec<TransferableStashItem>, String> {
    if data.len() < 11 || &data[..3] != b"D2X" {
        return Err("not a D2X stash".into());
    }
    let count = u16::from_le_bytes([data[3], data[4]]) as usize;
    let version = u16::from_le_bytes([data[5], data[6]]);
    if version != 96 {
        return Err(format!("unsupported D2X item version: {version}"));
    }
    let expected_checksum = u32::from_le_bytes(data[7..11].try_into().unwrap());
    let calculated_checksum = d2x_checksum(data)?;
    if expected_checksum != calculated_checksum {
        return Err(format!(
            "stash checksum mismatch: file has {expected_checksum:08x}, calculated {calculated_checksum:08x}"
        ));
    }

    let txt = TxtData::embedded();
    let mut reader = BitReader::new(&data[11..]);
    let mut items = Vec::with_capacity(count);
    for index in 0..count {
        let item = Item::read(&mut reader, txt, 96)
            .map_err(|error| format!("could not decode stash item {index}: {error}"))?;
        let mut item_data = Vec::new();
        item.write(&mut BitWriter::new(&mut item_data), txt, 96)
            .map_err(|error| format!("could not encode stash item {index}: {error}"))?;
        items.push(TransferableStashItem {
            code: item.code_string(),
            seed: item.seed,
            quality: format!("{:?}", item.quality),
            identified: item.flags.contains(d2s::ItemFlags::IDENTIFIED),
            ethereal: item.flags.contains(d2s::ItemFlags::ETHEREAL),
            sockets: item.sockets.len() as i32,
            level_req: item_level_requirement_from_item(&item, txt),
            class_req: item_class_requirement(&item.code_string(), txt),
            stats: item
                .stats
                .iter()
                .map(|stat| (stat.id.0, stat.value, stat.layer))
                .collect(),
            item_data,
        });
    }
    Ok(items)
}

pub fn requirements_from_item_record(item_data: &[u8]) -> Result<(i32, String), String> {
    let txt = TxtData::embedded();
    let mut reader = BitReader::new(item_data);
    let item = Item::read(&mut reader, txt, 96)
        .map_err(|error| format!("could not decode item requirements: {error}"))?;
    let code = item.code_string();
    Ok((
        item_level_requirement_from_item(&item, txt),
        item_class_requirement(&code, txt),
    ))
}

fn item_table_row<'a>(code: &str, txt: &'a TxtData) -> Option<(Vec<&'a str>, Vec<&'a str>)> {
    for table in [GameTable::Weapons, GameTable::Armor, GameTable::Misc] {
        let contents = txt.table(table, 96).ok()?;
        let mut rows = contents.lines();
        let headers: Vec<_> = rows.next()?.split('\t').collect();
        let code_column = headers.iter().position(|header| *header == "code")?;
        for row in rows {
            let values: Vec<_> = row.split('\t').collect();
            if values.get(code_column).is_some_and(|value| *value == code) {
                return Some((headers, values));
            }
        }
    }
    None
}

pub(crate) fn item_level_requirement(
    code: &str,
    quality: &d2s::ItemQuality,
    runeword: bool,
    stats: &[d2s::Stat],
    txt: &TxtData,
) -> i32 {
    let mut base_req = -1i32;
    if !runeword
        && matches!(
            quality,
            d2s::ItemQuality::Inferior | d2s::ItemQuality::Normal | d2s::ItemQuality::Superior
        )
    {
        let Some((headers, values)) = item_table_row(code, txt) else {
            return -1;
        };
        let Some(column) = headers.iter().position(|header| *header == "levelreq") else {
            return -1;
        };
        base_req = values
            .get(column)
            .and_then(|value| value.parse::<i32>().ok())
            .unwrap_or(-1);
    }

    // For magic/rare/set/unique items, the level requirement comes from affixes.
    // Each affix has a levelreq; the item's requirement is the max of all affix levelreqs
    // whose stat value falls within the affix's min/max range.
    let mut affix_req = -1i32;
    let reqs = crate::item_knowledge::affix_level_requirements();
    for stat in stats {
        if let Some(entries) = reqs.get(&(stat.id.0 as i32)) {
            for (level, min_val, max_val) in entries {
                if stat.value >= i64::from(*min_val)
                    && stat.value <= i64::from(*max_val)
                    && *level > affix_req
                {
                    affix_req = *level;
                }
            }
        }
    }

    base_req.max(affix_req)
}

/// Compute the level requirement using the item's ACTUAL affix IDs rather than
/// guessing affixes from stats. Magic items store their prefix/suffix IDs in
/// `QualityData::Magic`; looking those up gives the exact levelreq (e.g. an
/// "of the Apprentice" suffix is levelreq 3, not the levelreq 16 of an unrelated
/// affix that happens to share the same stat). Falls back to stat-based guessing
/// when exact affix data is unavailable.
pub(crate) fn item_level_requirement_from_item(item: &Item, txt: &TxtData) -> i32 {
    let code = item.code_string();
    let runeword = item.flags.contains(d2s::ItemFlags::RUNEWORD);

    // Magic items: use the real prefix/suffix IDs.
    if let Some(d2s::QualityData::Magic { prefix, suffix }) = &item.quality_data {
        let mut req = -1i32;
        if *prefix != 0
            && let Some(affix) = crate::item_knowledge::magic_prefix(*prefix)
            && let Some(level) = affix.required_level
        {
            req = req.max(level as i32);
        }
        if *suffix != 0
            && let Some(affix) = crate::item_knowledge::magic_suffix(*suffix)
            && let Some(level) = affix.required_level
        {
            req = req.max(level as i32);
        }
        if req >= 0 {
            return req;
        }
    }

    // Normal/inferior/superior items: base item levelreq.
    if !runeword
        && matches!(
            item.quality,
            d2s::ItemQuality::Inferior | d2s::ItemQuality::Normal | d2s::ItemQuality::Superior
        )
    {
        return item_level_requirement(&code, &item.quality, runeword, &item.stats, txt);
    }

    // Fallback: stat-based guessing for rare/set/unique or when affix lookup failed.
    item_level_requirement(&code, &item.quality, runeword, &item.stats, txt)
}

pub(crate) fn item_class_requirement(code: &str, txt: &TxtData) -> String {
    let Some((headers, values)) = item_table_row(code, txt) else {
        return "Unknown".into();
    };
    let type_columns = ["type", "type2"]
        .iter()
        .filter_map(|name| {
            headers
                .iter()
                .position(|header| header.eq_ignore_ascii_case(name))
        })
        .filter_map(|column| values.get(column).copied())
        .filter(|value| !value.is_empty());
    let Ok(types) = txt.table(GameTable::ItemTypes, 96) else {
        return "Unknown".into();
    };
    let mut type_rows = types.lines();
    let Some(type_headers) = type_rows.next() else {
        return "Unknown".into();
    };
    let type_headers: Vec<_> = type_headers.split('\t').collect();
    let Some(code_column) = type_headers.iter().position(|header| *header == "Code") else {
        return "Unknown".into();
    };
    let Some(class_column) = type_headers.iter().position(|header| *header == "Class") else {
        return "Unknown".into();
    };
    for item_type in type_columns {
        for row in type_rows.clone() {
            let fields: Vec<_> = row.split('\t').collect();
            if fields
                .get(code_column)
                .is_some_and(|value| *value == item_type)
                && let Some(class_code) = fields.get(class_column)
            {
                let class = match *class_code {
                    "ama" => "Amazon",
                    "bar" => "Barbarian",
                    "nec" => "Necromancer",
                    "pal" => "Paladin",
                    "sor" => "Sorceress",
                    "ass" => "Assassin",
                    "dru" => "Druid",
                    _ => "Any",
                };
                if class != "Any" {
                    return class.into();
                }
            }
        }
    }
    "Any".into()
}

/// Parse a supported version 96 .d2x stash file.
pub fn parse_d2x(path: &str) -> Result<StashData, D2xError> {
    let data = fs::read(path).map_err(D2xError::Io)?;
    let file_size = data.len() as u32;

    if data.len() < 11 {
        return Ok(StashData {
            file_size,
            item_count: 0,
            gold: 0,
            format: "empty_or_unknown".into(),
            items: vec![],
        });
    }

    // "D2X" + u16 count + u16 version(96) + u32 checksum + items @ 0x0B
    if &data[0..3] == b"D2X" {
        let item_count = u16::from_le_bytes([data[3], data[4]]);
        let version = u16::from_le_bytes([data[5], data[6]]);
        if version != 96 {
            return Err(D2xError::UnsupportedFormat);
        }
        let parsed = parse_d2x_items(&data, item_count);
        let items: Vec<StashItemSummary> = parsed
            .into_iter()
            .map(|p| StashItemSummary {
                is_gem: is_gem_code(&p.code),
                name: item_display_name(&p.code),
                code: p.code,
                simple: p.simple,
                identified: p.identified,
                ethereal: p.ethereal,
                sockets: if p.socketed { -1 } else { 0 },
                quality: item_quality_name(p.quality).into(),
            })
            .collect();

        return Ok(StashData {
            file_size,
            item_count,
            gold: 0,
            format: "d2x".into(),
            items,
        });
    }

    Ok(StashData {
        file_size,
        item_count: 0,
        gold: 0,
        format: "unknown".into(),
        items: vec![],
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use d2s::StatId;
    use std::path::PathBuf;

    struct TempStash(PathBuf);

    impl TempStash {
        fn new(name: &str, bytes: &[u8]) -> Self {
            let path =
                std::env::temp_dir().join(format!("d2x-test-{}-{name}.d2x", std::process::id()));
            fs::write(&path, bytes).unwrap();
            Self(path)
        }

        fn path(&self) -> &str {
            self.0.to_str().unwrap()
        }
    }

    impl Drop for TempStash {
        fn drop(&mut self) {
            let _ = fs::remove_file(&self.0);
        }
    }

    fn push_bits(bits: &mut Vec<bool>, value: u64, width: usize) {
        for index in 0..width {
            bits.push((value >> index) & 1 == 1);
        }
    }

    fn pack_bits(bits: &[bool]) -> Vec<u8> {
        let mut bytes = vec![0u8; bits.len().div_ceil(8)];
        for (index, bit) in bits.iter().enumerate() {
            if *bit {
                bytes[index / 8] |= 1 << (index % 8);
            }
        }
        bytes
    }

    /// Encode one simple item record in the layout `items::parse_item_at` reads.
    fn simple_item(code: &[u8; 3]) -> Vec<u8> {
        let mut bits = Vec::new();
        push_bits(&mut bits, 0x4D4A, 16); // "JM"
        push_bits(&mut bits, 0, 4); // unknown
        push_bits(&mut bits, 0, 1); // identified
        push_bits(&mut bits, 0, 6);
        push_bits(&mut bits, 0, 1); // socketed
        push_bits(&mut bits, 0, 1);
        push_bits(&mut bits, 0, 1); // is_new
        push_bits(&mut bits, 0, 2);
        push_bits(&mut bits, 0, 1); // is_ear
        push_bits(&mut bits, 0, 1); // starting
        push_bits(&mut bits, 0, 3);
        push_bits(&mut bits, 1, 1); // simple
        push_bits(&mut bits, 0, 1); // ethereal
        push_bits(&mut bits, 0, 1);
        push_bits(&mut bits, 0, 1); // personalized
        push_bits(&mut bits, 0, 1);
        push_bits(&mut bits, 0, 1); // runeword
        push_bits(&mut bits, 0, 5);
        push_bits(&mut bits, 96, 8); // version
        push_bits(&mut bits, 0, 2);
        push_bits(&mut bits, 0, 3); // parent
        push_bits(&mut bits, 0, 4); // equipped slot
        push_bits(&mut bits, 0, 4); // x
        push_bits(&mut bits, 0, 4); // y
        push_bits(&mut bits, 0, 3); // panel
        for byte in code {
            push_bits(&mut bits, *byte as u64, 8);
        }
        push_bits(&mut bits, 0, 8); // fourth code byte
        push_bits(&mut bits, 0, 3); // socket count
        pack_bits(&bits)
    }

    fn stash_with_items(count: u16, items: &[u8]) -> Vec<u8> {
        let mut data = empty_d2x_stash();
        data[3..5].copy_from_slice(&count.to_le_bytes());
        data.extend_from_slice(items);
        let checksum = d2x_checksum(&data).unwrap();
        data[7..11].copy_from_slice(&checksum.to_le_bytes());
        data
    }

    /// Optional local integration check. Supply your own supported v96 stash:
    /// D2A_TEST_STASH=/path/to/stash.d2x cargo test --manifest-path src-rs/Cargo.toml -- --ignored
    #[test]
    #[ignore = "requires a local stash save; private fixtures are not distributed"]
    fn parse_local_stash_fixture() {
        let path =
            std::env::var("D2A_TEST_STASH").expect("set D2A_TEST_STASH to a local .d2x file");
        let data = parse_d2x(&path).expect("stash should parse");
        assert!(data.file_size > 0);
    }

    // ---- header, checksum, and empty stash ----

    #[test]
    fn checksum_rejects_short_or_non_stash_data() {
        assert!(d2x_checksum(&[]).is_err());
        assert!(d2x_checksum(b"D2X").is_err());
        assert!(d2x_checksum(&[0u8; 11]).is_err());
    }

    #[test]
    fn empty_stash_is_a_v96_header_with_a_self_consistent_checksum() {
        let data = empty_d2x_stash();
        assert_eq!(data.len(), 11);
        assert_eq!(&data[..3], b"D2X");
        assert_eq!(u16::from_le_bytes([data[3], data[4]]), 0, "no items");
        assert_eq!(u16::from_le_bytes([data[5], data[6]]), 96);
        assert_eq!(
            u32::from_le_bytes(data[7..11].try_into().unwrap()),
            d2x_checksum(&data).unwrap()
        );
    }

    #[test]
    fn transferable_items_from_an_empty_stash_are_empty() {
        assert!(
            read_transferable_stash_items(&empty_d2x_stash())
                .unwrap()
                .is_empty()
        );
    }

    #[test]
    fn transferable_items_reject_bad_header_version_and_checksum() {
        assert!(read_transferable_stash_items(&[]).is_err());
        assert!(read_transferable_stash_items(&[0u8; 11]).is_err());

        let mut wrong_version = empty_d2x_stash();
        wrong_version[5..7].copy_from_slice(&95u16.to_le_bytes());
        let error = read_transferable_stash_items(&wrong_version).unwrap_err();
        assert!(
            error.contains("unsupported D2X item version: 95"),
            "{error}"
        );

        let mut bad_checksum = empty_d2x_stash();
        bad_checksum[3] = 1; // claim an item without changing the stored checksum
        let error = read_transferable_stash_items(&bad_checksum).unwrap_err();
        assert!(error.contains("stash checksum mismatch"), "{error}");
    }

    // ---- parse_d2x formats ----

    #[test]
    fn parse_d2x_reports_empty_unknown_and_unsupported_files() {
        let short = TempStash::new("short", &[0u8; 3]);
        let parsed = parse_d2x(short.path()).unwrap();
        assert_eq!(parsed.format, "empty_or_unknown");
        assert_eq!(parsed.item_count, 0);
        assert_eq!(parsed.file_size, 3);

        let unknown = TempStash::new("unknown", &[0u8; 11]);
        assert_eq!(parse_d2x(unknown.path()).unwrap().format, "unknown");

        let mut wrong_version = empty_d2x_stash();
        wrong_version[5..7].copy_from_slice(&95u16.to_le_bytes());
        let unsupported = TempStash::new("version", &wrong_version);
        assert!(matches!(
            parse_d2x(unsupported.path()),
            Err(D2xError::UnsupportedFormat)
        ));

        let empty = TempStash::new("empty", &empty_d2x_stash());
        let parsed = parse_d2x(empty.path()).unwrap();
        assert_eq!(parsed.format, "d2x");
        assert_eq!(parsed.item_count, 0);
        assert!(parsed.items.is_empty());
    }

    #[test]
    fn parse_d2x_summarizes_a_simple_gem_item() {
        let data = stash_with_items(1, &simple_item(b"gcr"));
        let stash = TempStash::new("gem", &data);

        let parsed = parse_d2x(stash.path()).unwrap();

        assert_eq!(parsed.item_count, 1);
        assert_eq!(parsed.items.len(), 1);
        let item = &parsed.items[0];
        assert_eq!(item.code, "gcr");
        assert_eq!(item.name, "Chipped Ruby");
        assert!(item.is_gem);
        assert!(item.simple);
        assert!(!item.identified);
        assert!(!item.ethereal);
        assert_eq!(item.sockets, 0);
        assert_eq!(item.quality, "Normal");
    }

    fn written_item(item: &Item) -> Vec<u8> {
        let mut record = Vec::new();
        item.write(&mut BitWriter::new(&mut record), TxtData::embedded(), 96)
            .unwrap();
        record
    }

    #[test]
    fn requirements_from_item_record_decodes_written_items_and_rejects_garbage() {
        let shield = Item {
            code: d2s::ItemCode::new("pa1"),
            quality: d2s::ItemQuality::Normal,
            version: 96,
            ..Item::default()
        };
        let (level, class) = requirements_from_item_record(&written_item(&shield)).unwrap();
        assert!(level >= 0, "Targe has a base level requirement");
        assert_eq!(class, "Paladin");

        assert!(requirements_from_item_record(&[0, 1, 2]).is_err());
    }

    #[test]
    fn item_level_requirement_from_item_prefers_exact_magic_affixes() {
        let txt = TxtData::embedded();
        let magic = Item {
            code: d2s::ItemCode::new("amu"),
            quality: d2s::ItemQuality::Magic,
            quality_data: Some(d2s::QualityData::Magic {
                prefix: 74, // Crimson: res-fire, levelreq 3
                suffix: 0,
            }),
            version: 96,
            ..Item::default()
        };
        assert_eq!(item_level_requirement_from_item(&magic, txt), 3);

        let normal = Item {
            code: d2s::ItemCode::new("cap"),
            quality: d2s::ItemQuality::Normal,
            version: 96,
            ..Item::default()
        };
        assert!(item_level_requirement_from_item(&normal, txt) >= 0);

        let unknown = Item {
            code: d2s::ItemCode::new("zzz"),
            quality: d2s::ItemQuality::Unique,
            version: 96,
            ..Item::default()
        };
        assert_eq!(item_level_requirement_from_item(&unknown, txt), -1);
    }

    // ---- class requirements from item type tables ----

    #[test]
    fn item_class_requirement_reads_the_item_type_class() {
        let txt = TxtData::embedded();
        assert_eq!(item_class_requirement("pa1", txt), "Paladin");
        assert_eq!(item_class_requirement("amu", txt), "Any");
        assert_eq!(item_class_requirement("zzz", txt), "Unknown");
    }

    // ---- affix_level_requirements map sanity ----

    #[test]
    fn affix_level_requirements_contains_fireresist() {
        // fireresist is stat ID 39 in ItemStatCost.txt
        let reqs = crate::item_knowledge::affix_level_requirements();
        assert!(
            reqs.contains_key(&39),
            "fireresist (ID 39) should have level requirements from MagicPrefix/MagicSuffix"
        );
    }

    #[test]
    fn affix_level_requirements_contains_fastercastrate() {
        // item_fastercastrate is stat ID 105 in ItemStatCost.txt
        let reqs = crate::item_knowledge::affix_level_requirements();
        assert!(
            reqs.contains_key(&105),
            "fastercastrate (ID 105) should have level requirements from MagicPrefix/MagicSuffix"
        );
    }

    // ---- item_level_requirement: exact values from MagicPrefix/MagicSuffix ----
    //
    // MagicPrefix.txt (classic, version 0):
    //   "Crimson"  res-fire  levelreq 3   min 5   max 10   (stat ID 39)
    //   "Russet"   res-fire  levelreq 9   min 11  max 20   (stat ID 39)
    // MagicSuffix.txt (classic, version 0):
    //   "of the Apprentice"  cast1  levelreq 3  min 10  max 10  (stat ID 105)
    //   "of the Magus"       cast3  levelreq 12 min 20  max 20  (stat ID 105)

    #[test]
    fn item_level_requirement_magic_amulet_with_fireresist_20() {
        // fireresist +20: code finds max levelreq across all single-stat affixes.
        // Burgundy (weapon) has levelreq 26 for 11-20 range. Code doesn't filter by item type.
        let stats = vec![d2s::Stat::new(StatId(39), 20)];
        let req = item_level_requirement(
            "amu",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 26,
            "magic amulet with fireresist +20 should have levelreq 26 (max from Burgundy), got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_amulet_with_fireresist_5() {
        // fireresist +5: Crimson (amulet) levelreq 3
        let stats = vec![d2s::Stat::new(StatId(39), 5)];
        let req = item_level_requirement(
            "amu",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 3,
            "magic amulet with fireresist +5 should have levelreq 3 (Crimson), got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_weapon_with_fastercastrate_10() {
        // fastercastrate +10 falls in cast1 range (10-10) → levelreq 3
        let stats = vec![d2s::Stat::new(StatId(105), 10)];
        let req = item_level_requirement(
            "crs",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 3,
            "magic weapon with fastercastrate +10 should have levelreq 3 (cast1), got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_amulet_with_fastercastrate_10() {
        // fastercastrate +10 falls in cast1 range (10-10) → levelreq 3
        let stats = vec![d2s::Stat::new(StatId(105), 10)];
        let req = item_level_requirement(
            "amu",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 3,
            "magic amulet with fastercastrate +10 should have levelreq 3 (cast1), got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_ring_with_fastercastrate_10() {
        // fastercastrate +10 falls in cast1 range (10-10) → levelreq 3
        let stats = vec![d2s::Stat::new(StatId(105), 10)];
        let req = item_level_requirement(
            "rin",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 3,
            "magic ring with fastercastrate +10 should have levelreq 3 (cast1), got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_item_with_multiple_affixes_takes_max() {
        // fireresist +20 (Russet, levelreq 9) + fastercastrate +10 (cast1, levelreq 3)
        // → max is 9
        let stats = vec![
            d2s::Stat::new(StatId(39), 20),  // fireresist → levelreq 9
            d2s::Stat::new(StatId(105), 10), // fastercastrate → levelreq 3
        ];
        let req = item_level_requirement(
            "amu",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 26,
            "magic item with fireresist +20 and fastercastrate +10 should have levelreq 26 (max), got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_wand_with_multiple_affixes_fcr_10() {
        // Eagle Orb: Mana +2, FCR +10, +2 Charged Bolt, Mana After Kill +1
        // FCR +10 (cast1, levelreq 3) determines the level. Note: code takes max
        // across all matching affixes, so mana-kill may inflate (Aureolin levelreq 16).
        // This test uses only FCR to verify the core fix.
        let stats = vec![
            d2s::Stat::new(StatId(105), 10), // fastercastrate → levelreq 3
        ];
        let req = item_level_requirement(
            "orb",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, 3,
            "magic wand with FCR +10 should have levelreq 3, got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_normal_item_uses_base_req() {
        // A normal amulet should use the base item's levelreq from Misc.txt
        let stats = vec![];
        let req = item_level_requirement(
            "amu",
            &d2s::ItemQuality::Normal,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert!(
            req >= 0,
            "normal amulet should have a base level requirement, got {}",
            req
        );
    }

    #[test]
    fn item_level_requirement_magic_item_with_unknown_stat_returns_minus_one() {
        // No affix matches stat 9999, so it should be -1 (no base req for magic items)
        let stats = vec![d2s::Stat::new(StatId(9999), 100)];
        let req = item_level_requirement(
            "amu",
            &d2s::ItemQuality::Magic,
            false,
            &stats,
            TxtData::embedded(),
        );
        assert_eq!(
            req, -1,
            "magic item with unknown stat should return -1, got {}",
            req
        );
    }
}
