import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { getEnv } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export interface UploadValidationInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SignedUploadInstruction {
  provider: 'cloudinary' | 's3';
  uploadUrl: string;
  storageKey: string;
  fields: Record<string, string>;
  maxBytes: number;
}

export interface StorageStatus {
  configured: boolean;
  provider: 'unconfigured' | 'cloudinary' | 's3';
  allowedMimeTypes: readonly string[];
  maxSizeBytes: number;
}

export interface UploadedCloudImage {
  provider: 'cloudinary';
  storageKey: string;
  url: string;
  sizeBytes: number;
}

export interface CloudStorageAdapter {
  ping(): Promise<{ status: string }>;
  uploadBuffer(params: {
    buffer: Buffer;
    folder: string;
    publicId: string;
    uploadPreset?: string;
  }): Promise<UploadedCloudImage>;
  destroy(publicId: string): Promise<void>;
}

function configureCloudinarySdk() {
  const env = getEnv();
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

const defaultCloudinaryAdapter: CloudStorageAdapter = {
  async ping() {
    const sdk = configureCloudinarySdk();
    const res = await sdk.api.ping();
    return { status: String(res?.status ?? 'ok') };
  },
  async uploadBuffer({ buffer, folder, publicId, uploadPreset }) {
    const sdk = configureCloudinarySdk();
    const result = await new Promise<{
      public_id: string;
      secure_url: string;
      bytes: number;
    }>((resolve, reject) => {
      const options: Record<string, unknown> = {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
      };
      if (uploadPreset) {
        options.upload_preset = uploadPreset;
      }
      const stream = sdk.uploader.upload_stream(options, (err, uploaded) => {
        if (err || !uploaded) {
          reject(err ?? new Error('Cloudinary upload returned no result'));
          return;
        }
        resolve({
          public_id: uploaded.public_id,
          secure_url: uploaded.secure_url,
          bytes: uploaded.bytes,
        });
      });
      stream.end(buffer);
    });

    return {
      provider: 'cloudinary',
      storageKey: result.public_id,
      url: result.secure_url,
      sizeBytes: result.bytes,
    };
  },
  async destroy(publicId) {
    const sdk = configureCloudinarySdk();
    await sdk.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
  },
};

export function getStorageStatus(): StorageStatus {
  const env = getEnv();
  const maxSizeBytes = env.MAX_IMAGE_SIZE_MB * 1024 * 1024;

  if (env.STORAGE_PROVIDER === 'cloudinary') {
    const configured = Boolean(
      env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    );
    return {
      configured,
      provider: 'cloudinary',
      allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
      maxSizeBytes,
    };
  }

  if (env.STORAGE_PROVIDER === 's3') {
    const configured = Boolean(
      env.S3_BUCKET && env.S3_REGION && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
    );
    return {
      configured,
      provider: 's3',
      allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
      maxSizeBytes,
    };
  }

  return {
    configured: false,
    provider: 'unconfigured',
    allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
    maxSizeBytes,
  };
}

export function validateImageUploadRequest(input: UploadValidationInput): void {
  const env = getEnv();
  const maxSizeBytes = env.MAX_IMAGE_SIZE_MB * 1024 * 1024;

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(input.mimeType as AllowedImageMimeType)) {
    throw new AppError(
      400,
      'UNSUPPORTED_IMAGE_TYPE',
      `Only JPEG, PNG, and WebP images are supported (received ${input.mimeType || 'unknown'}).`
    );
  }

  if (input.sizeBytes <= 0 || input.sizeBytes > maxSizeBytes) {
    throw new AppError(
      400,
      'IMAGE_TOO_LARGE',
      `Image size must be between 1 byte and ${env.MAX_IMAGE_SIZE_MB} MB.`
    );
  }
}

export function validateImageBufferSignature(
  buffer: Buffer,
  declaredMimeType: string
): void {
  if (buffer.length < 12) {
    throw new AppError(400, 'INVALID_IMAGE_FILE', 'The uploaded image file is empty or corrupted.');
  }

  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (declaredMimeType === 'image/jpeg' && !isJpeg) ||
    (declaredMimeType === 'image/png' && !isPng) ||
    (declaredMimeType === 'image/webp' && !isWebp) ||
    (!isJpeg && !isPng && !isWebp)
  ) {
    throw new AppError(
      400,
      'INVALID_IMAGE_FILE',
      'Uploaded file contents do not match a valid JPEG, PNG, or WebP image.'
    );
  }
}

export async function verifyCloudinaryConnection(
  adapter: CloudStorageAdapter = defaultCloudinaryAdapter
): Promise<{ status: string; provider: 'cloudinary'; cloudName: string }> {
  const env = getEnv();
  const status = getStorageStatus();

  if (!status.configured || status.provider !== 'cloudinary') {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Cloudinary storage is not configured on the server.'
    );
  }

  try {
    const ping = await adapter.ping();
    return {
      status: ping.status,
      provider: 'cloudinary',
      cloudName: env.CLOUDINARY_CLOUD_NAME,
    };
  } catch {
    throw new AppError(
      502,
      'CLOUDINARY_CONNECTION_FAILED',
      'Unable to authenticate with Cloudinary. Please verify your Cloudinary configuration.'
    );
  }
}

export async function uploadImageToCloud(
  params: {
    userId: string;
    surpriseId: string;
    fileName: string;
    mimeType: string;
    buffer: Buffer;
  },
  adapter: CloudStorageAdapter = defaultCloudinaryAdapter
): Promise<UploadedCloudImage> {
  validateImageUploadRequest({
    fileName: params.fileName,
    mimeType: params.mimeType,
    sizeBytes: params.buffer.length,
  });
  validateImageBufferSignature(params.buffer, params.mimeType);

  const env = getEnv();
  const status = getStorageStatus();
  if (!status.configured || status.provider !== 'cloudinary') {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Cloud image storage is not configured on this server yet.'
    );
  }

  const folder = `birthday-studio/${params.userId}/${params.surpriseId}`;
  const publicId = crypto.randomUUID();

  try {
    return await adapter.uploadBuffer({
      buffer: params.buffer,
      folder,
      publicId,
      uploadPreset: env.CLOUDINARY_UPLOAD_PRESET || undefined,
    });
  } catch {
    throw new AppError(
      502,
      'MEDIA_UPLOAD_FAILED',
      'Could not upload image to cloud storage. Please try again.'
    );
  }
}

export async function deleteImageFromCloud(
  storageKey: string,
  adapter: CloudStorageAdapter = defaultCloudinaryAdapter
): Promise<void> {
  const status = getStorageStatus();
  if (!status.configured || status.provider !== 'cloudinary') {
    return;
  }

  try {
    await adapter.destroy(storageKey);
  } catch {
    // Do not leak provider error internals on cleanup
    throw new AppError(
      502,
      'MEDIA_DELETE_FAILED',
      'Could not remove image from cloud storage. Please try again.'
    );
  }
}

export function createSignedUploadInstruction(
  userId: string,
  surpriseId: string,
  input: UploadValidationInput
): SignedUploadInstruction {
  validateImageUploadRequest(input);
  const env = getEnv();
  const status = getStorageStatus();

  if (!status.configured || status.provider === 'unconfigured') {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Cloud image storage is not configured on this server yet. Configure Cloudinary or S3 environment variables to enable photo uploads.'
    );
  }

  const assetId = crypto.randomUUID();
  const maxSizeBytes = env.MAX_IMAGE_SIZE_MB * 1024 * 1024;

  if (status.provider === 'cloudinary') {
    const sdk = configureCloudinarySdk();
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `birthday-studio/${userId}/${surpriseId}`;

    const signParams: Record<string, string | number> = {
      folder,
      public_id: assetId,
      timestamp,
    };
    if (env.CLOUDINARY_UPLOAD_PRESET) {
      signParams.upload_preset = env.CLOUDINARY_UPLOAD_PRESET;
    }

    const signature = sdk.utils.api_sign_request(
      signParams,
      env.CLOUDINARY_API_SECRET
    );

    const fields: Record<string, string> = {
      api_key: env.CLOUDINARY_API_KEY,
      folder,
      public_id: assetId,
      timestamp: String(timestamp),
      signature,
    };
    if (env.CLOUDINARY_UPLOAD_PRESET) {
      fields.upload_preset = env.CLOUDINARY_UPLOAD_PRESET;
    }

    return {
      provider: 'cloudinary',
      uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      storageKey: `${folder}/${assetId}`,
      fields,
      maxBytes: maxSizeBytes,
    };
  }

  throw new AppError(
    501,
    'S3_PRESIGN_REQUIRES_SDK',
    'S3 upload presigning adapter is ready for @aws-sdk/s3-request-presigner in Phase 2.'
  );
}
