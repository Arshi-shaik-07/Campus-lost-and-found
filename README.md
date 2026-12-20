# 🎓 Campus Lost and Found

A full-stack web application that helps college students report missing belongings, find lost items, and return found items to their rightful owners.

---

## 🏗️ Project Structure

```
campus lost and found/
├── backend/               ← Node.js + Express API
│   ├── models/            ← Mongoose schemas
│   │   ├── User.js
│   │   ├── LostItem.js
│   │   ├── FoundItem.js
│   │   └── Claim.js
│   ├── routes/            ← Express route handlers
│   │   ├── auth.js        ← Register / Login / Me
│   │   ├── items.js       ← Lost & Found item CRUD
│   │   ├── claims.js      ← Ownership claims
│   │   └── admin.js       ← Admin management
│   ├── middleware/
│   │   ├── auth.js        ← JWT protect + adminOnly
│   │   └── upload.js      ← Multer image uploads
│   ├── uploads/           ← Uploaded item images (auto-created)
│   ├── server.js          ← Express entry point
│   ├── .env.example       ← Environment variable template
│   └── package.json
│
└── frontend/              ← React + Vite
    ├── src/
    │   ├── api/
    │   │   └── axios.js           ← Axios instance with JWT interceptor
    │   ├── context/
    │   │   └── AuthContext.jsx    ← Auth state (login/logout/user)
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── Footer.jsx
    │   │   ├── Hero.jsx
    │   │   ├── ItemCard.jsx
    │   │   ├── SearchBar.jsx
    │   │   └── Button.jsx
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── ReportLost.jsx
    │   │   ├── ReportFound.jsx
    │   │   ├── SearchItems.jsx
    │   │   ├── StudentDashboard.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   └── ClaimItem.jsx
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## ⚙️ Setup Instructions

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- [MongoDB](https://www.mongodb.com/try/download/community) running locally (default port 27017)

---

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy and configure environment variables
copy .env.example .env
# Then open .env and update JWT_SECRET to a long random string

# Start the development server
npm run dev
```

The backend runs on **http://localhost:5000**

---

### 2. Frontend Setup

Open a **second terminal window**:

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend runs on **http://localhost:3000**

---

## 🔑 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new student |
| POST | `/api/auth/login` | Login and receive JWT token |
| GET  | `/api/auth/me` | Get current user (protected) |

### Items
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/items/lost` | All lost items (supports `?q=&category=&status=`) |
| GET  | `/api/items/lost/:id` | Single lost item |
| POST | `/api/items/lost` | Report a lost item (protected, multipart) |
| PUT  | `/api/items/lost/:id` | Update own lost report (protected) |
| DELETE | `/api/items/lost/:id` | Delete own lost report (protected) |
| GET  | `/api/items/found` | All found items |
| GET  | `/api/items/found/:id` | Single found item |
| POST | `/api/items/found` | Report a found item (protected, multipart) |
| PUT  | `/api/items/found/:id` | Update own found report (protected) |
| DELETE | `/api/items/found/:id` | Delete own found report (protected) |
| GET  | `/api/items/my-reports` | Current user's reports (protected) |

### Claims
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/claims` | Submit ownership claim (protected) |
| GET  | `/api/claims/my-claims` | My submitted claims (protected) |
| GET  | `/api/claims/:id` | Single claim detail (protected) |

### Admin (requires admin role)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/admin/stats` | Platform statistics |
| GET  | `/api/admin/lost` | All lost items |
| GET  | `/api/admin/found` | All found items |
| GET  | `/api/admin/claims` | All claims |
| PUT  | `/api/admin/claims/:id` | Approve or reject a claim |
| PUT  | `/api/admin/lost/:id/status` | Update lost item status |
| PUT  | `/api/admin/found/:id/status` | Update found item status |
| DELETE | `/api/admin/lost/:id` | Delete lost item |
| DELETE | `/api/admin/found/:id` | Delete found item |

---

## 👤 Creating an Admin Account

By default all registrations create `student` accounts. To create an admin:

1. Register normally through the website.
2. Open MongoDB Compass or the MongoDB shell and change the user's `role` field to `"admin"`:

```js
// In mongosh
use campus_lost_found
db.users.updateOne({ email: "admin@campus.edu" }, { $set: { role: "admin" } })
```

---

## 🌟 Features

- **Home page** with statistics and recent reports
- **User registration & login** with bcrypt + JWT
- **Report Lost Item** — full form with image upload
- **Report Found Item** — full form with image upload
- **Search & Filter** — by keyword, category, and type
- **Student Dashboard** — view & delete own reports, track claims
- **Admin Dashboard** — review claims, update statuses, delete reports
- **Ownership Verification** — multi-question claim form before handover
- **Protected routes** — authenticated pages redirect unauthenticated users

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Axios |
| Bundler | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| File Uploads | Multer |
| Validation | express-validator |

---

## 🚀 Deployment Guide

1. **Push this project to GitHub** (`.gitignore` excludes `node_modules`, `.env`, `dist`, and uploads).
2. **Database (MongoDB Atlas):** Create a free cluster and copy your connection string (`MONGO_URI`).
3. **Backend (Render):**
   - Connect the GitHub repo — `render.yaml` configures `backend` automatically.
   - Set environment variables: `MONGO_URI`, `ADMIN_SECRET`, and `CLIENT_URL` (your Vercel URL). `JWT_SECRET` is auto-generated.
   - Copy the deployed backend URL (e.g. `https://campus-lost-found-api.onrender.com`).
4. **Frontend (Vercel):**
   - Import the GitHub repo and set **Root Directory** to `frontend`.
   - Add environment variable: `VITE_API_URL` = your Render backend URL (no trailing slash).
   - Deploy (`frontend/vercel.json` handles SPA routing).
   - Go back to Render and make sure `CLIENT_URL` matches your exact Vercel URL.

> **Note:** Render's free tier uses an ephemeral disk, so files saved in `backend/uploads/` reset on redeploy/sleep. For permanent image storage in production, consider Cloudinary or S3.
