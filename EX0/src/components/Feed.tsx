import type { Post } from '../types/post';
import { PostCard } from './PostCard';

interface FeedProps {
  posts: Post[];
}

// Post stream with stable, unique keys (legacy p.23 had no key at all)
export function Feed({ posts }: FeedProps) {
  if (posts.length === 0) {
    return <p className="hint">No evidence submitted yet.</p>;
  }

  return (
    <section aria-label="Evidence feed" className="feed">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
    </section>
  );
}