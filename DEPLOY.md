# Sky Tech Power Systems — Render Deployment Guide

## Step 1 — Set up MongoDB Atlas (free cloud database)

> ⚠️ Your local MongoDB won't work on Render. You need Atlas.

1. Go to **https://cloud.mongodb.com** and sign up free
2. Click **Create** → choose **Free (M0)** tier → any region → Create
3. Under **Security → Database Access** → Add new user (username + password, save these)
4. Under **Security → Network Access** → Add IP Address → **Allow Access from Anywhere** (`0.0.0.0/0`)
5. Go to **Databases → Connect → Drivers** → copy the connection string
6. Replace `<password>` in the string with your actual password

Your `MONGO_URI` will look like:
```
mongodb+srv://myuser:mypassword@cluster0.abc12.mongodb.net/skytech?retryWrites=true&w=majority
```

---

## Step 2 — Push your project to GitHub

```bash
# In your project folder (skytech/)
git init
git add .
git commit -m "Initial commit"
```

Then go to **https://github.com/new** → create a new repo → follow the push instructions shown.

> ✅ Make sure `.gitignore` includes `node_modules/` and `.env` (already done)

---

## Step 3 — Deploy on Render

1. Go to **https://render.com** and sign up (free)
2. Click **New → Web Service**
3. Connect your GitHub account → select your repo
4. Fill in these settings:

| Setting | Value |
|---|---|
| **Name** | `skytech-power-systems` |
| **Region** | Singapore (closest to India) |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | Free |

5. Click **Advanced → Add Environment Variables** and add:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | *(your Atlas connection string)* |
| `JWT_SECRET` | *(any long random string)* |
| `SESSION_SECRET` | *(any other long random string)* |

6. Click **Create Web Service** → wait ~3 minutes for deploy

---

## Step 4 — Set yourself as admin

1. Open **MongoDB Compass** → connect using your Atlas URI
2. Find `skytech` database → `users` collection
3. Find your user → edit → change `"role"` from `"user"` to `"admin"` → Save
4. Log out and back in on the admin panel

---

## Step 5 — Verify deployment

Visit:
```
https://your-app-name.onrender.com/api/v1/health
```

You should see:
```json
{
  "status": "OK",
  "env": "production",
  "mongodb": "connected"
}
```

---

## ⚠️ Important Notes

- **Free Render plan spins down after 15 mins of inactivity** — first load may take ~30 seconds. This is normal.
- **Images** — place your product images in `public/images/` and commit them to GitHub before deploying. Render does not have persistent file storage on the free plan.
- **Logs** — the `logs/` folder is written per-deploy on Render but not persistent across redeploys. This is fine for this project.

---

## Local Development (unchanged)

```bash
cp .env.example .env   # fill in your local MongoDB URI
npm install
npm run dev            # starts on http://localhost:5000
```
