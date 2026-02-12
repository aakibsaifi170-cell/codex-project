# codex-project

A full-stack image extraction app with:

- **Backend** (`/backend`): Express + Puppeteer + Sharp API.
- **Frontend** (`/frontend`): React UI for submitting category URLs and downloading converted PNGs.

## Backend setup

```bash
cd backend
npm install
node server.js
```

Backend runs on `http://localhost:3001`.

## Frontend setup

```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000` and calls the backend at `http://localhost:3001`.
