use std::collections::HashMap;
use std::sync::Mutex;

use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

use super::*;
use crate::auth_keychain::SecretStoreError;

#[derive(Default)]
struct MemoryStore {
    values: Mutex<HashMap<String, String>>,
}

impl SecretStore for MemoryStore {
    fn get(&self, account: &str) -> Result<Option<String>, SecretStoreError> {
        Ok(self.values.lock().unwrap().get(account).cloned())
    }

    fn set(&self, account: &str, value: &str) -> Result<(), SecretStoreError> {
        self.values
            .lock()
            .unwrap()
            .insert(account.to_string(), value.to_string());
        Ok(())
    }

    fn delete(&self, account: &str) -> Result<(), SecretStoreError> {
        self.values.lock().unwrap().remove(account);
        Ok(())
    }
}

fn input(username: &str, password: Option<&str>) -> SoulseekSettingsInput {
    SoulseekSettingsInput {
        username: username.to_string(),
        password: password.map(str::to_string),
        listen_port: 2234,
    }
}

#[test]
fn defaults_when_nothing_is_saved() {
    let dir = tempfile::tempdir().unwrap();
    let settings =
        load_settings(&dir.path().join("soulseek.json"), &MemoryStore::default()).unwrap();
    assert_eq!(
        settings,
        SoulseekSettings {
            username: String::new(),
            listen_port: 2234,
            enabled: false,
            password_saved: false,
        }
    );
}

#[test]
fn save_keeps_the_password_in_the_keychain_not_the_file() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("soulseek.json");
    let secrets = MemoryStore::default();
    let saved = save_settings(&path, &secrets, input(" listener ", Some("hunter2"))).unwrap();
    assert_eq!(saved.username, "listener");
    assert!(saved.password_saved);
    assert!(!saved.enabled);
    let file = std::fs::read_to_string(&path).unwrap();
    assert!(!file.contains("hunter2"));
    assert_eq!(
        secrets.get(PASSWORD_ACCOUNT).unwrap().as_deref(),
        Some("hunter2")
    );
}

#[test]
fn save_requires_a_password_once() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("soulseek.json");
    let secrets = MemoryStore::default();
    assert!(save_settings(&path, &secrets, input("listener", None)).is_err());
    save_settings(&path, &secrets, input("listener", Some("hunter2"))).unwrap();
    let kept = save_settings(&path, &secrets, input("listener", Some(""))).unwrap();
    assert!(kept.password_saved);
}

#[test]
fn save_rejects_bad_values() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("soulseek.json");
    let secrets = MemoryStore::default();
    assert!(save_settings(&path, &secrets, input("  ", Some("pw"))).is_err());
    assert!(save_settings(&path, &secrets, input(&"x".repeat(31), Some("pw"))).is_err());
    let mut low_port = input("listener", Some("pw"));
    low_port.listen_port = 80;
    assert!(save_settings(&path, &secrets, low_port).is_err());
}

#[test]
fn enabling_needs_saved_credentials_and_an_account_change_turns_it_off() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("soulseek.json");
    let secrets = MemoryStore::default();
    assert!(set_enabled(&path, &secrets, true).is_err());
    save_settings(&path, &secrets, input("listener", Some("hunter2"))).unwrap();
    assert!(set_enabled(&path, &secrets, true).unwrap().enabled);

    let mut port_only = input("listener", None);
    port_only.listen_port = 50000;
    assert!(save_settings(&path, &secrets, port_only).unwrap().enabled);

    assert!(
        !save_settings(&path, &secrets, input("other", None))
            .unwrap()
            .enabled
    );
    set_enabled(&path, &secrets, true).unwrap();
    assert!(
        !save_settings(&path, &secrets, input("other", Some("new")))
            .unwrap()
            .enabled
    );
}

#[test]
fn login_frame_matches_the_protocol_layout() {
    let frame = login_frame("ab", "cd");
    let body_len = u32::from_le_bytes(frame[0..4].try_into().unwrap()) as usize;
    assert_eq!(body_len, frame.len() - 4);
    let body = &frame[4..];
    assert_eq!(read_u32(body, 0), Some(1));
    assert_eq!(read_string(body, 4).as_deref(), Some("ab"));
    assert_eq!(read_string(body, 10).as_deref(), Some("cd"));
    assert_eq!(read_u32(body, 16), Some(160));
    // MD5("abcd")
    assert_eq!(
        read_string(body, 20).as_deref(),
        Some("e2fc714c4727ee9395f324cd2e7f331f")
    );
    assert_eq!(read_u32(body, 56), Some(1));
}

fn reply(success: bool, text: &str) -> Vec<u8> {
    let mut body = 1u32.to_le_bytes().to_vec();
    body.push(u8::from(success));
    push_string(&mut body, text);
    let mut frame = (body.len() as u32).to_le_bytes().to_vec();
    frame.extend(body);
    frame
}

async fn fake_server(replies: Vec<Vec<u8>>) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap().to_string();
    tokio::spawn(async move {
        let (mut socket, _) = listener.accept().await.unwrap();
        let mut len = [0u8; 4];
        socket.read_exact(&mut len).await.unwrap();
        let mut body = vec![0u8; u32::from_le_bytes(len) as usize];
        socket.read_exact(&mut body).await.unwrap();
        for frame in replies {
            socket.write_all(&frame).await.unwrap();
        }
    });
    address
}

#[tokio::test]
async fn test_connection_succeeds_on_a_login_greeting() {
    let address = fake_server(vec![reply(true, "Welcome")]).await;
    assert_eq!(test_connection(&address, "listener", "pw").await, Ok(()));
}

#[tokio::test]
async fn test_connection_skips_other_messages_before_the_login_reply() {
    let mut other = 64u32.to_le_bytes().to_vec();
    other.extend_from_slice(&[0, 0, 0, 0]);
    let mut frame = (other.len() as u32).to_le_bytes().to_vec();
    frame.extend(other);
    let address = fake_server(vec![frame, reply(true, "Welcome")]).await;
    assert_eq!(test_connection(&address, "listener", "pw").await, Ok(()));
}

#[tokio::test]
async fn test_connection_maps_rejections() {
    let address = fake_server(vec![reply(false, "INVALIDPASS")]).await;
    assert_eq!(
        test_connection(&address, "listener", "pw").await,
        Err(TestFailure::InvalidPassword)
    );
    let address = fake_server(vec![reply(false, "INVALIDVERSION")]).await;
    let failure = test_connection(&address, "listener", "pw")
        .await
        .unwrap_err();
    assert_eq!(failure.code(), "rejected:INVALIDVERSION");
}

#[tokio::test]
async fn test_connection_reports_missing_credentials_and_unreachable_servers() {
    assert_eq!(
        test_connection("127.0.0.1:9", "", "pw").await,
        Err(TestFailure::MissingCredentials)
    );
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap().to_string();
    drop(listener);
    assert_eq!(
        test_connection(&address, "listener", "pw").await,
        Err(TestFailure::Unreachable)
    );
}

#[tokio::test]
async fn test_connection_treats_a_closed_socket_as_a_protocol_error() {
    let address = fake_server(Vec::new()).await;
    assert_eq!(
        test_connection(&address, "listener", "pw").await,
        Err(TestFailure::Protocol)
    );
}
