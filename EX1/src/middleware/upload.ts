import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { detectImageMime } from '../lib/magicBytes';
import { ALLOWED_MIME, MAX_UPLOAD_BYTES } from '../schemas/media';

// Error carrying an HTTP status, understood by the error handler
function badRequest(message: string): Error {
  return Object.assign(new Error(message), { status: 400 });
}

// Multer 2.x (>= 2.3.0, GHSA-qvfw-j98x-7q72 patched), memory storage for small avatars only
const avatarMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES, // 5 MB hard cap, stream aborted beyond this
    files: 1, // exactly one file
    fields: 5, // few text fields
    parts: 6, // bound total multipart parts (DoS guard)
  },
  // Synchronous first-pass filter on the declared MIME type
  fileFilter: (_req, file, cb) => {
    if ((ALLOWED_MIME as readonly string[]).includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(badRequest('Only JPEG, PNG or WebP images are allowed'));
    }
  },
});

// Second pass: trust the bytes, not the client. Rejects executables renamed to .jpg
function sniffImage(req: Request, _res: Response, next: NextFunction): void {
  if (!req.file) {
    next(badRequest('Field "avatar" with an image file is required'));
    return;
  }
  const detected = detectImageMime(req.file.buffer);
  if (!detected || detected !== req.file.mimetype) {
    next(badRequest('File content does not match an allowed image type'));
    return;
  }
  next();
}

// Ready-to-use chain for the avatar route: parse → size/MIME limits → magic-byte check
export const uploadAvatar: RequestHandler[] = [avatarMulter.single('avatar'), sniffImage];