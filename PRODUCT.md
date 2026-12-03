# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React (Vite) frontend deployed to Vercel; Node.js and Express.js backend deployed to Render; MongoDB with Mongoose (local or MongoDB Atlas, database `food`, collection `menu_data`); JWT authentication (`JWT_SECRET`).

## Users

- **Primary users — Diners:** Guests browsing the restaurant's menu and placing orders, with optional/supported account registration and login.
- **Primary users — Restaurant staff / admins:** Authenticated staff managing the restaurant's menu catalog (inserting, retrieving, and deleting `menu_data` records).
- **Evaluators:** Course instructors reviewing the CSE 3395 Mini Project (B.Tech CSIT 5th Semester, Academic Year 2026–2027) for database connectivity, schema-validated CRUD, authentication, and cloud deployment.

## Product Purpose

A full-stack Restaurant MERN web application that gives diners a clear menu-browsing and ordering experience while giving authenticated restaurant staff direct control over menu records in MongoDB (`food.menu_data`). Success means verified user registration and login, reliable Mongoose-validated insert/retrieve/delete operations on `menu_data`, and end-to-end cloud deployment across the React frontend, Render backend, and MongoDB Atlas.

## Positioning

Unlike a bare database CRUD demo or a static restaurant menu, this application pairs a real customer browsing and ordering storefront with an authenticated staff menu-management workflow backed directly by the required `food.menu_data` Mongoose schema.

## Operating Context

- Defined by [MiniProject-1(RestuarantApp).pdf](file:///d:/restaurant/MiniProject-1(RestuarantApp).pdf) for Web Application Projects with React (CSE 3395).
- Configuration relies on environment variables: `MONGODB_URI` and `JWT_SECRET` on the backend, plus a configurable backend API base URL on the frontend.
- Database targets MongoDB database `food` and collection `menu_data` (the PDF also shows `mongodb://localhost:27017/restaurant` as a generic local connection-string example, while Atlas deployment specifies database `food`).

## Capabilities and Constraints

- **Confirmed capabilities:**
  - User registration and login with JWT authentication.
  - Public/diner menu browsing and food ordering flow.
  - Authenticated staff/admin menu management: insert, retrieve, and delete `menu_data` documents with Mongoose schema validation.
- **Explicitly excluded:**
  - Web scraping is out of scope (the reference to "scraping" on page 2 of `MiniProject-1(RestuarantApp).pdf` is confirmed to be a template typo).
- **Technical constraints:**
  - MERN stack only (MongoDB + Mongoose, Express.js, React.js, Node.js).
  - Database `food`, collection `menu_data`; backend deployed on Render; database hosted on MongoDB Atlas (with local MongoDB supported via `MONGODB_URI`).
- **Open decisions:**
  - Restaurant name, cuisine, and fictional brand details are not yet chosen.
  - Exact ordering scope (e.g., cart/order summary vs. persisted order records) is not yet specified.
  - Final frontend host choice between Vercel and Render Static Site remains open.

## Evidence on Hand

- [MiniProject-1(RestuarantApp).pdf](file:///d:/restaurant/MiniProject-1(RestuarantApp).pdf): Project specification detailing database connectivity, Mongoose schema validation, `food.menu_data` CRUD, environment variables, and Render/Atlas/React deployment steps.
- **Absences:** No real restaurant copy, menu items, photography, testimonials, or branding assets exist in the workspace. Future work must treat any sample restaurant content as clearly fictional/demo data and must not fabricate real customer reviews, press, or business metrics.

## Product Principles

1. **Separate diner and staff jobs cleanly:** Keep customer menu browsing and ordering distinct from authenticated `menu_data` administration so each workflow stays focused.
2. **Validate at the schema boundary:** Enforce Mongoose schema rules for every `menu_data` insertion, retrieval, and deletion and surface clear validation outcomes.
3. **Keep environments portable:** Drive database connections, JWT secrets, and API base URLs strictly through environment variables across local, Render, and Atlas setups.
4. **Build only verified requirements:** Deliver solid auth, menu CRUD, and ordering without adding out-of-scope scraping or fabricated restaurant claims.

