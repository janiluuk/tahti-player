import { describe, expect, it } from 'vitest';

import { titleFromFilename } from './uploadTitle';

describe('titleFromFilename', () => {
  it.each([
    ['final_mix_v3.wav', 'Final mix v3'],
    ['night-drive-final.mp3', 'Night drive final'],
    ['Night_Drive_final.wav', 'Night Drive final'],
    ['Artist - Song Title.flac', 'Artist - Song Title'],
    ['01 - Intro.mp3', 'Intro'],
    ['07_closing_time.aiff', 'Closing time'],
    ['2 Unlimited.mp3', '2 Unlimited'],
    ['demo (1).wav', 'Demo'],
    ['demo copy 2.wav', 'Demo'],
    ['Äänitys_kesä.wav', 'Äänitys kesä'],
    ['kesä__yö.ogg', 'Kesä yö'],
    ['C:\\Users\\me\\Music\\take_2.wav', 'Take 2'],
    ['folder/sub/My Song.m4a', 'My Song'],
    ['song.final.mix.wav', 'Song.final.mix'],
  ])('%s -> %s', (filename, title) => {
    expect(titleFromFilename(filename)).toBe(title);
  });

  it('keeps a name that would otherwise clean down to nothing', () => {
    expect(titleFromFilename('___.wav')).toBe('___');
    expect(titleFromFilename('.wav')).toBe('.wav');
  });

  it('caps very long names at 200 characters', () => {
    expect(titleFromFilename(`${'a'.repeat(300)}.wav`)).toHaveLength(200);
  });
});
