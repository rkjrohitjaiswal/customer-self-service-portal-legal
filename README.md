# Customer Self-Service Portal — Legal (Vanguard & Sterling LLP)

A full-stack MERN + TypeScript enterprise legal-tech portal enabling corporate clients to register, submit legal service requests with supporting documents, and track real-time counsel progress.

- **GitHub Repository**: https://github.com/rkjrohitjaiswal/customer-self-service-portal-legal
- **Live Application URL**: *(Set your deployed Netlify URL here after publishing `netlify.toml`)*

---

## Features
- **Client Authentication & RBAC**: JWT authentication, `bcryptjs` password hashing, Zustand session persistence, `ProtectedRoute` guards, and role-based access (`customer`, `attorney`, `admin`).
- **Executive Client Dashboard**: KPI cards (Total, Pending, In Progress, Completed), Recent Activity & Latest Updates, Practice Area breakdown, and Monthly Submission Volume powered by MongoDB aggregation pipelines.
- **Request Management**: Search, status filter, practice area filter, backend-driven pagination, and detailed matter view with loading, empty, and error-with-retry states.
- **4-Step Legal Request Form**: Step-by-step Zod validation, preserved state across steps, file type/size validation, and Review & Edit summary.
- **Request Status Timeline**: Visual timeline for `Submitted`, `Under Review`, `Assigned`, `In Progress`, `Awaiting Customer Information`, `Completed`, and `Rejected`.
- **Private Document Storage**: Supporting documents stored privately in MongoDB GridFS and served exclusively via authenticated, ownership-verified downloads.

## Architecture & Technology Stack
- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Zustand, Axios, React Hook Form + Zod, Lucide React.
- **Backend (`backend/`)**: Node.js, Express.js, TypeScript, Mongoose (MongoDB Atlas + GridFS), `serverless-http` (Netlify Functions), JWT, bcryptjs, Multer (`memoryStorage`), Zod.
- **Testing**: Vitest, React Testing Library, Supertest, `mongodb-memory-server`.

## Local Installation & Environment Setup

### Prerequisites
- Node.js `>= 20`
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Centralized Root `.env`
All environment variables live in a single root `.env` file:
```bash
cp .env.example .env
```
Configure `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `MAX_FILE_SIZE_MB`, and `VITE_API_BASE_URL=http://localhost:5000/api`. Backend secrets are never exposed to the Vite browser bundle (`envPrefix: 'VITE_'`).

### 2. Run Locally
```bash
# Terminal 1 — Backend
cd backend
npm install
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

## Testing Commands
```bash
# Backend typecheck, API/aggregation tests, and build
cd backend
npm run typecheck
npm test
npm run build

# Frontend typecheck, component tests, and build
cd frontend
npm run typecheck
npm test
npm run build
```

## Documentation
- [API Integration](docs/API_INTEGRATION.md)
- [MongoDB Aggregation Report](docs/AGGREGATION_REPORT.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Video Walkthrough Script](docs/VIDEO_WALKTHROUGH_SCRIPT.md)
- [Final Audit Report](FINAL_AUDIT_REPORT.md)
- [Submission Ready Report](SUBMISSION_READY_REPORT.md)

## Screenshots
*(Capture screenshots of Login, Dashboard, New Legal Request, My Requests, and Request Detail Timeline from the live deployed preview before final submission.)*
