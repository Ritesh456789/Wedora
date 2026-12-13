# Wedora Deployment Guide (Free-Tier Production Ready)

## 1. MongoDB Atlas (Free Tier M0)
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user and allow network access from your Render service IPs (or `0.0.0.0/0` with strong credentials).
3. Copy the connection string into `MONGODB_URI`.

## 2. Cloudinary (Free Tier)
1. Create a free Cloudinary account.
2. Copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` into the backend environment variables.
3. Without these values, Wedora automatically falls back to storing uploads in `server/uploads/` for local development.

## 3. Backend Deployment on Render (Free Web Service)
1. Connect your repository to Render and select Root Directory: `server`.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `CLIENT_URL=https://your-wedora-frontend.vercel.app`
   - `MONGODB_URI=<atlas-connection-string>`
   - `JWT_ACCESS_SECRET=<64-char-random-secret>`
   - `JWT_REFRESH_SECRET=<64-char-random-secret>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `GOOGLE_CLIENT_ID`

## 4. Frontend Deployment on Vercel (Free Hobby Tier)
1. Import the repository into Vercel and set Root Directory to `client`.
2. Framework Preset: `Vite`.
3. Build Command: `npm run build`, Output Directory: `dist`.
4. Add SPA rewrite rule in `client/vercel.json` if needed (included below).
5. Set Environment Variables:
   - `VITE_API_URL=https://your-wedora-api.onrender.com/api/v1`
   - `VITE_SOCKET_URL=https://your-wedora-api.onrender.com`
   - Optional: `VITE_GOOGLE_CLIENT_ID`

## 5. Seed Initial Data
Run once against your target MongoDB URI:
```bash
cd server
npm run seed
```
