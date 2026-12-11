import { useState } from 'react';
import type { Post } from '../types/post';

interface PostCardProps {
  post: Post;
}

// Accessible post card: real <button>s with aria-pressed / aria-label,
// no clickable <div className="post__option"> and no console.log in JSX
export function PostCard({ post }: PostCardProps) {
  const [liked, setLiked] = useState(false);
  const [verified, setVerified] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(post.mediaUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false); // clipboard blocked: fail silently, no crash
    }
  };

  return (
    <article className="post-card">
      <header>
        <h3>{post.username}</h3>
        <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleString()}</time>
      </header>

      <img src={post.mediaUrl} alt={post.caption} loading="lazy" />
      <p>{post.caption}</p>

      <div className="post-actions">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? `Unlike post by ${post.username}` : `Like post by ${post.username}`}
          onClick={() => setLiked((v) => !v)}
        >
          {liked ? '♥ Liked' : '♡ Like'}
        </button>

        <button
          type="button"
          aria-pressed={verified}
          aria-label={verified ? 'Remove verification' : 'Verify evidence'}
          onClick={() => setVerified((v) => !v)}
        >
          {verified ? '✔ Verified' : 'Verify'}
        </button>

        <button type="button" aria-label="Copy evidence link" onClick={() => void handleShare()}>
          {copied ? 'Copied!' : 'Share'}
        </button>
      </div>
    </article>
  );
}