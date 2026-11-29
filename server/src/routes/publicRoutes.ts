import { Router } from 'express';
import { getPublishedSurpriseBySlug } from '../services/surpriseService.js';

export const publicRouter = Router();

publicRouter.get('/surprises/:slug', async (req, res, next) => {
  try {
    const slug = Array.isArray(req.params.slug)
      ? (req.params.slug[0] ?? '')
      : (req.params.slug ?? '');
    const surprise = await getPublishedSurpriseBySlug(slug);
    res.status(200).json({ surprise });
  } catch (err) {
    next(err);
  }
});
