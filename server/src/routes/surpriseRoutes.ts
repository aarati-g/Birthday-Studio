import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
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
  RELATIONSHIPS,
  SECTION_KEYS,
  SURPRISE_STATUSES,
  type SectionKey,
} from '../types/domain.js';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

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
  birthdayDate: z
    .string()
    .regex(datePattern, 'Birthday date must be in YYYY-MM-DD format.'),
  personalIntro: z
    .string()
    .trim()
    .min(10, 'Personal introduction should be at least 10 characters.')
    .max(2000),
});

const updateSurpriseSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    recipientName: z.string().trim().min(1).max(80).optional(),
    relationship: z.enum(RELATIONSHIPS).optional(),
    birthdayDate: z.string().regex(datePattern).optional(),
    personalIntro: z.string().trim().min(10).max(2000).optional(),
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
