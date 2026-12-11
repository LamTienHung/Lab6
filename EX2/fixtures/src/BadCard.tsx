// INTENTIONALLY BROKEN legacy component used as an audit target for EX2.
// Do NOT copy these patterns into real code. Values below are FAKE.

const PAYMENT_SECRET = 'demo_live_9f8a7b6c5d4e3f2a1b0c9d8e'; // planted: hardcoded secret
const API_BASE = 'https://lab6-legacy-demo.herokuapp.com'; // planted: dead Heroku URL

interface BadCardProps {
  username: string;
  caption: string;
  mediaUrl: string;
}

export function BadCard({ username, caption, mediaUrl }: BadCardProps) {
  const like = () => fetch(`${API_BASE}/like?key=${PAYMENT_SECRET}`);

  return (
    <div className="post">
      <h3>{username}</h3>
      <img src={mediaUrl} />
      <p>{caption}</p>

      {/* planted: clickable div instead of a semantic <button> */}
      <div className="post__option" onClick={like}>
        Like
      </div>

      {/* planted: icon-only button with no accessible name */}
      <button type="button" onClick={like}>
        <svg width="16" height="16" viewBox="0 0 16 16" />
      </button>

      {/* planted: clickable span */}
      <span className="post__option" onClick={() => alert('shared')}>
        Share
      </span>
    </div>
  );
}