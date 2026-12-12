import { describe, expect, it } from 'vitest';
import { detectImageMime } from '../src/lib/magicBytes';

// Minimal byte headers for each format (enough for signature sniffing)
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]), // chunk size (ignored)
  Buffer.from('WEBP'),
  Buffer.from('VP8 '),
]);

describe('detectImageMime (magic-byte sniffing)', () => {
  it('detects JPEG from FF D8 FF', () => {
    expect(detectImageMime(JPEG)).toBe('image/jpeg');
  });

  it('detects PNG from the 8-byte PNG signature', () => {
    expect(detectImageMime(PNG)).toBe('image/png');
  });

  it('detects WebP from RIFF....WEBP', () => {
    expect(detectImageMime(WEBP)).toBe('image/webp');
  });

  it('rejects a text file renamed to .jpg', () => {
    expect(detectImageMime(Buffer.from('this is not an image'))).toBeNull();
  });

  it('rejects a Windows executable (MZ header) disguised as an image', () => {
    expect(detectImageMime(Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]))).toBeNull();
  });

  it('rejects a RIFF container that is not WebP (e.g. WAV audio)', () => {
    const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WAVE')]);
    expect(detectImageMime(wav)).toBeNull();
  });

  it('rejects buffers too short to hold a signature', () => {
    expect(detectImageMime(Buffer.from([0xff, 0xd8]))).toBeNull();
    expect(detectImageMime(Buffer.alloc(0))).toBeNull();
  });

  it('rejects GIF even though it is an image (not in the allowlist)', () => {
    expect(detectImageMime(Buffer.from('GIF89a'))).toBeNull();
  });
});