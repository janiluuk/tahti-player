//! Soulseek wire format for the messages the add-on uses: server messages
//! (u32 length, u32 code), peer init messages (u32 length, u8 code) and peer
//! messages (u32 length, u32 code). Integers are little-endian, strings are a
//! u32 length plus bytes. Search results arrive zlib-compressed.

use std::io::Read;
use std::net::Ipv4Addr;

use flate2::read::ZlibDecoder;

pub const SET_WAIT_PORT: u32 = 2;
pub const GET_PEER_ADDRESS: u32 = 3;
pub const CONNECT_TO_PEER: u32 = 18;
pub const FILE_SEARCH: u32 = 26;

pub const PIERCE_FIREWALL: u8 = 0;
pub const PEER_INIT: u8 = 1;

pub const SEARCH_RESPONSE: u32 = 9;
pub const TRANSFER_REQUEST: u32 = 40;
pub const TRANSFER_RESPONSE: u32 = 41;
pub const QUEUE_UPLOAD: u32 = 43;
pub const UPLOAD_FAILED: u32 = 46;
pub const UPLOAD_DENIED: u32 = 50;

pub const DIRECTION_UPLOAD: u32 = 1;

const ATTRIBUTE_BITRATE: u32 = 0;
const ATTRIBUTE_DURATION: u32 = 1;
/// Caps what one peer's compressed result list may inflate to.
const MAX_INFLATED_BYTES: u64 = 8 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ProtocolError;

#[derive(Default)]
pub struct Writer(Vec<u8>);

impl Writer {
    pub fn u8(mut self, value: u8) -> Self {
        self.0.push(value);
        self
    }

    pub fn u32(mut self, value: u32) -> Self {
        self.0.extend_from_slice(&value.to_le_bytes());
        self
    }

    pub fn u64(mut self, value: u64) -> Self {
        self.0.extend_from_slice(&value.to_le_bytes());
        self
    }

    pub fn string(mut self, value: &str) -> Self {
        self.0
            .extend_from_slice(&(value.len() as u32).to_le_bytes());
        self.0.extend_from_slice(value.as_bytes());
        self
    }

    #[cfg(test)]
    pub fn ip(self, ip: Ipv4Addr) -> Self {
        self.u32(u32::from(ip))
    }

    pub fn bytes(mut self, value: &[u8]) -> Self {
        self.0.extend_from_slice(value);
        self
    }

    /// Prefixes the body with its u32 length.
    pub fn frame(self) -> Vec<u8> {
        let mut frame = (self.0.len() as u32).to_le_bytes().to_vec();
        frame.extend(self.0);
        frame
    }

    pub fn into_bytes(self) -> Vec<u8> {
        self.0
    }
}

pub fn message(code: u32) -> Writer {
    Writer::default().u32(code)
}

pub fn init_message(code: u8) -> Writer {
    Writer::default().u8(code)
}

pub struct Reader<'a> {
    bytes: &'a [u8],
    at: usize,
}

impl<'a> Reader<'a> {
    pub fn new(bytes: &'a [u8]) -> Self {
        Self { bytes, at: 0 }
    }

    fn take(&mut self, len: usize) -> Result<&'a [u8], ProtocolError> {
        let end = self.at.checked_add(len).ok_or(ProtocolError)?;
        let slice = self.bytes.get(self.at..end).ok_or(ProtocolError)?;
        self.at = end;
        Ok(slice)
    }

    pub fn u8(&mut self) -> Result<u8, ProtocolError> {
        Ok(self.take(1)?[0])
    }

    pub fn u32(&mut self) -> Result<u32, ProtocolError> {
        let raw = self.take(4)?;
        Ok(u32::from_le_bytes([raw[0], raw[1], raw[2], raw[3]]))
    }

    pub fn u64(&mut self) -> Result<u64, ProtocolError> {
        let raw = self.take(8)?;
        let mut bytes = [0u8; 8];
        bytes.copy_from_slice(raw);
        Ok(u64::from_le_bytes(bytes))
    }

    pub fn string(&mut self) -> Result<String, ProtocolError> {
        let len = self.u32()? as usize;
        Ok(String::from_utf8_lossy(self.take(len)?).into_owned())
    }

    /// Soulseek sends IPv4 addresses as the address number, little-endian.
    pub fn ip(&mut self) -> Result<Ipv4Addr, ProtocolError> {
        Ok(Ipv4Addr::from(self.u32()?))
    }

    pub fn rest(&self) -> &'a [u8] {
        &self.bytes[self.at..]
    }
}

pub fn set_wait_port(port: u16) -> Vec<u8> {
    message(SET_WAIT_PORT).u32(u32::from(port)).frame()
}

pub fn get_peer_address(username: &str) -> Vec<u8> {
    message(GET_PEER_ADDRESS).string(username).frame()
}

pub fn file_search(token: u32, query: &str) -> Vec<u8> {
    message(FILE_SEARCH).u32(token).string(query).frame()
}

pub fn connect_to_peer(token: u32, username: &str, kind: &str) -> Vec<u8> {
    message(CONNECT_TO_PEER)
        .u32(token)
        .string(username)
        .string(kind)
        .frame()
}

pub fn peer_init(username: &str, kind: &str, token: u32) -> Vec<u8> {
    init_message(PEER_INIT)
        .string(username)
        .string(kind)
        .u32(token)
        .frame()
}

pub fn pierce_firewall(token: u32) -> Vec<u8> {
    init_message(PIERCE_FIREWALL).u32(token).frame()
}

pub fn queue_upload(filename: &str) -> Vec<u8> {
    message(QUEUE_UPLOAD).string(filename).frame()
}

pub fn transfer_allowed(token: u32) -> Vec<u8> {
    message(TRANSFER_RESPONSE).u32(token).u8(1).frame()
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ServerMessage {
    PeerAddress {
        username: String,
        ip: Ipv4Addr,
        port: u16,
    },
    ConnectToPeer {
        username: String,
        kind: String,
        ip: Ipv4Addr,
        port: u16,
        token: u32,
    },
    Other(u32),
}

fn port(value: u32) -> Result<u16, ProtocolError> {
    u16::try_from(value).map_err(|_| ProtocolError)
}

pub fn parse_server(body: &[u8]) -> Result<ServerMessage, ProtocolError> {
    let mut reader = Reader::new(body);
    match reader.u32()? {
        GET_PEER_ADDRESS => Ok(ServerMessage::PeerAddress {
            username: reader.string()?,
            ip: reader.ip()?,
            port: port(reader.u32()?)?,
        }),
        CONNECT_TO_PEER => Ok(ServerMessage::ConnectToPeer {
            username: reader.string()?,
            kind: reader.string()?,
            ip: reader.ip()?,
            port: port(reader.u32()?)?,
            token: reader.u32()?,
        }),
        code => Ok(ServerMessage::Other(code)),
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum InitMessage {
    Pierce {
        token: u32,
    },
    Init {
        username: String,
        kind: String,
        token: u32,
    },
}

pub fn parse_init(body: &[u8]) -> Result<InitMessage, ProtocolError> {
    let mut reader = Reader::new(body);
    match reader.u8()? {
        PIERCE_FIREWALL => Ok(InitMessage::Pierce {
            token: reader.u32()?,
        }),
        PEER_INIT => Ok(InitMessage::Init {
            username: reader.string()?,
            kind: reader.string()?,
            token: reader.u32()?,
        }),
        _ => Err(ProtocolError),
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SearchFile {
    pub filename: String,
    pub size: u64,
    pub bitrate: Option<u32>,
    pub duration: Option<u32>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SearchResponse {
    pub username: String,
    pub token: u32,
    pub files: Vec<SearchFile>,
    pub free_slot: bool,
    pub speed: u32,
    pub queue: u32,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PeerMessage {
    SearchResponse(SearchResponse),
    TransferRequest {
        direction: u32,
        token: u32,
        filename: String,
        size: Option<u64>,
    },
    UploadFailed {
        filename: String,
    },
    UploadDenied {
        filename: String,
        reason: String,
    },
    Other(u32),
}

fn inflate(compressed: &[u8]) -> Result<Vec<u8>, ProtocolError> {
    let mut inflated = Vec::new();
    ZlibDecoder::new(compressed)
        .take(MAX_INFLATED_BYTES)
        .read_to_end(&mut inflated)
        .map_err(|_| ProtocolError)?;
    Ok(inflated)
}

fn parse_search_response(compressed: &[u8]) -> Result<SearchResponse, ProtocolError> {
    let inflated = inflate(compressed)?;
    let mut reader = Reader::new(&inflated);
    let username = reader.string()?;
    let token = reader.u32()?;
    let count = reader.u32()?;
    let mut files = Vec::new();
    for _ in 0..count {
        reader.u8()?;
        let filename = reader.string()?;
        let size = reader.u64()?;
        reader.string()?;
        let mut file = SearchFile {
            filename,
            size,
            bitrate: None,
            duration: None,
        };
        for _ in 0..reader.u32()? {
            let kind = reader.u32()?;
            let value = reader.u32()?;
            match kind {
                ATTRIBUTE_BITRATE => file.bitrate = Some(value),
                ATTRIBUTE_DURATION => file.duration = Some(value),
                _ => {}
            }
        }
        files.push(file);
    }
    let free_slot = reader.u8().map(|value| value != 0).unwrap_or(false);
    let speed = reader.u32().unwrap_or(0);
    let queue = reader.u32().unwrap_or(0);
    Ok(SearchResponse {
        username,
        token,
        files,
        free_slot,
        speed,
        queue,
    })
}

pub fn parse_peer(body: &[u8]) -> Result<PeerMessage, ProtocolError> {
    let mut reader = Reader::new(body);
    match reader.u32()? {
        SEARCH_RESPONSE => Ok(PeerMessage::SearchResponse(parse_search_response(
            reader.rest(),
        )?)),
        TRANSFER_REQUEST => {
            let direction = reader.u32()?;
            let token = reader.u32()?;
            let filename = reader.string()?;
            let size = if direction == DIRECTION_UPLOAD {
                Some(reader.u64()?)
            } else {
                None
            };
            Ok(PeerMessage::TransferRequest {
                direction,
                token,
                filename,
                size,
            })
        }
        UPLOAD_FAILED => Ok(PeerMessage::UploadFailed {
            filename: reader.string()?,
        }),
        UPLOAD_DENIED => Ok(PeerMessage::UploadDenied {
            filename: reader.string()?,
            reason: reader.string()?,
        }),
        code => Ok(PeerMessage::Other(code)),
    }
}

/// Encodes a search response the way peers send it.
#[cfg(test)]
pub fn search_response(response: &SearchResponse) -> Vec<u8> {
    let mut body = Writer::default()
        .string(&response.username)
        .u32(response.token)
        .u32(response.files.len() as u32);
    for file in &response.files {
        let extension = file
            .filename
            .rsplit('.')
            .next()
            .unwrap_or_default()
            .to_string();
        let attributes: Vec<(u32, u32)> = [
            file.bitrate.map(|value| (ATTRIBUTE_BITRATE, value)),
            file.duration.map(|value| (ATTRIBUTE_DURATION, value)),
        ]
        .into_iter()
        .flatten()
        .collect();
        body = body
            .u8(1)
            .string(&file.filename)
            .u64(file.size)
            .string(&extension)
            .u32(attributes.len() as u32);
        for (kind, value) in attributes {
            body = body.u32(kind).u32(value);
        }
    }
    let body = body
        .u8(u8::from(response.free_slot))
        .u32(response.speed)
        .u32(response.queue)
        .into_bytes();
    let mut encoder = flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
    std::io::Write::write_all(&mut encoder, &body).expect("writing to a Vec cannot fail");
    let compressed = encoder.finish().expect("writing to a Vec cannot fail");
    message(SEARCH_RESPONSE).bytes(&compressed).frame()
}
