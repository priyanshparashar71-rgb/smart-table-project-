# Smart Table QR – Restaurant Management System

A full-stack MERN (MongoDB Atlas, Express.js, React + Vite + Tailwind CSS, Node.js) restaurant management and contactless QR dining platform.

## Project Structure

```
Smart-Table-QR/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── uploads/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── hooks/
    │   ├── layouts/
    │   ├── pages/
    │   ├── services/
    │   ├── utils/
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── package.json
    └── vite.config.js
```

## Environment Setup

### 1. Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:
- `PORT=5000`
- `MONGODB_URI=<your MongoDB Atlas connection string>`
- `MONGODB_DB_NAME=smart_table_qr`
- `JWT_SECRET=<your secret key>`
- `FRONTEND_URL=http://localhost:5173`

> **MongoDB Atlas Network Access:** Ensure your current IP address (or `0.0.0.0/0` for development) is whitelisted in **MongoDB Atlas → Security → Network Access**.

### 2. Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
- `VITE_API_URL=/api`
- `VITE_BACKEND_URL=http://localhost:5000`

## Running the Application

### Backend
```bash
cd backend
npm install
npm run seed      # Seeds default Admin/Kitchen accounts, sample tables, menu, orders, reviews
npm start         # Starts Express server on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
```

## Default Seeded Staff Credentials
- **Admin:** `admin@smarttableqr.com` / `Admin@1234`
- **Kitchen Display (KDS):** `kitchen@smarttableqr.com` / `Kitchen@1234`

## Automated End-to-End API Verification
Once MongoDB Atlas Network Access is enabled:
```bash
cd backend
node utils/verifyApi.js
```
