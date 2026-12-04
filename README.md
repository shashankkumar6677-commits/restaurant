# Malabar Counter — Restaurant MERN Application

Full-stack Restaurant MERN application built for **CSE 3395 (Web Application Projects with React)** targeting MongoDB database `food` and collection `menu_data`.

## Folder Structure

```text
restaurant/
├── .gitignore
├── ARCHITECTURE.md                     # Detailed tech stack & structural architecture guide
├── DESIGN.md
├── PRODUCT.md
├── README.md
├── package.json                        # Root workspace scripts
├── render.yaml                         # Render deployment blueprint (optional backend host)
│
├── backend/                            # Node.js + Express + Mongoose API
│   ├── .env.example                    # Backend environment variable template
│   ├── package.json
│   ├── package-lock.json
│   ├── vercel.json                     # Vercel serverless rewrite config
│   ├── api/
│   │   └── index.js                    # Vercel serverless entrypoint
│   ├── src/
│   │   ├── app.js                      # Express app, CORS, routes, error handling
│   │   ├── server.js                   # Persistent HTTP server entrypoint (local / Render)
│   │   ├── config/
│   │   │   └── db.js                   # Mongoose connection targeting database `food`
│   │   ├── middleware/
│   │   │   ├── auth.js                 # JWT signing, requireAuth, requireStaff
│   │   │   └── errorHandler.js         # Centralized Mongoose & API error formatter
│   │   ├── models/
│   │   │   ├── MenuItem.js             # Schema bound to `food.menu_data` collection
│   │   │   ├── Order.js                # Order tickets & 4-stage status pipeline
│   │   │   ├── OtpCode.js              # 6-digit hashed OTPs with 10-min TTL
│   │   │   └── User.js                 # Customer & staff accounts (`isVerified`, `role`)
│   │   ├── routes/
│   │   │   ├── authRoutes.js           # Register/OTP, login, reset password, profile CRUD
│   │   │   ├── menuRoutes.js           # Public menu & staff CRUD on `food.menu_data`
│   │   │   └── orderRoutes.js          # Customer checkout & staff order queue updates
│   │   ├── seed/
│   │   │   ├── runSeed.js              # CLI seed runner (`npm run seed`)
│   │   │   └── seedData.js             # 14 Malabar dishes + STAFF_EMAIL staff account
│   │   └── utils/
│   │       ├── emailValidator.js       # Disposable domain blocklist & DNS MX check
│   │       └── mailer.js               # Nodemailer OTP email transport
│   └── tests/
│       └── api.test.js                 # Backend integration tests (`node --test`)
│
└── frontend/                           # React 18 (Vite) + Tailwind CSS v4 client
    ├── .env.example                    # Frontend environment variable template
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vercel.json                     # SPA fallback rewrite config
    ├── vite.config.js
    ├── public/
    │   └── images/
    │       └── dishes/                 # Curated 16:9 dish photography + PROVENANCE.json
    └── src/
        ├── App.jsx                     # Router shell, skip link, mobile ticket bar, footer
        ├── main.jsx                    # React root mount & font imports
        ├── index.css                   # Gothic Noir palette tokens & utility classes
        ├── components/
        │   ├── ConfirmDialog.jsx       # Reusable confirmation popup (`role="alertdialog"`)
        │   ├── DietaryBadge.jsx        # Geometric Indian veg / non-veg indicator
        │   ├── DishCard.jsx            # Menu card with clamp toggle & quantity stepper
        │   ├── Navbar.jsx              # Header navigation, Profile button, mobile drawer
        │   ├── OrderTicketDrawer.jsx   # Slide-over cart, Kitchen Note & checkout popup
        │   └── ProfileDrawer.jsx       # Account settings (edit name/password, logout, delete)
        ├── context/
        │   ├── AuthContext.jsx         # Session persistence & cold-start retry handling
        │   └── CartContext.jsx         # Persistent Order Ticket & undo announcements
        ├── hooks/
        │   └── useAccessibleDialog.js  # Focus trap, scroll lock, Escape & focus restore
        ├── lib/
        │   └── api.js                  # Fetch wrapper (`VITE_API_BASE_URL` / `VITE_API_URL`)
        └── pages/
            ├── AuthPage.jsx            # Sign In, Register + Nodemailer OTP, Password Reset
            ├── OrdersPage.jsx          # Diner Order Tickets & Staff Kitchen Order Queue
            ├── StaffMenuPage.jsx       # Staff Menu Console (full CRUD on `food.menu_data`)
            └── StorefrontPage.jsx      # Hero pass, unified filter bar & dish grid
```

## Local Setup

1. **Backend environment (`backend/.env`):**
   Copy [backend/.env.example](backend/.env.example) to `backend/.env` and configure:
   - `MONGODB_URI` & `MONGODB_DB=food`
   - `JWT_SECRET`
   - `CORS_ORIGIN=http://localhost:5173`
   - `SMTP_SERVICE` / `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (for Nodemailer OTP emails)
   - `STAFF_EMAIL`, `STAFF_NAME`, `STAFF_PASSWORD` (seeded staff/admin account)

2. **Seed `menu_data` and the staff account:**
   ```bash
   npm run seed
   ```
   Diners register with a real email address and verify via the 6-digit OTP sent by Nodemailer.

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

- **Database (MongoDB Atlas):** Create an Atlas cluster, target database `food` (`menu_data` collection), allow network access (`0.0.0.0/0` for serverless/cloud hosts), and run `npm run seed` once against Atlas.
- **Backend (Vercel Serverless or Render):**
  - **Vercel:** Import the repo with Root Directory set to `backend` (uses `backend/vercel.json` + `backend/api/index.js`).
  - **Render:** Deploy `backend/` as a Web Service using `render.yaml` (`npm start`).
  - Set `MONGODB_URI`, `MONGODB_DB=food`, `JWT_SECRET`, `CORS_ORIGIN`, `SMTP_*`, and `STAFF_*` in your host's environment variables.
- **Frontend (Vercel):** Import the repo with Root Directory set to `frontend`, Build Command `npm run build`, Output Directory `dist`, and set `VITE_API_URL` (or `VITE_API_BASE_URL`) to your deployed backend URL.
