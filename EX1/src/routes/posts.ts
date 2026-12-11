import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { verifyFirebaseToken } from '../middleware/auth';
import { CreatePostSchema } from '../schemas/post';
import { Post } from '../models/Post';

export const postsRouter = Router();

const ListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// GET /api/v2/posts — public feed, newest first, served by the { createdAt: -1 } index
postsRouter.get('/', async (req: Request, res: Response) => {
  const { limit } = ListQuerySchema.parse(req.query);
  const posts = await Post.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json(posts);
});

// POST /api/v2/posts — step 3 of the direct-upload flow: persist metadata only
postsRouter.post('/', verifyFirebaseToken, async (req: Request, res: Response) => {
  if (!req.user) throw Object.assign(new Error('Unauthorized'), { status: 401 });

  const { caption, mediaUrl } = CreatePostSchema.parse(req.body); // 400 on bad input
  const post = await Post.create({
    authorUid: req.user.uid, // identity from the verified token, never from the body
    username: req.user.name ?? req.user.email ?? 'anonymous',
    caption,
    mediaUrl,
  });

  res.status(201).json(post.toJSON());
});