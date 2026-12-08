# Smart Table QR – Restaurant Management System

A full-stack **Smart Table QR** restaurant management and contactless QR dining platform powered by **Python + FastAPI**, **MongoDB (PyMongo)**, and **React + Vite + Tailwind CSS**.

## Project Structure

```
Smart-Table-QR/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config/
│   │   │   ├── database.py
│   │   │   └── settings.py
│   │   ├── models/
│   │   │   └── enums.py
│   │   ├── schemas/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── services/
│   │   └── utils/
│   ├── uploads/
│   ├── run.py
│   ├── requirements.txt
│   ├── .env
│   └── .env.example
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
- `JWT_EXPIRES_IN=7d`
- `FRONTEND_BASE_URL=http://localhost:5173` *(set to your deployed frontend URL in production so QR codes point to `https://your-domain.com/table/<tableToken>` rather than localhost)*

> **MongoDB Atlas Network Access:** Ensure your current IP address (or `0.0.0.0/0` for development) is whitelisted in **MongoDB Atlas → Security → Network Access**.

### 2. Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
- `VITE_API_URL=/api`
- `VITE_BACKEND_URL=http://localhost:5000`

## Running the Application

### Python FastAPI Backend
```powershell
cd backend

# Create and activate virtual environment (first time only)
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# (Optional) Idempotently seed initial data if collections are empty
python -m app.utils.seed

# Start FastAPI server (auto-connects MongoDB & serves Swagger UI at /docs)
uvicorn app.main:app --host 0.0.0.0 --port 5000 --reload
```
- **API Base URL:** `http://localhost:5000`
- **Swagger UI Docs:** `http://localhost:5000/docs`
- **ReDoc Docs:** `http://localhost:5000/redoc`

### React Frontend
```powershell
cd frontend
npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
```

## Default Seeded Staff Credentials
- **Admin:** `admin@smarttableqr.com` / `Admin@1234`
- **Kitchen Display (KDS):** `kitchen@smarttableqr.com` / `Kitchen@1234`

## Automated End-to-End API Verification
```powershell
cd backend
.\venv\Scripts\python.exe -m app.utils.verify_api
```
