import { apiClient } from './client';
import {
  CaseDetails,
  DashboardReportsResponse,
  DashboardSummaryResponse,
  LegalCategory,
  LegalRequest,
  PaginatedRequestsResponse,
  RequestStatus,
  User
} from '../types/legal';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  company?: string;
  phone?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ListRequestsParams {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  search?: string;
}

export interface CreateRequestPayload {
  title: string;
  category: LegalCategory;
  description: string;
  caseDetails: CaseDetails;
  files?: File[];
}

export interface UpdateStatusPayload {
  status: RequestStatus;
  description: string;
  responsibleParty?: string;
  assignedTo?: string;
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  async getMe(): Promise<{ user: User }> {
    const { data } = await apiClient.get<{ user: User }>('/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  }
};

export const dashboardApi = {
  async getSummary(): Promise<DashboardSummaryResponse> {
    const { data } = await apiClient.get<DashboardSummaryResponse>('/dashboard/summary');
    return data;
  },

  async getReports(): Promise<DashboardReportsResponse> {
    const { data } = await apiClient.get<DashboardReportsResponse>('/dashboard/reports');
    return data;
  }
};

export const requestsApi = {
  async list(params: ListRequestsParams): Promise<PaginatedRequestsResponse> {
    const { data } = await apiClient.get<PaginatedRequestsResponse>('/requests', {
      params
    });
    return data;
  },

  async getById(id: string): Promise<{ request: LegalRequest }> {
    const { data } = await apiClient.get<{ request: LegalRequest }>(`/requests/${id}`);
    return data;
  },

  async create(payload: CreateRequestPayload): Promise<{ request: LegalRequest }> {
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('category', payload.category);
    formData.append('description', payload.description);
    formData.append('caseDetails', JSON.stringify(payload.caseDetails));

    if (payload.files && payload.files.length > 0) {
      for (const file of payload.files) {
        formData.append('documents', file);
      }
    }

    const { data } = await apiClient.post<{ request: LegalRequest }>(
      '/requests',
      formData
    );
    return data;
  },

  async updateStatus(
    id: string,
    payload: UpdateStatusPayload
  ): Promise<{ request: LegalRequest }> {
    const { data } = await apiClient.patch<{ request: LegalRequest }>(
      `/requests/${id}/status`,
      payload
    );
    return data;
  },

  async downloadDocument(requestId: string, fileName: string): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(
      `/requests/${requestId}/documents/${encodeURIComponent(fileName)}`,
      { responseType: 'blob' }
    );
    return data;
  }
};
