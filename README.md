# CampusConnect

A full-stack campus events application with a React/Vite frontend and FastAPI backend.

## Run it locally

1. Start the backend from this directory:

   ```powershell
   .\.venv\Scripts\python -m uvicorn app.main:app --reload
   ```

2. Start the React app in a second terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open `http://localhost:5173`. The React dev server forwards API calls to FastAPI on port 8000.

The backend has a built-in demo catalogue and in-memory registrations whenever `SUPABASE_URL` and `SUPABASE_KEY` are absent. Provide both variables to use the existing Supabase-backed routes instead.
