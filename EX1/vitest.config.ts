import { defineConfig } from 'vitest/config';

// Tests run against createApp() only: no real MongoDB, Firebase or Cloudinary is contacted.
// These fake values satisfy the Zod env contract in CI (dotenv never overrides them locally).
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    env: {
      PORT: '8081', // must satisfy z.number().positive(); the tests never call listen()
      CORS_ORIGINS: 'http://localhost:5173',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/lab6-test',
      FIREBASE_PROJECT_ID: 'lab6-test',
      FIREBASE_CLIENT_EMAIL: 'ci@lab6-test.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: 'fake-key-for-tests',
      CLOUDINARY_CLOUD_NAME: 'lab6-test-cloud',
      CLOUDINARY_API_KEY: '000000000000000',
      CLOUDINARY_API_SECRET: 'fake-secret-for-tests',
    },
  },
});