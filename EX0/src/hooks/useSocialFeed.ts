import { useCallback, useEffect, useState } from 'react';
import Pusher from 'pusher-js';
import { PostSchema, type Post } from '../types/post';

// Prepend a post only if its _id is not already in the feed (dedup)
function mergePost(prev: Post[], doc: Post): Post[] {
  return prev.some((p) => p._id === doc._id) ? prev : [doc, ...prev];
}

// Feed state + Pusher delta sync (no full /posts refetch on each event)
export function useSocialFeed(initialPosts: Post[]) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;
    if (!key || !cluster) return; // real-time disabled when not configured

    const pusher = new Pusher(key, { cluster });
    pusher.connection.bind('state_change', (states: { current: string }) => {
      setLive(states.current === 'connected');
    });

    const channel = pusher.subscribe('posts');
    channel.bind('inserted', (rawDoc: unknown) => {
      // Runtime parse boundary: ignore malformed payloads
      const parsed = PostSchema.safeParse(rawDoc);
      if (!parsed.success) return;
      setPosts((prev) => mergePost(prev, parsed.data));
    });

    // Clean teardown on unmount: no leaked listeners or sockets
    return () => {
      channel.unbind_all();
      pusher.unsubscribe('posts');
      pusher.connection.unbind_all();
      pusher.disconnect();
      setLive(false);
    };
  }, []);

  // Local insert (e.g. right after this user submits a post), same dedup rule
  const addPost = useCallback((doc: Post) => {
    setPosts((prev) => mergePost(prev, doc));
  }, []);

  return { posts, addPost, live };
}