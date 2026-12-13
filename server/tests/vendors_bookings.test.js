const request = require('supertest');
const app = require('../src/app');

const registerAndGetToken = async (user) => {
  const res = await request(app).post('/api/v1/auth/register').send(user);
  return { token: res.body.data.accessToken, user: res.body.data.user };
};

describe('Vendor Marketplace, Package Ownership & Booking Lifecycle', () => {
  it('prevents a vendor from modifying another vendor’s package', async () => {
    const v1 = await registerAndGetToken({
      name: 'Vendor One',
      email: 'v1@wedora.test',
      password: 'Password123',
      role: 'VENDOR',
    });
    const v2 = await registerAndGetToken({
      name: 'Vendor Two',
      email: 'v2@wedora.test',
      password: 'Password123',
      role: 'VENDOR',
    });

    await request(app)
      .put('/api/v1/vendors/me/profile')
      .set('Authorization', `Bearer ${v1.token}`)
      .send({
        businessName: 'Royal Lens Studio',
        category: 'Photographers',
        city: 'Udaipur',
        description: 'Luxury destination wedding photographers across Rajasthan.',
        startingPrice: 95000,
      });

    await request(app)
      .put('/api/v1/vendors/me/profile')
      .set('Authorization', `Bearer ${v2.token}`)
      .send({
        businessName: 'Jaipur Decor House',
        category: 'Decorators',
        city: 'Jaipur',
        description: 'Bespoke floral decor and mandap design studio.',
        startingPrice: 150000,
      });

    const pkgRes = await request(app)
      .post('/api/v1/vendors/me/packages')
      .set('Authorization', `Bearer ${v1.token}`)
      .send({
        title: 'Gold Photo Package',
        description: 'Two days of candid photography and heirloom album.',
        price: 120000,
        deliverables: ['Candid', 'Album'],
      });
    expect(pkgRes.status).toBe(201);
    const pkgId = pkgRes.body.data.package._id;

    // Vendor 2 attempts to modify Vendor 1's package
    const hijackRes = await request(app)
      .patch(`/api/v1/vendors/me/packages/${pkgId}`)
      .set('Authorization', `Bearer ${v2.token}`)
      .send({ price: 1000 });
    expect(hijackRes.status).toBe(403);
  });

  it('enforces valid booking transitions, prevents conflicting bookings, and restricts reviews to completed bookings', async () => {
    const vendorAuth = await registerAndGetToken({
      name: 'Palace Venue',
      email: 'palace@wedora.test',
      password: 'Password123',
      role: 'VENDOR',
    });
    const couple1 = await registerAndGetToken({
      name: 'Couple One',
      email: 'c1@wedora.test',
      password: 'Password123',
      role: 'COUPLE',
    });
    const couple2 = await registerAndGetToken({
      name: 'Couple Two',
      email: 'c2@wedora.test',
      password: 'Password123',
      role: 'COUPLE',
    });

    const vProfile = await request(app)
      .put('/api/v1/vendors/me/profile')
      .set('Authorization', `Bearer ${vendorAuth.token}`)
      .send({
        businessName: 'Lakeview Palace',
        category: 'Wedding Venues',
        city: 'Udaipur',
        description: 'Heritage palace courtyard ideal for royal weddings.',
        startingPrice: 350000,
        maxDailyBookings: 1,
      });
    const vendorId = vProfile.body.data.vendor._id;

    const pkgRes = await request(app)
      .post('/api/v1/vendors/me/packages')
      .set('Authorization', `Bearer ${vendorAuth.token}`)
      .send({
        title: 'Full Courtyard Buyout',
        description: 'Exclusive courtyard access for wedding ceremony.',
        price: 350000,
      });
    const packageId = pkgRes.body.data.package._id;

    // Create weddings for both couples
    await request(app)
      .put('/api/v1/weddings/me')
      .set('Authorization', `Bearer ${couple1.token}`)
      .send({
        partnerOneName: 'Asha',
        partnerTwoName: 'Dev',
        weddingDate: '2027-02-14',
        city: 'Udaipur',
      });
    await request(app)
      .put('/api/v1/weddings/me')
      .set('Authorization', `Bearer ${couple2.token}`)
      .send({
        partnerOneName: 'Neha',
        partnerTwoName: 'Karan',
        weddingDate: '2027-02-14',
        city: 'Udaipur',
      });

    // Marketplace search finds vendor
    const searchRes = await request(app).get('/api/v1/vendors?city=Udaipur&category=Wedding%20Venues');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.vendors.length).toBe(1);

    // Couple 1 requests booking
    const b1Res = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${couple1.token}`)
      .send({
        vendorId,
        packageId,
        eventDate: '2027-02-14',
        eventFunction: 'Wedding',
      });
    expect(b1Res.status).toBe(201);
    const b1Id = b1Res.body.data.booking._id;

    // Couple 1 cannot skip directly from PENDING to COMPLETED
    const invalidTrans = await request(app)
      .patch(`/api/v1/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${vendorAuth.token}`)
      .send({ status: 'COMPLETED' });
    expect(invalidTrans.status).toBe(400);

    // Vendor accepts, Couple 1 confirms
    await request(app)
      .patch(`/api/v1/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${vendorAuth.token}`)
      .send({ status: 'ACCEPTED' })
      .expect(200);

    await request(app)
      .patch(`/api/v1/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${couple1.token}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    // Conflicting booking on same date for maxDailyBookings=1 must be rejected!
    const conflictRes = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${couple2.token}`)
      .send({
        vendorId,
        packageId,
        eventDate: '2027-02-14',
        eventFunction: 'Wedding',
      });
    expect(conflictRes.status).toBe(409);

    // Review before COMPLETED must be rejected
    const earlyReview = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${couple1.token}`)
      .send({ bookingId: b1Id, rating: 5, comment: 'Amazing venue experience!' });
    expect(earlyReview.status).toBe(400);

    // Vendor marks COMPLETED -> review succeeds
    await request(app)
      .patch(`/api/v1/bookings/${b1Id}/status`)
      .set('Authorization', `Bearer ${vendorAuth.token}`)
      .send({ status: 'COMPLETED' })
      .expect(200);

    const okReview = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${couple1.token}`)
      .send({ bookingId: b1Id, rating: 5, comment: 'Unforgettable palace wedding venue!' });
    expect(okReview.status).toBe(201);
    expect(okReview.body.data.review.isVerifiedBooking).toBe(true);
  });
});
