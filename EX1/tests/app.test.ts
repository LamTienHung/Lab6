import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { VALID_TOKEN } from './setup';

// Every request goes through the real Express 5 app (middleware, routes, error handler).
// Only paths that never reach MongoDB / Cloudinary network calls are exercised here.
const app = createApp();
const auth = { Authorization: `Bearer ${VALID_TOKEN}` };
const validSign = { mimeType: 'image/jpeg', size: 1024 };

describe('health & hardening', () => {
  it('GET /api/v2/health → 200 ok, framework header hidden', async () => {
    const res = await request(app).get('/api/v2/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('unknown route → 404 JSON', async () => {
    const res = await request(app).get('/api/v2/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/Route not found/);
  });

  it('malformed JSON body → 400, not 500', async () => {
    const res = await request(app)
      .post('/api/v2/media/sign')
      .set(auth)
      .set('Content-Type', 'application/json')
      .send('{"mimeType": ');
    expect(res.status).toBe(400);
  });

  it('CORS allows the EX0 origin and ignores unknown origins', async () => {
    const allowed = await request(app).get('/api/v2/health').set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const blocked = await request(app).get('/api/v2/health').set('Origin', 'https://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('POST /api/v2/media/sign', () => {
  it('missing Bearer token → 401', async () => {
    const res = await request(app).post('/api/v2/media/sign').send(validSign);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Missing Bearer token');
  });

  it('invalid token → 401', async () => {
    const res = await request(app)
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer forged-token')
      .send(validSign);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('disallowed MIME (gif) → 400 on mimeType', async () => {
    const res = await request(app).post('/api/v2/media/sign').set(auth).send({ mimeType: 'image/gif', size: 1024 });
    expect(res.status).toBe(400);
    expect(res.body.issues[0].path).toBe('mimeType');
  });

  it('payload over 5MB → 400 on size', async () => {
    const res = await request(app).post('/api/v2/media/sign').set(auth).send({ mimeType: 'image/jpeg', size: 6 * 1024 * 1024 });
    expect(res.status).toBe(400);
    expect(res.body.issues[0].path).toBe('size');
  });

  it('unknown fields are rejected (client cannot choose folder/public_id) → 400', async () => {
    const res = await request(app).post('/api/v2/media/sign').set(auth).send({ ...validSign, folder: 'hacked' });
    expect(res.status).toBe(400);
  });

  it('valid request → 200 signed fields scoped to the token uid', async () => {
    const res = await request(app).post('/api/v2/media/sign').set(auth).send(validSign);
    expect(res.status).toBe(200);
    expect(res.body.uploadUrl).toBe('https://api.cloudinary.com/v1_1/lab6-test-cloud/image/upload');
    expect(res.body.fields.folder).toBe('lab6/evidence/test-uid'); // identity from token, not body
    expect(res.body.fields.public_id).toMatch(/^[0-9a-f-]{36}$/); // one-time random UUID
    expect(res.body.fields.allowed_formats).toBe('jpg,png,webp');
    expect(res.body.fields.signature).toMatch(/^[0-9a-f]{40}$/); // SHA-1 hex
    expect(JSON.stringify(res.body)).not.toContain('fake-secret-for-tests'); // secret never leaks
  });
});

describe('POST /api/v2/posts', () => {
  it('missing token → 401', async () => {
    const res = await request(app).post('/api/v2/posts').send({ caption: 'x', mediaUrl: 'https://x.com/a.jpg' });
    expect(res.status).toBe(401);
  });

  it('foreign mediaUrl → 400 (only this Cloudinary account is accepted)', async () => {
    const res = await request(app)
      .post('/api/v2/posts')
      .set(auth)
      .send({ caption: 'Fake', mediaUrl: 'https://evil.example.com/x.jpg' });
    expect(res.status).toBe(400);
    expect(res.body.issues[0].path).toBe('mediaUrl');
  });

  it('client-supplied authorUid is rejected (no identity spoofing) → 400', async () => {
    const res = await request(app).post('/api/v2/posts').set(auth).send({
      caption: 'Spoof',
      mediaUrl: 'https://res.cloudinary.com/lab6-test-cloud/image/upload/a.jpg',
      authorUid: 'someone-else',
    });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/v2/media/avatar (hardened Multer path)', () => {
  it('missing token → 401 before any file is parsed', async () => {
    const res = await request(app)
      .post('/api/v2/media/avatar')
      .attach('avatar', Buffer.from([0xff, 0xd8, 0xff, 0xe0]), { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(401);
  });

  it('declared text/plain → 400 from fileFilter', async () => {
    const res = await request(app)
      .post('/api/v2/media/avatar')
      .set(auth)
      .attach('avatar', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Only JPEG, PNG or WebP/);
  });

  it('text file disguised as image/jpeg → 400 from magic-byte sniffing', async () => {
    const res = await request(app)
      .post('/api/v2/media/avatar')
      .set(auth)
      .attach('avatar', Buffer.from('this is not an image'), { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/does not match an allowed image type/);
  });

  it('missing file field → 400', async () => {
    const res = await request(app).post('/api/v2/media/avatar').set(auth).field('note', 'no file');
    expect(res.status).toBe(400);
  });
});