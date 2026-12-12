# Online Job Portal workspace instructions

- Use Create React App for the Frontend; do not use Vite or TypeScript.
- Keep Frontend and Backend as separate npm projects.
- Use React, React Router DOM, Axios, and normal CSS only in the Frontend.
- Use Node.js, Express.js, Mongoose, JWT, bcrypt, CORS, dotenv, Nodemon, Multer, and basic login rate limiting in the Backend.
- Do not add Redux, Next.js, Tailwind CSS, Docker, or unnecessary UI libraries.
- Preserve the exact role values: JOB_SEEKER, RECRUITER, and ADMIN.
- Never place MongoDB credentials, JWT secrets, or hardcoded administrator credentials in frontend source code.
- The development-only administrator credentials must exist only in backend logic and must be disabled in production.
- Stop implementation at MongoDB Atlas setup and wait for the user’s confirmation at every Atlas stage.
- Never ask the user to share database passwords or complete connection strings in chat.
