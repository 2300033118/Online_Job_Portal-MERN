# Online Job Portal System

A MERN-stack job portal that connects job seekers with opportunities and gives recruiters tools to publish roles and review applicants. The application provides role-based workflows for `JOB_SEEKER`, `RECRUITER`, and `ADMIN`.

## Features

- **Public job search:** browse, search, filter, and view job listings.
- **Job seekers:** create an account, apply with an optional cover letter and resume, and track application status.
- **Recruiters:** create, edit, and delete their own job listings; review applicants, download resumes, and update application status.
- **Administrators:** manage user roles and remove job listings.
- **Authentication and access control:** JWT-based sessions, hashed passwords, role-protected API routes, and login rate limiting.
- **Resume handling:** optional PDF, DOC, or DOCX uploads, limited to 5 MB.
- Application statuses: `SUBMITTED`, `REVIEWING`, `SHORTLISTED`, `REJECTED`, and `HIRED`.

## Technologies

| Area | Technologies |
| --- | --- |
| Frontend | React, Create React App, React Router DOM, Axios, JavaScript, CSS |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt, Multer, CORS, dotenv, express-rate-limit |
| Database | MongoDB |
| Development | npm, Nodemon |

## Architecture

The frontend is a single-page React application. It calls the Express REST API with Axios; protected requests include a JWT. The API validates roles and ownership before accessing MongoDB through Mongoose. Resume files are stored by the backend and served only to authorized users.

```mermaid
flowchart LR
    Browser["React SPA<br/>React Router + Axios"] -->|"HTTP / JSON + JWT"| API["Express REST API<br/>Auth, jobs, applications, admin"]
    API -->|"Mongoose"| DB[("MongoDB")]
    API -->|"Multer uploads"| Files["Backend/uploads<br/>Resume files"]
```

```text
Frontend/
  src/                 React pages, auth context, API client, and CSS
  public/              HTML entry point, app manifest, and branding
Backend/
  routes/              Authentication, jobs, applications, and admin endpoints
  middleware/          Authentication, validation, errors, and uploads
  models/              User, job, and application schemas
  config/              MongoDB connection
  uploads/             Runtime resume storage (not committed)
```

## Requirements

- Node.js 18 or newer and npm.
- A MongoDB connection string available locally. Configure it in `Backend/.env`; never commit that file.

## Setup

Run these commands from the project root in PowerShell:

```powershell
Set-Location Backend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Open `Backend/.env` and set:

- `MONGO_URI` — your MongoDB connection string.
- `JWT_SECRET` — a private random secret of at least 32 characters. Generate one with:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- `DEV_ADMIN_PASSWORD` — a private password for local development admin access. The development admin login is disabled in production.

Install frontend dependencies in a second terminal:

```powershell
Set-Location Frontend
npm ci
```

The frontend API URL defaults to `http://localhost:5000/api`. To change it, set `REACT_APP_API_URL` in `Frontend/.env`.

## Run the application

Start the backend in one terminal:

```powershell
Set-Location Backend
npm run dev
```

Start the frontend in another terminal:

```powershell
Set-Location Frontend
npm start
```

Open `http://localhost:3000`. The backend listens on `http://localhost:5000`; its health endpoint is `http://localhost:5000/api/health`.

## Short demonstration

1. Register a recruiter account and publish a job.
2. Register a job seeker, find that listing, and submit an application with an optional resume.
3. Sign in as the recruiter to review the applicant and change the application status.
4. Sign in with the locally configured development admin account to manage user roles or remove job listings.

No screenshots are included yet; the steps above provide a quick end-to-end demo.

## AI development experience

CodeZero was used as an AI-assisted engineering workspace to understand the repository, plan work, delegate implementation to an agent, and inspect Git changes. The project work included:

1. Indexed the project and explored the code graph to understand how the React frontend, Express API, routes, and Mongoose models fit together.
2. Planned implementation as separate backend API, frontend workflow, and integration-verification tasks.
3. Used a CodeZero agent to build authentication, role checks, job and application APIs, and recruiter/admin workflows.
4. Used a CodeZero agent to build the React job search, account, application, recruiter, and admin screens.
5. Used CodeZero Git features to inspect repository changes and branch/history while preparing the project for GitHub.

Generated code and changes should still be reviewed and verified; AI assistance does not replace testing.

## Environment and security

- Keep `Backend/.env` and any other `.env` files private; `.gitignore` excludes them.
- `Backend/.env.example` contains placeholders only. Replace them in your local `.env`.
- Development admin access is backend-only and must not be used in production.
