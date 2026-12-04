# Malabar Counter — Technical Architecture & Stack Guide

Detailed engineering reference covering the **tech stack**, **system architecture**, **database design**, **API endpoints**, **frontend state & accessibility patterns**, and **deployment topology** for Malabar Counter.

---

## 1. Tech Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| **Frontend Framework** | React + React DOM | `^19.0.0` |
| **Routing** | React Router DOM | `^7.1.3` (`BrowserRouter`, route-level views) |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^6.0.7` (`vite build` → `dist/`) |
| **Styling & Design System** | Tailwind CSS v4 (`@tailwindcss/vite`) | `^4.0.0`, strict 4-color Gothic Noir palette |
| **Typography (Self-Hosted)** | `@fontsource/archivo`, `@fontsource/public-sans`, `@fontsource/jetbrains-mono` | `^5.1.1` (zero external font CDN requests) |
| **Icons** | `lucide-react` | `^0.469.0` |
| **Backend Runtime & API** | Node.js (ESM) + Express | `^4.21.2` |
| **Database & ODM** | MongoDB Atlas + Mongoose | `^8.9.5` (explicitly targeting database `food`, collection `menu_data`) |
| **Authentication & Hashing** | `jsonwebtoken` + `bcryptjs` | `^9.0.2` / `^2.4.3` (7-day JWTs, bcrypt cost 10 passwords, cost 8 OTPs) |
| **Email & OTP Verification** | `nodemailer` + Node `node:dns/promises` | Real domain MX verification + Gmail/SMTP 6-digit OTPs |
| **Backend Testing** | `node --test` + `supertest` + `mongodb-memory-server` | `^7.0.0` / `^10.1.4` |
| **Hosting** | Vercel (Frontend SPA + Serverless Backend) / Render (`render.yaml`) | CORS-enabled API + SPA rewrites |

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  Browser["Browser (React 19 SPA)"] -->|HTTPS JSON + Bearer JWT| API["Express API (Vercel Serverless / Node)"]
  API -->|CORS Preflight & Origin Check| CORS["CORS Middleware"]
  CORS -->|Public Menu| MenuRoutes["/api/menu"]
  CORS -->|Auth & Profile| AuthRoutes["/api/auth"]
  CORS -->|Orders & Status| OrderRoutes["/api/orders"]
  AuthRoutes -->|DNS MX Check| DNS["emailValidator (dns.resolveMx)"]
  AuthRoutes -->|6-Digit OTP| Mailer["Nodemailer (Gmail SMTP)"]
  MenuRoutes -->|Mongoose ODM| Atlas["MongoDB Atlas (db: food)"]
  AuthRoutes -->|Mongoose ODM| Atlas
  OrderRoutes -->|Mongoose ODM| Atlas
```

### Dual Deployment Runtime (Persistent Server + Serverless)
- **Local / Render (`backend/src/server.js`)**: Connects via `connectDB()`, binds `app.listen(PORT)` as a persistent HTTP server.
- **Vercel Serverless (`backend/api/index.js` + `backend/vercel.json`)**:
  - `vercel.json` rewrites `/(.*)` to `/api/index.js`.
  - `api/index.js` calls `await connectDB()` and awaits Express response `finish`/`close` events inside a Promise so Vercel never freezes an execution context prematurely.
  - `src/config/db.js` caches `globalThis.__malabarMongoose` across warm invocations and resets the cached promise if `mongoose.connection.readyState` drops (`!== 1 && !== 2`) after a container freeze.

---

## 3. Backend Structure (`backend/`)

### 3.1 Database Collections (`food` database)
1. **`menu_data` (`MenuItem.js`)**
   - Bound explicitly via `{ collection: 'menu_data' }`.
   - Fields: `name` (2–80 chars), `description` (5–320 chars), `price` (₹1–₹10,000), `category` (`Tiffin & Starters`, `Coastal Mains`, `Breads & Rice`, `Drinks & Sweets`), `dietary` (`veg` | `non-veg`), `imageUrl`, `isAvailable`, `featured`, `prepTimeMinutes` (1–180).
2. **`users` (`User.js`)**
   - Fields: `name`, `email` (unique, lowercase), `passwordHash`, `role` (`customer` | `staff`, default `customer`), `isVerified` (`Boolean`, default `false`).
3. **`otp_codes` (`OtpCode.js`)**
   - Fields: `email`, `purpose` (`register` | `reset`), `codeHash` (bcrypt-hashed 6-digit OTP), `attempts` (max 5), `expiresAt` (MongoDB TTL index `{ expires: 0 }`, 10-minute lifetime).
4. **`orders` (`Order.js`)**
   - Fields: `user` (ref `User`), `customerName`, `items` (`[{ menuItem, name, price, quantity }]`), `totalAmount` (computed server-side from live `menu_data` prices), `status` (`placed` → `preparing` → `ready` → `completed`), `notes` (max 250 chars).

### 3.2 Authentication, Email Verification & Security
- **Real Email Validation (`src/utils/emailValidator.js`)**: Checks syntax, rejects known disposable/placeholder domains (e.g. `mailinator.com`, `tempmail.com`, `example.com`), and performs live DNS MX record lookup (`dns.resolveMx(domain)`).
- **Password Policy (`authRoutes.js`)**: Requires at least 6 characters containing at least one letter and one number.
- **Nodemailer OTP (`src/utils/mailer.js`)**: Sends HTML + plain-text 6-digit OTP emails via configured SMTP (`SMTP_SERVICE` / `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`), falling back to `nodemailer`'s `jsonTransport` in local dev/test when SMTP credentials are absent.
- **Role Separation (`src/middleware/auth.js`)**:
  - Public `/api/auth/register` hard-locks `role: 'customer'` regardless of payload.
  - `STAFF_EMAIL` (configured in `.env`) is seeded as verified `staff` via `npm run seed` and also granted `role: 'staff'` if verified via OTP.
  - `requireAuth` verifies the JWT and reloads the user from MongoDB; `requireStaff` blocks non-staff requests with `403`.

### 3.3 REST API Reference

| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /` | Public | API root status & `/api/health` pointer |
| `GET /api/health` | Public | Returns service health, `database: "food"`, `collection: "menu_data"`, and `mongoState` |
| `POST /api/auth/register` | Public | Validates real email & password, creates unverified customer, sends 6-digit OTP |
| `POST /api/auth/verify-otp` | Public | Verifies 6-digit registration OTP, activates account, returns JWT + user |
| `POST /api/auth/resend-otp` | Public | Re-issues a fresh 6-digit OTP (`register` or `reset`) |
| `POST /api/auth/forgot-password` | Public | Sends a 6-digit password-reset OTP to a registered email |
| `POST /api/auth/reset-password` | Public | Verifies reset OTP and updates password hash |
| `POST /api/auth/login` | Public | Authenticates verified user and returns 7-day JWT |
| `GET /api/auth/me` | `requireAuth` | Restores current user session from JWT |
| `PATCH /api/auth/profile` | `requireAuth` | Updates display name and/or changes password (verifies current password) |
| `DELETE /api/auth/account` | `requireAuth` | Verifies current password and permanently deletes user account |
| `GET /api/menu` | Public | Lists dishes with optional `category`, `dietary`, `q`, and `includeUnavailable` filters + counts |
| `GET /api/menu/:id` | Public | Returns a single dish document |
| `POST /api/menu` | `requireStaff` | Inserts a new dish into `food.menu_data` |
| `PATCH /api/menu/:id` | `requireStaff` | Updates dish fields or storefront availability |
| `DELETE /api/menu/:id` | `requireStaff` | Removes a dish from `food.menu_data` |
| `GET /api/orders` | `requireAuth` | Diners see their own tickets; staff sees all incoming orders (up to 50 recent) |
| `POST /api/orders` | `requireAuth` | Validates available dishes, computes server-side `totalAmount`, creates ticket |
| `PATCH /api/orders/:id/status` | `requireStaff` | Advances or overrides order status (`placed` / `preparing` / `ready` / `completed`) |

---

## 4. Frontend Structure (`frontend/`)

### 4.1 Routing & Shell (`src/App.jsx`)
- **Routes**:
  - `/` → `StorefrontPage` (Hero Featured Pass, unified `#menu-board` search/dietary/category bar, 3-column dish grid)
  - `/login` & `/register` → `AuthPage` (Sign In, Register + Confirm Password + OTP verification, Forgot/Reset Password)
  - `/orders` → `OrdersPage` (Diner ticket history + 4-stage `aria-current="step"` progress tracker; Staff Kitchen Order Queue with 20s polling)
  - `/staff/menu` → `StaffMenuPage` (Staff Menu Console with full CRUD, availability toggles, live preview drawer, and Undo Delete)
- **App Shell**: Route-aware skip link (`#menu-board` on `/`, `#main-content` elsewhere), transient session reconnect banner (`Retry` / `Dismiss`), sticky mobile Order Ticket bar scoped to `/`, and role-aware footer.

### 4.2 State Management (`src/context/`)
- **`AuthContext.jsx`**:
  - Persists JWT in `localStorage` (`malabar_counter_token`).
  - Only clears the token on `401`/`403` responses; on transient network/cold-start errors, retains the token and surfaces `authNotice` with `retrySession()`.
  - Exposes `saveSession`, `updateUser`, and `logout`.
- **`CartContext.jsx`**:
  - Persists selected items (`malabar_counter_ticket`) and kitchen note (`malabar_counter_note`) in `localStorage` with `try/catch` storage-quota guards.
  - Enforces a 50-per-dish cap, announces updates via `aria-live="polite"`, and supports one-click Undo for item removal and ticket clearing.

### 4.3 Shared Components & Accessibility (`src/components/`, `src/hooks/`)
- **`useAccessibleDialog.js`**: Provides `Escape`-to-close, initial focus entry, bidirectional `Tab` / `Shift+Tab` trapping inside `[role="dialog"]`, `document.body.style.overflow = 'hidden'` scroll locking, and focus restoration without stealing focus during input re-renders.
- **`ConfirmDialog.jsx`**: Accessible `role="alertdialog"` modal protecting all high-impact/irreversible actions:
  - Checkout submission (`Send Order`) & `Clear Ticket` (`OrderTicketDrawer`)
  - `Log Out` & `Delete Account` (`ProfileDrawer`)
  - `Delete Dish` & `Discard Unsaved Changes` (`StaffMenuPage`)
- **`ProfileDrawer.jsx`**: Slide-over **Account & Profile** drawer opened by clicking the signed-in user's name in `Navbar`, supporting quick route links, Edit Name, Change Password (with Confirm New Password), Logout, and Password-Confirmed Account Deletion.
- **`DishCard.jsx`**: Uses `ResizeObserver` to detect real 2-line description clamping (`Read full details`), renders geometric `DietaryBadge` (`veg` vs inverted `#5C4E4E` `non-veg`), and enforces `min-h-[44px]` touch targets.

### 4.4 Gothic Noir Design System (`src/index.css`, `DESIGN.md`)
Strict 4-color palette with zero external hues or drop shadows:
- **`#D1D0D0` (Ash Stone)**: Primary canvas, dish cards, dark-button text
- **`#988686` (Mauve Taupe)**: Filter toolbar, steppers, drawers, footer
- **`#000000` (Pitch Black)**: Primary ink, focal CTAs, borders, active pills
- **`#5C4E4E` (Smoked Umber)**: Textured hero/headers (`.noir-texture`), structural borders, inverted `NON-VEG` badges, secondary text on `#D1D0D0`

---

## 5. Verification & Testing
- **Backend Integration Suite (`backend/tests/api.test.js`)**: Runs against `MongoMemoryServer` (`dbName: 'food'`), verifying `/api/health`, public menu filtering, disposable-email rejection, Nodemailer OTP registration & login, profile editing, server-side order total computation, and staff `food.menu_data` CRUD.
- **Frontend Production Build (`npm run build`)**: Bundles React 19, Tailwind CSS v4, and self-hosted `@fontsource` fonts into `frontend/dist/`.
