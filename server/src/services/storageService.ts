import crypto from 'node:crypto';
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
      `Only JPEG, PNG, and WebP images are supported (received ${input.mimeType}).`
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

  const ext = input.mimeType === 'image/png' ? 'png' : input.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const assetId = crypto.randomUUID();
  const storageKey = `surprises/${userId}/${surpriseId}/${assetId}.${ext}`;
  const maxSizeBytes = env.MAX_IMAGE_SIZE_MB * 1024 * 1024;

  if (status.provider === 'cloudinary') {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = `birthday-studio/${userId}/${surpriseId}`;
    const signaturePayload = `folder=${folder}&public_id=${assetId}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

    return {
      provider: 'cloudinary',
      uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      storageKey: `${folder}/${assetId}`,
      fields: {
        api_key: env.CLOUDINARY_API_KEY,
        folder,
        public_id: assetId,
        timestamp,
        signature,
      },
      maxBytes: maxSizeBytes,
    };
  }

  throw new AppError(
    501,
    'S3_PRESIGN_REQUIRES_SDK',
    'S3 upload presigning adapter is ready for @aws-sdk/s3-request-presigner in Phase 2.'
  );
}
