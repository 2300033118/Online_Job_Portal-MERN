# Online Job Portal System

A MERN Stack student-level project for public job browsing and role-based job seeker, recruiter, and administrator workflows.

## Folder Structure

- `Frontend/` — Create React App frontend with React Router, Axios, and normal CSS.
- `Backend/` — Node.js and Express REST API with Mongoose, JWT, bcrypt, and Multer.

## Features

- Job seekers can browse and search jobs, apply, and track application status.
- Recruiters can manage job postings and review applications.
- Administrators can manage users and job postings.
- Role values are `JOB_SEEKER`, `RECRUITER`, and `ADMIN`.

## Development Warning

Development-only administrator access is restricted to the backend and disabled in production.

## Environment Files

Backend environment values belong in `Backend/.env`, based on `Backend/.env.example`. Set `MONGO_URI` to your own MongoDB URI and `JWT_SECRET` to a random secret of at least 32 characters. Set `DEV_ADMIN_PASSWORD` to a private development-only password; this login is disabled in production. The frontend optionally reads `REACT_APP_API_URL` from `Frontend/.env`; it defaults to `http://localhost:5000/api`.

Never commit `.env` files or secrets to GitHub.

## Running Locally

Install dependencies and start each project in a separate terminal:

```powershell
cd Backend
npm ci
npm run dev
```

```powershell
cd Frontend
npm ci
npm start
```

## Local URLs

- Frontend: http://localhost:3000
- Backend: http://localhost:5000
