import { useId, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { submitPost } from '../lib/api';
import { ALLOWED_IMAGE_TYPES, PostInputSchema, type Post } from '../types/post';

interface PostFormProps {
  user: User;
  onPosted: (post: Post) => void;
}

// Evidence submission form using native browser FormData
export function PostForm({ user, onPosted }: PostFormProps) {
  const titleId = useId();
  const captionId = useId();
  const imageId = useId();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form); // native, browser computes multipart boundary

    // Validate before sending anything over the network
    const parsed = PostInputSchema.safeParse({
      caption: formData.get('caption'),
      image: formData.get('image'),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const post = await submitPost(formData, idToken, {
        uid: user.uid,
        username: user.displayName ?? user.email ?? 'anonymous',
      });
      onPosted(post);
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed, please retry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="post-form" onSubmit={handleSubmit} aria-labelledby={titleId} noValidate>
      <h2 id={titleId}>Submit evidence</h2>

      <div className="field">
        <label htmlFor={captionId}>Caption</label>
        <textarea id={captionId} name="caption" rows={3} maxLength={500} required />
      </div>

      <div className="field">
        <label htmlFor={imageId}>Image (JPEG, PNG or WebP, max 5MB)</label>
        <input
          id={imageId}
          name="image"
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(',')}
          required
        />
      </div>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <div className="actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Posting…' : 'Post evidence'}
        </button>
      </div>
    </form>
  );
}