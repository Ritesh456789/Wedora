# Wedora REST API Documentation

Base URL: `/api/v1`

All responses follow a consistent JSON structure:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "data": {}
}
```

## 1. Authentication (`/auth`)
- `POST /auth/register` — Register `COUPLE`, `VENDOR`, or `PLANNER` (public signup forbids `ADMIN`).
- `POST /auth/login` — Authenticate and receive JWT access token + HttpOnly refresh cookie.
- `POST /auth/google` — Verify Google OAuth ID token (requires `GOOGLE_CLIENT_ID`).
- `POST /auth/refresh` — Rotate refresh token and issue new access token.
- `POST /auth/logout` — Revoke current refresh session.
- `POST /auth/verify-email` — Verify email via token.
- `POST /auth/forgot-password` — Request password reset token.
- `POST /auth/reset-password` — Reset password using token.
- `GET /auth/me` — Get current authenticated user profile.
- `PATCH /auth/me` — Update current user profile.

## 2. Vendor Marketplace & Studio (`/vendors`, `/wishlist`)
- `GET /vendors/categories` — List active vendor categories.
- `GET /vendors` — Search & filter (`q`, `city`, `category`, `minPrice`, `maxPrice`, `minRating`, `date`, `verifiedOnly`, `sort`, `page`, `limit`).
- `GET /vendors/:idOrSlug` — Full vendor detail, active packages, approved reviews, blocked dates.
- `GET /vendors/me/profile` (`VENDOR`) — Get own vendor profile & packages.
- `PUT /vendors/me/profile` (`VENDOR`) — Create/update vendor business profile.
- `POST /vendors/me/cover` (`VENDOR`) — Upload cover image (`multipart/form-data`, `image`).
- `POST /vendors/me/portfolio` (`VENDOR`) — Upload portfolio image.
- `DELETE /vendors/me/portfolio/:imageId` (`VENDOR`) — Remove portfolio image.
- `POST /vendors/me/packages` / `PATCH /vendors/me/packages/:packageId` / `DELETE /vendors/me/packages/:packageId` (`VENDOR`).
- `GET /vendors/me/availability` / `PUT /vendors/me/availability` (`VENDOR`) — Block/unblock dates or override daily capacity.
- `GET /vendors/me/analytics` (`VENDOR`) — Earnings, booking counts, and payment history.
- `GET /wishlist` / `POST /wishlist` / `DELETE /wishlist/:vendorId` (`COUPLE`, `PLANNER`).

## 3. Weddings & Couple Dashboard (`/weddings`)
- `GET /weddings/me` (`COUPLE`) — Fetch own wedding profile and assigned planners.
- `PUT /weddings/me` (`COUPLE`) — Create/update wedding profile (auto-initializes Budget & Invitation).
- `POST /weddings/me/cover` (`COUPLE`) — Upload wedding cover image.
- `GET /weddings/dashboard` (`COUPLE`) — Real-time metrics aggregated from MongoDB.
- `POST /weddings/:weddingId/planners` / `DELETE /weddings/:weddingId/planners/:plannerUserId` (`COUPLE`, `ADMIN`).

## 4. Bookings & Payments (`/bookings`, `/payments`)
- `GET /bookings` — Scoped list for Couple, Vendor, Planner, or Admin.
- `POST /bookings` (`COUPLE`) — Create booking request after verifying vendor date availability.
- `PATCH /bookings/:bookingId/status` — Role-enforced transitions (`PENDING` -> `ACCEPTED`/`REJECTED`/`CANCELLED` -> `CONFIRMED` -> `COMPLETED`).
- `GET /payments` — Payment history.
- `POST /payments/initiate` (`COUPLE`) — Create advance/balance payment order.
- `POST /payments/confirm-simulated` (`COUPLE`) — Confirm simulated MVP payment.
- `POST /payments/webhook/razorpay` — HMAC-SHA256 verified Razorpay webhook endpoint.

## 5. Budget, Guests, Events, Tasks (`/budget`, `/guests`, `/events`, `/tasks`)
- `GET /budget`, `PUT /budget`, `POST /budget/expenses`, `PATCH /budget/expenses/:id`, `DELETE /budget/expenses/:id`
- `GET /guests`, `POST /guests`, `POST /guests/import-csv`, `PATCH /guests/:id`, `DELETE /guests/:id`
- `GET /events`, `POST /events`, `PATCH /events/:id`, `DELETE /events/:id`
- `GET /tasks`, `POST /tasks`, `PATCH /tasks/:id`, `DELETE /tasks/:id`

## 6. Invitations, Reviews, Notifications, Planner, Admin
- `GET /invitations/me`, `PUT /invitations/me`, `POST /invitations/me/photos`, `DELETE /invitations/me/photos/:id`
- `GET /invitations/public/:slug`, `POST /invitations/public/:slug/rsvp`
- `GET /invitations/guest-rsvp/:token`, `POST /invitations/guest-rsvp/:token`
- `GET /reviews/vendor/:vendorId`, `POST /reviews`, `POST /reviews/:id/respond`, `POST /reviews/:id/report`
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- `GET /planner/dashboard`, `GET /planner/weddings/:weddingId`
- `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/:id/suspend`, `GET /admin/vendors`, `PATCH /admin/vendors/:id/verify`, `GET /admin/bookings`, `GET /admin/payments`, `GET /admin/reviews`, `PATCH /admin/reviews/:id/moderate`, `GET /admin/categories`, `POST /admin/categories`
