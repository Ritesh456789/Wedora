const request = require('supertest');
const app = require('../src/app');

const registerAndGetToken = async (user) => {
  const res = await request(app).post('/api/v1/auth/register').send(user);
  return { token: res.body.data.accessToken, user: res.body.data.user };
};

describe('Wedding Isolation, Budget, Guests/RSVP, Uploads & Payments', () => {
  it('prevents couples from accessing another couple’s private wedding and hides private guest list on public invite', async () => {
    const c1 = await registerAndGetToken({
      name: 'Riya & Kabir',
      email: 'riya@wedora.test',
      password: 'Password123',
      role: 'COUPLE',
    });
    const c2 = await registerAndGetToken({
      name: 'Tara & Neil',
      email: 'tara@wedora.test',
      password: 'Password123',
      role: 'COUPLE',
    });

    const w1Res = await request(app)
      .put('/api/v1/weddings/me')
      .set('Authorization', `Bearer ${c1.token}`)
      .send({
        partnerOneName: 'Riya',
        partnerTwoName: 'Kabir',
        weddingDate: '2027-03-20',
        city: 'Jaipur',
        totalBudget: 2000000,
      });
    const w1 = w1Res.body.data.wedding;

    // Couple 2 cannot access Couple 1's wedding events/guests
    const hijackGuests = await request(app)
      .get(`/api/v1/guests?weddingId=${w1._id}`)
      .set('Authorization', `Bearer ${c2.token}`);
    expect(hijackGuests.status).toBe(403);

    // Couple 1 adds a private guest & expense
    const guestRes = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${c1.token}`)
      .send({
        fullName: 'Secret VIP Guest',
        email: 'vip@private.com',
        phone: '+91 99999 88888',
        group: 'VIP',
      });
    expect(guestRes.status).toBe(201);

    await request(app)
      .post('/api/v1/budget/expenses')
      .set('Authorization', `Bearer ${c1.token}`)
      .send({
        title: 'Jaipur Palace Advance',
        category: 'Venue',
        estimatedAmount: 500000,
        paidAmount: 200000,
      })
      .expect(201);

    const budgetRes = await request(app)
      .get('/api/v1/budget')
      .set('Authorization', `Bearer ${c1.token}`);
    expect(budgetRes.status).toBe(200);
    expect(budgetRes.body.data.summary.totalPaid).toBe(200000);
    expect(budgetRes.body.data.summary.remainingBudget).toBe(1800000);

    // Public invitation endpoint returns wedding info but NEVER exposes private guest list
    const inviteRes = await request(app).get(`/api/v1/invitations/public/${w1.slug}`);
    expect(inviteRes.status).toBe(200);
    expect(inviteRes.body.data.guests).toBeUndefined();
    expect(JSON.stringify(inviteRes.body)).not.toContain('vip@private.com');
  });

  it('rejects invalid file uploads and invalid payment webhook callbacks', async () => {
    const vendor = await registerAndGetToken({
      name: 'Upload Tester',
      email: 'upload@wedora.test',
      password: 'Password123',
      role: 'VENDOR',
    });

    await request(app)
      .put('/api/v1/vendors/me/profile')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({
        businessName: 'Test Florist',
        category: 'Decorators',
        city: 'Mumbai',
        description: 'Testing image upload validation.',
        startingPrice: 50000,
      });

    // Attempt to upload a non-image text buffer
    const badUpload = await request(app)
      .post('/api/v1/vendors/me/cover')
      .set('Authorization', `Bearer ${vendor.token}`)
      .attach('image', Buffer.from('not-an-image'), {
        filename: 'exploit.txt',
        contentType: 'text/plain',
      });
    expect(badUpload.status).toBe(400);

    // Invalid Razorpay webhook callback must be rejected
    const badWebhook = await request(app)
      .post('/api/v1/payments/webhook/razorpay')
      .set('x-razorpay-signature', 'forged_sig')
      .send({ payload: {} });
    expect(badWebhook.status).toBe(401);
  });
});
