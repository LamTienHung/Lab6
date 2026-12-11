import { PostSchema, type Post } from '../types/post';

// Seed data until the real backend exists (Exercise 1); validated at load time
export const MOCK_POSTS: Post[] = PostSchema.array().parse([
  {
    _id: 'seed-002',
    authorUid: 'seed-moderator',
    username: 'Moderator',
    caption: 'Match incident dossier: round 14 handcam footage under review.',
    mediaUrl: 'https://picsum.photos/seed/evidence2/800/500',
    createdAt: '2026-12-10T14:30:00.000Z',
  },
  {
    _id: 'seed-001',
    authorUid: 'seed-community',
    username: 'CommunityWatch',
    caption: 'Community evidence submission: recoil telemetry comparison.',
    mediaUrl: 'https://picsum.photos/seed/evidence1/800/500',
    createdAt: '2026-12-09T09:15:00.000Z',
  },
]);