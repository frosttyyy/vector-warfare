//! Save files: one JSON file per save key in `<app data>/saves/`, with the previous version kept as `.bak`.
//!
//! Writes go to a temporary file first and are then renamed into place, so a crash or power cut during a save leaves
//! either the old file or the new one, never half of each.

use std::{
    fs, io,
    path::{Path, PathBuf},
};

/// Keys come from the game (`vectorwarfare.save.v20`). Anything that could leave the folder is refused.
fn file(dir: &Path, key: &str, ext: &str) -> io::Result<PathBuf> {
    let safe = !key.is_empty()
        && key.len() <= 80
        && !key.starts_with('.')
        && key.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_');
    if !safe {
        return Err(io::Error::new(io::ErrorKind::InvalidInput, "invalid save key"));
    }
    Ok(dir.join(format!("{key}.{ext}")))
}

fn read_opt(path: &Path) -> io::Result<Option<String>> {
    match fs::read_to_string(path) {
        Ok(text) => Ok(Some(text)),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(e) if e.kind() == io::ErrorKind::InvalidData => Ok(Some(String::new())), // not text: treated as damaged
        Err(e) => Err(e),
    }
}

fn is_json(text: &str) -> bool {
    serde_json::from_str::<serde::de::IgnoredAny>(text).is_ok()
}

/// The save, or the backup when the save is missing or damaged. `None` means there has never been one.
/// A damaged save without a usable backup is an error, so the game does not mistake it for a new player.
pub fn read(dir: &Path, key: &str) -> io::Result<Option<String>> {
    let main = read_opt(&file(dir, key, "json")?)?;
    if let Some(text) = main.as_ref().filter(|t| is_json(t)) {
        return Ok(Some(text.clone()));
    }
    let backup = read_opt(&file(dir, key, "json.bak")?)?;
    if let Some(text) = backup.as_ref().filter(|t| is_json(t)) {
        return Ok(Some(text.clone()));
    }
    if main.is_none() && backup.is_none() {
        return Ok(None);
    }
    Err(io::Error::new(io::ErrorKind::InvalidData, "the save file is damaged"))
}

pub fn write(dir: &Path, key: &str, value: &str) -> io::Result<()> {
    if !is_json(value) {
        return Err(io::Error::new(io::ErrorKind::InvalidInput, "refusing to store a save that is not JSON"));
    }
    let (main, backup, tmp) = (file(dir, key, "json")?, file(dir, key, "json.bak")?, file(dir, key, "json.tmp")?);
    fs::create_dir_all(dir)?;
    {
        use io::Write;
        let mut f = fs::File::create(&tmp)?;
        f.write_all(value.as_bytes())?;
        f.sync_all()?;
    }
    match read_opt(&main)? {
        Some(old) if is_json(&old) => {
            fs::copy(&main, &backup)?;
        }
        Some(_) => fs::rename(&main, file(dir, key, "json.damaged")?)?, // keep it, and keep the good backup
        None => {}
    }
    fs::rename(&tmp, &main)
}

pub fn remove(dir: &Path, key: &str) -> io::Result<()> {
    for ext in ["json", "json.bak"] {
        match fs::remove_file(file(dir, key, ext)?) {
            Err(e) if e.kind() != io::ErrorKind::NotFound => return Err(e),
            _ => {}
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dir(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("vw-saves-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        d
    }

    #[test]
    fn round_trip_keeps_the_previous_version() {
        let d = dir("round");
        assert_eq!(read(&d, "k").unwrap(), None);
        write(&d, "k", r#"{"a":1}"#).unwrap();
        write(&d, "k", r#"{"a":2}"#).unwrap();
        assert_eq!(read(&d, "k").unwrap().unwrap(), r#"{"a":2}"#);
        assert_eq!(fs::read_to_string(d.join("k.json.bak")).unwrap(), r#"{"a":1}"#);
        remove(&d, "k").unwrap();
        assert_eq!(read(&d, "k").unwrap(), None);
    }

    #[test]
    fn damaged_save_falls_back_and_never_replaces_the_backup() {
        let d = dir("damaged");
        write(&d, "k", r#"{"a":1}"#).unwrap();
        write(&d, "k", r#"{"a":2}"#).unwrap();
        fs::write(d.join("k.json"), r#"{"a":"#).unwrap();
        assert_eq!(read(&d, "k").unwrap().unwrap(), r#"{"a":1}"#);
        write(&d, "k", r#"{"a":3}"#).unwrap();
        assert_eq!(fs::read_to_string(d.join("k.json.bak")).unwrap(), r#"{"a":1}"#);
        assert!(d.join("k.json.damaged").exists());
        assert_eq!(read(&d, "k").unwrap().unwrap(), r#"{"a":3}"#);
    }

    #[test]
    fn damaged_save_without_a_backup_is_an_error() {
        let d = dir("nobackup");
        fs::create_dir_all(&d).unwrap();
        fs::write(d.join("k.json"), [0xff, 0x00]).unwrap();
        assert!(read(&d, "k").is_err());
    }

    #[test]
    fn keys_cannot_leave_the_folder() {
        let d = dir("keys");
        for key in ["", "../x", "a/b", "a\\b", "C:x", ".hidden"] {
            assert!(write(&d, key, "{}").is_err(), "{key}");
        }
        assert!(write(&d, "k", "not json").is_err());
    }
}
