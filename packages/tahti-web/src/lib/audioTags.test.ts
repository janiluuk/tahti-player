import { describe, expect, it } from 'vitest';

import { buildId3v2Tag, buildVorbisCommentBlock } from './audioTags';

const UTF8_DECODER = new TextDecoder('utf-8');
const UTF16LE_DECODER = new TextDecoder('utf-16le');

describe('buildVorbisCommentBlock', () => {
  it('returns null when no tags are present', () => {
    expect(buildVorbisCommentBlock()).toBeNull();
    expect(buildVorbisCommentBlock({ title: '   ', artist: '' })).toBeNull();
  });

  it('encodes TITLE, ARTIST, and ALBUM in a last VORBIS_COMMENT block', () => {
    const block = buildVorbisCommentBlock({
      title: 'Yöjuna',
      artist: 'Tähti',
      album: 'Kesä',
    });
    expect(block).not.toBeNull();
    const bytes = block!;
    expect(bytes[0]).toBe(0x84);
    const payloadLength = (bytes[1] << 16) | (bytes[2] << 8) | bytes[3];
    expect(payloadLength).toBe(bytes.length - 4);

    const view = new DataView(bytes.buffer);
    let offset = 4;
    const vendorLen = view.getUint32(offset, true);
    offset += 4;
    expect(
      UTF8_DECODER.decode(bytes.subarray(offset, offset + vendorLen)),
    ).toBe('Tahti');
    offset += vendorLen;
    const count = view.getUint32(offset, true);
    offset += 4;
    expect(count).toBe(3);

    const comments: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const len = view.getUint32(offset, true);
      offset += 4;
      comments.push(UTF8_DECODER.decode(bytes.subarray(offset, offset + len)));
      offset += len;
    }
    expect(comments).toEqual(['TITLE=Yöjuna', 'ARTIST=Tähti', 'ALBUM=Kesä']);
    expect(offset).toBe(bytes.length);
  });
});

describe('buildId3v2Tag', () => {
  it('returns null when no tags are present', () => {
    expect(buildId3v2Tag()).toBeNull();
    expect(buildId3v2Tag({ title: '' })).toBeNull();
  });

  it('encodes ID3v2.3 TIT2 and TPE1 frames with UTF-16LE BOM', () => {
    const tag = buildId3v2Tag({ title: 'Yöjuna', artist: 'Tähti' });
    expect(tag).not.toBeNull();
    const bytes = tag!;
    expect(UTF8_DECODER.decode(bytes.subarray(0, 3))).toBe('ID3');
    expect(bytes[3]).toBe(3);
    expect(bytes[4]).toBe(0);
    const synchsafeSize =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);
    expect(synchsafeSize).toBe(bytes.length - 10);

    const view = new DataView(bytes.buffer);
    const decoded: Record<string, string> = {};
    let offset = 10;
    while (offset < bytes.length) {
      const id = UTF8_DECODER.decode(bytes.subarray(offset, offset + 4));
      const size = view.getUint32(offset + 4, false);
      expect(bytes[offset + 10]).toBe(0x01);
      expect(bytes[offset + 11]).toBe(0xff);
      expect(bytes[offset + 12]).toBe(0xfe);
      decoded[id] = UTF16LE_DECODER.decode(
        bytes.subarray(offset + 13, offset + 10 + size),
      );
      offset += 10 + size;
    }
    expect(decoded).toEqual({ TIT2: 'Yöjuna', TPE1: 'Tähti' });
  });
});
