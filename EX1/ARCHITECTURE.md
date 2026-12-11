# EX1 Architecture — Signed Direct Media Upload (Exercise 1.1)

## 1. Why legacy GridFS is retired
| Problem | Legacy GridFS (`gridfs-stream`, `multer-gridfs-storage`) | Impact |
|---|---|---|
| Abandoned ecosystem | `gridfs-stream` is unmaintained and broken on MongoDB Driver v6 | Runtime crashes on modern Mongoose 8 |
| Database bottleneck | Binaries split into 255 KB BSON chunks stored in MongoDB | Saturates connection pool, bloats working-set RAM, slows queries |
| Server bottleneck | Every byte streams through the Node process | High memory use, easy DoS with large uploads |
| No edge caching | Files served from the DB through the API | No CDN cache, no image transforms, higher bandwidth cost |

**Decision:** binaries go straight from the browser to **Cloudinary** (signed direct upload).
MongoDB stores only lightweight metadata (CDN URL, caption, author).
Cloudinary was chosen over Cloudflare R2 because its free plan needs no payment card;
both options are accepted by the lab spec (slides 12 and 30).

## 2. Three-step direct-upload flow
```mermaid
sequenceDiagram
    autonumber
    participant B as Browser (EX0)
    participant A as Express 5 API (EX1)
    participant C as Cloudinary
    participant M as MongoDB Atlas

    B->>A: POST /api/v2/media/sign {mimeType, size} + Bearer ID token
    A->>A: verify Firebase token (401) + Zod check MIME/size (400)
    A-->>B: {uploadUrl, fields: api_key, timestamp, folder, public_id, allowed_formats, signature}
    B->>C: POST uploadUrl (multipart: file + signed fields)
    C-->>B: 200 {secure_url}
    B->>A: POST /api/v2/posts {caption, mediaUrl: secure_url} + Bearer ID token
    A->>M: insert Post {authorUid, username, caption, mediaUrl}
    A-->>B: 201 Created (Post JSON)
```

1. **Signed request** — the authenticated client sends only file metadata (MIME type, byte size).
2. **Direct binary transport** — the client posts the file to Cloudinary with the signed fields; the API never touches the bytes.
3. **Metadata persistence** — the client sends a small JSON payload (`secure_url` + caption) that is stored in MongoDB.

## 3. Security guardrails
| Guardrail | Where | Rule |
|---|---|---|
| Authentication | `middleware/auth.ts` | Missing / invalid Firebase ID token → **401** |
| Input contract | `schemas/media.ts` | MIME ∈ {jpeg, png, webp}, size ≤ 5 MB → else **400** |
| Signature scoping | `lib/storage.ts` | Signature covers `folder`, `public_id` (random UUID) and `allowed_formats`; changing any of them invalidates the upload |
| Signature lifetime | Cloudinary | Fixed by Cloudinary at **1 hour** (`expiresIn: 3600`, same as slide 30). A shorter TTL like R2's ≤ 300 s is not configurable; mitigated by a one-time `public_id` per signature |
| Secret isolation | `config/env.ts` | `CLOUDINARY_API_SECRET` and Firebase private key exist only in server `.env` |
| Multer hardening (avatar proxy) | `middleware/upload.ts` | Multer 2.x (≥ 2.3.0 required by spec), memory storage, `limits.fileSize` 5 MB, single file, MIME `fileFilter` |
| Magic-byte sniffing | `lib/magicBytes.ts` | Real file signature must be JPEG `FF D8 FF`, PNG `89 50 4E 47`, or WebP `RIFF…WEBP` |
| Post integrity | `schemas/post.ts` | `mediaUrl` must start with `https://res.cloudinary.com/<cloud_name>/image/upload/`; `authorUid` comes from the token |

## 4. API surface (base `/api/v2`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/media/sign` | Bearer | Issue signed Cloudinary upload parameters |
| POST | `/media/avatar` | Bearer | Small avatar proxied through Multer (hardened path) |
| GET | `/posts` | Public | Latest 20 posts, `createdAt` descending, `.lean()` |
| POST | `/posts` | Bearer | Persist post metadata after a successful upload |
| GET | `/health` | Public | Liveness check |

## 5. Data model
`Post` (Mongoose 8, `timestamps: true`)
| Field | Type | Notes |
|---|---|---|
| `authorUid` | String, required, indexed | From verified token |
| `username` | String, required | Token display name or email |
| `caption` | String, required, ≤ 500 chars | |
| `mediaUrl` | String, required | Cloudinary `secure_url` |
| `createdAt` / `updatedAt` | Date | Auto; index `{ createdAt: -1 }` for feed sorting |