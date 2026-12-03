//! Pieces shared by the Rekordbox and Traktor XML readers, which both turn
//! a DJ collection export into the iTunes importer's `XmlLibrary`.

use std::collections::HashMap;

use quick_xml::events::BytesStart;

use super::itunes_xml::XmlPlaylist;

pub(super) type Attrs = HashMap<String, String>;

pub(super) fn attrs(tag: &BytesStart) -> Result<Attrs, String> {
    let mut out = HashMap::new();
    for attr in tag.attributes() {
        let attr = attr.map_err(|e| e.to_string())?;
        let key = String::from_utf8_lossy(attr.key.as_ref()).into_owned();
        let value = attr
            .unescape_value()
            .map_err(|e| e.to_string())?
            .into_owned();
        out.insert(key, value);
    }
    Ok(out)
}

pub(super) fn text(attrs: &Attrs, key: &str) -> String {
    attrs
        .get(key)
        .map(|v| v.trim().to_owned())
        .unwrap_or_default()
}

pub(super) fn number(attrs: &Attrs, key: &str) -> Option<f64> {
    attrs
        .get(key)
        .and_then(|v| v.trim().parse::<f64>().ok())
        .filter(|v| v.is_finite())
}

pub(super) fn positive_int(attrs: &Attrs, key: &str) -> Option<i64> {
    number(attrs, key)
        .map(|v| v.round() as i64)
        .filter(|&v| v > 0)
}

/// A 0-255 DJ rating (51 per star) on the iTunes 0-100 scale.
pub(super) fn rating_from_255(value: Option<f64>) -> Option<i64> {
    let stars = (value? / 51.0).round().clamp(0.0, 5.0) as i64;
    (stars > 0).then_some(stars * 20)
}

/// `2021-03-04` or `2021/3/4` as the catalog's `YYYY-MM-DD HH:MM:SS`.
pub(super) fn catalog_date(value: &str) -> Option<String> {
    let parts: Vec<u32> = value
        .trim()
        .split(['-', '/'])
        .map(|p| p.parse().ok())
        .collect::<Option<_>>()?;
    let [year, month, day] = parts[..] else {
        return None;
    };
    chrono::NaiveDate::from_ymd_opt(year as i32, month, day)
        .map(|d| d.format("%Y-%m-%d 00:00:00").to_string())
}

/// Builds the playlist tree as `XmlPlaylist`s whose ids carry the source
/// prefix, so the iTunes import's folder flattening and "already imported"
/// bookkeeping apply unchanged and never collide with iTunes ids.
pub(super) struct PlaylistTree {
    prefix: &'static str,
    pub playlists: Vec<XmlPlaylist>,
    /// Open folders and playlists, innermost last. `None` is a root node that
    /// is not itself shown as a folder.
    stack: Vec<Option<usize>>,
}

impl PlaylistTree {
    pub fn new(prefix: &'static str) -> Self {
        Self {
            prefix,
            playlists: Vec::new(),
            stack: Vec::new(),
        }
    }

    fn parent(&self) -> Option<usize> {
        self.stack.iter().rev().find_map(|i| *i)
    }

    fn chain_id(&self, name: &str) -> String {
        let mut parts: Vec<&str> = self
            .stack
            .iter()
            .flatten()
            .map(|&i| self.playlists[i].name.as_str())
            .collect();
        parts.push(name);
        format!("{}:{}", self.prefix, parts.join("\u{1f}"))
    }

    /// Opens a folder or playlist node; `id` is the source's own stable id
    /// when it has one, otherwise the folder chain and name identify it.
    pub fn open(&mut self, name: &str, folder: bool, id: Option<&str>) -> usize {
        let persistent_id = match id.filter(|s| !s.is_empty()) {
            Some(id) => format!("{}:{id}", self.prefix),
            None => self.chain_id(name),
        };
        let parent_persistent_id = self
            .parent()
            .map(|i| self.playlists[i].persistent_id.clone());
        self.playlists.push(XmlPlaylist {
            name: name.trim().to_owned(),
            persistent_id,
            parent_persistent_id,
            folder,
            builtin: false,
            track_ids: Vec::new(),
        });
        let index = self.playlists.len() - 1;
        self.stack.push(Some(index));
        index
    }

    pub fn open_root(&mut self) {
        self.stack.push(None);
    }

    pub fn close(&mut self) {
        self.stack.pop();
    }

    pub fn current(&self) -> Option<usize> {
        self.stack.last().copied().flatten()
    }
}
