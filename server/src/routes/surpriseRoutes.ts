import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import {
  deleteSurpriseMedia,
  listSurpriseMedia,
  uploadAndSaveSurpriseMedia,
} from '../services/mediaService.js';
import {
  createSignedUploadInstruction,
  getStorageStatus,
} from '../services/storageService.js';
import {
  createSurprise,
  deleteUserSurprise,
  getOwnerSurprisePreview,
  getUserSurpriseById,
  listUserSurprises,
  updateSurpriseSection,
  updateUserSurprise,
} from '../services/surpriseService.js';
import {
  OCCASIONS,
  RELATIONSHIPS,
  SECTION_KEYS,
  SURPRISE_LANGUAGES,
  SURPRISE_STATUSES,
  THEME_KEYS,
  type SectionKey,
} from '../types/domain.js';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const optionalDateSchema = z
  .union([
    z.string().regex(datePattern, 'Date must be in YYYY-MM-DD format.'),
    z.literal(''),
    z.null(),
  ])
  .optional();

const createSurpriseSchema = z.object({
  title: z.string().trim().min(2, 'Surprise title must be at least 2 characters.').max(120),
  recipientName: z
    .string()
    .trim()
    .min(1, "Recipient's name is required.")
    .max(80),
  relationship: z.enum(RELATIONSHIPS, {
    errorMap: () => ({ message: 'Please choose a valid relationship.' }),
  }),
  customRelationship: z.string().trim().max(60).optional().nullable(),
  occasion: z.enum(OCCASIONS).optional().default('Just Because'),
  customOccasion: z.string().trim().max(60).optional().nullable(),
  language: z.enum(SURPRISE_LANGUAGES).optional().default('en'),
  surpriseDate: optionalDateSchema,
  birthdayDate: optionalDateSchema,
  personalIntro: z
    .string()
    .trim()
    .min(10, 'Personal introduction should be at least 10 characters.')
    .max(2000),
  finalMessage: z.string().trim().max(1500).optional().nullable(),
  themePreset: z.enum(THEME_KEYS).optional(),
});

const updateSurpriseSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    recipientName: z.string().trim().min(1).max(80).optional(),
    relationship: z.enum(RELATIONSHIPS).optional(),
    customRelationship: z.string().trim().max(60).optional().nullable(),
    occasion: z.enum(OCCASIONS).optional(),
    customOccasion: z.string().trim().max(60).optional().nullable(),
    language: z.enum(SURPRISE_LANGUAGES).optional(),
    surpriseDate: optionalDateSchema,
    birthdayDate: optionalDateSchema,
    personalIntro: z.string().trim().min(10).max(2000).optional(),
    finalMessage: z.string().trim().max(1500).optional().nullable(),
    status: z.enum(SURPRISE_STATUSES).optional(),
    themePreset: z.string().trim().min(1).max(40).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update.',
  });

const updateSectionSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  content: z.record(z.unknown()),
  isCompleted: z.boolean().optional(),
});

const presignUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(100),
  sizeBytes: z.number().int().positive(),
});

export const surpriseRouter = Router();

surpriseRouter.use(requireAuth);

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

surpriseRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const surprises = await listUserSurprises(req.user!.id);
    res.status(200).json({ surprises });
  } catch (err) {
    next(err);
  }
});

surpriseRouter.post(
  '/',
  validateBody(createSurpriseSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const surprise = await createSurprise(req.user!.id, req.body);
      res.status(201).json({ surprise });
    } catch (err) {
      next(err);
    }
  }
);

surpriseRouter.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const surpriseId = readParam(req.params.id);
    const surprise = await getUserSurpriseById(req.user!.id, surpriseId);
    res.status(200).json({
      surprise,
      storage: getStorageStatus(),
    });
  } catch (err) {
    next(err);
  }
});

surpriseRouter.patch(
  '/:id',
  validateBody(updateSurpriseSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const surpriseId = readParam(req.params.id);
      const surprise = await updateUserSurprise(req.user!.id, surpriseId, req.body);
      res.status(200).json({ surprise });
    } catch (err) {
      next(err);
    }
  }
);

surpriseRouter.put(
  '/:id/sections/:sectionKey',
  validateBody(updateSectionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const surpriseId = readParam(req.params.id);
      const key = readParam(req.params.sectionKey) as SectionKey;
      if (!SECTION_KEYS.includes(key)) {
        throw new AppError(400, 'INVALID_SECTION_KEY', 'Invalid surprise section key.');
      }
      const section = await updateSurpriseSection(req.user!.id, surpriseId, key, req.body);
      res.status(200).json({ section });
    } catch (err) {
      next(err);
    }
  }
);

surpriseRouter.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const surpriseId = readParam(req.params.id);
    await deleteUserSurprise(req.user!.id, surpriseId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

surpriseRouter.get('/:id/preview', async (req: AuthenticatedRequest, res, next) => {
  try {
    const surpriseId = readParam(req.params.id);
    const surprise = await getOwnerSurprisePreview(req.user!.id, surpriseId);
    res.status(200).json({ surprise });
  } catch (err) {
    next(err);
  }
});

function runImageUploadMiddleware(req: Request, res: Response, next: NextFunction): void {
  const maxBytes = getEnv().MAX_IMAGE_SIZE_MB * 1024 * 1024;
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1 },
  }).single('file');

  upload(req, res, (err) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      next(
        new AppError(
          400,
          'IMAGE_TOO_LARGE',
          `Image size must be at most ${getEnv().MAX_IMAGE_SIZE_MB} MB.`
        )
      );
      return;
    }
    next(new AppError(400, 'INVALID_UPLOAD_REQUEST', 'Could not parse uploaded image.'));
  });
}

surpriseRouter.get('/:id/media', async (req: AuthenticatedRequest, res, next) => {
  try {
    const surpriseId = readParam(req.params.id);
    const assets = await listSurpriseMedia(req.user!.id, surpriseId);
    res.status(200).json({ assets });
  } catch (err) {
    next(err);
  }
});

surpriseRouter.post(
  '/:id/media',
  runImageUploadMiddleware,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const surpriseId = readParam(req.params.id);
      const file = req.file;
      if (!file) {
        throw new AppError(400, 'MISSING_IMAGE_FILE', 'Please attach an image file.');
      }

      const caption =
        typeof req.body?.caption === 'string' ? req.body.caption.slice(0, 300) : undefined;

      const asset = await uploadAndSaveSurpriseMedia({
        userId: req.user!.id,
        surpriseId,
        fileName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
        caption,
      });

      res.status(201).json({ asset });
    } catch (err) {
      next(err);
    }
  }
);

surpriseRouter.delete(
  '/:id/media/:assetId',
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const surpriseId = readParam(req.params.id);
      const assetId = readParam(req.params.assetId);
      await deleteSurpriseMedia(req.user!.id, surpriseId, assetId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

surpriseRouter.post(
  '/:id/media/presign',
  validateBody(presignUploadSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const surpriseId = readParam(req.params.id);
      await getUserSurpriseById(req.user!.id, surpriseId);
      const instruction = createSignedUploadInstruction(
        req.user!.id,
        surpriseId,
        req.body
      );
      res.status(200).json({ upload: instruction });
    } catch (err) {
      next(err);
    }
  }
);
