//! SQLite persistence, schema migration, and local app settings.

use crate::d2x::requirements_from_item_record;
use crate::now_secs;
use rusqlite::OptionalExtension;
use std::fs;
use std::path::PathBuf;
use tauri::command;

fn app_db_path<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Result<PathBuf, String> {
    let app_dir = crate::app_data_dir(app)?;
    fs::create_dir_all(&app_dir).map_err(|e| format!("failed to create app data dir: {}", e))?;
    Ok(app_dir.join("d2a.db"))
}

/// Prefer new db name; migrate from legacy bank.db if needed.
pub(crate) fn open_app_db<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
) -> Result<rusqlite::Connection, String> {
    let db_path = app_db_path(app)?;
    if !db_path.exists() {
        let legacy = crate::app_data_dir(app)?.join("bank.db");
        if legacy.exists() {
            let _ = fs::rename(&legacy, &db_path);
        }
    }
    let conn = rusqlite::Connection::open(&db_path).map_err(|e| format!("db open error: {}", e))?;
    init_app_db(&conn)?;
    Ok(conn)
}

fn init_app_db(conn: &rusqlite::Connection) -> Result<(), String> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS app_settings (
            setting_key TEXT PRIMARY KEY,
            setting_value TEXT NOT NULL,
            updated_at INTEGER NOT NULL
        )",
        [],
    )
    .map_err(|e| format!("failed to initialize app settings: {e}"))?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS character_save_state (
            original_path TEXT PRIMARY KEY,
            content_fingerprint TEXT NOT NULL
        )",
        [],
    )
    .map_err(|e| format!("failed to init character save tracking: {e}"))?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS character_backups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            original_path TEXT NOT NULL,
            snapshot_path TEXT NOT NULL,
            content_fingerprint TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            created_at INTEGER NOT NULL
        )",
        [],
    )
    .map_err(|e| format!("failed to init character backup history: {e}"))?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS bank_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            base_item TEXT NOT NULL,
            affixes_json TEXT NOT NULL DEFAULT '[]',
            level_req INTEGER NOT NULL DEFAULT 0,
            class_req TEXT NOT NULL DEFAULT 'Any',
            sockets INTEGER NOT NULL DEFAULT 0,
            icon_path TEXT,
            source_character TEXT NOT NULL DEFAULT '',
            banked_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            item_data BLOB,
            transferred_to TEXT,
            source_key TEXT UNIQUE,
            requirements_decoded INTEGER NOT NULL DEFAULT 0
        )",
        [],
    )
    .map_err(|e| format!("failed to init bank table: {}", e))?;

    for (column, definition) in [
        ("item_data", "BLOB"),
        ("transferred_to", "TEXT"),
        ("source_key", "TEXT"),
        ("requirements_decoded", "INTEGER NOT NULL DEFAULT 0"),
    ] {
        let exists: bool = conn
            .prepare("PRAGMA table_info(bank_items)")
            .and_then(|mut stmt| {
                stmt.query_map([], |row| row.get::<_, String>(1))?
                    .collect::<Result<Vec<_>, _>>()
            })
            .map_err(|e| format!("failed to inspect bank schema: {e}"))?
            .iter()
            .any(|existing| existing == column);
        if !exists {
            conn.execute(
                &format!("ALTER TABLE bank_items ADD COLUMN {column} {definition}"),
                [],
            )
            .map_err(|e| format!("failed to add {column} bank field: {e}"))?;
        }
    }
    conn.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS bank_items_source_key ON bank_items(source_key)",
        [],
    )
    .map_err(|e| format!("failed to index bank source records: {e}"))?;
    conn.execute("DROP TABLE IF EXISTS notes", [])
        .map_err(|e| format!("failed to remove app-side project notes: {e}"))?;
    conn.execute(
        "UPDATE bank_items SET source_character = 'Stash import' WHERE source_character = 'ITAMZ (ATMA)'",
        [],
    )
    .map_err(|e| format!("failed to normalize bank import labels: {e}"))?;
    conn.execute(
        "UPDATE bank_items SET source_key = 'D2X:' || substr(source_key, 7) WHERE source_key LIKE 'ITAMZ:%'",
        [],
    )
    .map_err(|e| format!("failed to normalize stash identity keys: {e}"))?;
    conn.execute(
        "UPDATE bank_items SET level_req = -1 WHERE source_key LIKE 'D2X:%' AND level_req = 0 AND class_req = 'Unknown'",
        [],
    )
    .map_err(|e| format!("failed to mark unknown bank requirements: {e}"))?;

    Ok(())
}

/// One-time startup migrations that are expensive (they parse item binary data).
/// Called exactly once from `run()`, NOT from `open_app_db`, so opening a DB
/// connection for a command never re-decodes the whole bank.
pub fn run_startup_migrations<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Result<(), String> {
    let conn = open_app_db(app)?;
    let migration_run: i64 = conn
        .query_row(
            "SELECT setting_value FROM app_settings WHERE setting_key = 'levelreq_migration_run'",
            [],
            |row| row.get::<_, i64>(0),
        )
        .unwrap_or(0);
    if migration_run == 0 {
        // One-time migration: re-decode all D2X/D2S items with the fixed logic.
        conn.execute(
            "UPDATE bank_items SET requirements_decoded = 0 WHERE source_key LIKE 'D2X:%' OR source_key LIKE 'D2S:%'",
            [],
        )
        .map_err(|e| format!("failed to reset bank requirements for migration: {e}"))?;
        conn.execute(
            "INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES ('levelreq_migration_run', '1', ?1)
             ON CONFLICT(setting_key) DO UPDATE SET setting_value = '1', updated_at = excluded.updated_at",
            rusqlite::params![now_secs()?],
        )
        .map_err(|e| format!("failed to mark levelreq migration as run: {e}"))?;
    }
    // Decode any items still pending. This runs once at startup; items that fail
    // to decode are marked decoded so they are never retried on later launches.
    let pending_requirements = conn
        .prepare("SELECT id, item_data FROM bank_items WHERE item_data IS NOT NULL AND requirements_decoded = 0")
        .and_then(|mut statement| {
            statement
                .query_map([], |row| Ok((row.get::<_, i64>(0)?, row.get::<_, Vec<u8>>(1)?)))?
                .collect::<Result<Vec<_>, _>>()
        })
        .map_err(|e| format!("failed to load bank items for requirement decoding: {e}"))?;
    for (id, item_data) in pending_requirements {
        let (level_req, class_req) =
            requirements_from_item_record(&item_data).unwrap_or_else(|_| (-1, "Unknown".into()));
        conn.execute(
            "UPDATE bank_items SET level_req = ?1, class_req = ?2, requirements_decoded = 1 WHERE id = ?3",
            rusqlite::params![level_req, class_req, id],
        )
        .map_err(|e| format!("failed to save decoded bank requirements: {e}"))?;
    }

    Ok(())
}

#[command]
pub fn get_app_setting<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    key: String,
) -> Result<Option<String>, String> {
    let conn = open_app_db(&app)?;
    conn.query_row(
        "SELECT setting_value FROM app_settings WHERE setting_key = ?1",
        [key],
        |row| row.get(0),
    )
    .optional()
    .map_err(|e| format!("could not load app setting: {e}"))
}

#[command]
pub fn set_app_setting<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    key: String,
    value: String,
) -> Result<(), String> {
    validate_setting(&key, &value).map_err(str::to_string)?;
    let conn = open_app_db(&app)?;
    conn.execute(
        "INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at",
        rusqlite::params![key, value, now_secs()?],
    )
    .map_err(|e| format!("could not save app setting: {e}"))?;
    Ok(())
}

fn validate_setting(key: &str, value: &str) -> Result<(), &'static str> {
    if key.trim().is_empty() || key.len() > 128 {
        return Err("setting key must be between 1 and 128 characters");
    }
    if value.len() > 4096 {
        return Err("setting value is too long");
    }
    Ok(())
}

/// Append a diagnostic line to ui-load-diag.log in the app data dir.
/// Used to measure real UI load timing from the frontend.
#[command]
pub fn write_diag_log<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    line: String,
) -> Result<(), String> {
    let app_dir = crate::app_data_dir(&app)?;
    fs::create_dir_all(&app_dir).map_err(|e| format!("failed to create app data dir: {}", e))?;
    let log_path = app_dir.join("ui-load-diag.log");
    use std::io::Write;
    let mut file = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&log_path)
        .map_err(|e| format!("failed to open diag log: {}", e))?;
    writeln!(file, "{}", line).map_err(|e| format!("failed to write diag log: {}", e))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::{DataDirGuard, TempDir};
    use tauri::test::mock_app;

    fn mock_handle() -> (
        tauri::App<tauri::test::MockRuntime>,
        tauri::AppHandle<tauri::test::MockRuntime>,
    ) {
        let app = mock_app();
        let handle = app.handle().clone();
        (app, handle)
    }

    #[test]
    fn settings_round_trip_through_the_app_database() {
        let (_app, handle) = mock_handle();
        let dir = TempDir::new("settings");
        let _guard = DataDirGuard::set(dir.path());

        assert_eq!(
            get_app_setting(handle.clone(), "save-folder".into()).unwrap(),
            None
        );
        set_app_setting(handle.clone(), "save-folder".into(), "/games/d2".into()).unwrap();
        assert_eq!(
            get_app_setting(handle.clone(), "save-folder".into()).unwrap(),
            Some("/games/d2".into())
        );
        set_app_setting(handle.clone(), "save-folder".into(), "/new".into()).unwrap();
        assert_eq!(
            get_app_setting(handle.clone(), "save-folder".into()).unwrap(),
            Some("/new".into())
        );
        assert!(set_app_setting(handle, " ".into(), "x".into()).is_err());
        assert!(dir.path().join("d2a.db").is_file());
    }

    #[test]
    fn diag_log_appends_lines_in_the_app_data_dir() {
        let (_app, handle) = mock_handle();
        let dir = TempDir::new("diag");
        let _guard = DataDirGuard::set(dir.path());

        write_diag_log(handle.clone(), "first".into()).unwrap();
        write_diag_log(handle, "second".into()).unwrap();

        let log = fs::read_to_string(dir.path().join("ui-load-diag.log")).unwrap();
        assert_eq!(log, "first\nsecond\n");
    }

    #[test]
    fn startup_migrations_mark_pending_items_and_are_idempotent() {
        let (_app, handle) = mock_handle();
        let dir = TempDir::new("migrations");
        let _guard = DataDirGuard::set(dir.path());
        let conn = open_app_db(&handle).unwrap();
        conn.execute(
            "INSERT INTO bank_items (base_item, banked_at, updated_at, item_data, requirements_decoded, source_key)
             VALUES ('Ring', 1, 1, ?1, 0, 'D2X:test')",
            rusqlite::params![vec![0u8, 1, 2, 3]],
        )
        .unwrap();

        run_startup_migrations(&handle).unwrap();

        let (level, class, decoded): (i64, String, i64) = conn
            .query_row(
                "SELECT level_req, class_req, requirements_decoded FROM bank_items WHERE source_key = 'D2X:test'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .unwrap();
        assert_eq!((level, class.as_str(), decoded), (-1, "Unknown", 1));
        let setting: String = conn
            .query_row(
                "SELECT setting_value FROM app_settings WHERE setting_key = 'levelreq_migration_run'",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(setting, "1");

        run_startup_migrations(&handle).unwrap();
    }

    #[test]
    fn settings_require_bounded_nonempty_keys_and_values() {
        assert!(validate_setting("save-folder", "/games/d2").is_ok());
        assert!(validate_setting("  ", "value").is_err());
        assert!(validate_setting(&"k".repeat(129), "value").is_err());
        assert!(validate_setting("save-folder", &"x".repeat(4097)).is_err());
    }

    #[test]
    fn schema_initialization_is_safe_to_repeat() {
        let conn = rusqlite::Connection::open_in_memory().unwrap();
        init_app_db(&conn).unwrap();
        init_app_db(&conn).unwrap();
        let count: i64 = conn
            .query_row(
                "SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name IN ('app_settings', 'bank_items', 'character_backups', 'character_save_state')",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(count, 4);
    }

    #[test]
    fn schema_migration_upgrades_a_legacy_bank_and_normalizes_old_rows() {
        let conn = rusqlite::Connection::open_in_memory().unwrap();
        conn.execute(
            "CREATE TABLE bank_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                base_item TEXT NOT NULL,
                affixes_json TEXT NOT NULL DEFAULT '[]',
                level_req INTEGER NOT NULL DEFAULT 0,
                class_req TEXT NOT NULL DEFAULT 'Any',
                sockets INTEGER NOT NULL DEFAULT 0,
                icon_path TEXT,
                source_character TEXT NOT NULL DEFAULT '',
                banked_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                source_key TEXT
            )",
            [],
        )
        .unwrap();
        conn.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)", [])
            .unwrap();
        conn.execute(
            "INSERT INTO bank_items (base_item, source_character, source_key, banked_at, updated_at)
             VALUES ('Ring', 'ITAMZ (ATMA)', 'ITAMZ:abc', 1, 1)",
            [],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO bank_items (base_item, level_req, class_req, source_key, banked_at, updated_at)
             VALUES ('Rune', 0, 'Unknown', 'D2X:old', 2, 2)",
            [],
        )
        .unwrap();

        init_app_db(&conn).unwrap();

        let columns: Vec<String> = conn
            .prepare("PRAGMA table_info(bank_items)")
            .unwrap()
            .query_map([], |row| row.get::<_, String>(1))
            .unwrap()
            .collect::<Result<Vec<_>, _>>()
            .unwrap();
        for expected in [
            "item_data",
            "transferred_to",
            "source_key",
            "requirements_decoded",
        ] {
            assert!(
                columns.iter().any(|column| column == expected),
                "missing migrated column {expected}"
            );
        }

        let notes: i64 = conn
            .query_row(
                "SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = 'notes'",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(notes, 0, "the retired notes table is dropped");

        let (source, source_key): (String, String) = conn
            .query_row(
                "SELECT source_character, source_key FROM bank_items WHERE id = 1",
                [],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .unwrap();
        assert_eq!(source, "Stash import");
        assert_eq!(source_key, "D2X:abc");

        let level_req: i64 = conn
            .query_row("SELECT level_req FROM bank_items WHERE id = 2", [], |row| {
                row.get(0)
            })
            .unwrap();
        assert_eq!(level_req, -1, "undecoded D2X requirements stay unknown");
    }
}
