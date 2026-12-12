import { vi } from 'vitest';

// Test doubles for Firebase Admin: no network, no real service account.
// "valid-test-token" behaves like a verified ID token; anything else is rejected (→ 401).
export const VALID_TOKEN = 'valid-test-token';

vi.mock('../src/lib/firebaseAdmin', () => ({
  adminAuth: {
    verifyIdToken: vi.fn(async (token: string) => {
      if (token === VALID_TOKEN) {
        return { uid: 'test-uid', email: 'tester@lab6.test', name: 'Tester' };
      }
      throw new Error('Firebase ID token has invalid signature');
    }),
  },
}));