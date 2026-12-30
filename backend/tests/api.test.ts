import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../src/app';
import { User } from '../src/models/User';
import { LegalRequest } from '../src/models/LegalRequest';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await LegalRequest.deleteMany({});
});

describe('Legal Portal API — Auth, Requests & Aggregations', () => {
  it('registers, logs in, fetches profile, and rejects unauthenticated requests', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Eleanor Vance',
      email: 'eleanor@vancecorp.com',
      password: 'Password123!',
      company: 'Vance Global Holdings'
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.token).toBeTruthy();
    expect(registerRes.body.user.email).toBe('eleanor@vancecorp.com');
    expect(registerRes.body.user.password).toBeUndefined();

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Eleanor Vance',
      email: 'eleanor@vancecorp.com',
      password: 'Password123!'
    });
    expect(dupRes.status).toBe(409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'eleanor@vancecorp.com',
      password: 'Password123!'
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'eleanor@vancecorp.com',
      password: 'WrongPassword'
    });
    expect(badLogin.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.company).toBe('Vance Global Holdings');

    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);
  });

  it('creates requests, supports search/status filter/pagination, and enforces RBAC on status updates', async () => {
    const customerRes = await request(app).post('/api/auth/register').send({
      name: 'Marcus Sterling',
      email: 'marcus@sterling.io',
      password: 'Password123!',
      company: 'Sterling Logistics'
    });
    const customerToken = customerRes.body.token as string;

    const attorney = await User.create({
      name: 'Claire Dubois, Esq.',
      email: 'claire@firm.com',
      password: 'Password123!',
      role: 'attorney'
    });
    const attorneyLogin = await request(app).post('/api/auth/login').send({
      email: attorney.email,
      password: 'Password123!'
    });
    const attorneyToken = attorneyLogin.body.token as string;

    const createRes1 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .field('title', 'Master Services Agreement Review')
      .field('category', 'Contract Review')
      .field(
        'description',
        'Review enterprise SaaS MSA liability caps and indemnification clauses.'
      )
      .field(
        'caseDetails',
        JSON.stringify({
          matterReference: 'MSA-2026-04',
          jurisdiction: 'Delaware',
          priority: 'High'
        })
      )
      .attach('documents', Buffer.from('%PDF-1.4 sample contract'), {
        filename: 'msa-draft.pdf',
        contentType: 'application/pdf'
      });

    expect(createRes1.status).toBe(201);
    expect(createRes1.body.request.status).toBe('Submitted');
    expect(createRes1.body.request.documents).toHaveLength(1);
    expect(createRes1.body.request.statusHistory).toHaveLength(1);

    const requestId = createRes1.body.request._id as string;

    await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Trademark Filing — Sterling Cloud',
        category: 'Intellectual Property',
        description: 'Prepare and file USPTO trademark application for wordmark.',
        caseDetails: { priority: 'Medium' }
      });

    // Customer cannot update status
    const forbiddenUpdate = await request(app)
      .patch(`/api/requests/${requestId}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        status: 'Under Review',
        description: 'Attempting unauthorized status change'
      });
    expect(forbiddenUpdate.status).toBe(403);

    // Attorney updates status
    const updateRes = await request(app)
      .patch(`/api/requests/${requestId}/status`)
      .set('Authorization', `Bearer ${attorneyToken}`)
      .send({
        status: 'In Progress',
        description: 'Assigned to senior commercial contracts counsel.',
        assignedTo: 'Claire Dubois, Esq.'
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.request.status).toBe('In Progress');
    expect(updateRes.body.request.statusHistory).toHaveLength(2);

    // Filter by status
    const filtered = await request(app)
      .get('/api/requests?status=In+Progress')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.pagination.total).toBe(1);

    // Search by title
    const searched = await request(app)
      .get('/api/requests?search=Trademark')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(searched.status).toBe(200);
    expect(searched.body.data).toHaveLength(1);
    expect(searched.body.data[0].title).toContain('Trademark');

    // Detail endpoint
    const detail = await request(app)
      .get(`/api/requests/${requestId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.request.assignedTo).toBe('Claire Dubois, Esq.');
  });

  it('computes dashboard summary and reports via MongoDB aggregation pipelines', async () => {
    const userA = await request(app).post('/api/auth/register').send({
      name: 'Client A',
      email: 'clienta@corp.com',
      password: 'Password123!'
    });
    const tokenA = userA.body.token as string;

    const userB = await request(app).post('/api/auth/register').send({
      name: 'Client B',
      email: 'clientb@corp.com',
      password: 'Password123!'
    });
    const tokenB = userB.body.token as string;

    await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Employment Handbook Audit',
        category: 'Employment & Labor',
        description: 'Annual compliance audit of multi-state employee handbook.'
      });

    const req2 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Series B Term Sheet Review',
        category: 'Corporate & M&A',
        description: 'Review investor term sheet and governance provisions.'
      });

    // Mark second request Completed directly in DB to verify aggregation buckets
    await LegalRequest.findByIdAndUpdate(req2.body.request._id, {
      status: 'Completed'
    });

    // Client B creates one request (must not leak into Client A summary)
    await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        title: 'Commercial Lease Negotiation',
        category: 'Real Estate',
        description: 'Negotiate HQ office lease renewal terms.'
      });

    const summaryRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.summary.totalRequests).toBe(2);
    expect(summaryRes.body.summary.pendingRequests).toBe(1);
    expect(summaryRes.body.summary.completedRequests).toBe(1);
    expect(summaryRes.body.recentActivity).toHaveLength(2);
    expect(summaryRes.body.categoryBreakdown).toHaveLength(2);

    const reportsRes = await request(app)
      .get('/api/dashboard/reports')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(reportsRes.status).toBe(200);
    expect(reportsRes.body.byCategory).toHaveLength(2);
    expect(reportsRes.body.byMonth).toHaveLength(1);
  });

  it('stores uploaded documents in GridFS and enforces ownership and RBAC on document downloads', async () => {
    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Owner Client',
      email: 'owner@corp.com',
      password: 'Password123!'
    });
    const ownerToken = ownerRes.body.token as string;

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Other Client',
      email: 'other@corp.com',
      password: 'Password123!'
    });
    const otherToken = otherRes.body.token as string;

    const attorney = await User.create({
      name: 'Counsel Reviewer',
      email: 'reviewer@firm.com',
      password: 'Password123!',
      role: 'attorney'
    });
    const attorneyLogin = await request(app).post('/api/auth/login').send({
      email: attorney.email,
      password: 'Password123!'
    });
    const attorneyToken = attorneyLogin.body.token as string;

    const pdfPayload = Buffer.from('%PDF-1.4 confidential legal exhibit');
    const createRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('title', 'Confidential M&A Exhibit')
      .field('category', 'Corporate & M&A')
      .field('description', 'Upload confidential due diligence exhibit for review.')
      .attach('documents', pdfPayload, {
        filename: 'exhibit-a.pdf',
        contentType: 'application/pdf'
      });

    expect(createRes.status).toBe(201);
    const createdReq = createRes.body.request;
    expect(createdReq.documents).toHaveLength(1);
    expect(createdReq.documents[0].gridFsId).toBeTruthy();
    expect(createdReq.documents[0].url).toContain(`/api/requests/${createdReq._id}/documents/`);

    const docUrl = createdReq.documents[0].url as string;

    // Unauthenticated download is blocked
    const unauthDownload = await request(app).get(docUrl);
    expect(unauthDownload.status).toBe(401);

    // Non-owner customer is blocked from both request detail and document download
    const otherDetail = await request(app)
      .get(`/api/requests/${createdReq._id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherDetail.status).toBe(403);

    const otherDownload = await request(app)
      .get(docUrl)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherDownload.status).toBe(403);

    // Owner customer can download
    const ownerDownload = await request(app)
      .get(docUrl)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerDownload.status).toBe(200);
    expect(ownerDownload.headers['content-type']).toContain('application/pdf');
    expect(Buffer.compare(ownerDownload.body, pdfPayload)).toBe(0);

    // Attorney can download
    const attorneyDownload = await request(app)
      .get(docUrl)
      .set('Authorization', `Bearer ${attorneyToken}`);
    expect(attorneyDownload.status).toBe(200);
    expect(Buffer.compare(attorneyDownload.body, pdfPayload)).toBe(0);
  });
});
