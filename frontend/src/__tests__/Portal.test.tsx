import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { RequestsListPage } from '../pages/RequestsListPage';
import { NewRequestPage } from '../pages/NewRequestPage';
import { RequestTimeline } from '../components/RequestTimeline';
import { useAuthStore } from '../store/authStore';
import { authApi, dashboardApi, requestsApi } from '../api/endpoints';

vi.mock('../api/endpoints', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    getMe: vi.fn(),
    logout: vi.fn()
  },
  dashboardApi: {
    getSummary: vi.fn(),
    getReports: vi.fn()
  },
  requestsApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    downloadDocument: vi.fn()
  }
}));

const mockUser = {
  _id: 'user-1',
  name: 'Eleanor Vance',
  email: 'eleanor@vancecorp.com',
  company: 'Vance Global Holdings',
  role: 'customer' as const
};

describe('Customer Self-Service Portal — Critical User Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().clearAuth();
  });

  it('validates login form inputs and submits valid credentials', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'jwt-token',
      user: mockUser
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /sign in to portal/i }));
    expect(
      await screen.findByText(/please enter a valid corporate email address/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/corporate email/i), 'eleanor@vancecorp.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in to portal/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'eleanor@vancecorp.com',
        password: 'Password123!'
      });
    });
  });

  it('redirects unauthenticated users from protected routes to login', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /client sign in/i })).toBeInTheDocument();
  });

  it('renders dashboard KPIs, welcome message, and recent activity', async () => {
    useAuthStore.getState().setAuth(mockUser, 'jwt-token');
    vi.mocked(dashboardApi.getSummary).mockResolvedValue({
      summary: {
        totalRequests: 6,
        pendingRequests: 2,
        inProgressRequests: 3,
        completedRequests: 1,
        rejectedRequests: 0,
        statusBreakdown: { Submitted: 2, 'In Progress': 3, Completed: 1 }
      },
      recentActivity: [
        {
          _id: 'req-1',
          requestCode: 'REQ-2026-1001',
          title: 'Vendor MSA Negotiation',
          category: 'Contract Review',
          status: 'In Progress',
          assignedTo: 'Claire Dubois, Esq.',
          createdAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-02T14:30:00.000Z',
          latestUpdate: {
            status: 'In Progress',
            timestamp: '2026-12-02T14:30:00.000Z',
            description: 'Redlined liability clause.',
            responsibleParty: 'Claire Dubois, Esq.'
          }
        }
      ],
      categoryBreakdown: [{ category: 'Contract Review', count: 6 }],
      monthlyStatistics: [{ year: 2026, month: 12, count: 6 }]
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /welcome back, eleanor vance/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Vendor MSA Negotiation')).toBeInTheDocument();
    expect(screen.getByText(/redlined liability clause/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /new legal request/i })).toBeInTheDocument();
  });

  it('shows loading, empty, and error states on the request list', async () => {
    useAuthStore.getState().setAuth(mockUser, 'jwt-token');

    // Loading then empty state
    vi.mocked(requestsApi.list).mockResolvedValueOnce({
      data: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 1 }
    });

    render(
      <MemoryRouter>
        <RequestsListPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toHaveTextContent(/fetching legal requests/i);
    expect(
      await screen.findByText(/no matching requests found/i)
    ).toBeInTheDocument();

    // Error state with retry
    vi.mocked(requestsApi.list).mockRejectedValueOnce(new Error('Network error'));
    const user = userEvent.setup();
    vi.mocked(requestsApi.list).mockResolvedValueOnce({
      data: [],
      pagination: { page: 1, limit: 8, total: 0, totalPages: 1 }
    });

    // Trigger filter change to invoke next fetch
    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'Submitted');
    expect(await screen.findByRole('alert')).toHaveTextContent(/network error/i);
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('validates multi-step request form, preserves data, and submits', async () => {
    const user = userEvent.setup();
    useAuthStore.getState().setAuth(mockUser, 'jwt-token');
    vi.mocked(requestsApi.create).mockResolvedValue({
      request: {
        _id: 'req-new-1',
        requestCode: 'REQ-2026-9999',
        customerId: 'user-1',
        title: 'IP Licensing Agreement',
        category: 'Intellectual Property',
        description: 'Draft and review global patent licensing agreement.',
        caseDetails: { priority: 'High' },
        documents: [],
        status: 'Submitted',
        statusHistory: [],
        createdAt: '2026-12-30T10:00:00.000Z',
        updatedAt: '2026-12-30T10:00:00.000Z'
      }
    });

    render(
      <MemoryRouter>
        <NewRequestPage />
      </MemoryRouter>
    );

    // Step 1 validation blocks advancing when empty
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(
      await screen.findByText(/request title must be at least 3 characters/i)
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/request title/i), 'IP Licensing Agreement');
    await user.selectOptions(
      screen.getByLabelText(/legal service category/i),
      'Intellectual Property'
    );
    await user.type(
      screen.getByLabelText(/request description/i),
      'Draft and review global patent licensing agreement.'
    );
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Step 2
    expect(await screen.findByText(/step 2: case details/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/priority level/i), 'High');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Step 3
    expect(await screen.findByText(/step 3: supporting documents/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue/i }));

    // Step 4 Review & Submit
    expect(await screen.findByText(/step 4: review and submit/i)).toBeInTheDocument();
    expect(screen.getByText('IP Licensing Agreement')).toBeInTheDocument();
    expect(screen.getByText('Intellectual Property')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /submit legal request/i }));

    await waitFor(() => {
      expect(requestsApi.create).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(/REQ-2026-9999 submitted successfully/i)
    ).toBeInTheDocument();
  });

  it('renders status timeline entries with status, timestamp, description, and responsible party', () => {
    render(
      <RequestTimeline
        currentStatus="Assigned"
        entries={[
          {
            status: 'Submitted',
            timestamp: '2026-12-01T09:00:00.000Z',
            description: 'Request submitted by client.',
            responsibleParty: 'Eleanor Vance'
          },
          {
            status: 'Assigned',
            timestamp: '2026-12-01T11:30:00.000Z',
            description: 'Matter assigned to Corporate M&A team.',
            responsibleParty: 'Claire Dubois, Esq.'
          }
        ]}
      />
    );

    expect(screen.getByText('Submitted')).toBeInTheDocument();
    expect(screen.getByText('Assigned')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
    expect(screen.getByText(/matter assigned to corporate m&a team/i)).toBeInTheDocument();
    expect(screen.getByText('Claire Dubois, Esq.')).toBeInTheDocument();
  });
});
