# Wedora — Complete Wedding & Event Management Platform

Wedora is a production-oriented MERN (MongoDB, Express.js, React, Node.js) SaaS wedding planning and vendor marketplace platform crafted for Indian weddings, cities, INR pricing, and multi-day functions (Haldi, Mehendi, Sangeet, Wedding, and Reception).

---

## Core Features

### For Couples
- **Wedding Profile & Countdown**: Create a dedicated wedding workspace with unique ID, date, city, venue, theme, and cover photography.
- **Vendor Discovery & Comparison**: Backend-powered search & filtering across 12 vendor categories, Indian cities, INR budget ranges, ratings, and live date availability, plus Wishlist and side-by-side comparison.
- **Conflict-Free Booking Workflow**: Request packages -> Vendor accepts/rejects -> Couple confirms -> Track booking lifecycle (`PENDING` -> `ACCEPTED` -> `CONFIRMED` -> `COMPLETED`).
- **Budget & Expense Planner**: INR budget targets, category allocations, expense CRUD, paid vs pending tracking, and Recharts visualizations.
- **Guest Management & Bulk CSV Import**: Manage guest groups, meal preferences, +1 headcounts, search/pagination, CSV upload, and unique tokenized RSVP links.
- **Events & Schedule**: Chronological timeline and date-grouped calendar views for Haldi, Mehendi, Sangeet, Wedding, Reception, and custom events.
- **Task Checklist**: Track deadlines, priorities, event linkage, and assign tasks to authorized wedding planners.
- **Digital Wedding Invitations**: Customizable public wedding page (`/wedding/:slug`) with story, schedule, Google Maps link, and public RSVP form without exposing private guest records.
- **Simulated Payments & Razorpay Abstraction**: Pay advances/balances with transaction history and webhook verification readiness.

### For Vendors
- Business profile, cover & portfolio image uploads (Cloudinary with local `/uploads` dev fallback).
- Service packages & pricing CRUD.
- Date availability & daily booking capacity management.
- Booking request acceptance/rejection, completion marking, review responses, and Recharts analytics.

### For Wedding Planners
- Access exclusively assigned weddings with scoped permissions.
- Track project completion progress, upcoming events, and assigned tasks.

### For Administrators
- Platform analytics (users, vendors, bookings, transaction volume).
- Vendor verification approvals/rejections, user suspension, review moderation, and category management.

---

## Technology Stack

- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Redux Toolkit, Axios, React Hook Form, Zod, Recharts, Lucide React, React Hot Toast, Socket.IO Client.
- **Backend**: Node.js, Express.js, MongoDB & Mongoose, JWT (Access + Rotating Refresh Tokens), bcryptjs, Multer, Cloudinary SDK, Nodemailer, Socket.IO, Zod, Helmet, CORS, express-rate-limit, express-mongo-sanitize.
- **Testing**: Jest, Supertest, MongoDB Memory Server, React Testing Library.

---

## Folder Structure

```text
wedora/
  client/
    public/images/         # Editorial wedding imagery assets
    src/
      components/          # Reusable UI, layout, modals, skeletons
      features/            # Navigation configs & domain helpers
      layouts/             # Responsive dashboard shell + mobile drawer + bottom nav
      pages/               # Public, Auth, Couple, Vendor, Planner, Admin pages
      routes/              # ProtectedRoute RBAC wrapper
      services/            # Axios client (auto refresh) & Socket.IO client
      store/               # Redux Toolkit slices (auth, notifications)
      utils/               # INR formatters, constants
      __tests__/           # Jest + React Testing Library specs
  server/
    src/
      config/              # Environment, MongoDB, Cloudinary setup
      controllers/         # HTTP handlers
      jobs/                # Scheduled task/event reminder checks
      middleware/          # Auth, RBAC, validation, upload, error handling
      models/              # 18 Mongoose schemas with indexes & validation
      routes/              # REST API routes (/api/v1/...)
      services/            # Business logic (auth, bookings, access, email, notifications)
      sockets/             # Socket.IO JWT auth & user room notifications
      utils/               # ApiError, ApiResponse, slugify, seed.js
      validators/          # Zod schemas
    tests/                 # Jest + Supertest integration test suites
  docs/
    API.md                 # REST API reference
    DEPLOYMENT.md          # Vercel, Render, Atlas, Cloudinary setup
```

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js v20+ (tested on v22.21.1)
- MongoDB 7.0+ local instance or MongoDB Atlas free-tier cluster

### 2. Backend Setup
```bash
cd server
cp .env.example .env
# Edit .env with your MONGODB_URI and strong JWT secrets
npm install
npm run seed    # Seeds demo users, 8 vendors, sample wedding, budget, guests, events, bookings
npm run dev     # Starts API on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd client
cp .env.example .env
npm install
npm run dev     # Starts Vite on http://localhost:5173
```

### 4. Demo Accounts (Seeded Password: `Wedora@2026`)
- **Couple**: `couple@wedora.in`
- **Vendor**: `venue@wedora.in` (also `photo@wedora.in`, `decor@wedora.in`, `caterer@wedora.in`, `makeup@wedora.in`, `mehendi@wedora.in`, `dj@wedora.in`)
- **Wedding Planner**: `planner@wedora.in`
- **Admin**: `admin@wedora.in`

---

## Testing

### Backend API & RBAC Suite (Jest + Supertest)
```bash
cd server
npm test
```

### Frontend Component Suite (Jest + React Testing Library)
```bash
cd client
npm test
```

---

## Documentation
- [API Documentation](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Project Status](PROJECT_STATUS.md)
