//! A fake Soulseek server and peer ("alice") in-process, speaking the same
//! wire format as the real network.

use std::net::Ipv4Addr;
use std::sync::{Arc, Mutex};

use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::oneshot;

use super::*;
use crate::soulseek_protocol::{
    message, parse_init, search_response, SearchFile, SearchResponse, Writer, CONNECT_TO_PEER,
    FILE_SEARCH, GET_PEER_ADDRESS, QUEUE_UPLOAD, SET_WAIT_PORT, TRANSFER_REQUEST,
    TRANSFER_RESPONSE, UPLOAD_DENIED,
};

const PEER: &str = "alice";
const REMOTE_FILE: &str = "@@music\\Artist\\Album\\01 Song.flac";

#[derive(Clone, Copy, PartialEq)]
enum PeerMode {
    /// Alice connects to our listen port.
    Direct,
    /// Alice is firewalled: the server sends us ConnectToPeer and we pierce.
    Firewalled,
}

#[derive(Clone)]
struct Fake {
    mode: PeerMode,
    payload: Vec<u8>,
    deny: bool,
    /// Bytes sent before the peer stalls (simulates a slow transfer).
    stall_after: Option<usize>,
    queued: Arc<Mutex<Vec<String>>>,
}

impl Fake {
    fn new(mode: PeerMode) -> Self {
        Self {
            mode,
            payload: (0..200_000u32).map(|n| (n % 251) as u8).collect(),
            deny: false,
            stall_after: None,
            queued: Arc::default(),
        }
    }
}

async fn read_frame_raw(stream: &mut TcpStream) -> Option<Vec<u8>> {
    let mut len = [0u8; 4];
    stream.read_exact(&mut len).await.ok()?;
    let mut body = vec![0u8; u32::from_le_bytes(len) as usize];
    stream.read_exact(&mut body).await.ok()?;
    Some(body)
}

fn login_ok() -> Vec<u8> {
    message(1)
        .u8(1)
        .string("Welcome")
        .ip(Ipv4Addr::LOCALHOST)
        .string("")
        .u8(0)
        .frame()
}

fn results(token: u32) -> Vec<u8> {
    search_response(&SearchResponse {
        username: PEER.into(),
        token,
        files: vec![
            SearchFile {
                filename: REMOTE_FILE.into(),
                size: 200_000,
                bitrate: Some(1411),
                duration: Some(245),
            },
            SearchFile {
                filename: "@@music\\Artist\\Album\\cover.jpg".into(),
                size: 1000,
                bitrate: None,
                duration: None,
            },
        ],
        free_slot: true,
        speed: 5000,
        queue: 0,
    })
}

/// Alice's side of a peer ("P") connection after the init message.
async fn serve_peer(mut stream: TcpStream, fake: Fake, client_port: u16) {
    while let Some(body) = read_frame_raw(&mut stream).await {
        let mut reader = protocol::Reader::new(&body);
        match reader.u32().unwrap() {
            QUEUE_UPLOAD => {
                let filename = reader.string().unwrap();
                fake.queued.lock().unwrap().push(filename.clone());
                if fake.deny {
                    let denied = message(UPLOAD_DENIED)
                        .string(&filename)
                        .string("Banned")
                        .frame();
                    stream.write_all(&denied).await.unwrap();
                    continue;
                }
                let request = message(TRANSFER_REQUEST)
                    .u32(DIRECTION_UPLOAD)
                    .u32(77)
                    .string(&filename)
                    .u64(fake.payload.len() as u64)
                    .frame();
                stream.write_all(&request).await.unwrap();
            }
            TRANSFER_RESPONSE => {
                assert_eq!(reader.u32().unwrap(), 77);
                assert_eq!(reader.u8().unwrap(), 1);
                let fake = fake.clone();
                tokio::spawn(async move { send_file(fake, client_port).await });
            }
            _ => {}
        }
    }
}

async fn send_file(fake: Fake, client_port: u16) {
    let mut stream = TcpStream::connect(("127.0.0.1", client_port))
        .await
        .unwrap();
    stream
        .write_all(&protocol::peer_init(PEER, "F", 0))
        .await
        .unwrap();
    stream.write_all(&77u32.to_le_bytes()).await.unwrap();
    let mut offset = [0u8; 8];
    stream.read_exact(&mut offset).await.unwrap();
    assert_eq!(u64::from_le_bytes(offset), 0);
    let end = fake.stall_after.unwrap_or(fake.payload.len());
    let _ = stream.write_all(&fake.payload[..end]).await;
    if fake.stall_after.is_some() {
        tokio::time::sleep(Duration::from_secs(60)).await;
    }
}

/// Starts the fake server and alice's listener; returns the server address.
async fn start(fake: Fake) -> String {
    let server = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = server.local_addr().unwrap().to_string();
    let peer = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let peer_port = peer.local_addr().unwrap().port();
    let client_port = Arc::new(Mutex::new(0u16));

    let (port_tx, port_rx) = oneshot::channel::<u16>();
    let accept_fake = fake.clone();
    tokio::spawn(async move {
        let client_port = port_rx.await.unwrap();
        while let Ok((mut stream, _)) = peer.accept().await {
            let body = read_frame_raw(&mut stream).await.unwrap();
            let init = parse_init(&body).unwrap();
            let fake = accept_fake.clone();
            if matches!(init, InitMessage::Init { ref kind, .. } if kind == "P") {
                tokio::spawn(async move { serve_peer(stream, fake, client_port).await });
            }
        }
    });

    tokio::spawn(async move {
        let mut port_tx = Some(port_tx);
        loop {
            let Ok((mut socket, _)) = server.accept().await else {
                return;
            };
            let fake = fake.clone();
            let client_port = client_port.clone();
            let port_tx = port_tx.take();
            tokio::spawn(async move {
                let mut port_tx = port_tx;
                while let Some(body) = read_frame_raw(&mut socket).await {
                    let mut reader = protocol::Reader::new(&body);
                    match reader.u32().unwrap() {
                        1 => socket.write_all(&login_ok()).await.unwrap(),
                        SET_WAIT_PORT => {
                            let port = reader.u32().unwrap() as u16;
                            *client_port.lock().unwrap() = port;
                            if let Some(tx) = port_tx.take() {
                                let _ = tx.send(port);
                            }
                        }
                        FILE_SEARCH => {
                            let token = reader.u32().unwrap();
                            let port = *client_port.lock().unwrap();
                            match fake.mode {
                                PeerMode::Direct => {
                                    let mut peer =
                                        TcpStream::connect(("127.0.0.1", port)).await.unwrap();
                                    peer.write_all(&protocol::peer_init(PEER, "P", 0))
                                        .await
                                        .unwrap();
                                    peer.write_all(&results(token)).await.unwrap();
                                    tokio::time::sleep(Duration::from_millis(200)).await;
                                }
                                PeerMode::Firewalled => {
                                    let relay = TcpListener::bind("127.0.0.1:0").await.unwrap();
                                    let relay_port = relay.local_addr().unwrap().port();
                                    let connect = message(CONNECT_TO_PEER)
                                        .string(PEER)
                                        .string("P")
                                        .ip(Ipv4Addr::LOCALHOST)
                                        .u32(u32::from(relay_port))
                                        .u32(4242)
                                        .u8(0)
                                        .frame();
                                    socket.write_all(&connect).await.unwrap();
                                    let (mut peer, _) = relay.accept().await.unwrap();
                                    let body = read_frame_raw(&mut peer).await.unwrap();
                                    assert_eq!(
                                        parse_init(&body).unwrap(),
                                        InitMessage::Pierce { token: 4242 }
                                    );
                                    peer.write_all(&results(token)).await.unwrap();
                                    tokio::time::sleep(Duration::from_millis(200)).await;
                                }
                            }
                        }
                        GET_PEER_ADDRESS => {
                            let reply = message(GET_PEER_ADDRESS)
                                .string(&reader.string().unwrap())
                                .ip(Ipv4Addr::LOCALHOST)
                                .u32(u32::from(peer_port))
                                .frame();
                            socket.write_all(&reply).await.unwrap();
                        }
                        _ => {}
                    }
                }
            });
        }
    });
    address
}

fn config(server: String) -> SessionConfig {
    SessionConfig {
        server,
        username: "listener".into(),
        password: "pw".into(),
        listen_port: 0,
        transfer_wait: Duration::from_secs(5),
    }
}

#[tokio::test]
async fn search_collects_audio_results_from_a_peer_that_connects_to_us() {
    let server = start(Fake::new(PeerMode::Direct)).await;
    let found = search(
        &config(server),
        "artist song",
        Duration::from_secs(2),
        50,
        &CancellationToken::new(),
    )
    .await
    .unwrap();
    assert_eq!(
        found,
        vec![SoulseekSearchResult {
            username: PEER.into(),
            filename: REMOTE_FILE.into(),
            size: 200_000,
            bitrate: Some(1411),
            duration: Some(245),
            free_slot: true,
            speed: 5000,
            queue: 0,
        }]
    );
}

#[tokio::test]
async fn search_reaches_a_firewalled_peer_through_connect_to_peer() {
    let server = start(Fake::new(PeerMode::Firewalled)).await;
    let found = search(
        &config(server),
        "artist song",
        Duration::from_secs(2),
        1,
        &CancellationToken::new(),
    )
    .await
    .unwrap();
    assert_eq!(found.len(), 1);
    assert_eq!(found[0].filename, REMOTE_FILE);
}

#[tokio::test]
async fn search_reports_a_rejected_login() {
    let server = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = server.local_addr().unwrap().to_string();
    tokio::spawn(async move {
        let (mut socket, _) = server.accept().await.unwrap();
        read_frame_raw(&mut socket).await.unwrap();
        let reply = message(1).u8(0).string("INVALIDPASS").frame();
        socket.write_all(&reply).await.unwrap();
    });
    let error = search(
        &config(address),
        "query",
        Duration::from_secs(1),
        10,
        &CancellationToken::new(),
    )
    .await
    .unwrap_err();
    assert_eq!(error.code(), "invalid-password");
}

#[tokio::test]
async fn download_queues_accepts_and_writes_the_file() {
    let fake = Fake::new(PeerMode::Direct);
    let server = start(fake.clone()).await;
    let dir = tempfile::tempdir().unwrap();
    let mut seen = Vec::new();
    let path = download(
        &config(server),
        DownloadRequest {
            username: PEER,
            filename: REMOTE_FILE,
        },
        dir.path(),
        &CancellationToken::new(),
        |received, total| seen.push((received, total)),
    )
    .await
    .unwrap();
    assert_eq!(path, dir.path().join("01 Song.flac"));
    assert_eq!(std::fs::read(&path).unwrap(), fake.payload);
    assert_eq!(fake.queued.lock().unwrap().as_slice(), [REMOTE_FILE]);
    assert_eq!(seen.first(), Some(&(0, 200_000)));
    assert_eq!(seen.last(), Some(&(200_000, 200_000)));
}

#[tokio::test]
async fn download_keeps_existing_files() {
    let server = start(Fake::new(PeerMode::Direct)).await;
    let dir = tempfile::tempdir().unwrap();
    std::fs::write(dir.path().join("01 Song.flac"), b"mine").unwrap();
    let path = download(
        &config(server),
        DownloadRequest {
            username: PEER,
            filename: REMOTE_FILE,
        },
        dir.path(),
        &CancellationToken::new(),
        |_, _| {},
    )
    .await
    .unwrap();
    assert_eq!(path, dir.path().join("01 Song (2).flac"));
    assert_eq!(
        std::fs::read(dir.path().join("01 Song.flac")).unwrap(),
        b"mine"
    );
}

#[tokio::test]
async fn download_reports_a_denied_upload() {
    let mut fake = Fake::new(PeerMode::Direct);
    fake.deny = true;
    let server = start(fake).await;
    let dir = tempfile::tempdir().unwrap();
    let error = download(
        &config(server),
        DownloadRequest {
            username: PEER,
            filename: REMOTE_FILE,
        },
        dir.path(),
        &CancellationToken::new(),
        |_, _| {},
    )
    .await
    .unwrap_err();
    assert_eq!(error, SessionError::Denied("Banned".into()));
}

#[tokio::test]
async fn cancelling_a_download_removes_the_partial_file() {
    let mut fake = Fake::new(PeerMode::Direct);
    fake.stall_after = Some(70_000);
    let server = start(fake).await;
    let dir = tempfile::tempdir().unwrap();
    let cancel = CancellationToken::new();
    let trigger = cancel.clone();
    let watched = dir.path().to_path_buf();
    tokio::spawn(async move {
        let partial = watched.join(".01 Song.flac.part");
        while std::fs::metadata(&partial)
            .map(|meta| meta.len())
            .unwrap_or(0)
            < 70_000
        {
            tokio::time::sleep(Duration::from_millis(20)).await;
        }
        trigger.cancel();
    });
    let error = download(
        &config(server),
        DownloadRequest {
            username: PEER,
            filename: REMOTE_FILE,
        },
        dir.path(),
        &cancel,
        |_, _| {},
    )
    .await
    .unwrap_err();
    assert_eq!(error, SessionError::Cancelled);
    assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0);
}

#[test]
fn local_file_names_cannot_leave_the_download_folder() {
    assert_eq!(
        local_file_name("@@a\\b\\..\\..\\x.mp3").as_deref(),
        Some("x.mp3")
    );
    assert_eq!(
        local_file_name("dir/../.hidden.mp3").as_deref(),
        Some("hidden.mp3")
    );
    assert_eq!(local_file_name("a\\b:c?.mp3").as_deref(), Some("b_c_.mp3"));
    assert_eq!(local_file_name("a\\.."), None);
    assert_eq!(local_file_name("a\\"), None);
}

#[test]
fn writer_frames_round_trip_through_the_parsers() {
    let frame = protocol::connect_to_peer(9, "bob", "F");
    let mut reader = protocol::Reader::new(&frame[4..]);
    assert_eq!(reader.u32().unwrap(), CONNECT_TO_PEER);
    assert_eq!(reader.u32().unwrap(), 9);
    assert_eq!(reader.string().unwrap(), "bob");
    assert_eq!(reader.string().unwrap(), "F");
    let reply = Writer::default()
        .u32(CONNECT_TO_PEER)
        .string("bob")
        .string("F")
        .ip(Ipv4Addr::new(10, 1, 2, 3))
        .u32(2234)
        .u32(9)
        .into_bytes();
    assert_eq!(
        protocol::parse_server(&reply).unwrap(),
        ServerMessage::ConnectToPeer {
            username: "bob".into(),
            kind: "F".into(),
            ip: Ipv4Addr::new(10, 1, 2, 3),
            port: 2234,
            token: 9,
        }
    );
}
