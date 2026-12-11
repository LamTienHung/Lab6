import { Router, type Request, type Response } from 'express';
import { verifyFirebaseToken } from '../middleware/auth';
import { uploadAvatar } from '../middleware/upload';
import { SignRequestSchema } from '../schemas/media';
import { createSignedUpload, uploadImageBuffer } from '../lib/storage';

export const mediaRouter = Router();

// Narrow req.user after the auth guard (keeps TS strict without "!")
function currentUid(req: Request): string {
  if (!req.user) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  return req.user.uid;
}

// POST /api/v2/media/sign — step 1 of the direct-upload flow.
// Validates metadata, then returns signed Cloudinary fields; the file never touches this server.
mediaRouter.post('/sign', verifyFirebaseToken, async (req: Request, res: Response) => {
  SignRequestSchema.parse(req.body); // MIME + size gate, throws → 400 via error handler
  res.json(createSignedUpload(currentUid(req)));
});

// POST /api/v2/media/avatar — small avatar proxied through hardened Multer.
// Chain: token → Multer limits + fileFilter → magic-byte sniff → Cloudinary upload
mediaRouter.post('/avatar', verifyFirebaseToken, ...uploadAvatar, async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw Object.assign(new Error('Avatar file is required'), { status: 400 });

  const avatarUrl = await uploadImageBuffer(file.buffer, currentUid(req));
  res.status(201).json({ avatarUrl });
});