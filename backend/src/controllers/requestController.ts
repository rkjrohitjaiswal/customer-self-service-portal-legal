import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  LegalRequest,
  LEGAL_CATEGORIES,
  PRIORITY_LEVELS,
  REQUEST_STATUSES
} from '../models/LegalRequest';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  openGridFSDownloadStream,
  uploadBufferToGridFS
} from '../utils/gridfs';

const caseDetailsSchema = z.object({
  matterReference: z.string().trim().max(100).optional(),
  jurisdiction: z.string().trim().max(120).optional(),
  opposingParty: z.string().trim().max(160).optional(),
  priority: z.enum(PRIORITY_LEVELS).default('Medium'),
  targetDate: z.string().optional(),
  additionalNotes: z.string().trim().max(2000).optional()
});

const createRequestSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
  category: z.enum(LEGAL_CATEGORIES),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(5000),
  caseDetails: caseDetailsSchema.optional()
});

const updateStatusSchema = z.object({
  status: z.enum(REQUEST_STATUSES),
  description: z.string().trim().min(3, 'Status note is required.').max(500),
  responsibleParty: z.string().trim().max(120).optional(),
  assignedTo: z.string().trim().max(120).optional()
});

function generateRequestCode(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  const suffix = Date.now().toString().slice(-3);
  return `REQ-${year}-${random}${suffix}`;
}

export async function listRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const category =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const matchStage: Record<string, unknown> = {};
    if (user.role === 'customer') {
      matchStage.customerId = new mongoose.Types.ObjectId(user._id);
    }

    if (status && (REQUEST_STATUSES as readonly string[]).includes(status)) {
      matchStage.status = status;
    }

    if (category && (LEGAL_CATEGORIES as readonly string[]).includes(category)) {
      matchStage.category = category;
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      matchStage.$or = [
        { title: regex },
        { requestCode: regex },
        { description: regex },
        { 'caseDetails.matterReference': regex }
      ];
    }

    const skip = (page - 1) * limit;

    const [aggregated] = await LegalRequest.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: 'users',
                localField: 'customerId',
                foreignField: '_id',
                as: 'customer',
                pipeline: [{ $project: { name: 1, email: 1, company: 1 } }]
              }
            },
            {
              $project: {
                _id: 1,
                requestCode: 1,
                title: 1,
                category: 1,
                description: 1,
                caseDetails: 1,
                documents: 1,
                status: 1,
                assignedTo: 1,
                statusHistory: 1,
                createdAt: 1,
                updatedAt: 1,
                customer: { $arrayElemAt: ['$customer', 0] }
              }
            }
          ]
        }
      }
    ]);

    const total = aggregated?.metadata?.[0]?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.status(200).json({
      data: aggregated?.data ?? [],
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function createRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;

    let rawCaseDetails = req.body.caseDetails;
    if (typeof rawCaseDetails === 'string') {
      try {
        rawCaseDetails = JSON.parse(rawCaseDetails);
      } catch {
        throw new AppError('Invalid caseDetails payload.', 400);
      }
    }

    const parsed = createRequestSchema.parse({
      title: req.body.title,
      category: req.body.category,
      description: req.body.description,
      caseDetails: rawCaseDetails
    });

    const requestId = new mongoose.Types.ObjectId();
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const documents = await Promise.all(
      files.map(async (file) => {
        const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uniqueFileName = `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeName}`;
        const gridFsId = await uploadBufferToGridFS(
          file.buffer,
          uniqueFileName,
          file.mimetype,
          {
            requestId: requestId.toString(),
            customerId: user._id.toString(),
            originalName: file.originalname
          }
        );

        return {
          fileName: uniqueFileName,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          url: `/api/requests/${requestId.toString()}/documents/${encodeURIComponent(uniqueFileName)}`,
          gridFsId,
          uploadedAt: new Date()
        };
      })
    );

    const targetDate = parsed.caseDetails?.targetDate
      ? new Date(parsed.caseDetails.targetDate)
      : undefined;

    const created = await LegalRequest.create({
      _id: requestId,
      requestCode: generateRequestCode(),
      customerId: user._id,
      title: parsed.title,
      category: parsed.category,
      description: parsed.description,
      caseDetails: {
        matterReference: parsed.caseDetails?.matterReference,
        jurisdiction: parsed.caseDetails?.jurisdiction,
        opposingParty: parsed.caseDetails?.opposingParty,
        priority: parsed.caseDetails?.priority ?? 'Medium',
        targetDate: targetDate && !Number.isNaN(targetDate.getTime()) ? targetDate : undefined,
        additionalNotes: parsed.caseDetails?.additionalNotes
      },
      documents,
      status: 'Submitted',
      statusHistory: [
        {
          status: 'Submitted',
          timestamp: new Date(),
          description: 'Legal service request submitted via client portal.',
          responsibleParty: user.name
        }
      ]
    });

    res.status(201).json({ request: created.toJSON() });
  } catch (err) {
    next(err);
  }
}

export async function getRequestById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid request ID.', 400);
    }

    const requestDoc = await LegalRequest.findById(id).populate(
      'customerId',
      'name email company'
    );
    if (!requestDoc) {
      throw new AppError('Legal request not found.', 404);
    }

    const user = req.user!;
    const ownerId =
      requestDoc.customerId instanceof mongoose.Types.ObjectId
        ? requestDoc.customerId.toString()
        : (requestDoc.customerId as { _id: mongoose.Types.ObjectId })._id.toString();

    if (user.role === 'customer' && ownerId !== user._id.toString()) {
      throw new AppError('You do not have permission to view this request.', 403);
    }

    res.status(200).json({ request: requestDoc.toJSON() });
  } catch (err) {
    next(err);
  }
}

export async function updateRequestStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid request ID.', 400);
    }

    const parsed = updateStatusSchema.parse(req.body);
    const requestDoc = await LegalRequest.findById(id);
    if (!requestDoc) {
      throw new AppError('Legal request not found.', 404);
    }

    requestDoc.status = parsed.status;
    if (parsed.assignedTo) {
      requestDoc.assignedTo = parsed.assignedTo;
    }

    requestDoc.statusHistory.push({
      status: parsed.status,
      timestamp: new Date(),
      description: parsed.description,
      responsibleParty:
        parsed.responsibleParty || parsed.assignedTo || req.user?.name || 'Legal Team'
    });

    await requestDoc.save();
    res.status(200).json({ request: requestDoc.toJSON() });
  } catch (err) {
    next(err);
  }
}

export async function downloadRequestDocument(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const rawFileName = Array.isArray(req.params.fileName)
      ? req.params.fileName[0]
      : req.params.fileName;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid request ID.', 400);
    }

    const requestDoc = await LegalRequest.findById(id);
    if (!requestDoc) {
      throw new AppError('Legal request not found.', 404);
    }

    const user = req.user!;
    const ownerId = requestDoc.customerId.toString();
    if (user.role === 'customer' && ownerId !== user._id.toString()) {
      throw new AppError('You do not have permission to access this document.', 403);
    }

    const decodedFileName = decodeURIComponent(rawFileName);
    const doc = requestDoc.documents.find((d) => d.fileName === decodedFileName);
    if (!doc || !doc.gridFsId) {
      throw new AppError('Document not found.', 404);
    }

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${doc.originalName.replace(/"/g, '')}"`
    );
    res.setHeader('Cache-Control', 'private, no-store');

    const stream = openGridFSDownloadStream(doc.gridFsId);
    stream.on('error', () => {
      if (!res.headersSent) {
        next(new AppError('Document could not be retrieved.', 404));
      }
    });
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}
