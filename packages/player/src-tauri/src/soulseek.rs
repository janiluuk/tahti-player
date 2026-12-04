//! Soulseek add-on: settings, connection test, search and download into the
//! local library. The desktop app talks to the Soulseek server and peers
//! directly; nothing goes through Tahti servers. The password lives in the OS
//! keychain, the rest in `soulseek.json` in the app config dir.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

use md5::{Digest, Md5};
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Manager};
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};
use tokio::net::TcpStream;

use crate::auth_keychain::{OsKeychain, SecretStore};
use crate::local_library::ImportResult;
use crate::soulseek_session::{self, DownloadRequest, SessionConfig, SoulseekSearchResult};
use tokio_util::sync::CancellationToken;

const SETTINGS_FILE: &str = "soulseek.json";
const PASSWORD_ACCOUNT: &str = "soulseek-password";
const SERVER_ADDRESS: &str = "server.slsknet.org:2242";
const DEFAULT_LISTEN_PORT: u16 = 2234;
const LOGIN_CODE: u32 = 1;
/// Version numbers the reference clients send; the server rejects logins
/// from versions it does not know.
const CLIENT_VERSION: u32 = 160;
const CLIENT_MINOR_VERSION: u32 = 1;
const TEST_TIMEOUT: Duration = Duration::from_secs(10);
/// Larger frames are never a login reply and would only waste memory.
const MAX_FRAME_BYTES: u32 = 1024 * 1024;
const MAX_USERNAME_CHARS: usize = 30;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
struct StoredSettings {
    username: String,
    listen_port: u16,
    enabled: bool,
}

impl Default for StoredSettings {
    fn default() -> Self {
        Self {
            username: String::new(),
            listen_port: DEFAULT_LISTEN_PORT,
            enabled: false,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekSettings {
    pub username: String,
    pub listen_port: u16,
    pub enabled: bool,
    pub password_saved: bool,
}

#[derive(Clone, Debug, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekSettingsInput {
    pub username: String,
    /// `None` or empty keeps the saved password.
    pub password: Option<String>,
    pub listen_port: u16,
}

#[derive(Clone, Debug, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekTestInput {
    pub username: String,
    /// `None` or empty tests with the saved password.
    pub password: Option<String>,
}

/// Error codes the web host maps to translated copy.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum TestFailure {
    MissingCredentials,
    InvalidUsername,
    InvalidPassword,
    Rejected(String),
    Unreachable,
    Timeout,
    Protocol,
    Keychain(String),
}

impl TestFailure {
    pub fn code(&self) -> String {
        match self {
            TestFailure::MissingCredentials => "missing-credentials".into(),
            TestFailure::InvalidUsername => "invalid-username".into(),
            TestFailure::InvalidPassword => "invalid-password".into(),
            TestFailure::Rejected(reason) => format!("rejected:{reason}"),
            TestFailure::Unreachable => "unreachable".into(),
            TestFailure::Timeout => "timeout".into(),
            TestFailure::Protocol => "protocol".into(),
            TestFailure::Keychain(message) => format!("keychain:{message}"),
        }
    }
}

pub fn validate_username(username: &str) -> Result<(), String> {
    let trimmed = username.trim();
    if trimmed.is_empty() {
        return Err("Username is required".into());
    }
    if trimmed.chars().count() > MAX_USERNAME_CHARS {
        return Err(format!(
            "Username is longer than {MAX_USERNAME_CHARS} characters"
        ));
    }
    Ok(())
}

pub fn validate_listen_port(port: u16) -> Result<(), String> {
    if port < 1024 {
        return Err("Listen port must be between 1024 and 65535".into());
    }
    Ok(())
}

fn read_stored(path: &Path) -> StoredSettings {
    std::fs::read(path)
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default()
}

fn write_stored(path: &Path, settings: &StoredSettings) -> Result<(), String> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|err| err.to_string())?;
    }
    let bytes = serde_json::to_vec_pretty(settings).map_err(|err| err.to_string())?;
    let temp = path.with_extension("json.tmp");
    std::fs::write(&temp, bytes).map_err(|err| err.to_string())?;
    std::fs::rename(&temp, path).map_err(|err| err.to_string())
}

fn saved_password(secrets: &dyn SecretStore) -> Result<Option<String>, String> {
    secrets
        .get(PASSWORD_ACCOUNT)
        .map(|value| value.filter(|password| !password.is_empty()))
        .map_err(|err| err.message().to_string())
}

fn present(stored: StoredSettings, secrets: &dyn SecretStore) -> Result<SoulseekSettings, String> {
    Ok(SoulseekSettings {
        password_saved: saved_password(secrets)?.is_some(),
        username: stored.username,
        listen_port: stored.listen_port,
        enabled: stored.enabled,
    })
}

pub fn load_settings(path: &Path, secrets: &dyn SecretStore) -> Result<SoulseekSettings, String> {
    present(read_stored(path), secrets)
}

/// Saving never enables the add-on. Changing the account turns it off, so
/// the host has to test the new credentials before it can be enabled again.
pub fn save_settings(
    path: &Path,
    secrets: &dyn SecretStore,
    input: SoulseekSettingsInput,
) -> Result<SoulseekSettings, String> {
    validate_username(&input.username)?;
    validate_listen_port(input.listen_port)?;
    let previous = read_stored(path);
    let username = input.username.trim().to_string();
    let new_password = input.password.filter(|password| !password.is_empty());
    if new_password.is_none() && saved_password(secrets)?.is_none() {
        return Err("Password is required".into());
    }
    let account_changed = username != previous.username || new_password.is_some();
    if let Some(password) = &new_password {
        secrets
            .set(PASSWORD_ACCOUNT, password)
            .map_err(|err| err.message().to_string())?;
    }
    let stored = StoredSettings {
        username,
        listen_port: input.listen_port,
        enabled: previous.enabled && !account_changed,
    };
    write_stored(path, &stored)?;
    present(stored, secrets)
}

pub fn set_enabled(
    path: &Path,
    secrets: &dyn SecretStore,
    enabled: bool,
) -> Result<SoulseekSettings, String> {
    let mut stored = read_stored(path);
    if enabled && (stored.username.is_empty() || saved_password(secrets)?.is_none()) {
        return Err("Save a username and password before enabling Soulseek".into());
    }
    stored.enabled = enabled;
    write_stored(path, &stored)?;
    present(stored, secrets)
}

fn push_string(buffer: &mut Vec<u8>, value: &str) {
    buffer.extend_from_slice(&(value.len() as u32).to_le_bytes());
    buffer.extend_from_slice(value.as_bytes());
}

/// Server message 1 (Login): username, password, client version, MD5 hex of
/// username + password, minor version; framed by a little-endian length.
pub fn login_frame(username: &str, password: &str) -> Vec<u8> {
    let digest = Md5::digest(format!("{username}{password}").as_bytes());
    let hash: String = digest.iter().map(|byte| format!("{byte:02x}")).collect();
    let mut body = Vec::new();
    body.extend_from_slice(&LOGIN_CODE.to_le_bytes());
    push_string(&mut body, username);
    push_string(&mut body, password);
    body.extend_from_slice(&CLIENT_VERSION.to_le_bytes());
    push_string(&mut body, &hash);
    body.extend_from_slice(&CLIENT_MINOR_VERSION.to_le_bytes());
    let mut frame = (body.len() as u32).to_le_bytes().to_vec();
    frame.extend(body);
    frame
}

fn read_u32(bytes: &[u8], at: usize) -> Option<u32> {
    bytes
        .get(at..at + 4)
        .map(|slice| u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

fn read_string(bytes: &[u8], at: usize) -> Option<String> {
    let len = read_u32(bytes, at)? as usize;
    let raw = bytes.get(at + 4..at + 4 + len)?;
    Some(String::from_utf8_lossy(raw).into_owned())
}

/// Reads a Login reply body (code already checked): `success` byte, then a
/// greeting on success or a reason string on failure.
pub fn parse_login_reply(body: &[u8]) -> Result<(), TestFailure> {
    match body.get(4) {
        Some(1) => Ok(()),
        Some(0) => {
            let reason = read_string(body, 5).ok_or(TestFailure::Protocol)?;
            Err(match reason.as_str() {
                "INVALIDPASS" => TestFailure::InvalidPassword,
                "INVALIDUSERNAME" => TestFailure::InvalidUsername,
                _ => TestFailure::Rejected(reason),
            })
        }
        _ => Err(TestFailure::Protocol),
    }
}

pub(crate) async fn login<S: AsyncRead + AsyncWrite + Unpin>(
    stream: &mut S,
    username: &str,
    password: &str,
) -> Result<(), TestFailure> {
    stream
        .write_all(&login_frame(username, password))
        .await
        .map_err(|_| TestFailure::Unreachable)?;
    loop {
        let mut len = [0u8; 4];
        stream
            .read_exact(&mut len)
            .await
            .map_err(|_| TestFailure::Protocol)?;
        let len = u32::from_le_bytes(len);
        if !(4..=MAX_FRAME_BYTES).contains(&len) {
            return Err(TestFailure::Protocol);
        }
        let mut body = vec![0u8; len as usize];
        stream
            .read_exact(&mut body)
            .await
            .map_err(|_| TestFailure::Protocol)?;
        if read_u32(&body, 0) == Some(LOGIN_CODE) {
            return parse_login_reply(&body);
        }
    }
}

/// Signs in once and disconnects. The server registers an unknown username
/// with the given password, and signs out any other session of the same user.
pub async fn test_connection(
    address: &str,
    username: &str,
    password: &str,
) -> Result<(), TestFailure> {
    if username.is_empty() || password.is_empty() {
        return Err(TestFailure::MissingCredentials);
    }
    let attempt = async {
        let mut stream = TcpStream::connect(address)
            .await
            .map_err(|_| TestFailure::Unreachable)?;
        let outcome = login(&mut stream, username, password).await;
        let _ = stream.shutdown().await;
        outcome
    };
    tokio::time::timeout(TEST_TIMEOUT, attempt)
        .await
        .unwrap_or(Err(TestFailure::Timeout))
}

fn settings_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_config_dir()
        .map_err(|err| err.to_string())?
        .join(SETTINGS_FILE))
}

async fn blocking<T: Send + 'static>(
    job: impl FnOnce() -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(job)
        .await
        .map_err(|err| err.to_string())?
}

#[tauri::command]
#[specta::specta]
pub async fn soulseek_settings_get(app: tauri::AppHandle) -> Result<SoulseekSettings, String> {
    let path = settings_path(&app)?;
    blocking(move || load_settings(&path, &OsKeychain)).await
}

#[tauri::command]
#[specta::specta]
pub async fn soulseek_settings_save(
    app: tauri::AppHandle,
    input: SoulseekSettingsInput,
) -> Result<SoulseekSettings, String> {
    let path = settings_path(&app)?;
    blocking(move || save_settings(&path, &OsKeychain, input)).await
}

#[tauri::command]
#[specta::specta]
pub async fn soulseek_set_enabled(
    app: tauri::AppHandle,
    enabled: bool,
) -> Result<SoulseekSettings, String> {
    let path = settings_path(&app)?;
    blocking(move || set_enabled(&path, &OsKeychain, enabled)).await
}

/// Error strings are the `TestFailure` codes.
#[tauri::command]
#[specta::specta]
pub async fn soulseek_test_connection(input: SoulseekTestInput) -> Result<(), String> {
    let username = input.username.trim().to_string();
    let password = match input.password.filter(|password| !password.is_empty()) {
        Some(password) => Some(password),
        None => blocking(|| saved_password(&OsKeychain))
            .await
            .map_err(|message| TestFailure::Keychain(message).code())?,
    };
    test_connection(
        SERVER_ADDRESS,
        &username,
        password.as_deref().unwrap_or_default(),
    )
    .await
    .map_err(|failure| failure.code())
}

const SEARCH_WINDOW: Duration = Duration::from_secs(8);
const MAX_SEARCH_RESULTS: usize = 300;
const MAX_QUERY_CHARS: usize = 200;
/// Peers queue uploads; a download waits this long for its turn.
const TRANSFER_WAIT: Duration = Duration::from_secs(10 * 60);
const DOWNLOAD_FOLDER: &str = "Soulseek";
pub const DOWNLOAD_PROGRESS_EVENT: &str = "soulseek://download-progress";

/// One Soulseek session at a time: a second sign-in of the same user makes
/// the server drop the first one.
#[derive(Default)]
pub struct SoulseekState {
    busy: tokio::sync::Mutex<()>,
    downloads: Mutex<HashMap<String, CancellationToken>>,
}

#[derive(Clone, Debug, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekDownloadInput {
    /// Chosen by the caller so it can cancel and match progress events.
    pub id: String,
    pub username: String,
    pub filename: String,
}

#[derive(Clone, Debug, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekDownloadProgress {
    pub id: String,
    #[specta(type = specta_typescript::Number<u64>)]
    pub received: u64,
    #[specta(type = specta_typescript::Number<u64>)]
    pub total: u64,
}

#[derive(Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekDownloadResult {
    pub path: String,
    pub import: ImportResult,
}

async fn session_config(app: &tauri::AppHandle) -> Result<SessionConfig, String> {
    let path = settings_path(app)?;
    let (settings, password) = blocking(move || {
        let settings = load_settings(&path, &OsKeychain)?;
        Ok((settings, saved_password(&OsKeychain)?))
    })
    .await
    .map_err(|message| TestFailure::Keychain(message).code())?;
    if !settings.enabled {
        return Err("disabled".into());
    }
    let password = password.ok_or_else(|| TestFailure::MissingCredentials.code())?;
    Ok(SessionConfig {
        server: SERVER_ADDRESS.into(),
        username: settings.username,
        password,
        listen_port: settings.listen_port,
        transfer_wait: TRANSFER_WAIT,
    })
}

fn download_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    match app.path().audio_dir() {
        Ok(dir) => Ok(dir.join(DOWNLOAD_FOLDER)),
        Err(_) => Ok(app
            .path()
            .app_data_dir()
            .map_err(|err| err.to_string())?
            .join("soulseek-downloads")),
    }
}

pub fn validate_query(query: &str) -> Result<String, String> {
    let trimmed = query.trim();
    if trimmed.chars().count() < 3 {
        return Err("query-too-short".into());
    }
    Ok(trimmed.chars().take(MAX_QUERY_CHARS).collect())
}

/// Error strings are codes: `disabled`, `busy`, `query-too-short`, or a
/// `SessionError` code.
#[tauri::command]
#[specta::specta]
pub async fn soulseek_search(
    app: tauri::AppHandle,
    state: tauri::State<'_, SoulseekState>,
    query: String,
) -> Result<Vec<SoulseekSearchResult>, String> {
    let query = validate_query(&query)?;
    let config = session_config(&app).await?;
    let _session = state.busy.try_lock().map_err(|_| "busy".to_string())?;
    soulseek_session::search(
        &config,
        &query,
        SEARCH_WINDOW,
        MAX_SEARCH_RESULTS,
        &CancellationToken::new(),
    )
    .await
    .map_err(|error| error.code())
}

/// Downloads into `<Music>/Soulseek`, then imports the file into the local
/// library. Emits `DOWNLOAD_PROGRESS_EVENT`; `soulseek_cancel_download`
/// stops it and removes the partial file.
#[tauri::command]
#[specta::specta]
pub async fn soulseek_download(
    app: tauri::AppHandle,
    state: tauri::State<'_, SoulseekState>,
    input: SoulseekDownloadInput,
) -> Result<SoulseekDownloadResult, String> {
    let config = session_config(&app).await?;
    let dest = download_dir(&app)?;
    let _session = state.busy.try_lock().map_err(|_| "busy".to_string())?;
    let cancel = CancellationToken::new();
    state
        .downloads
        .lock()
        .map_err(|err| err.to_string())?
        .insert(input.id.clone(), cancel.clone());
    let emitter = app.clone();
    let id = input.id.clone();
    let downloaded = soulseek_session::download(
        &config,
        DownloadRequest {
            username: &input.username,
            filename: &input.filename,
        },
        &dest,
        &cancel,
        move |received, total| {
            let progress = SoulseekDownloadProgress {
                id: id.clone(),
                received,
                total,
            };
            let _ = emitter.emit(DOWNLOAD_PROGRESS_EVENT, progress);
        },
    )
    .await;
    if let Ok(mut downloads) = state.downloads.lock() {
        downloads.remove(&input.id);
    }
    let path = downloaded.map_err(|error| error.code())?;
    let pool = crate::local_library::pool(&app).await?;
    let import = crate::local_library::import_paths(&pool, vec![path.clone()]).await;
    Ok(SoulseekDownloadResult {
        path: path.to_string_lossy().into_owned(),
        import,
    })
}

#[tauri::command]
#[specta::specta]
pub async fn soulseek_cancel_download(
    state: tauri::State<'_, SoulseekState>,
    id: String,
) -> Result<(), String> {
    if let Some(cancel) = state
        .downloads
        .lock()
        .map_err(|err| err.to_string())?
        .get(&id)
    {
        cancel.cancel();
    }
    Ok(())
}

#[cfg(test)]
#[path = "soulseek_tests.rs"]
mod tests;
