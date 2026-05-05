# IntelliLearn

IntelliLearn is a full-stack learning management platform for students, teachers, and parents. It includes course management, student enrollment, assignment tracking, progress analytics, AI-assisted content generation, marks management, and role-aware messaging.

## Features

- Role-based authentication for students, teachers, and parents
- Teacher course creation with uploaded files, links, assignments, sessions, and quizzes
- Student enrollment by course/student code and course self-join flow
- Student dashboard with courses, assignments, quiz attempts, leaderboard, calendar, AI tutor, and progress tracking
- Teacher dashboard with class management, analytics, AI content tools, marks entry, and student progress views
- Parent dashboard for linked children, teacher messaging, and marks/progress visibility
- Parent-teacher-student messaging with threaded replies, unread status, and student context
- AI services for tutoring/content generation using Gemini and OpenAI-compatible configuration
- MongoDB persistence with JWT-protected API routes

## Tech Stack

- Frontend: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts
- Backend: Node.js, Express, MongoDB, Mongoose, JWT, Multer
- AI: Google Gemini SDK and OpenAI SDK
- Tooling: ESLint, Nodemon, Concurrently

## Project Structure

```text
IntelliLearn-main/
  src/
    api/                 Frontend API client
    components/          Shared UI, layout, and chart components
    contexts/            Auth and theme providers
    pages/               Role-based screens for admin, auth, parent, shared, student, teacher
    utils/               Frontend utility functions
    App.tsx              App routing and role layout
    main.tsx             React entrypoint
  server/
    middleware/          Express auth middleware
    models/              Mongoose models
    routes/              API route modules
    services/            AI service integrations
    uploads/             Runtime uploaded files, ignored by Git
    utils/               Backend helper utilities
    index.js             Express server entrypoint
  package.json           Root scripts and dependencies
  vite.config.ts         Vite config
  tailwind.config.js     Tailwind config
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB connection string
- Gemini API key and/or OpenAI API key for AI features

## Environment Variables

Create these files before running the app.

Frontend `.env`:

```env
VITE_API_URL=http://localhost:3000
```

Backend `server/.env`:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/intellilearn
JWT_SECRET=replace-with-a-strong-secret
GEMINI_API_KEY=your-gemini-api-key
OPENAI_API_KEY=your-openai-api-key
```

Never commit real `.env` files or uploaded user content.

## Installation

```bash
npm install
```

## Development

Run the frontend and backend together:

```bash
npm run dev
```

Run only the frontend:

```bash
npm run client
```

Run only the backend:

```bash
npm run server
```

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000`
- Health check: `http://localhost:3000/api/health`

## Build and Preview

```bash
npm run build
npm run preview
```

## Linting

```bash
npm run lint
```

## Core API Areas

- `POST /api/auth/register` - create a user
- `POST /api/auth/login` - authenticate a user
- `GET /api/auth/verify` - verify JWT session
- `GET /api/courses` - list user courses
- `POST /api/courses` - create teacher course
- `POST /api/courses/:id/join` - student joins a course
- `POST /api/courses/:id/add-student` - teacher enrolls a student
- `POST /api/courses/:id/add-assignment` - teacher creates assignment
- `POST /api/courses/:id/content` - teacher adds course content
- `POST /api/courses/:id/content/upload` - teacher uploads course content
- `POST /api/courses/:id/submit-quiz` - student submits quiz answers
- `GET /api/courses/:id/student-progress` - teacher views course progress
- `GET /api/messages` - get conversations for current user
- `POST /api/messages` - send a new message
- `POST /api/messages/:id/reply` - reply in a message thread
- `PUT /api/messages/:id/read` - mark a message as read
- `POST /api/marks/update` - update student marks
- `GET /api/marks/view/:studentId` - view marks for a student
- `POST /api/ai/*` - AI tutor/content endpoints

## Messaging Flow

Parents can message a teacher from the parent dashboard with the child attached as context. Teachers see the message from the shared messages page, can read the student context, and reply in the same thread. Parents can continue the same conversation from their messages page. Messages track sender, receiver, optional student, read state, timestamps, and replies.

## Enrollment and Progress Notes

Courses store enrolled students, and student records also track enrolled courses. If older data becomes inconsistent, the backend includes a migration endpoint at `POST /api/courses/migrate-enrollments` for teacher/admin users. Student progress is calculated from viewed course content, quiz attempts, assignments, achievements, and tracked learning time.

## AI Configuration

The project includes Gemini and OpenAI service files under `server/services/`. Add API keys to `server/.env`, restart the backend, and test AI features from the teacher AI content page or student AI tutor page. If an AI key is missing, the related feature may return configuration errors or fallback content depending on the route.

## GitHub Setup

Initialize Git if this folder is not already a repository:

```bash
git init
git add .
git commit -m "Clean project structure and documentation"
```

Create an empty GitHub repository, then connect and push:

```bash
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

Before pushing, confirm that these are not staged:

- `.env`
- `server/.env`
- `node_modules/`
- `uploads/`
- `server/uploads/`

## Notes for Contributors

- Keep documentation in this single `README.md`.
- Do not commit generated dependency folders or runtime uploads.
- Keep secrets in local `.env` files only.
- Prefer adding feature details here instead of creating separate markdown notes.
