import mongoose, { Document, Schema } from 'mongoose';

export const REQUEST_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Awaiting Customer Information',
  'Completed',
  'Rejected'
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const LEGAL_CATEGORIES = [
  'Corporate & M&A',
  'Contract Review',
  'Intellectual Property',
  'Employment & Labor',
  'Regulatory & Compliance',
  'Litigation & Dispute',
  'Real Estate',
  'Other'
] as const;

export type LegalCategory = (typeof LEGAL_CATEGORIES)[number];

export const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export interface IStatusHistoryEntry {
  status: RequestStatus;
  timestamp: Date;
  description: string;
  responsibleParty?: string;
}

export interface IDocumentAttachment {
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  gridFsId?: string;
  uploadedAt: Date;
}

export interface ICaseDetails {
  matterReference?: string;
  jurisdiction?: string;
  opposingParty?: string;
  priority: PriorityLevel;
  targetDate?: Date;
  additionalNotes?: string;
}

export interface ILegalRequest extends Document {
  _id: mongoose.Types.ObjectId;
  requestCode: string;
  customerId: mongoose.Types.ObjectId;
  title: string;
  category: LegalCategory;
  description: string;
  caseDetails: ICaseDetails;
  documents: IDocumentAttachment[];
  status: RequestStatus;
  assignedTo?: string;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    responsibleParty: {
      type: String,
      trim: true
    }
  },
  { _id: false }
);

const documentAttachmentSchema = new Schema<IDocumentAttachment>(
  {
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    gridFsId: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const legalRequestSchema = new Schema<ILegalRequest>(
  {
    requestCode: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 200
    },
    category: {
      type: String,
      enum: LEGAL_CATEGORIES,
      required: true,
      index: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000
    },
    caseDetails: {
      matterReference: { type: String, trim: true, maxlength: 100 },
      jurisdiction: { type: String, trim: true, maxlength: 120 },
      opposingParty: { type: String, trim: true, maxlength: 160 },
      priority: {
        type: String,
        enum: PRIORITY_LEVELS,
        default: 'Medium',
        index: true
      },
      targetDate: { type: Date },
      additionalNotes: { type: String, trim: true, maxlength: 2000 }
    },
    documents: {
      type: [documentAttachmentSchema],
      default: []
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'Submitted',
      index: true
    },
    assignedTo: {
      type: String,
      trim: true
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Compound indexes for frequently queried fields and aggregation pipelines
legalRequestSchema.index({ customerId: 1, status: 1, createdAt: -1 });
legalRequestSchema.index({ customerId: 1, category: 1, createdAt: -1 });
legalRequestSchema.index({ customerId: 1, createdAt: -1 });
legalRequestSchema.index({ status: 1, updatedAt: -1 });

export const LegalRequest = mongoose.model<ILegalRequest>('LegalRequest', legalRequestSchema);
