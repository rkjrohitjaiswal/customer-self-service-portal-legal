# Deployment Guide — Customer Self-Service Portal (Legal)

## Architecture Overview
- **Database**: MongoDB Atlas (data + GridFS `legalDocuments` bucket)
- **Full-Stack Hosting (Netlify)** or **Split Hosting (Netlify Functions + Vercel)**:
  - `netlify.toml` builds both `backend/` and `frontend/`, publishes `frontend/dist`, routes `/api/*` to `backend/netlify/functions/api.ts`, and falls back `/*` to `/index.html` for React Router.
  - `frontend/vercel.json` is also included if deploying the frontend separately on Vercel.

---

## 1. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster and database user with `readWrite` access to `legal_portal`.
2. Configure **Network Access** to allow serverless outbound connections (`0.0.0.0/0` with strong credentials).
3. Copy the SRV connection string (`mongodb+srv://...`).

## 2. Netlify Deployment (Frontend + Serverless API)
1. Import `https://github.com/rkjrohitjaiswal/customer-self-service-portal-legal` in Netlify (`main` branch).
2. Netlify automatically uses `netlify.toml`:
   - Build command: `cd backend && npm install && npm run build && cd ../frontend && npm install && npm run build`
   - Publish directory: `frontend/dist`
   - Functions directory: `backend/netlify/functions` (`esbuild`)
3. Set Environment Variables in Netlify:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-srv-uri>`
   - `JWT_SECRET=<strong-256-bit-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CORS_ORIGIN=https://<your-site>.netlify.app` (comma-separate if also using Vercel)
   - `MAX_FILE_SIZE_MB=5`
   - `VITE_API_BASE_URL=/api` (or `https://<your-site>.netlify.app/api`)
4. Verify `https://<your-site>.netlify.app/api/health` returns `200 {"status":"ok","service":"legal-portal-api"}`.

## 3. Optional Separate Vercel Frontend
1. Import the repo in Vercel with **Root Directory** = `frontend`.
2. Set `VITE_API_BASE_URL=https://<your-netlify-site>.netlify.app/api`.
3. Add the Vercel domain to `CORS_ORIGIN` in Netlify and redeploy.
