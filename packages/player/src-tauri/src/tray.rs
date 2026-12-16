use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{command, AppHandle, Emitter, Manager, State, WindowEvent, Wry};

pub const TRAY_ACTION_EVENT: &str = "tray:action";

const SHOW: &str = "tray-show";
const TOGGLE: &str = "tray-toggle";
const PREVIOUS: &str = "tray-previous";
const NEXT: &str = "tray-next";
const QUIT: &str = "tray-quit";

#[derive(Debug, Clone, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct TrayLabels {
    pub show: String,
    pub play: String,
    pub pause: String,
    pub previous: String,
    pub next: String,
    pub quit: String,
}

#[derive(Debug, Clone, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct TrayStateUpdate {
    pub playing: bool,
    pub has_track: bool,
    pub tooltip: Option<String>,
    pub labels: TrayLabels,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum TrayAction {
    Toggle,
    Previous,
    Next,
}

struct TrayItems {
    show: MenuItem<Wry>,
    toggle: MenuItem<Wry>,
    previous: MenuItem<Wry>,
    next: MenuItem<Wry>,
    quit: MenuItem<Wry>,
}

pub struct TrayState {
    active: AtomicBool,
    close_to_tray: AtomicBool,
    items: Mutex<Option<TrayItems>>,
}

impl Default for TrayState {
    fn default() -> Self {
        Self {
            active: AtomicBool::new(false),
            close_to_tray: AtomicBool::new(true),
            items: Mutex::new(None),
        }
    }
}

impl TrayState {
    pub fn hides_on_close(&self) -> bool {
        self.active.load(Ordering::Relaxed) && self.close_to_tray.load(Ordering::Relaxed)
    }
}

pub fn action_for_menu_id(id: &str) -> Option<TrayAction> {
    match id {
        TOGGLE => Some(TrayAction::Toggle),
        PREVIOUS => Some(TrayAction::Previous),
        NEXT => Some(TrayAction::Next),
        _ => None,
    }
}

pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn build_tray(app: &AppHandle) -> tauri::Result<TrayItems> {
    let show = MenuItem::with_id(app, SHOW, "Show Tahti", true, None::<&str>)?;
    let toggle = MenuItem::with_id(app, TOGGLE, "Play", false, None::<&str>)?;
    let previous = MenuItem::with_id(app, PREVIOUS, "Previous", false, None::<&str>)?;
    let next = MenuItem::with_id(app, NEXT, "Next", false, None::<&str>)?;
    let quit = MenuItem::with_id(app, QUIT, "Quit", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let separator_end = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(
        app,
        &[
            &show,
            &separator,
            &toggle,
            &previous,
            &next,
            &separator_end,
            &quit,
        ],
    )?;
    let mut builder = TrayIconBuilder::with_id("tahti")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .tooltip("Tahti")
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            if id == SHOW {
                show_main_window(app);
            } else if id == QUIT {
                app.exit(0);
            } else if let Some(action) = action_for_menu_id(id) {
                let _ = app.emit(TRAY_ACTION_EVENT, action);
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(TrayItems {
        show,
        toggle,
        previous,
        next,
        quit,
    })
}

pub fn init_tray(app: &AppHandle) {
    app.manage(TrayState::default());
    let state = app.state::<TrayState>();
    match build_tray(app) {
        Ok(items) => {
            if let Ok(mut slot) = state.items.lock() {
                *slot = Some(items);
            }
            state.active.store(true, Ordering::Relaxed);
        }
        Err(err) => log::warn!("tray unavailable, closing the window quits: {err}"),
    }
}

pub fn on_window_event(window: &tauri::Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        if window.label() != "main" {
            return;
        }
        if let Some(state) = window.try_state::<TrayState>() {
            if state.hides_on_close() {
                api.prevent_close();
                let _ = window.hide();
            }
        }
    }
}

#[command]
#[specta::specta]
pub fn tray_set_state(
    app: AppHandle,
    state: State<'_, TrayState>,
    update: TrayStateUpdate,
) -> Result<(), String> {
    let items = state.items.lock().map_err(|err| err.to_string())?;
    let Some(items) = items.as_ref() else {
        return Ok(());
    };
    let labels = &update.labels;
    items
        .show
        .set_text(&labels.show)
        .map_err(|err| err.to_string())?;
    items
        .toggle
        .set_text(if update.playing {
            &labels.pause
        } else {
            &labels.play
        })
        .map_err(|err| err.to_string())?;
    items
        .previous
        .set_text(&labels.previous)
        .map_err(|err| err.to_string())?;
    items
        .next
        .set_text(&labels.next)
        .map_err(|err| err.to_string())?;
    items
        .quit
        .set_text(&labels.quit)
        .map_err(|err| err.to_string())?;
    for item in [&items.toggle, &items.previous, &items.next] {
        item.set_enabled(update.has_track)
            .map_err(|err| err.to_string())?;
    }
    if let Some(tray) = app.tray_by_id("tahti") {
        tray.set_tooltip(Some(update.tooltip.unwrap_or_else(|| "Tahti".into())))
            .map_err(|err| err.to_string())?;
    }
    Ok(())
}

#[command]
#[specta::specta]
pub fn tray_set_close_to_tray(state: State<'_, TrayState>, enabled: bool) {
    state.close_to_tray.store(enabled, Ordering::Relaxed);
}

#[command]
#[specta::specta]
pub fn tray_available(state: State<'_, TrayState>) -> bool {
    state.active.load(Ordering::Relaxed)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_menu_ids_to_actions() {
        assert_eq!(action_for_menu_id(TOGGLE), Some(TrayAction::Toggle));
        assert_eq!(action_for_menu_id(PREVIOUS), Some(TrayAction::Previous));
        assert_eq!(action_for_menu_id(NEXT), Some(TrayAction::Next));
        assert_eq!(action_for_menu_id(SHOW), None);
        assert_eq!(action_for_menu_id(QUIT), None);
    }

    #[test]
    fn hides_on_close_only_with_a_tray_and_the_setting_on() {
        let state = TrayState::default();
        assert!(!state.hides_on_close());
        state.active.store(true, Ordering::Relaxed);
        assert!(state.hides_on_close());
        state.close_to_tray.store(false, Ordering::Relaxed);
        assert!(!state.hides_on_close());
    }
}
