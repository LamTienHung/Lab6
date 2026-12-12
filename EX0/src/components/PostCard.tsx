import { useState } from 'react';
import type { Post } from '../types/post';

interface PostCardProps {
  post: Post;
}

// Accessible post card: real <button>s, constant accessible names that contain the visible
// label (WCAG 2.5.3 Label in Name), toggle state exposed only through aria-pressed.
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
        {/* Name stays "Like …"; pressed state is announced via aria-pressed, icon changes only */}
        <button
          type="button"
          aria-pressed={liked}
          aria-label={`Like post by ${post.username}`}
          onClick={() => setLiked((v) => !v)}
        >
          <span aria-hidden="true">{liked ? '♥' : '♡'}</span> Like
        </button>

        <button
          type="button"
          aria-pressed={verified}
          aria-label={`Verify evidence by ${post.username}`}
          onClick={() => setVerified((v) => !v)}
        >
          <span aria-hidden="true">{verified ? '✔' : '○'}</span> Verify
        </button>

        <button type="button" aria-label={`Share evidence by ${post.username}`} onClick={() => void handleShare()}>
          Share
        </button>
        {/* Copy feedback is announced politely instead of renaming the button */}
        <span className="sr-status" role="status" aria-live="polite">
          {copied ? 'Link copied' : ''}
        </span>
      </div>
    </article>
  );
}