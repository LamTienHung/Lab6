import { randomUUID } from 'node:crypto';
import { v2 as cloudinary, type UploadApiErrorResponse, type UploadApiResponse } from 'cloudinary';
import { env } from '../config/env';

const ALLOWED_FORMATS = 'jpg,png,webp';
// Cloudinary accepts a signature for 1 hour; this window is fixed by the provider
export const SIGNATURE_TTL_SECONDS = 3600;

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Server-chosen destination: lab6/<folder>/<uid> + random one-time public_id
function buildTarget(folder: 'evidence' | 'avatars', uid: string) {
  return { folder: `lab6/${folder}/${uid}`, publicId: randomUUID() };
}

// Step 1 of the direct-upload flow: sign the exact upload parameters.
// The client must send these fields unchanged, otherwise Cloudinary rejects the upload.
export function createSignedUpload(uid: string) {
  const { folder, publicId } = buildTarget('evidence', uid);
  const timestamp = Math.round(Date.now() / 1000);

  const paramsToSign = {
    timestamp,
    folder,
    public_id: publicId,
    allowed_formats: ALLOWED_FORMATS,
  };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, env.CLOUDINARY_API_SECRET);

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    fields: {
      api_key: env.CLOUDINARY_API_KEY, // public identifier, safe to expose
      ...paramsToSign,
      signature,
    },
    expiresIn: SIGNATURE_TTL_SECONDS,
  };
}

// Server-side upload for small, already-validated buffers (avatar proxy path)
export function uploadImageBuffer(buffer: Buffer, uid: string): Promise<string> {
  const { folder, publicId } = buildTarget('avatars', uid);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        allowed_formats: ALLOWED_FORMATS.split(','),
      },
      // Explicit types: upload_stream is overloaded, so TS cannot infer them
      (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
        if (error || !result) reject(new Error(error?.message ?? 'Cloudinary upload failed'));
        else resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}