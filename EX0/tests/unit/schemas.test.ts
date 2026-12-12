import { describe, expect, it } from 'vitest';
import { SignInSchema, SignUpSchema } from '../../src/schemas/auth';
import { MAX_IMAGE_BYTES, PostInputSchema, PostSchema } from '../../src/types/post';
import { MOCK_POSTS } from '../../src/data/mockPosts';

// Helper: in-memory File of a given size and MIME type (Node 20+ global File)
const makeFile = (bytes: number, type: string, name = 'evidence.jpg') =>
  new File([new Uint8Array(bytes)], name, { type });

describe('SignInSchema', () => {
  it('accepts a valid email and password', () => {
    expect(SignInSchema.safeParse({ email: 'test1@gmail.com', password: 'abcxyz' }).success).toBe(true);
  });

  it('rejects a malformed email', () => {
    const result = SignInSchema.safeParse({ email: 'not-an-email', password: 'abcxyz' });
    expect(result.success).toBe(false);
  });

  it('rejects a password shorter than 6 characters (Firebase minimum)', () => {
    const result = SignInSchema.safeParse({ email: 'test1@gmail.com', password: '123' });
    expect(result.success).toBe(false);
  });
});

describe('SignUpSchema', () => {
  it('trims the username before validating', () => {
    // '  tuan  ' -> 'tuan' (4 chars, above the 3-char minimum)
    const result = SignUpSchema.safeParse({ email: 'a@b.co', password: 'abcxyz', username: '  tuan  ' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.username).toBe('tuan');
  });

  it('rejects a username that is too short after trimming', () => {
    // '  tu  ' -> 'tu' (2 chars): whitespace must not count towards the minimum
    const result = SignUpSchema.safeParse({ email: 'a@b.co', password: 'abcxyz', username: '  tu  ' });
    expect(result.success).toBe(false);
  });
});

describe('PostSchema (API / Pusher payload contract)', () => {
  const valid = {
    _id: 'p1',
    authorUid: 'u1',
    username: 'Moderator',
    caption: 'Evidence',
    mediaUrl: 'https://res.cloudinary.com/demo/image/upload/a.jpg',
    createdAt: '2026-12-11T07:00:00.000Z',
  };

  it('accepts a well-formed post', () => {
    expect(PostSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a non-URL mediaUrl', () => {
    expect(PostSchema.safeParse({ ...valid, mediaUrl: 'not a url' }).success).toBe(false);
  });

  it('rejects a non-ISO createdAt', () => {
    expect(PostSchema.safeParse({ ...valid, createdAt: '11/12/2026' }).success).toBe(false);
  });

  it('validates every seed post', () => {
    expect(MOCK_POSTS.length).toBeGreaterThan(0);
    for (const post of MOCK_POSTS) expect(PostSchema.safeParse(post).success).toBe(true);
  });
});

describe('PostInputSchema (upload form guard)', () => {
  it('accepts a small JPEG with a caption', () => {
    const result = PostInputSchema.safeParse({ caption: 'Round 14', image: makeFile(1024, 'image/jpeg') });
    expect(result.success).toBe(true);
  });

  it('rejects an empty caption', () => {
    const result = PostInputSchema.safeParse({ caption: '   ', image: makeFile(1024, 'image/jpeg') });
    expect(result.success).toBe(false);
  });

  it('rejects an empty file input (browser sends a 0-byte File)', () => {
    const result = PostInputSchema.safeParse({ caption: 'x', image: makeFile(0, 'application/octet-stream', '') });
    expect(result.success).toBe(false);
  });

  it('rejects images larger than 5MB', () => {
    const result = PostInputSchema.safeParse({
      caption: 'x',
      image: makeFile(MAX_IMAGE_BYTES + 1, 'image/jpeg'),
    });
    expect(result.success).toBe(false);
  });

  it('rejects disallowed MIME types such as GIF', () => {
    const result = PostInputSchema.safeParse({ caption: 'x', image: makeFile(1024, 'image/gif', 'a.gif') });
    expect(result.success).toBe(false);
  });
});