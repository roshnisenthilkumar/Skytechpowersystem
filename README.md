# Sky Tech Power Systems — Setup Guide

## Project Structure

```
skytech/
├── server.js              ← Main server (START HERE)
├── package.json           ← Dependencies
├── .env.example           ← Copy to .env and fill in your values
├── config/
│   └── database.js        ← MongoDB connection
├── models/
│   └── index.js           ← All Mongoose models (User, Enquiry, Review, Product, ChatMsg)
├── middleware/
│   ├── auth.js            ← JWT authentication
│   ├── errorHandler.js    ← Global error handler
│   └── requestLogger.js   ← Custom request logger
├── routes/
│   ├── auth.js            ← /api/v1/auth (login, register, logout, me)
│   ├── enquiry.js         ← /api/v1/enquiry
│   ├── review.js          ← /api/v1/reviews
│   ├── product.js         ← /api/v1/products (+ /seed/all)
│   └── admin.js           ← /api/v1/admin (dashboard, users)
└── public/
    ├── index.html         ← Main website
    ├── admin.html         ← Admin dashboard
    └── images/            ← Place your images here
```

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment
```bash
cp .env.example .env
# Edit .env and set your MONGO_URI
```

### 3. Run in development (auto-restarts on changes)
```bash
npm run dev
```

### 4. Run in production
```bash
npm start
```

Open: http://localhost:5000

---

## MongoDB Setup

**Local MongoDB:**
```
MONGO_URI=mongodb://localhost:27017/skytech
```

**MongoDB Atlas (cloud — free tier):**
1. Go to https://cloud.mongodb.com
2. Create a free cluster
3. Get your connection string
4. Set it in .env:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/skytech
```

> **No MongoDB?** The server still works in demo mode — all frontend features work, data just saves to localStorage instead.

---

## Admin Dashboard

1. Go to http://localhost:5000/admin.html
2. Register an account on the website first
3. In MongoDB Compass, find your user and change `role` from `"user"` to `"admin"`
4. Log in to admin with that account

Or use: admin@skytechpowersystems.com / Admin@123 (after seeding)

---

## Images

Place your product images in `public/images/`. The filenames used in the code are:
- `images/Eaton_online_ups.png`
- `images/APC_online_ups.png`
- `images/bpe_ups.png`
- `images/Microtek_ups.png`
- `images/exide_ups.png`
- `images/exide_battery.png`
- `images/Amaron_battery.png`
- `images/standard_servo_stabilizer.png`
- `images/ongrid_solar_1.jfif` through `ongrid_solar_16.jfif`
- `images/solar_pump_1.jfif`
- `images/logo skytech 1.png`

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/v1/auth/register | No | Register user |
| POST | /api/v1/auth/login | No | Login |
| POST | /api/v1/auth/logout | JWT | Logout |
| GET | /api/v1/auth/me | JWT | Current user |
| POST | /api/v1/enquiry | No | Submit enquiry |
| GET | /api/v1/enquiry | Admin | List enquiries |
| PATCH | /api/v1/enquiry/:id | Admin | Update status |
| DELETE | /api/v1/enquiry/:id | Admin | Delete enquiry |
| POST | /api/v1/reviews | No | Submit review |
| GET | /api/v1/reviews | No | Get reviews |
| DELETE | /api/v1/reviews/:id | Admin | Delete review |
| GET | /api/v1/products | No | List products |
| POST | /api/v1/products/seed/all | Admin | Seed demo data |
| GET | /api/v1/admin/dashboard | Admin | Dashboard stats |
| GET | /api/v1/admin/users | Admin | List users |
| GET | /api/v1/health | No | Health check |
