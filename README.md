# Malabar Counter — Restaurant MERN Application

Full-stack Restaurant MERN application built for **CSE 3395 (Web Application Projects with React)** targeting MongoDB database `food` and collection `menu_data`.

## Structure
- `backend/` — Node.js + Express + Mongoose API (`food.menu_data`, `users`, `orders`, JWT auth)
- `frontend/` — React (Vite) + Tailwind CSS v4 storefront, Order Ticket drawer, Auth, Orders, and Staff Menu Console

## Local Setup

1. **Backend environment (`backend/.env`):**
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/food
   MONGODB_DB=food
   JWT_SECRET=replace-with-a-long-random-secret
   CORS_ORIGIN=http://localhost:5173
   ```

2. **Seed sample `menu_data` and demo accounts:**
   ```bash
   npm run seed
   ```
   Demo credentials created by the seed script (also available via Quick-Fill on `/login`):
   - **Staff (`role: "staff"`):** `staff@malabarcounter.in` / `StaffPass@2026`
   - **Diner (`role: "customer"`):** `diner@malabarcounter.in` / `DinerPass@2026`

3. **Run backend and frontend in separate terminals:**
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

4. **Run backend API integration tests:**
   ```bash
   npm run test:backend
   ```

## Cloud Deployment

- **Database (MongoDB Atlas):** Create an Atlas cluster, create/use database `food` (`menu_data` collection), allow network access, and copy your `MONGODB_URI`.
- **Backend (Render):** Deploy `backend/` as a Web Service (or use `render.yaml`). Set `MONGODB_URI`, `MONGODB_DB=food`, `JWT_SECRET`, and `CORS_ORIGIN` (your Vercel URL). Run `npm run seed` once against Atlas if you want the 14 sample dishes populated.
- **Frontend (Vercel):** Import the repo with Root Directory set to `frontend`, Build Command `npm run build`, Output Directory `dist`, and environment variable `VITE_API_BASE_URL` pointing to your Render backend URL.

