const request = require('supertest');
const app = require('../src/app');

describe('Authentication, Token Rotation & RBAC', () => {
  const couplePayload = {
    name: 'Diya Kapoor',
    email: 'diya@example.com',
    password: 'Password123',
    role: 'COUPLE',
  };

  const vendorPayload = {
    name: 'Arjun Studio',
    email: 'arjun@example.com',
    password: 'Password123',
    role: 'VENDOR',
  };

  it('registers, logs in, verifies /me, and rotates refresh tokens', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send(couplePayload);
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe('diya@example.com');
    expect(regRes.body.data.user.passwordHash).toBeUndefined();
    expect(regRes.body.data.accessToken).toBeTruthy();

    const firstRefresh = regRes.body.data.refreshToken;
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefresh });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).not.toBe(firstRefresh);

    // Reusing old refresh token must fail and revoke tokens
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefresh });
    expect(reuseRes.status).toBe(401);

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('diya@example.com');
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/v1/weddings/dashboard');
    expect(res.status).toBe(401);
  });

  it('blocks vendors and couples from accessing admin endpoints', async () => {
    const vendorReg = await request(app).post('/api/v1/auth/register').send(vendorPayload);
    const vendorToken = vendorReg.body.data.accessToken;

    const adminRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${vendorToken}`);
    expect(adminRes.status).toBe(403);
  });

  it('supports email verification and password reset flow', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send(couplePayload);
    const verifyToken = regRes.body.data.verificationTokenPreview;
    expect(verifyToken).toBeTruthy();

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.isEmailVerified).toBe(true);

    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'diya@example.com' });
    expect(forgotRes.status).toBe(200);
    const resetToken = forgotRes.body.data.resetTokenPreview;

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, password: 'NewPassword99' });
    expect(resetRes.status).toBe(200);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'diya@example.com', password: 'NewPassword99' });
    expect(loginRes.status).toBe(200);
  });
});
