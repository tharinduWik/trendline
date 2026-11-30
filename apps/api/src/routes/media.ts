import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import mongoose from 'mongoose';
import { requireAuth, requirePermission, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { PERMISSIONS, USER_ROLE, hasPermission } from '@trendline/shared';
import { MediaService, type MediaActor } from '@trendline/domain';

export const mediaRouter = Router();
const mediaService = new MediaService();

// Require newsroom authentication
mediaRouter.use(requireAuth);
mediaRouter.use(
  requireRole(USER_ROLE.WRITER, USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN),
);

function getActor(req: any): MediaActor {
  return {
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
  };
}

const ObjectIdSchema = z.string().refine(val => mongoose.Types.ObjectId.isValid(val), {
  message: 'Invalid ObjectId format',
});

// Multer memory storage with 10MB limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max upload size
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Unsupported file type '${file.mimetype}'. Only JPEG, PNG, and WebP are allowed.`,
        ),
      );
    }
  },
});

/* =========================================================================
   1. UPLOAD IMAGE
   ========================================================================= */
mediaRouter.post(
  '/upload',
  requirePermission(PERMISSIONS.MEDIA_MANAGE),
  upload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw AppError.badRequest('An image file is required.');
      }

      const actor = getActor(req);

      // Parse metadata from request body (fallback to clean filename for quick drag-and-drop)
      const fallbackAlt = req.file.originalname
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      const altText =
        (req.body.altText ? String(req.body.altText).trim() : '') || fallbackAlt || 'News photograph';

      const licenseType = req.body.licenseType
        ? String(req.body.licenseType).trim()
        : 'editorial-use-only';
      const attribution = req.body.attribution
        ? String(req.body.attribution).trim()
        : 'Staff Photograph';

      let tags: string[] = [];
      if (req.body.tags) {
        try {
          tags = typeof req.body.tags === 'string' ? JSON.parse(req.body.tags) : req.body.tags;
        } catch {
          tags = String(req.body.tags)
            .split(',')
            .map(t => t.trim());
        }
      }

      let celebrityIds: string[] = [];
      if (req.body.celebrityIds) {
        try {
          celebrityIds =
            typeof req.body.celebrityIds === 'string'
              ? JSON.parse(req.body.celebrityIds)
              : req.body.celebrityIds;
        } catch {
          celebrityIds = [String(req.body.celebrityIds)];
        }
      }

      const uploadResult = await mediaService.uploadAndProcess(
        {
          buffer: req.file.buffer,
          originalFilename: req.file.originalname,
          originalMimeType: req.file.mimetype,
          altText,
          caption: req.body.caption ? String(req.body.caption).trim() : undefined,
          photographer: req.body.photographer ? String(req.body.photographer).trim() : undefined,
          copyrightOwner: req.body.copyrightOwner
            ? String(req.body.copyrightOwner).trim()
            : undefined,
          originalSourceUrl: req.body.originalSourceUrl
            ? String(req.body.originalSourceUrl).trim()
            : undefined,
          sourcePlatform: req.body.sourcePlatform
            ? String(req.body.sourcePlatform).trim()
            : undefined,
          licenseType,
          licenseUrl: req.body.licenseUrl ? String(req.body.licenseUrl).trim() : undefined,
          attribution,
          usageRestrictions: req.body.usageRestrictions
            ? String(req.body.usageRestrictions).trim()
            : undefined,
          modificationPermissions:
            req.body.modificationPermissions === 'noModification'
              ? 'noModification'
              : 'allowCropAndResize',
          celebrityIds,
          tags,
        },
        actor,
      );

      let finalAsset = uploadResult.asset;
      const shouldAutoVerify =
        String(req.body.autoVerify) === 'true' &&
        hasPermission(actor.role, PERMISSIONS.MEDIA_VERIFY) &&
        finalAsset.rightsVerificationStatus !== 'verified';

      if (shouldAutoVerify) {
        finalAsset = await mediaService.reviewRights(
          finalAsset._id.toString(),
          'verified',
          'Confirmed by authorized editor during direct article upload.',
          actor,
        );
      }

      res.status(201).json({
        data: finalAsset,
        meta: {
          isDuplicate: uploadResult.isDuplicate,
          originalSizeBytes: uploadResult.result.originalSizeBytes,
          optimizedSizeBytes: uploadResult.result.sizeBytes,
          compressionRatio: `${uploadResult.result.compressionRatio}%`,
          durationMs: uploadResult.result.durationMs,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   2. LIST & GET MEDIA
   ========================================================================= */
mediaRouter.get('/', async (req, res, next) => {
  try {
    const page = req.query.page ? parseInt(String(req.query.page), 10) : 1;
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 24;
    const status = req.query.status ? String(req.query.status) : undefined;
    const rightsVerificationStatus = req.query.rightsVerificationStatus
      ? String(req.query.rightsVerificationStatus)
      : undefined;
    const search = req.query.search ? String(req.query.search) : undefined;
    const celebrityId = req.query.celebrityId ? String(req.query.celebrityId) : undefined;
    const tag = req.query.tag ? String(req.query.tag) : undefined;

    const result = await mediaService.listMedia({
      page,
      limit,
      status,
      rightsVerificationStatus,
      search,
      celebrityId,
      tag,
    });

    res.json({
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
});

mediaRouter.get('/:id', async (req, res, next) => {
  try {
    const id = ObjectIdSchema.parse(req.params.id);
    const asset = await mediaService.getMediaById(id);
    if (!asset) {
      throw AppError.notFound('Media asset not found.');
    }
    res.json({ data: asset });
  } catch (error) {
    next(error);
  }
});

mediaRouter.get('/:id/preview-url', async (req, res, next) => {
  try {
    const id = ObjectIdSchema.parse(req.params.id);
    const actor = getActor(req);
    const url = await mediaService.getPresignedPreviewUrl(id, actor);
    res.json({ data: { previewUrl: url } });
  } catch (error) {
    next(error);
  }
});

/* =========================================================================
   3. UPDATE METADATA & RIGHTS
   ========================================================================= */
const UpdateMetadataSchema = z.object({
  altText: z.string().min(1).optional(),
  caption: z.string().optional(),
  photographer: z.string().optional(),
  copyrightOwner: z.string().optional(),
  originalSourceUrl: z.string().url().optional().or(z.literal('')),
  sourcePlatform: z.string().optional(),
  licenseType: z.string().optional(),
  licenseUrl: z.string().url().optional().or(z.literal('')),
  attribution: z.string().min(1).optional(),
  usageRestrictions: z.string().optional(),
  modificationPermissions: z.enum(['allowCropAndResize', 'noModification']).optional(),
  celebrityIds: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
});

mediaRouter.put('/:id', requirePermission(PERMISSIONS.MEDIA_MANAGE), async (req, res, next) => {
  try {
    const id = ObjectIdSchema.parse(req.params.id);
    const actor = getActor(req);
    const input = UpdateMetadataSchema.parse(req.body);
    const updated = await mediaService.updateMetadata(id, input, actor);
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});

const ReviewRightsSchema = z.object({
  decision: z.enum(['verified', 'rejected', 'expired', 'revoked', 'restricted']),
  notes: z.string().min(3, 'Reviewer notes are mandatory when reviewing media rights.'),
  expirationDate: z
    .string()
    .datetime()
    .optional()
    .transform(v => (v ? new Date(v) : undefined)),
});

mediaRouter.post(
  '/:id/review-rights',
  requirePermission(PERMISSIONS.MEDIA_VERIFY),
  async (req, res, next) => {
    try {
      const id = ObjectIdSchema.parse(req.params.id);
      const actor = getActor(req);
      const input = ReviewRightsSchema.parse(req.body);
      const updated = await mediaService.reviewRights(
        id,
        input.decision,
        input.notes,
        actor,
        input.expirationDate,
      );
      res.json({ data: updated });
    } catch (error) {
      next(error);
    }
  },
);

const CropSchema = z.object({
  focalPoint: z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  }),
  crops: z
    .object({
      '16:9': z
        .object({
          x: z.number(),
          y: z.number(),
          width: z.number(),
          height: z.number(),
        })
        .optional(),
      '4:3': z
        .object({
          x: z.number(),
          y: z.number(),
          width: z.number(),
          height: z.number(),
        })
        .optional(),
      '1:1': z
        .object({
          x: z.number(),
          y: z.number(),
          width: z.number(),
          height: z.number(),
        })
        .optional(),
    })
    .default({}),
});

mediaRouter.put(
  '/:id/crop',
  requirePermission(PERMISSIONS.MEDIA_MANAGE),
  async (req, res, next) => {
    try {
      const id = ObjectIdSchema.parse(req.params.id);
      const actor = getActor(req);
      const input = CropSchema.parse(req.body);
      const updated = await mediaService.updateCropAndFocalPoint(
        id,
        input.focalPoint,
        input.crops,
        actor,
      );
      res.json({ data: updated });
    } catch (error) {
      next(error);
    }
  },
);

/* =========================================================================
   4. DELETE & EMERGENCY TAKEDOWN
   ========================================================================= */
mediaRouter.delete('/:id', requirePermission(PERMISSIONS.MEDIA_MANAGE), async (req, res, next) => {
  try {
    const id = ObjectIdSchema.parse(req.params.id);
    const actor = getActor(req);
    const result = await mediaService.safeDelete(id, actor);
    res.json({ data: result });
  } catch (error) {
    next(error);
  }
});

const TakedownSchema = z.object({
  reason: z.string().min(5, 'A clear reason is required for emergency media takedown.'),
});

mediaRouter.post(
  '/:id/takedown',
  requirePermission(PERMISSIONS.MEDIA_REVOKE),
  async (req, res, next) => {
    try {
      const id = ObjectIdSchema.parse(req.params.id);
      const actor = getActor(req);
      const input = TakedownSchema.parse(req.body);
      const result = await mediaService.emergencyTakedown(id, input.reason, actor);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  },
);
