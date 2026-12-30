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

export type UserRole = 'customer' | 'attorney' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  role: UserRole;
  createdAt?: string;
}

export interface StatusHistoryEntry {
  status: RequestStatus;
  timestamp: string;
  description: string;
  responsibleParty?: string;
}

export interface DocumentAttachment {
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedAt: string;
}

export interface CaseDetails {
  matterReference?: string;
  jurisdiction?: string;
  opposingParty?: string;
  priority: PriorityLevel;
  targetDate?: string;
  additionalNotes?: string;
}

export interface LegalRequest {
  _id: string;
  requestCode: string;
  customerId: string | { _id: string; name: string; email?: string; company?: string };
  customer?: { _id?: string; name: string; email?: string; company?: string };
  title: string;
  category: LegalCategory;
  description: string;
  caseDetails: CaseDetails;
  documents: DocumentAttachment[];
  status: RequestStatus;
  assignedTo?: string;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedRequestsResponse {
  data: LegalRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardSummaryResponse {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    inProgressRequests: number;
    completedRequests: number;
    rejectedRequests: number;
    statusBreakdown: Record<string, number>;
  };
  recentActivity: Array<{
    _id: string;
    requestCode: string;
    title: string;
    category: LegalCategory;
    status: RequestStatus;
    priority?: PriorityLevel;
    assignedTo?: string;
    createdAt: string;
    updatedAt: string;
    customer?: { name: string; company?: string };
    latestUpdate?: StatusHistoryEntry;
  }>;
  categoryBreakdown: Array<{
    category: LegalCategory;
    count: number;
  }>;
  monthlyStatistics: Array<{
    year: number;
    month: number;
    count: number;
  }>;
}

export interface DashboardReportsResponse {
  byCategory: Array<{
    category: LegalCategory;
    total: number;
    completed: number;
    active: number;
  }>;
  byMonth: Array<{
    year: number;
    month: number;
    total: number;
    completed: number;
  }>;
  byPriority: Array<{
    priority: PriorityLevel;
    count: number;
  }>;
}
