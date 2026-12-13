const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

const registerUser = async (payload) => {
  const res = await request(app).post('/api/v1/auth/register').send(payload);
  return { token: res.body.data.accessToken, user: res.body.data.user };
};

describe('Planner Isolation, Admin Governance, CSV Guests & Simulated Payments', () => {
  it('enforces planner assignment boundaries and allows authorized planner access', async () => {
    const couple = await registerUser({
      name: 'Couple Auth',
      email: 'couple.p@wedora.test',
      password: 'Password123',
      role: 'COUPLE',
    });
    const plannerA = await registerUser({
      name: 'Planner A',
      email: 'planner.a@wedora.test',
      password: 'Password123',
      role: 'PLANNER',
    });
    const plannerB = await registerUser({
      name: 'Planner B',
      email: 'planner.b@wedora.test',
      password: 'Password123',
      role: 'PLANNER',
    });

    const wRes = await request(app)
      .put('/api/v1/weddings/me')
      .set('Authorization', `Bearer ${couple.token}`)
      .send({
        partnerOneName: 'Meera',
        partnerTwoName: 'Siddharth',
        weddingDate: '2027-05-10',
        city: 'Goa',
      });
    const weddingId = wRes.body.data.wedding._id;

    // Assign Planner A only
    await request(app)
      .post(`/api/v1/weddings/${weddingId}/planners`)
      .set('Authorization', `Bearer ${couple.token}`)
      .send({ plannerEmail: 'planner.a@wedora.test' })
      .expect(201);

    // Planner A can create task
    const taskRes = await request(app)
      .post(`/api/v1/tasks?weddingId=${weddingId}`)
      .set('Authorization', `Bearer ${plannerA.token}`)
      .send({ title: 'Book beach mandap lighting', priority: 'HIGH' });
    expect(taskRes.status).toBe(201);

    // Planner B is denied
    const deniedRes = await request(app)
      .get(`/api/v1/planner/weddings/${weddingId}`)
      .set('Authorization', `Bearer ${plannerB.token}`);
    expect(deniedRes.status).toBe(403);
  });

  it('supports admin vendor verification, category management, CSV guest import, and simulated payment', async () => {
    // Create Admin directly via model since public signup restricts ADMIN role
    const adminHash = await User.hashPassword('Password123');
    await User.create({
      name: 'Super Admin',
      email: 'admin@wedora.test',
      passwordHash: adminHash,
      role: 'ADMIN',
      isEmailVerified: true,
    });
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@wedora.test', password: 'Password123' });
    const adminToken = adminLogin.body.data.accessToken;

    const vendor = await registerUser({
      name: 'Decor Vendor',
      email: 'decor.v@wedora.test',
      password: 'Password123',
      role: 'VENDOR',
    });
    const couple = await registerUser({
      name: 'Pay Couple',
      email: 'pay.c@wedora.test',
      password: 'Password123',
      role: 'COUPLE',
    });

    const vRes = await request(app)
      .put('/api/v1/vendors/me/profile')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({
        businessName: 'Lotus Mandap Decor',
        category: 'Decorators',
        city: 'Jaipur',
        description: 'Luxury floral mandap and sangeet lighting studio.',
        startingPrice: 120000,
      });
    const vendorId = vRes.body.data.vendor._id;

    // Admin verifies vendor
    const verifyRes = await request(app)
      .patch(`/api/v1/admin/vendors/${vendorId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED', notes: 'Verified portfolio' });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.vendor.isVerified).toBe(true);

    // Admin adds category
    const catRes = await request(app)
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Choreographers', description: 'Sangeet dance choreographers' });
    expect(catRes.status).toBe(201);

    // Couple creates wedding, imports CSV guests, books & completes simulated payment
    await request(app)
      .put('/api/v1/weddings/me')
      .set('Authorization', `Bearer ${couple.token}`)
      .send({
        partnerOneName: 'Isha',
        partnerTwoName: 'Vihaan',
        weddingDate: '2027-06-15',
        city: 'Jaipur',
      });

    const csvBuffer = Buffer.from(
      'fullName,email,phone,group,mealPreference\nAmit Verma,amit@test.com,9811111111,Friends,Vegetarian\nNeha Joshi,neha@test.com,9822222222,VIP,Jain'
    );
    const csvRes = await request(app)
      .post('/api/v1/guests/import-csv')
      .set('Authorization', `Bearer ${couple.token}`)
      .attach('file', csvBuffer, { filename: 'guests.csv', contentType: 'text/csv' });
    expect(csvRes.status).toBe(201);
    expect(csvRes.body.data.importedCount).toBe(2);

    const pkgRes = await request(app)
      .post('/api/v1/vendors/me/packages')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({
        title: 'Royal Decor Package',
        description: 'Complete mandap and stage floral decor.',
        price: 200000,
      });
    const pkgId = pkgRes.body.data.package._id;

    const bkRes = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${couple.token}`)
      .send({ vendorId, packageId: pkgId, eventDate: '2027-06-15' });
    const bookingId = bkRes.body.data.booking._id;

    await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({ status: 'ACCEPTED' });

    const payInit = await request(app)
      .post('/api/v1/payments/initiate')
      .set('Authorization', `Bearer ${couple.token}`)
      .send({ bookingId, paymentType: 'ADVANCE', method: 'UPI' });
    expect(payInit.status).toBe(201);
    expect(payInit.body.data.payment.amount).toBe(50000);

    const payConfirm = await request(app)
      .post('/api/v1/payments/confirm-simulated')
      .set('Authorization', `Bearer ${couple.token}`)
      .send({ paymentId: payInit.body.data.payment._id, simulateOutcome: 'SUCCESS' });
    expect(payConfirm.status).toBe(200);
    expect(payConfirm.body.data.payment.status).toBe('SUCCEEDED');
  });
});
