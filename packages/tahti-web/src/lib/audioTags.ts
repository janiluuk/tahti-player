export type AudioTrackTags = {
  title?: string;
  artist?: string;
  album?: string;
};

const UTF8 = new TextEncoder();
const VORBIS_VENDOR = UTF8.encode('Tahti');

function trimTag(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function writeUint32LE(out: Uint8Array, offset: number, value: number): void {
  out[offset] = value & 0xff;
  out[offset + 1] = (value >>> 8) & 0xff;
  out[offset + 2] = (value >>> 16) & 0xff;
  out[offset + 3] = (value >>> 24) & 0xff;
}

function writeUint32BE(out: Uint8Array, offset: number, value: number): void {
  out[offset] = (value >>> 24) & 0xff;
  out[offset + 1] = (value >>> 16) & 0xff;
  out[offset + 2] = (value >>> 8) & 0xff;
  out[offset + 3] = value & 0xff;
}

function writeSynchsafe32(
  out: Uint8Array,
  offset: number,
  value: number,
): void {
  out[offset] = (value >>> 21) & 0x7f;
  out[offset + 1] = (value >>> 14) & 0x7f;
  out[offset + 2] = (value >>> 7) & 0x7f;
  out[offset + 3] = value & 0x7f;
}

/** Builds a FLAC VORBIS_COMMENT metadata block (type 4, marked last = 0x84).
 * Returns null when no non-empty tags are provided. */
export function buildVorbisCommentBlock(
  tags?: AudioTrackTags,
): Uint8Array<ArrayBuffer> | null {
  if (!tags) {
    return null;
  }
  const entries: Uint8Array[] = [];
  const push = (key: string, value: string | undefined) => {
    const clean = trimTag(value);
    if (clean) {
      entries.push(UTF8.encode(`${key}=${clean}`));
    }
  };
  push('TITLE', tags.title);
  push('ARTIST', tags.artist);
  push('ALBUM', tags.album);
  if (entries.length === 0) {
    return null;
  }

  const payloadLength =
    4 +
    VORBIS_VENDOR.length +
    4 +
    entries.reduce((sum, entry) => sum + 4 + entry.length, 0);
  const block = new Uint8Array(4 + payloadLength);
  // 0x80 (isLast) | 0x04 (VORBIS_COMMENT)
  block[0] = 0x84;
  block[1] = (payloadLength >>> 16) & 0xff;
  block[2] = (payloadLength >>> 8) & 0xff;
  block[3] = payloadLength & 0xff;

  let offset = 4;
  writeUint32LE(block, offset, VORBIS_VENDOR.length);
  offset += 4;
  block.set(VORBIS_VENDOR, offset);
  offset += VORBIS_VENDOR.length;
  writeUint32LE(block, offset, entries.length);
  offset += 4;
  for (const entry of entries) {
    writeUint32LE(block, offset, entry.length);
    offset += 4;
    block.set(entry, offset);
    offset += entry.length;
  }
  return block;
}

function encodeId3TextFrame(
  frameId: string,
  text: string,
): Uint8Array<ArrayBuffer> {
  // Encoding 0x01 = UTF-16 with BOM (LE: 0xFF 0xFE) for full Unicode support.
  const payloadLength = 1 + 2 + text.length * 2;
  const frame = new Uint8Array(10 + payloadLength);
  frame.set(UTF8.encode(frameId), 0);
  writeUint32BE(frame, 4, payloadLength);
  frame[8] = 0;
  frame[9] = 0;
  frame[10] = 0x01;
  frame[11] = 0xff;
  frame[12] = 0xfe;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    frame[13 + i * 2] = code & 0xff;
    frame[13 + i * 2 + 1] = (code >>> 8) & 0xff;
  }
  return frame;
}

/** Builds an ID3v2.3 header containing TIT2 / TPE1 / TALB frames.
 * Returns null when no non-empty tags are provided. */
export function buildId3v2Tag(
  tags?: AudioTrackTags,
): Uint8Array<ArrayBuffer> | null {
  if (!tags) {
    return null;
  }
  const frames: Uint8Array[] = [];
  const push = (frameId: string, value: string | undefined) => {
    const clean = trimTag(value);
    if (clean) {
      frames.push(encodeId3TextFrame(frameId, clean));
    }
  };
  push('TIT2', tags.title);
  push('TPE1', tags.artist);
  push('TALB', tags.album);
  if (frames.length === 0) {
    return null;
  }

  const bodyLength = frames.reduce((sum, frame) => sum + frame.length, 0);
  const tag = new Uint8Array(10 + bodyLength);
  tag.set([0x49, 0x44, 0x33, 0x03, 0x00, 0x00], 0);
  writeSynchsafe32(tag, 6, bodyLength);
  let offset = 10;
  for (const frame of frames) {
    tag.set(frame, offset);
    offset += frame.length;
  }
  return tag;
}
