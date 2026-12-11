import { z } from 'zod';

// Runtime contract for a post coming from the API or Pusher
export const PostSchema = z.object({
  _id: z.string(),
  authorUid: z.string(),
  username: z.string(),
  caption: z.string(),
  mediaUrl: z.url(),
  createdAt: z.iso.datetime(),
});

export type Post = z.infer<typeof PostSchema>;

// Client-side upload constraints (mirrors backend rules in Exercise 1)
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES: string[] = ['image/jpeg', 'image/png', 'image/webp'];

// Validates the post form before anything is sent
export const PostInputSchema = z.object({
  caption: z
    .string()
    .trim()
    .min(1, 'Caption is required')
    .max(500, 'Caption must be at most 500 characters'),
  image: z
    .instanceof(File, { message: 'Please choose an image' })
    .refine((f) => f.size > 0, 'Please choose an image')
    .refine((f) => f.size <= MAX_IMAGE_BYTES, 'Image must be 5MB or smaller')
    .refine((f) => ALLOWED_IMAGE_TYPES.includes(f.type), 'Only JPEG, PNG or WebP images'),
});