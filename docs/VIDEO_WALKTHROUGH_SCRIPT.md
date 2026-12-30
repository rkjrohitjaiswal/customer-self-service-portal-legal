# Video Walkthrough Script (3–5 Minutes)

**Target Duration**: ~4 minutes  
**Application**: Vanguard & Sterling LLP — Customer Self-Service Portal (Legal)

---

### 1. Project Introduction (0:00 – 0:30)
- Show the Login screen (`Vanguard & Sterling LLP — Client Portal`).
- Briefly introduce the stack: React, TypeScript, Tailwind CSS, Zustand, React Hook Form + Zod on the frontend; Express, TypeScript, Mongoose, MongoDB Atlas + GridFS, and Netlify Functions on the backend.

### 2. Client Registration & Login (0:30 – 1:15)
- Click **Create an account** (`/register`), demonstrate Zod validation (e.g., mismatched passwords), then register a corporate client account.
- Show automatic JWT authentication and redirect to `/dashboard` (mention `ProtectedRoute` guarding `/dashboard` and `/requests/*`).

### 3. Dashboard Overview (1:15 – 2:00)
- Walk through the Welcome Banner, 4 KPI cards (Total, Pending Review, In Progress, Completed), Recent Activity & Latest Updates, Practice Area breakdown, and Monthly Submission Volume.
- Note that all dashboard metrics are computed in MongoDB using `$match`, `$facet`, `$group`, `$sort`, and `$lookup` aggregation pipelines.

### 4. Multi-Step Request Creation (2:00 – 2:55)
- Click **New Legal Request** (`/requests/new`).
- **Step 1**: Enter Title, select Practice Area, enter Description (show Zod validation).
- **Step 2**: Set Priority, Matter Reference, Jurisdiction, and Target Date.
- **Step 3**: Attach a PDF supporting document (mention 5 MB / MIME-type validation and private MongoDB GridFS storage).
- **Step 4**: Review all entered details, click **Edit** on a section to show state preservation, then click **Submit Legal Request**.

### 5. Request History, Detail & Status Timeline (2:55 – 3:40)
- Navigate to **My Requests** (`/requests`), demonstrate search, status filter, and pagination.
- Open the newly created request (`/requests/:id`): show matter metadata, the **Request Status Timeline** (`Submitted` entry with timestamp and responsible party), and click **Download** on the attached document to demonstrate authenticated GridFS retrieval.

### 6. Responsive Layout & Closing (3:40 – 4:10)
- Resize browser to mobile width to show the responsive sidebar drawer and table/card layout.
- Summarize security (JWT, RBAC, private GridFS, zero exposed secrets) and close.
