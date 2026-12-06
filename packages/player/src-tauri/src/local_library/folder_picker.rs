use tauri::Runtime;
use tauri_plugin_dialog::{FileDialogBuilder, FilePath};

/// Stable code the web UI maps to i18n when folder pick runs on Android/iOS.
pub const FOLDER_PICKER_DESKTOP_ONLY: &str = "FOLDER_PICKER_DESKTOP_ONLY";

#[cfg(desktop)]
pub fn require_desktop_folder_picker() -> Result<(), String> {
    Ok(())
}

#[cfg(mobile)]
pub fn require_desktop_folder_picker() -> Result<(), String> {
    Err(FOLDER_PICKER_DESKTOP_ONLY.into())
}

#[cfg(desktop)]
pub fn blocking_pick_folder<R: Runtime>(dialog: FileDialogBuilder<R>) -> Option<FilePath> {
    dialog.blocking_pick_folder()
}

#[cfg(mobile)]
pub fn blocking_pick_folder<R: Runtime>(_dialog: FileDialogBuilder<R>) -> Option<FilePath> {
    None
}
