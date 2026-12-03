//! One signed-in Soulseek session per search or download: server
//! connection, a listener on the listen port for peers that connect to us,
//! and outbound peer connections. Peers that cannot reach us directly ask the
//! server to have us connect to them (ConnectToPeer), and we answer with
//! PierceFirewall. Nothing is relayed through Tahti servers.

use std::collections::HashMap;
use std::net::{Ipv4Addr, SocketAddr};
use std::path::{Path, PathBuf};
use std::time::Duration;

use tokio::io::{AsyncRead, AsyncReadExt, AsyncWriteExt};
use tokio::net::tcp::OwnedWriteHalf;
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::mpsc;
use tokio::task::JoinHandle;
use tokio::time::{timeout, timeout_at, Instant};
use tokio_util::sync::CancellationToken;

use crate::soulseek::{login, TestFailure};
use crate::soulseek_protocol::{
    self as protocol, InitMessage, PeerMessage, ServerMessage, DIRECTION_UPLOAD,
};

const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);
const INIT_TIMEOUT: Duration = Duration::from_secs(10);
const MAX_SERVER_FRAME: u32 = 1024 * 1024;
const MAX_PEER_FRAME: u32 = 16 * 1024 * 1024;
const MAX_FILE_BYTES: u64 = 4 * 1024 * 1024 * 1024;
const PROGRESS_STEP_BYTES: u64 = 256 * 1024;

#[derive(Clone, Debug)]
pub struct SessionConfig {
    pub server: String,
    pub username: String,
    pub password: String,
    /// 0 binds any free port (tests).
    pub listen_port: u16,
    /// How long a download waits for the peer to start sending (queue time).
    pub transfer_wait: Duration,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SessionError {
    Login(TestFailure),
    ListenPort(String),
    ServerClosed,
    PeerUnreachable,
    Denied(String),
    Timeout,
    Cancelled,
    Incomplete,
    Io(String),
}

impl SessionError {
    /// Codes the web host maps to translated copy.
    pub fn code(&self) -> String {
        match self {
            SessionError::Login(failure) => failure.code(),
            SessionError::ListenPort(message) => format!("listen-port:{message}"),
            SessionError::ServerClosed => "server-closed".into(),
            SessionError::PeerUnreachable => "peer-unreachable".into(),
            SessionError::Denied(reason) => format!("denied:{reason}"),
            SessionError::Timeout => "timeout".into(),
            SessionError::Cancelled => "cancelled".into(),
            SessionError::Incomplete => "incomplete".into(),
            SessionError::Io(message) => format!("io:{message}"),
        }
    }
}

fn io_error(error: std::io::Error) -> SessionError {
    SessionError::Io(error.to_string())
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct SoulseekSearchResult {
    pub username: String,
    pub filename: String,
    #[specta(type = specta_typescript::Number<u64>)]
    pub size: u64,
    pub bitrate: Option<u32>,
    pub duration: Option<u32>,
    pub free_slot: bool,
    pub speed: u32,
    pub queue: u32,
}

enum Event {
    Server(ServerMessage),
    ServerClosed,
    Connected {
        init: InitMessage,
        stream: TcpStream,
    },
    Peer {
        conn: u64,
        username: String,
        message: PeerMessage,
    },
}

async fn read_frame<R: AsyncRead + Unpin>(stream: &mut R, max: u32) -> std::io::Result<Vec<u8>> {
    let mut len = [0u8; 4];
    stream.read_exact(&mut len).await?;
    let len = u32::from_le_bytes(len);
    if len == 0 || len > max {
        return Err(std::io::Error::new(
            std::io::ErrorKind::InvalidData,
            "frame size",
        ));
    }
    let mut body = vec![0u8; len as usize];
    stream.read_exact(&mut body).await?;
    Ok(body)
}

fn random_token() -> u32 {
    uuid::Uuid::new_v4().as_u128() as u32
}

async fn connect(address: SocketAddr) -> Result<TcpStream, SessionError> {
    match timeout(CONNECT_TIMEOUT, TcpStream::connect(address)).await {
        Ok(Ok(stream)) => Ok(stream),
        _ => Err(SessionError::PeerUnreachable),
    }
}

struct Session {
    username: String,
    server: OwnedWriteHalf,
    events: mpsc::UnboundedReceiver<Event>,
    sender: mpsc::UnboundedSender<Event>,
    peers: HashMap<u64, OwnedWriteHalf>,
    next_conn: u64,
    tasks: Vec<JoinHandle<()>>,
}

impl Drop for Session {
    fn drop(&mut self) {
        for task in &self.tasks {
            task.abort();
        }
    }
}

impl Session {
    async fn open(config: &SessionConfig) -> Result<Self, SessionError> {
        let listener = TcpListener::bind(("0.0.0.0", config.listen_port))
            .await
            .map_err(|error| SessionError::ListenPort(error.to_string()))?;
        let port = listener.local_addr().map_err(io_error)?.port();
        let mut stream = timeout(CONNECT_TIMEOUT, TcpStream::connect(&config.server))
            .await
            .map_err(|_| SessionError::Login(TestFailure::Timeout))?
            .map_err(|_| SessionError::Login(TestFailure::Unreachable))?;
        timeout(
            CONNECT_TIMEOUT,
            login(&mut stream, &config.username, &config.password),
        )
        .await
        .map_err(|_| SessionError::Login(TestFailure::Timeout))?
        .map_err(SessionError::Login)?;
        let (mut reader, mut writer) = stream.into_split();
        writer
            .write_all(&protocol::set_wait_port(port))
            .await
            .map_err(io_error)?;

        let (sender, events) = mpsc::unbounded_channel();
        let server_events = sender.clone();
        let server_task = tokio::spawn(async move {
            while let Ok(body) = read_frame(&mut reader, MAX_SERVER_FRAME).await {
                if let Ok(message) = protocol::parse_server(&body) {
                    if server_events.send(Event::Server(message)).is_err() {
                        return;
                    }
                }
            }
            let _ = server_events.send(Event::ServerClosed);
        });
        let inbound_events = sender.clone();
        let listen_task = tokio::spawn(async move {
            while let Ok((mut stream, _)) = listener.accept().await {
                let events = inbound_events.clone();
                tokio::spawn(async move {
                    let Ok(Ok(body)) =
                        timeout(INIT_TIMEOUT, read_frame(&mut stream, MAX_SERVER_FRAME)).await
                    else {
                        return;
                    };
                    if let Ok(init) = protocol::parse_init(&body) {
                        let _ = events.send(Event::Connected { init, stream });
                    }
                });
            }
        });
        Ok(Self {
            username: config.username.clone(),
            server: writer,
            events,
            sender,
            peers: HashMap::new(),
            next_conn: 0,
            tasks: vec![server_task, listen_task],
        })
    }

    async fn send_server(&mut self, frame: &[u8]) -> Result<(), SessionError> {
        self.server
            .write_all(frame)
            .await
            .map_err(|_| SessionError::ServerClosed)
    }

    fn attach_peer(&mut self, stream: TcpStream, username: String) -> u64 {
        let conn = self.next_conn;
        self.next_conn += 1;
        let (mut reader, writer) = stream.into_split();
        self.peers.insert(conn, writer);
        let events = self.sender.clone();
        self.tasks.push(tokio::spawn(async move {
            while let Ok(body) = read_frame(&mut reader, MAX_PEER_FRAME).await {
                let Ok(message) = protocol::parse_peer(&body) else {
                    return;
                };
                let event = Event::Peer {
                    conn,
                    username: username.clone(),
                    message,
                };
                if events.send(event).is_err() {
                    return;
                }
            }
        }));
        conn
    }

    async fn send_peer(&mut self, conn: u64, frame: &[u8]) -> Result<(), SessionError> {
        let writer = self
            .peers
            .get_mut(&conn)
            .ok_or(SessionError::PeerUnreachable)?;
        writer
            .write_all(frame)
            .await
            .map_err(|_| SessionError::PeerUnreachable)
    }

    /// Answers a ConnectToPeer: connect to the peer and send PierceFirewall.
    /// The connection comes back as an `Event::Connected` like an inbound one.
    fn pierce(&mut self, username: String, kind: String, ip: Ipv4Addr, port: u16, token: u32) {
        let events = self.sender.clone();
        self.tasks.push(tokio::spawn(async move {
            let Ok(mut stream) = connect(SocketAddr::from((ip, port))).await else {
                return;
            };
            if stream
                .write_all(&protocol::pierce_firewall(token))
                .await
                .is_ok()
            {
                let init = InitMessage::Init {
                    username,
                    kind,
                    token,
                };
                let _ = events.send(Event::Connected { init, stream });
            }
        }));
    }

    async fn next(
        &mut self,
        deadline: Instant,
        cancel: &CancellationToken,
    ) -> Result<Event, SessionError> {
        tokio::select! {
            _ = cancel.cancelled() => Err(SessionError::Cancelled),
            event = timeout_at(deadline, self.events.recv()) => match event {
                Err(_) => Err(SessionError::Timeout),
                Ok(None) | Ok(Some(Event::ServerClosed)) => Err(SessionError::ServerClosed),
                Ok(Some(event)) => Ok(event),
            },
        }
    }

    /// Handles the connection plumbing every phase shares. Returns the event
    /// back when the caller has to look at it.
    fn route(&mut self, event: Event) -> Option<Event> {
        match event {
            Event::Connected {
                init: InitMessage::Init { username, kind, .. },
                stream,
            } if kind == "P" => {
                self.attach_peer(stream, username);
                None
            }
            Event::Server(ServerMessage::ConnectToPeer {
                username,
                kind,
                ip,
                port,
                token,
            }) if kind == "P" || kind == "F" => {
                self.pierce(username, kind, ip, port, token);
                None
            }
            other => Some(other),
        }
    }
}

fn audio_result(filename: &str) -> bool {
    let name = filename.rsplit(['\\', '/']).next().unwrap_or(filename);
    crate::local_library::is_supported_audio_file(Path::new(name))
}

/// Sends one FileSearch and collects audio results until `window` ends or
/// `max_results` arrive.
pub async fn search(
    config: &SessionConfig,
    query: &str,
    window: Duration,
    max_results: usize,
    cancel: &CancellationToken,
) -> Result<Vec<SoulseekSearchResult>, SessionError> {
    let mut session = Session::open(config).await?;
    let token = random_token();
    session
        .send_server(&protocol::file_search(token, query))
        .await?;
    let deadline = Instant::now() + window;
    let mut results = Vec::new();
    loop {
        let event = match session.next(deadline, cancel).await {
            Ok(event) => event,
            Err(SessionError::Timeout) => break,
            Err(SessionError::ServerClosed) if !results.is_empty() => break,
            Err(error) => return Err(error),
        };
        let Some(Event::Peer {
            message: PeerMessage::SearchResponse(response),
            ..
        }) = session.route(event)
        else {
            continue;
        };
        if response.token != token {
            continue;
        }
        for file in response.files {
            if !audio_result(&file.filename) {
                continue;
            }
            results.push(SoulseekSearchResult {
                username: response.username.clone(),
                filename: file.filename,
                size: file.size,
                bitrate: file.bitrate,
                duration: file.duration,
                free_slot: response.free_slot,
                speed: response.speed,
                queue: response.queue,
            });
        }
        if results.len() >= max_results {
            results.truncate(max_results);
            break;
        }
    }
    Ok(results)
}

/// The last path segment of a peer's (usually Windows-style) path, without
/// anything that could leave the download folder.
pub fn local_file_name(remote: &str) -> Option<String> {
    let name = remote.rsplit(['\\', '/']).next()?.trim();
    let cleaned: String = name
        .chars()
        .map(|c| {
            if c.is_control() || ":*?\"<>|".contains(c) {
                '_'
            } else {
                c
            }
        })
        .collect();
    let cleaned = cleaned.trim_start_matches('.').to_string();
    (!cleaned.is_empty()).then_some(cleaned)
}

fn unique_path(dir: &Path, name: &str) -> PathBuf {
    let candidate = dir.join(name);
    if !candidate.exists() {
        return candidate;
    }
    let path = Path::new(name);
    let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or(name);
    let extension = path.extension().and_then(|s| s.to_str());
    (2..)
        .map(|n| match extension {
            Some(ext) => dir.join(format!("{stem} ({n}).{ext}")),
            None => dir.join(format!("{stem} ({n})")),
        })
        .find(|path| !path.exists())
        .expect("an unused name exists")
}

pub struct DownloadRequest<'a> {
    pub username: &'a str,
    pub filename: &'a str,
}

async fn open_peer(
    session: &mut Session,
    peer: &str,
    cancel: &CancellationToken,
) -> Result<u64, SessionError> {
    session
        .send_server(&protocol::get_peer_address(peer))
        .await?;
    let deadline = Instant::now() + CONNECT_TIMEOUT;
    let (ip, port) = loop {
        let event = session.next(deadline, cancel).await?;
        if let Some(Event::Server(ServerMessage::PeerAddress { username, ip, port })) =
            session.route(event)
        {
            if username == peer {
                break (ip, port);
            }
        }
    };
    if port != 0 && !ip.is_unspecified() {
        if let Ok(mut stream) = connect(SocketAddr::from((ip, port))).await {
            let init = protocol::peer_init(&session.username, "P", random_token());
            if stream.write_all(&init).await.is_ok() {
                return Ok(session.attach_peer(stream, peer.to_string()));
            }
        }
    }
    let token = random_token();
    session
        .send_server(&protocol::connect_to_peer(token, peer, "P"))
        .await?;
    let deadline = Instant::now() + CONNECT_TIMEOUT * 2;
    loop {
        let event = session
            .next(deadline, cancel)
            .await
            .map_err(|error| match error {
                SessionError::Timeout => SessionError::PeerUnreachable,
                other => other,
            })?;
        if let Some(Event::Connected {
            init: InitMessage::Pierce { token: got },
            stream,
        }) = session.route(event)
        {
            if got == token {
                return Ok(session.attach_peer(stream, peer.to_string()));
            }
        }
    }
}

/// Asks the peer to upload `filename`, accepts its transfer and writes the
/// file into `dest_dir`. A partial file is removed on any failure or cancel.
pub async fn download(
    config: &SessionConfig,
    request: DownloadRequest<'_>,
    dest_dir: &Path,
    cancel: &CancellationToken,
    mut progress: impl FnMut(u64, u64),
) -> Result<PathBuf, SessionError> {
    let name = local_file_name(request.filename).ok_or(SessionError::Denied("file name".into()))?;
    let mut session = Session::open(config).await?;
    let conn = open_peer(&mut session, request.username, cancel).await?;
    session
        .send_peer(conn, &protocol::queue_upload(request.filename))
        .await?;

    let deadline = Instant::now() + config.transfer_wait;
    let mut file_streams = Vec::new();
    let (token, size) = loop {
        let event = session.next(deadline, cancel).await?;
        match session.route(event) {
            Some(Event::Peer {
                conn,
                username,
                message:
                    PeerMessage::TransferRequest {
                        direction: DIRECTION_UPLOAD,
                        token,
                        filename,
                        size: Some(size),
                    },
            }) if username == request.username && filename == request.filename => {
                if size > MAX_FILE_BYTES {
                    return Err(SessionError::Denied("too large".into()));
                }
                session
                    .send_peer(conn, &protocol::transfer_allowed(token))
                    .await?;
                break (token, size);
            }
            Some(Event::Peer {
                message: PeerMessage::UploadDenied { filename, reason },
                ..
            }) if filename == request.filename => return Err(SessionError::Denied(reason)),
            Some(Event::Peer {
                message: PeerMessage::UploadFailed { filename },
                ..
            }) if filename == request.filename => {
                return Err(SessionError::Denied("failed".into()))
            }
            Some(Event::Connected {
                init: InitMessage::Init { username, kind, .. },
                stream,
            }) if kind == "F" && username == request.username => file_streams.push(stream),
            _ => {}
        }
    };

    let mut stream = loop {
        if let Some(stream) = file_streams.pop() {
            match timeout(INIT_TIMEOUT, read_token(stream)).await {
                Ok(Ok((stream, got))) if got == token => break stream,
                _ => continue,
            }
        }
        let event = session.next(deadline, cancel).await?;
        match session.route(event) {
            Some(Event::Connected {
                init: InitMessage::Init { username, kind, .. },
                stream,
            }) if kind == "F" && username == request.username => file_streams.push(stream),
            _ => {}
        }
    };
    stream
        .write_all(&0u64.to_le_bytes())
        .await
        .map_err(io_error)?;

    tokio::fs::create_dir_all(dest_dir)
        .await
        .map_err(io_error)?;
    let partial = dest_dir.join(format!(".{name}.part"));
    let received = receive(&mut stream, &partial, size, cancel, &mut progress).await;
    if let Err(error) = received {
        let _ = tokio::fs::remove_file(&partial).await;
        return Err(error);
    }
    let target = unique_path(dest_dir, &name);
    tokio::fs::rename(&partial, &target)
        .await
        .map_err(io_error)?;
    Ok(target)
}

async fn read_token(mut stream: TcpStream) -> std::io::Result<(TcpStream, u32)> {
    let mut token = [0u8; 4];
    stream.read_exact(&mut token).await?;
    Ok((stream, u32::from_le_bytes(token)))
}

async fn receive(
    stream: &mut TcpStream,
    partial: &Path,
    size: u64,
    cancel: &CancellationToken,
    progress: &mut impl FnMut(u64, u64),
) -> Result<(), SessionError> {
    let mut file = tokio::fs::File::create(partial).await.map_err(io_error)?;
    let mut buffer = vec![0u8; 64 * 1024];
    let mut received = 0u64;
    let mut reported = 0u64;
    progress(0, size);
    while received < size {
        let want = buffer.len().min((size - received) as usize);
        let read = tokio::select! {
            _ = cancel.cancelled() => return Err(SessionError::Cancelled),
            read = stream.read(&mut buffer[..want]) => read.map_err(io_error)?,
        };
        if read == 0 {
            return Err(SessionError::Incomplete);
        }
        file.write_all(&buffer[..read]).await.map_err(io_error)?;
        received += read as u64;
        if received - reported >= PROGRESS_STEP_BYTES || received == size {
            reported = received;
            progress(received, size);
        }
    }
    file.flush().await.map_err(io_error)?;
    Ok(())
}

#[cfg(test)]
#[path = "soulseek_session_tests.rs"]
mod tests;
