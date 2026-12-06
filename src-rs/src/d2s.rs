//! Diablo II character file (.d2s) binary parser.
//!
//! Reads classic Diablo II (1.13d + LOD) character save files.
//! Original files are never modified — this is read-only.

use serde::Serialize;
use std::fs;
use std::io::{Cursor, Read};

use crate::items::{BitReader, base_item_details, parse_item_at};

/// Diablo II character classes
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[repr(u8)]
pub enum CharClass {
    Amazon = 0,
    Sorceress = 1,
    Necromancer = 2,
    Paladin = 3,
    Barbarian = 4,
    Druid = 5,
    Assassin = 6,
    Unknown(u8),
}

impl From<u8> for CharClass {
    fn from(b: u8) -> Self {
        match b {
            0 => CharClass::Amazon,
            1 => CharClass::Sorceress,
            2 => CharClass::Necromancer,
            3 => CharClass::Paladin,
            4 => CharClass::Barbarian,
            5 => CharClass::Druid,
            6 => CharClass::Assassin,
            other => CharClass::Unknown(other),
        }
    }
}

/// Parsed character data from a .d2s file
#[derive(Debug, Clone, Serialize)]
pub struct CharacterData {
    pub name: String,
    pub class: CharClass,
    pub level: u8,
    pub save_version: u32,
    pub experience: u32,
    pub strength: u16,
    pub dexterity: u16,
    pub vitality: u16,
    pub energy: u16,
    pub life: u16,
    pub mana: u16,
    pub stamina: u16,
    pub gold: u32,
    pub stash_gold: u32,
    pub stat_points: u16,
    pub skill_points: u16,
    pub file_size: u32,
    /// Set to true when stat offsets have been validated against real files
    pub stats_validated: bool,
    pub equipped_items: Vec<EquippedItem>,
}

#[derive(Debug, Clone, Serialize)]
pub struct EquippedItem {
    pub code: String,
    pub name: String,
    pub item_type: String,
    pub slot: String,
    pub identified: bool,
    pub ethereal: bool,
    pub socketed: bool,
    pub variable_gfx_id: Option<u8>,
}

#[derive(Default)]
struct ParsedStats {
    strength: u16,
    dexterity: u16,
    vitality: u16,
    energy: u16,
    life: u16,
    mana: u16,
    stamina: u16,
    gold: u32,
    stash_gold: u32,
    stat_points: u16,
    skill_points: u16,
    experience: u32,
    level: Option<u8>,
}

fn stat_bit_width(id: u64) -> Option<usize> {
    match id {
        0..=4 => Some(10),
        5 => Some(8),
        6..=11 => Some(21),
        12 => Some(7),
        13 => Some(32),
        14..=15 => Some(25),
        _ => None,
    }
}

fn parse_stats(data: &[u8], header_level: u8) -> Option<(ParsedStats, usize)> {
    const STATS_OFFSET: usize = 0x2FD;
    if data.get(STATS_OFFSET..STATS_OFFSET + 2)? != b"gf" {
        return None;
    }

    let mut bits = BitReader::new(data, STATS_OFFSET + 2);
    let mut stats = ParsedStats::default();
    let mut found_level = false;
    let mut terminated = false;

    for _ in 0..64 {
        let id = bits.read(9)?;
        if id == 0x1ff {
            terminated = true;
            break;
        }
        let width = stat_bit_width(id)?;
        let raw = bits.read(width)? as u32;
        match id {
            0 => stats.strength = raw as u16,
            1 => stats.energy = raw as u16,
            2 => stats.dexterity = raw as u16,
            3 => stats.vitality = raw as u16,
            4 => stats.stat_points = raw as u16,
            5 => stats.skill_points = raw as u16,
            6 | 7 => stats.life = (raw / 256).min(u16::MAX as u32) as u16,
            8 | 9 => stats.mana = (raw / 256).min(u16::MAX as u32) as u16,
            10 | 11 => stats.stamina = (raw / 256).min(u16::MAX as u32) as u16,
            12 => {
                stats.level = Some(raw as u8);
                found_level = raw as u8 == header_level;
            }
            13 => stats.experience = raw,
            14 => stats.gold = raw,
            15 => stats.stash_gold = raw,
            _ => {}
        }
    }

    if terminated && found_level {
        Some((stats, bits.byte_pos()))
    } else {
        None
    }
}

fn equipment_slot_name(slot: u8) -> &'static str {
    match slot {
        1 => "Head",
        2 => "Amulet",
        3 => "Armor",
        4 => "Right hand",
        5 => "Left hand",
        6 => "Right ring",
        7 => "Left ring",
        8 => "Belt",
        9 => "Boots",
        10 => "Gloves",
        11 => "Swap right hand",
        12 => "Swap left hand",
        _ => "Unknown slot",
    }
}

fn parse_equipped_items(data: &[u8], stats_end: usize) -> Vec<EquippedItem> {
    if data.get(stats_end..stats_end + 2) != Some(b"if") {
        return vec![];
    }
    let list_header = stats_end + 32;
    if data.get(list_header..list_header + 2) != Some(b"JM") {
        return vec![];
    }
    let items_start = list_header + 4;
    let items_end = data[items_start..]
        .windows(2)
        .position(|marker| marker == b"jf")
        .map(|offset| items_start + offset)
        .unwrap_or(data.len());

    let mut equipped = Vec::new();
    for offset in items_start..items_end.saturating_sub(1) {
        if data.get(offset..offset + 2) != Some(b"JM") {
            continue;
        }
        let Some((item, _)) = parse_item_at(data, offset) else {
            continue;
        };
        if item.parent != 1 || !(1..=12).contains(&item.equipped_slot) {
            continue;
        }
        let Some((name, item_type)) = base_item_details(&item.code) else {
            continue;
        };
        if equipped.iter().any(|existing: &EquippedItem| {
            existing.code == item.code && existing.slot == equipment_slot_name(item.equipped_slot)
        }) {
            continue;
        }
        equipped.push(EquippedItem {
            code: item.code,
            name: name.into(),
            item_type: item_type.into(),
            slot: equipment_slot_name(item.equipped_slot).into(),
            identified: item.identified,
            ethereal: item.ethereal,
            socketed: item.socketed,
            variable_gfx_id: item.variable_gfx_id,
        });
    }
    equipped
}

/// Error type for D2S parsing
#[derive(Debug, thiserror::Error)]
pub enum D2sError {
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("invalid signature: expected 0xAA55AA55, got 0x{0:08X}")]
    InvalidSignature(u32),
    #[error("file too short: {0} bytes, expected at least {1}")]
    TooShort(usize, usize),
    #[error("invalid name encoding")]
    InvalidName,
}

/// Read a little-endian u32 from a cursor
fn read_u32(cursor: &mut Cursor<&[u8]>) -> Result<u32, std::io::Error> {
    let mut buf = [0u8; 4];
    cursor.read_exact(&mut buf)?;
    Ok(u32::from_le_bytes(buf))
}

/// Read a little-endian u16 from a cursor
fn read_u16(cursor: &mut Cursor<&[u8]>) -> Result<u16, std::io::Error> {
    let mut buf = [0u8; 2];
    cursor.read_exact(&mut buf)?;
    Ok(u16::from_le_bytes(buf))
}

/// Read a little-endian u8 from a cursor
fn read_u8(cursor: &mut Cursor<&[u8]>) -> Result<u8, std::io::Error> {
    let mut buf = [0u8; 1];
    cursor.read_exact(&mut buf)?;
    Ok(buf[0])
}

/// Parse a .d2s character file
pub fn parse_d2s(path: &str) -> Result<CharacterData, D2sError> {
    let data = fs::read(path).map_err(D2sError::Io)?;

    if data.len() < 0x30 {
        return Err(D2sError::TooShort(data.len(), 0x30));
    }

    let mut cursor = Cursor::new(data.as_slice());

    // Header layout (v1.10+ / version id 0x60) — see krisives/d2s-format
    // 0x00 signature, 0x04 version, 0x08 file size, 0x0C checksum,
    // 0x10 active weapon, 0x14 name[16], 0x24 status, 0x25 progression,
    // 0x26 unk[2], 0x28 class, 0x29 unk[2], 0x2B level, …

    // Signature: 0xAA55AA55 (stored as 55 AA 55 AA in little-endian)
    let signature = read_u32(&mut cursor)?;
    if signature != 0xAA55AA55 {
        return Err(D2sError::InvalidSignature(signature));
    }

    // Offset 0x04: file version (0x60 = 1.10+)
    let save_version = read_u32(&mut cursor)?;

    // Offset 0x08: file size
    let file_size = read_u32(&mut cursor)?;

    // Offset 0x0C: checksum (skip)
    let _checksum = read_u32(&mut cursor)?;

    // Offset 0x10: active weapon set
    let _active_weapon = read_u32(&mut cursor)?;

    // Offset 0x14: character name (16 bytes, null-padded)
    let mut name_bytes = [0u8; 16];
    cursor.read_exact(&mut name_bytes)?;
    let name = String::from_utf8(
        name_bytes
            .iter()
            .take_while(|&&b| b != 0)
            .copied()
            .collect(),
    )
    .map_err(|_| D2sError::InvalidName)?;

    // Offset 0x24: status / progression (not experience — that is bit-packed in stats)
    cursor.set_position(0x24);
    let _status = read_u8(&mut cursor)?;
    let _progression = read_u8(&mut cursor)?;
    let _unk_26 = read_u16(&mut cursor)?;

    // Offset 0x28: class
    let class_byte = read_u8(&mut cursor)?;
    let class = CharClass::from(class_byte);

    // Offset 0x29: unknown (commonly 0x10, 0x1E) — NOT level
    let _unk_29 = read_u16(&mut cursor)?;

    // Offset 0x2B: character level (character-select screen value)
    let level = read_u8(&mut cursor)?;

    // Attributes and experience are 9-bit stat ids followed by values of
    // per-stat widths. Vitals use an 8-bit fractional component in the save.
    let parsed_stats = parse_stats(&data, level);
    let stats_validated = parsed_stats.is_some();
    let (stats, stats_end) = parsed_stats.unwrap_or_default();
    let equipped_items = if stats_validated {
        parse_equipped_items(&data, stats_end)
    } else {
        vec![]
    };

    Ok(CharacterData {
        name,
        class,
        level,
        save_version,
        experience: stats.experience,
        strength: stats.strength,
        dexterity: stats.dexterity,
        vitality: stats.vitality,
        energy: stats.energy,
        life: stats.life,
        mana: stats.mana,
        stamina: stats.stamina,
        gold: stats.gold,
        stash_gold: stats.stash_gold,
        stat_points: stats.stat_points,
        skill_points: stats.skill_points,
        file_size,
        stats_validated,
        equipped_items,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    struct TempSave(PathBuf);

    impl TempSave {
        fn new(name: &str, bytes: &[u8]) -> Self {
            let path =
                std::env::temp_dir().join(format!("d2s-test-{}-{name}.d2s", std::process::id()));
            fs::write(&path, bytes).unwrap();
            Self(path)
        }

        fn path(&self) -> &str {
            self.0.to_str().unwrap()
        }
    }

    impl Drop for TempSave {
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

    /// Encode `(stat id, bit width, raw value)` entries followed by the 0x1ff terminator.
    fn encode_stats(entries: &[(u64, usize, u64)]) -> Vec<u8> {
        let mut bits = Vec::new();
        for (id, width, raw) in entries {
            push_bits(&mut bits, *id, 9);
            push_bits(&mut bits, *raw, *width);
        }
        push_bits(&mut bits, 0x1ff, 9);
        pack_bits(&bits)
    }

    fn save_with_stats(header_level: u8, stats: &[u8]) -> Vec<u8> {
        let mut data = vec![0u8; 0x2FD];
        data[0x2b] = header_level;
        data.extend_from_slice(b"gf");
        data.extend_from_slice(stats);
        data
    }

    fn minimal_save(name: &[u8; 16], class: u8, level: u8) -> Vec<u8> {
        let mut data = vec![0u8; 0x30];
        data[0..4].copy_from_slice(&0xAA55AA55u32.to_le_bytes());
        data[4..8].copy_from_slice(&96u32.to_le_bytes());
        data[8..12].copy_from_slice(&0x30u32.to_le_bytes());
        data[0x14..0x24].copy_from_slice(name);
        data[0x28] = class;
        data[0x2b] = level;
        data
    }

    /// Encode one simple item record in the layout `items::parse_item_at` reads.
    fn simple_item(code: &[u8; 3], parent: u8, slot: u8) -> Vec<u8> {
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
        push_bits(&mut bits, parent as u64, 3);
        push_bits(&mut bits, slot as u64, 4);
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

    #[test]
    fn parse_equipped_items_requires_the_if_and_jm_markers() {
        assert!(parse_equipped_items(&[], 0).is_empty());

        let mut only_if = b"if".to_vec();
        only_if.resize(64, 0);
        assert!(parse_equipped_items(&only_if, 0).is_empty());
    }

    #[test]
    fn parse_equipped_items_keeps_parented_slots_dedupes_and_skips_unknown_bases() {
        let mut data = Vec::new();
        data.extend_from_slice(b"if");
        data.resize(32, 0);
        data.extend_from_slice(b"JM");
        data.extend_from_slice(&[0, 0]);
        data.extend_from_slice(&simple_item(b"cap", 1, 3));
        data.extend_from_slice(&simple_item(b"cap", 1, 3)); // duplicate code + slot
        data.extend_from_slice(&simple_item(b"cap", 2, 3)); // not equipped by the player
        data.extend_from_slice(&simple_item(b"zzz", 1, 4)); // unknown base code
        data.extend_from_slice(&simple_item(b"rin", 1, 6));
        data.extend_from_slice(b"jf");

        let equipped = parse_equipped_items(&data, 0);

        assert_eq!(equipped.len(), 2);
        assert_eq!(equipped[0].code, "cap");
        assert_eq!(equipped[0].slot, "Armor");
        assert_eq!(equipped[0].name, "Cap");
        assert_eq!(equipped[1].code, "rin");
        assert_eq!(equipped[1].slot, "Right ring");
    }

    #[test]
    fn char_class_maps_known_ids_and_preserves_unknown_bytes() {
        assert_eq!(CharClass::from(0), CharClass::Amazon);
        assert_eq!(CharClass::from(3), CharClass::Paladin);
        assert_eq!(CharClass::from(6), CharClass::Assassin);
        assert_eq!(CharClass::from(7), CharClass::Unknown(7));
        assert_eq!(CharClass::from(255), CharClass::Unknown(255));
    }

    #[test]
    fn stat_bit_width_matches_the_v96_layout_and_rejects_unknown_ids() {
        assert_eq!(stat_bit_width(0), Some(10));
        assert_eq!(stat_bit_width(4), Some(10));
        assert_eq!(stat_bit_width(5), Some(8));
        assert_eq!(stat_bit_width(6), Some(21));
        assert_eq!(stat_bit_width(11), Some(21));
        assert_eq!(stat_bit_width(12), Some(7));
        assert_eq!(stat_bit_width(13), Some(32));
        assert_eq!(stat_bit_width(14), Some(25));
        assert_eq!(stat_bit_width(15), Some(25));
        assert_eq!(stat_bit_width(16), None);
        assert_eq!(stat_bit_width(0x1ff), None);
    }

    #[test]
    fn equipment_slot_names_cover_every_body_slot_and_default_unknown() {
        assert_eq!(equipment_slot_name(1), "Head");
        assert_eq!(equipment_slot_name(2), "Amulet");
        assert_eq!(equipment_slot_name(3), "Armor");
        assert_eq!(equipment_slot_name(4), "Right hand");
        assert_eq!(equipment_slot_name(5), "Left hand");
        assert_eq!(equipment_slot_name(6), "Right ring");
        assert_eq!(equipment_slot_name(7), "Left ring");
        assert_eq!(equipment_slot_name(8), "Belt");
        assert_eq!(equipment_slot_name(9), "Boots");
        assert_eq!(equipment_slot_name(10), "Gloves");
        assert_eq!(equipment_slot_name(11), "Swap right hand");
        assert_eq!(equipment_slot_name(12), "Swap left hand");
        assert_eq!(equipment_slot_name(0), "Unknown slot");
        assert_eq!(equipment_slot_name(13), "Unknown slot");
    }

    #[test]
    fn little_endian_readers_decode_values_and_report_truncation() {
        let data = [0x78, 0x56, 0x34, 0x12, 0xEF, 0xCD, 0xAB];
        let mut cursor = Cursor::new(data.as_slice());
        assert_eq!(read_u32(&mut cursor).unwrap(), 0x12345678);
        assert_eq!(read_u16(&mut cursor).unwrap(), 0xCDEF);
        assert_eq!(read_u8(&mut cursor).unwrap(), 0xAB);
        assert!(read_u8(&mut cursor).is_err());

        let mut short = Cursor::new(&data[..1]);
        assert!(read_u16(&mut short).is_err());
        assert!(read_u32(&mut short).is_err());
    }

    #[test]
    fn parse_stats_requires_the_gf_marker_and_enough_bytes() {
        assert!(parse_stats(&[], 1).is_none());
        assert!(parse_stats(&[0u8; 0x2FD], 1).is_none());
        let mut wrong_marker = vec![0u8; 0x2FF];
        wrong_marker[0x2FD..0x2FF].copy_from_slice(b"xx");
        assert!(parse_stats(&wrong_marker, 1).is_none());
    }

    #[test]
    fn parse_stats_decodes_attributes_vitals_level_and_gold_at_the_terminator() {
        let stats = encode_stats(&[
            (12, 7, 10),        // level
            (0, 10, 55),        // strength
            (1, 10, 35),        // energy
            (2, 10, 40),        // dexterity
            (3, 10, 45),        // vitality
            (4, 10, 7),         // stat points
            (5, 8, 3),          // skill points
            (6, 21, 100 * 256), // life (8-bit fraction)
            (8, 21, 50 * 256),  // mana
            (10, 21, 75 * 256), // stamina
            (13, 32, 123_456),  // experience
            (14, 25, 999),      // carried gold
            (15, 25, 1_234),    // stash gold
        ]);
        let data = save_with_stats(10, &stats);

        let (parsed, stats_end) = parse_stats(&data, 10).expect("valid stats section");

        assert_eq!(parsed.level, Some(10));
        assert_eq!(parsed.strength, 55);
        assert_eq!(parsed.energy, 35);
        assert_eq!(parsed.dexterity, 40);
        assert_eq!(parsed.vitality, 45);
        assert_eq!(parsed.stat_points, 7);
        assert_eq!(parsed.skill_points, 3);
        assert_eq!(parsed.life, 100);
        assert_eq!(parsed.mana, 50);
        assert_eq!(parsed.stamina, 75);
        assert_eq!(parsed.experience, 123_456);
        assert_eq!(parsed.gold, 999);
        assert_eq!(parsed.stash_gold, 1_234);
        assert_eq!(stats_end, 0x2FF + stats.len());
    }

    #[test]
    fn parse_stats_rejects_a_level_that_disagrees_with_the_header() {
        let stats = encode_stats(&[(12, 7, 10)]);
        let data = save_with_stats(11, &stats);
        assert!(parse_stats(&data, 11).is_none());
    }

    #[test]
    fn parse_stats_rejects_an_unknown_stat_id_or_missing_terminator() {
        let unknown = encode_stats(&[(16, 9, 1)]);
        assert!(parse_stats(&save_with_stats(1, &unknown), 1).is_none());

        let mut bits = Vec::new();
        push_bits(&mut bits, 12, 9);
        push_bits(&mut bits, 1, 7);
        let no_terminator = pack_bits(&bits);
        assert!(parse_stats(&save_with_stats(1, &no_terminator), 1).is_none());
    }

    #[test]
    fn parse_d2s_rejects_short_bad_signature_and_invalid_name_files() {
        let short = TempSave::new("short", &[0u8; 3]);
        assert!(matches!(
            parse_d2s(short.path()),
            Err(D2sError::TooShort(3, 0x30))
        ));

        let bad_signature = TempSave::new("signature", &[0u8; 0x30]);
        assert!(matches!(
            parse_d2s(bad_signature.path()),
            Err(D2sError::InvalidSignature(0))
        ));

        let mut invalid_name = minimal_save(&[0u8; 16], 0, 1);
        invalid_name[0x14] = 0xFF;
        let invalid_name = TempSave::new("name", &invalid_name);
        assert!(matches!(
            parse_d2s(invalid_name.path()),
            Err(D2sError::InvalidName)
        ));
    }

    #[test]
    fn parse_d2s_reads_the_header_and_reports_unvalidated_stats_when_absent() {
        let mut name = [0u8; 16];
        name[..4].copy_from_slice(b"Test");
        let save = TempSave::new("header", &minimal_save(&name, 3, 2));

        let parsed = parse_d2s(save.path()).expect("minimal header parses");

        assert_eq!(parsed.name, "Test");
        assert_eq!(parsed.class, CharClass::Paladin);
        assert_eq!(parsed.level, 2);
        assert_eq!(parsed.save_version, 96);
        assert_eq!(parsed.file_size, 0x30);
        assert!(!parsed.stats_validated);
        assert!(parsed.equipped_items.is_empty());
    }

    #[test]
    fn parse_d2s_decodes_stats_when_the_section_is_valid() {
        let mut name = [0u8; 16];
        name[..4].copy_from_slice(b"Test");
        let mut bytes = minimal_save(&name, 0, 10);
        bytes.resize(0x2FD, 0);
        bytes[0x2b] = 10;
        bytes.extend_from_slice(b"gf");
        bytes.extend_from_slice(&encode_stats(&[(12, 7, 10), (0, 10, 55), (14, 25, 777)]));
        let save = TempSave::new("stats", &bytes);

        let parsed = parse_d2s(save.path()).expect("save with stats parses");

        assert!(parsed.stats_validated);
        assert_eq!(parsed.level, 10);
        assert_eq!(parsed.strength, 55);
        assert_eq!(parsed.gold, 777);
        assert!(parsed.equipped_items.is_empty(), "no item section present");
    }

    /// Optional local integration check. Supply your own private v96-era save:
    /// D2A_TEST_CHARACTER=/path/to/character.d2s cargo test --manifest-path src-rs/Cargo.toml -- --ignored
    #[test]
    #[ignore = "requires a local character save; private fixtures are not distributed"]
    fn parse_local_character_fixture() {
        let path = std::env::var("D2A_TEST_CHARACTER")
            .expect("set D2A_TEST_CHARACTER to a local .d2s file");
        let data = parse_d2s(&path).expect("character save should parse");
        assert!(data.file_size > 0);
    }
}
