//! Desktop shell for Vector Warfare. The game is the unchanged web build; this adds a window, save files on disk and a
//! native "Save as" dialog. The JavaScript side is the desktop backend in `js/core/platform.js`.

mod saves;

use std::{fs, path::PathBuf, sync::Mutex};

use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

/// One save operation at a time.
#[derive(Default)]
struct SaveLock(Mutex<()>);

fn dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map(|d| d.join("saves")).map_err(|e| e.to_string())
}

#[tauri::command(async)]
fn save_read(app: AppHandle, lock: State<'_, SaveLock>, key: String) -> Result<Option<String>, String> {
    let _guard = lock.0.lock().map_err(|e| e.to_string())?;
    saves::read(&dir(&app)?, &key).map_err(|e| e.to_string())
}

#[tauri::command(async)]
fn save_write(app: AppHandle, lock: State<'_, SaveLock>, key: String, value: String) -> Result<(), String> {
    let _guard = lock.0.lock().map_err(|e| e.to_string())?;
    saves::write(&dir(&app)?, &key, &value).map_err(|e| e.to_string())
}

#[tauri::command(async)]
fn save_remove(app: AppHandle, lock: State<'_, SaveLock>, key: String) -> Result<(), String> {
    let _guard = lock.0.lock().map_err(|e| e.to_string())?;
    saves::remove(&dir(&app)?, &key).map_err(|e| e.to_string())
}

/// Asks where to put an exported file. Returns `false` when the player cancels.
#[tauri::command(async)]
fn export_file(app: AppHandle, name: String, text: String) -> Result<bool, String> {
    let picked = app.dialog().file().set_file_name(&name).add_filter("JSON", &["json"]).blocking_save_file();
    let Some(picked) = picked else { return Ok(false) };
    let path = picked.into_path().map_err(|e| e.to_string())?;
    fs::write(path, text).map(|_| true).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Two copies of the game would overwrite each other's save, so a second launch focuses the first window.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .manage(SaveLock::default())
        .invoke_handler(tauri::generate_handler![save_read, save_write, save_remove, export_file])
        .run(tauri::generate_context!())
        .expect("Vector Warfare could not start");
}
