use tauri::Runtime;
use tauri_plugin_dialog::{FileDialogBuilder, FilePath};

#[cfg(desktop)]
pub fn blocking_pick_folder<R: Runtime>(dialog: FileDialogBuilder<R>) -> Option<FilePath> {
    dialog.blocking_pick_folder()
}

#[cfg(mobile)]
pub fn blocking_pick_folder<R: Runtime>(_dialog: FileDialogBuilder<R>) -> Option<FilePath> {
    None
}
