# API Integration Documentation

Base URL: `VITE_API_BASE_URL` (default `http://localhost:5000/api`)

All protected endpoints require the `Authorization: Bearer <token>` header, attached automatically by `frontend/src/api/client.ts`.

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new customer account (`name`, `email`, `password`, optional `company`, `phone`). Returns `{ token, user }`. |
| `POST` | `/auth/login` | Public | Authenticate with `email` and `password`. Returns `{ token, user }`. |
| `GET` | `/auth/me` | Bearer | Returns `{ user }` for the authenticated session. |
| `POST` | `/auth/logout` | Bearer | Logs out the current session. |

## Dashboard & Aggregations (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/summary` | Bearer | MongoDB `$facet` aggregation returning `summary` (`totalRequests`, `pendingRequests`, `inProgressRequests`, `completedRequests`, `rejectedRequests`, `statusBreakdown`), `recentActivity` (top 5 with `$lookup` customer and `latestUpdate`), `categoryBreakdown`, and `monthlyStatistics`. |
| `GET` | `/dashboard/reports` | Bearer | MongoDB aggregation returning `byCategory`, `byMonth`, and `byPriority`. |

## Legal Requests (`/api/requests`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/requests` | Bearer | Paginated list via `$match` + `$facet`. Query params: `page`, `limit`, `status`, `category`, `search`. |
| `POST` | `/requests` | Bearer | Create a new legal request (`multipart/form-data` or JSON). Supports up to 5 `documents` (PDF, DOC, DOCX, PNG, JPG, TXT, max 5 MB each) stored privately in MongoDB GridFS. |
| `GET` | `/requests/:id` | Bearer | Fetch full request details, attachments, and `statusHistory` timeline. Enforces customer ownership unless `attorney` or `admin`. |
| `GET` | `/requests/:id/documents/:fileName` | Bearer | Authenticated GridFS document download. Enforces customer ownership unless `attorney` or `admin`. |
| `PATCH` | `/requests/:id/status` | Bearer (`attorney`, `admin`) | Update `status` (`Submitted`, `Under Review`, `Assigned`, `In Progress`, `Awaiting Customer Information`, `Completed`, `Rejected`), `assignedTo`, and append a `statusHistory` entry. |
