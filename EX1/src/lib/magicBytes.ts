import type { AllowedMime } from '../schemas/media';

// Known file signatures ("magic bytes") for the allowed image types
const JPEG = [0xff, 0xd8, 0xff];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const RIFF = [0x52, 0x49, 0x46, 0x46]; // "RIFF" at offset 0
const WEBP = [0x57, 0x45, 0x42, 0x50]; // "WEBP" at offset 8

function startsWith(buf: Buffer, signature: number[], offset = 0): boolean {
  if (buf.length < offset + signature.length) return false;
  return signature.every((byte, i) => buf[offset + i] === byte);
}

// Detects the real image type from the file content, ignoring the
// client-supplied filename and Content-Type (both can be spoofed).
export function detectImageMime(buf: Buffer): AllowedMime | null {
  if (startsWith(buf, JPEG)) return 'image/jpeg';
  if (startsWith(buf, PNG)) return 'image/png';
  if (startsWith(buf, RIFF) && startsWith(buf, WEBP, 8)) return 'image/webp';
  return null;
}