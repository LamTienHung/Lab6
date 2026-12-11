import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import { useAuth } from './hooks/useAuth';
import { useSocialFeed } from './hooks/useSocialFeed';
import { MOCK_POSTS } from './data/mockPosts';
import { AuthDialog, type AuthMode } from './components/AuthDialog';
import { PostForm } from './components/PostForm';
import { Feed } from './components/Feed';

export default function App() {
  const { user, loading } = useAuth();
  const { posts, addPost, live } = useSocialFeed(MOCK_POSTS);
  const [dialogMode, setDialogMode] = useState<AuthMode | null>(null);

  return (
    <>
      {/* Semantic landmarks instead of legacy <center> wrappers */}
      <header className="app-header">
        <h1>#JusticeForHimassTanVuu</h1>
        <nav aria-label="Account">
          {loading ? (
            <span aria-live="polite">Loading…</span>
          ) : user ? (
            <>
              <span>Hi, {user.displayName ?? user.email}</span>
              <button type="button" onClick={() => void signOut(auth)}>
                Log out
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setDialogMode('signin')}>
                Sign in
              </button>
              <button type="button" onClick={() => setDialogMode('signup')}>
                Sign up
              </button>
            </>
          )}
        </nav>
      </header>

      <main className="app-main">
        {user ? (
          <PostForm user={user} onPosted={addPost} />
        ) : (
          <p className="hint">Sign in to submit community evidence.</p>
        )}

        <p className="live-status" aria-live="polite">
          {live ? '● Live updates on' : '○ Live updates off'}
        </p>

        <Feed posts={posts} />
      </main>

      <AuthDialog
        open={dialogMode !== null}
        mode={dialogMode ?? 'signin'}
        onClose={() => setDialogMode(null)}
      />
    </>
  );
}