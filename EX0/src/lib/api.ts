import { PostSchema, type Post } from '../types/post';

const API_URL = import.meta.env.VITE_API_URL;

interface Author {
  uid: string;
  username: string;
}

// Sends a new post using the browser's native FormData.
// No 'form-data' package and no manual Content-Type: the browser sets
// the correct multipart boundary automatically.
export async function submitPost(
  formData: FormData,
  idToken: string,
  author: Author,
): Promise<Post> {
  // Demo mode: no backend yet (arrives in Exercise 1), build the post locally
  if (!API_URL) {
    const image = formData.get('image');
    const caption = formData.get('caption');
    if (!(image instanceof File) || typeof caption !== 'string') {
      throw new Error('Invalid form data');
    }
    return {
      _id: crypto.randomUUID(),
      authorUid: author.uid,
      username: author.username,
      caption: caption.trim(),
      mediaUrl: URL.createObjectURL(image), // local preview URL, demo only
      createdAt: new Date().toISOString(),
    };
  }

  const res = await fetch(`${API_URL}/api/posts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
    body: formData,
  });

  // Always check res.ok before trusting the body
  if (!res.ok) throw new Error(`Upload failed (HTTP ${res.status})`);

  // Validate the server response at the network boundary
  return PostSchema.parse(await res.json());
}