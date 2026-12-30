# Customer Self-Service Portal — Legal (Vanguard & Sterling LLP)

A full-stack MERN + TypeScript enterprise legal-tech portal enabling corporate clients to submit legal service requests, upload supporting documents, and track real-time counsel progress.

## Architecture

- **Frontend** (`frontend/`): React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Zustand, Axios, React Hook Form + Zod, Lucide React.
- **Backend** (`backend/`): Node.js, Express.js, TypeScript, Mongoose (MongoDB Atlas), JWT authentication, bcrypt password hashing, Multer file uploads, Zod validation.
- **Reporting**: All dashboard summaries, status breakdowns, monthly volumes, and category analytics are computed via MongoDB Aggregation Pipelines (`$match`, `$group`, `$project`, `$sort`, `$lookup`, `$facet`).

## Local Development Setup

### Prerequisites
- Node.js `>= 20`
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Environment Configuration (Single Root `.env`)
All environment variables are centralized in the project root:
```bash
cp .env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, CORS_ORIGIN, and VITE_API_BASE_URL
```
- **Backend** reads the root `.env` automatically regardless of working directory.
- **Frontend (Vite)** reads from `envDir: '..'` and only exposes variables prefixed with `VITE_` (such as `VITE_API_BASE_URL`). Backend secrets (`MONGODB_URI`, `JWT_SECRET`) are never exposed to the browser bundle.

### 2. Backend Setup
```bash
cd backend
npm install
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## Running Tests & Builds

### Backend (Vitest + Supertest + mongodb-memory-server)
```bash
cd backend
npm run typecheck
npm test
npm run build
```

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm run typecheck
npm test
npm run build
```

## Deployment

### 1. Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster and database user with read/write permissions on `legal_portal`.
2. Configure Network Access to allow connections from your Render outbound IPs (or `0.0.0.0/0` with strong credentials).
3. Copy the SRV connection string (`mongodb+srv://...`) for `MONGODB_URI`.

### 2. Backend (Netlify Functions)
1. Push the repository to GitHub and import it in **Netlify** (**Add new site → Import an existing project**).
2. Netlify reads [netlify.toml](netlify.toml):
   - Build command: `cd backend && npm install && npm run build`
   - Functions directory: `backend/netlify/functions` (`esbuild` bundler)
   - Redirects: `/api/*` → `/.netlify/functions/api/:splat` (`200`)
3. Configure Environment Variables in **Site configuration → Environment variables**:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-srv-uri>`
   - `JWT_SECRET=<strong-256-bit-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `MAX_FILE_SIZE_MB=5`
4. Uploaded legal documents are stored privately in **MongoDB GridFS** (`legalDocuments` bucket) and served exclusively via the authenticated `GET /api/requests/:id/documents/:fileName` endpoint.
5. Verify `https://<your-netlify-site>.netlify.app/api/health` returns `200 {"status":"ok","service":"legal-portal-api"}`.

### 3. Frontend (Vercel)
1. Import the GitHub repository in Vercel and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Set Environment Variable:
   - `VITE_API_BASE_URL=https://<your-netlify-site>.netlify.app/api`
4. `frontend/vercel.json` handles SPA client-side routing rewrites (`/(.*) -> /index.html`).
5. After Vercel deploys, set `CORS_ORIGIN` on Netlify to your production Vercel URL and trigger a redeploy.
