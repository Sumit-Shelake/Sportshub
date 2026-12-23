import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../server';

describe('🌐 SportsHub API Endpoints', () => {
  it('GET /api/health should return 200 with service status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.service).toContain('SportsHub API');
  });

  it('GET /api/unknown-endpoint should return 404 from Centralized Handler', async () => {
    const res = await request(app).get('/api/this-does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.status).toBe('fail');
    expect(res.body.message).toContain('Cannot find endpoint');
  });

  it('POST /api/auth/register should fail with 400 when invalid email is provided', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Athlete',
        email: 'invalid-email-format',
        password: 'short',
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
    expect(res.body.errors).toBeDefined();
  });
});