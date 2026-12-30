# MongoDB Aggregation Pipeline & Indexing Report

All dashboard statistics, reporting queries, and paginated/filtered request listings are executed inside MongoDB via aggregation pipelines (`LegalRequest.aggregate([...])`). No full-collection fetches or in-memory Node.js report filtering are performed.

---

## 1. Indexes Configured (`backend/src/models/LegalRequest.ts`)
- `requestCode`: unique index
- `customerId`: single-field index
- `category`: single-field index
- `status`: single-field index
- `caseDetails.priority`: single-field index
- `{ customerId: 1, status: 1, createdAt: -1 }`: compound index for customer-scoped status filtering & sorting
- `{ customerId: 1, category: 1, createdAt: -1 }`: compound index for customer-scoped category reporting
- `{ customerId: 1, createdAt: -1 }`: compound index for customer request pagination
- `{ status: 1, updatedAt: -1 }`: compound index for recent activity sorting

---

## 2. Aggregation Pipelines

### A. `GET /api/dashboard/summary` (`dashboardController.ts`)
1. **`$match`**: Scopes to `{ customerId: new ObjectId(user._id) }` when `user.role === 'customer'` (preventing exposure of other customers' confidential matters).
2. **`$facet`** (single-pass multi-metric computation):
   - `statusCounts`: `$group` by `$status` with `{ $sum: 1 }`.
   - `recentActivity`: `$sort` by `{ updatedAt: -1 }`, `$limit` `5`, `$lookup` customer info from `users` (projected to `name`, `company` only), `$project` with `latestUpdate: { $arrayElemAt: ['$statusHistory', -1] }`.
   - `categoryBreakdown`: `$group` by `$category`, `$sort` by `{ count: -1 }`, `$project`.
   - `monthlyStatistics`: `$group` by `{ year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }`, `$sort`, `$limit` `6`, `$project`.

### B. `GET /api/dashboard/reports` (`dashboardController.ts`)
1. **`$match`**: Scopes to `customerId` for customer accounts.
2. **`$facet`**:
   - `byCategory`: `$group` by `$category` computing `total`, `completed` (`$cond`), and `active` (`$in`), followed by `$sort` and `$project`.
   - `byMonth`: `$group` by `{ year, month }` computing `total` and `completed`, `$sort`, `$project`.
   - `byPriority`: `$group` by `$caseDetails.priority`, `$project`.

### C. `GET /api/requests` (`requestController.ts`)
1. **`$match`**: Filters by `customerId` (if customer), optional `status`, optional `category`, and optional case-insensitive `search` regex across `title`, `requestCode`, `description`, and `caseDetails.matterReference`.
2. **`$sort`**: `{ createdAt: -1 }`.
3. **`$facet`**:
   - `metadata`: `[{ $count: 'total' }]`
   - `data`: `[{ $skip }, { $limit }, { $lookup` from `users` `}, { $project }]`
