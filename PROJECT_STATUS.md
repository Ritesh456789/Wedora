# Wedora – Project Status

## Current Phase
Phase 8 Complete — Full-Stack MERN Application Built, Tested & Documented.

## Completed Features
- **Phase 1**: Monorepo architecture (`client/`, `server/`, `docs/`), Tailwind CSS luxury design system (Ivory `#FAF7F2`, Champagne `#F3EDE4`, Gold `#B89155`, Burgundy `#6E2535`, Playfair Display & Inter), Express/MongoDB core, and responsive 13-section Landing Page.
- **Phase 2**: JWT authentication with refresh token rotation & reuse detection, bcryptjs hashing, email verification & password reset endpoints, Google OAuth interface, RBAC middleware (`COUPLE`, `VENDOR`, `PLANNER`, `ADMIN`), role-based onboarding, and `ProtectedRoute`.
- **Phase 3**: Vendor profiles, cover & portfolio image uploads (Cloudinary + local fallback), service packages, date availability & daily capacity limits, backend-powered marketplace search/filtering/sorting/pagination, wishlist, and side-by-side vendor comparison.
- **Phase 4**: Wedding profile with unique wedding code, Couple Dashboard with real MongoDB aggregations, booking lifecycle (`PENDING` -> `ACCEPTED` -> `CONFIRMED` -> `COMPLETED`) with date conflict prevention.
- **Phase 5**: INR Budget Planner with Recharts bar/pie charts and expense CRUD, Guest Management with search/pagination/CSV bulk import/unique RSVP links, Multi-function Events & Schedule (timeline + calendar views), and Task Management with planner assignment.
- **Phase 6**: Digital Wedding Invitations (`/wedding/:slug`, `/rsvp/:token`) with strict private guest data isolation, Socket.IO + in-app notifications, Nodemailer interface, and verified booking-gated reviews + vendor responses.
- **Phase 7**: Wedding Planner workspace (scoped to assigned weddings), Admin Control dashboard (analytics, vendor verification, user suspension, review moderation, categories), and Simulated Payment Gateway + Razorpay HMAC webhook abstraction.
- **Phase 8**: Jest + Supertest integration suite, Jest + React Testing Library UI suite, Vite production build verification, API & deployment documentation, and `seed.js` script.

## Known Limitations / External Credentials
- Live Google Sign-In, SMTP email delivery, Cloudinary CDN, and Razorpay live checkout require user-supplied credentials in `.env`; clean development fallbacks are active out of the box.

## Recent Fixes & Verification
- **VendorPackage Seed Validation Fix (`server/src/utils/seed.js`)**:
  - Inspected `VendorPackage` schema (`vendorId`, `title`, `description`, `price` required; `deliverables`, `durationHours`, `isPopular`, `isActive` defaults). Preserved all schema validations without relaxing required fields.
  - Added meaningful, non-empty `description` values to all 15 seeded packages across 8 vendors in `SEED_VENDORS`, and added `VendorAvailability.deleteMany({})` to the seed cleanup block for full idempotency across all 18 collections.
  - Executed `npm run seed` twice sequentially in `server/`: both runs exited with code 0 (`Wedora seed complete!`), confirming idempotency with `8` vendors, `15` packages, valid `ObjectId` vendor references, and zero validation errors.

- **MongoDB Atlas Configuration (`server/.env`, `server/src/config/db.js`, `server/src/utils/verifyDb.js`)**:
  - Configured `MONGODB_URI` in `server/.env` targeting the `wedora` database on MongoDB Atlas (credentials kept strictly in gitignored `server/.env`).
  - Updated `server/.env.example` with a placeholder Atlas URI and verified `.gitignore` ignores `.env` and `server/.env`.
  - Updated `connectDB` to reject placeholder/missing URIs cleanly and redact embedded credentials in any connection error logs (`redactCredentials`).
  - Added non-destructive `npm run db:verify` (`verifyDb.js`); running it with the placeholder password failed gracefully as expected without leaking credentials. Live Atlas connectivity remains **pending** until `<db_password>` is entered in `server/.env`.
  - Ran `cd server && npm test` (isolated via `MongoMemoryServer`, no Atlas data touched or deleted): **5/5 test suites passed, 13/13 tests passed** (`db_config.test.js`, `auth_rbac.test.js`, `vendors_bookings.test.js`, `wedding_modules.test.js`, `planner_admin_payments.test.js`).

- **Realistic Marketplace Vendors & Featured Photographers (`server/src/models/Vendor.js`, `server/src/controllers/vendorController.js`, `server/src/utils/seed.js`, `client/src/pages/LandingPage.jsx`)**:
  - Added `isFeatured` boolean index to `Vendor` schema and `?featured=true` filter + popularity sorting support in `listVendors`.
  - Added `Lucknow` to `INDIAN_CITIES` in backend constants and frontend formatters.
  - Replaced destructive `deleteMany()` calls in `seed.js` with non-destructive, idempotent `findOneAndUpdate(..., { upsert: true })` operations across all collections.
  - Seeded 13 realistic Indian wedding vendors (including 5 featured photographers across Mumbai, Udaipur, Lucknow, Jaipur, and Delhi NCR) and 20 packages into MongoDB Atlas `wedora`.
  - Updated `LandingPage` to query `/vendors?category=Photographers&featured=true&limit=6` and render Featured badges on homepage and marketplace cards, backed by 7 local editorial wedding image assets in `client/public/images/`.

- **Simplified Role Dashboards (`CoupleOverviewPage`, `VendorPortalPage`, `PlannerDashboardPage`, `AdminDashboardPage`, `DashboardLayout`)**:
  - Streamlined each dashboard overview to 3–4 essential summary cards, a Quick Actions bar, and focused upcoming/actionable items while keeping all secondary management views accessible via the responsive sidebar/mobile drawer.
  - Preserved all existing routes, RBAC permissions, APIs, and MongoDB schemas.

- **Streamlined Couple User Journey (`LoginPage`, `OnboardingPage`, `CoupleOverviewPage`, `coupleNav`, `DashboardLayout`, `WeddingProfilePage`)**:
  - Added wedding profile check on couple login (`GET /weddings/me`) and guard redirects so first-time couples go directly to `/onboarding` ("Set Up Your Wedding": Bride’s Name, Groom’s Name, Wedding Date, Wedding City, Optional Budget) and returning couples go straight to `/dashboard`.
  - Simplified `CoupleOverviewPage` to contain only: `"Welcome to Wedora ❤️"` / `"Your wedding journey starts here."`, dynamic wedding countdown (`Days to Go`), prominent `"Explore Vendors"` CTA, and `"My Bookings"` preview with `"View All"` link (or empty-state encouragement).
  - Simplified Couple sidebar & mobile bottom navigation to `Overview`, `My Wedding`, `Find Vendors`, `My Bookings`, plus `Settings` and `Logout` at the bottom, with Notifications via the header bell icon and secondary planning tools linked inside `My Wedding`.
  - Verified full 10-step E2E Couple journey in live browser (`http://localhost:5174`), plus frontend (`6/6` tests, Vite build) and backend (`13/13` tests) suites.

- **Production Deployment Readiness (`server/`, `client/`)**:
  - Added shared production-safe CORS helper (`server/src/config/cors.js`) supporting multi-origin `CLIENT_URL` / `CORS_ORIGINS` without hardcoding `localhost` in production, plus `GET /` and database-aware `GET /api/v1/health`.
  - Updated `SafeImage` (`client/src/components/common/SafeImage.jsx`) to resolve `/uploads/...` URLs against the configured backend origin when Cloudinary is not configured.
  - Verified `client/vercel.json` SPA rewrites, `vite build`, and all backend/frontend automated tests.

## Verification Commands
- `cd server && npm run db:verify`
- `cd server && npm run seed`
- `cd server && npm test`
- `cd client && npm test`
- `cd client && npm run build`
