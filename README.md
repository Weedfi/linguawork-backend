<div align="center">

# 🔧 LinguaWork AI — Backend

### REST API server for the LinguaWork AI language learning platform

Node.js + Express backend with JWT authentication, Prisma ORM, and Google Gemini AI integration.

<br>

[![Frontend Repo](https://img.shields.io/badge/🎨_Frontend-linguawork--react-1e6fbf?style=for-the-badge)](https://github.com/Weedfi/linguawork-react)
[![Live Demo](https://img.shields.io/badge/🌐_Demo-Vanilla_version-22c55e?style=for-the-badge)](https://weedfi.github.io/linguawork-react/)
[![License](https://img.shields.io/badge/License-MIT-8b5cf6?style=for-the-badge)](LICENSE)

</div>

---

## 📖 Overview

This repository contains the **backend REST API** for LinguaWork AI, a bachelor's thesis project at the University of Gdańsk. The server handles:

- **User authentication** (JWT + bcrypt password hashing)
- **Role-based access control** (Employee / Trainer / Admin)
- **AI proxy** — hides the Google Gemini API key from clients
- **Session persistence** — stores AI conversation results per user
- **Analytics aggregation** — computes streaks, scores, and progress metrics
- **Trainer operations** — team management and scenario assignment

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Runtime** | Node.js 20+ | JavaScript runtime |
| **Framework** | Express 4 | HTTP routing & middleware |
| **Database** | PostgreSQL (prod) / SQLite (dev) | Relational data |
| **ORM** | Prisma 5 | Type-safe database access |
| **Auth** | jsonwebtoken + bcryptjs | Token-based authentication |
| **Validation** | Zod | Runtime input validation |
| **AI** | Google Gemini API | LLM for conversations & evaluation |
| **CORS** | cors package | Cross-origin resource sharing |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                          Client (React)                          │
└──────────────────────────────────────────────────────────────────┘
                              │ HTTPS + JWT Bearer token
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                       Express Server                             │
│                                                                  │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐    │
│  │  authMiddleware│  │  requireRole   │  │  errorHandler  │    │
│  └────────────────┘  └────────────────┘  └────────────────┘    │
│                                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐    │
│  │  /auth   │  │   /ai    │  │ /lessons │  │  /trainer    │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────┘    │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
                    │                        │
                    ▼                        ▼
        ┌───────────────────┐    ┌───────────────────┐
        │   PostgreSQL DB   │    │  Google Gemini    │
        │   (via Prisma)    │    │       API         │
        └───────────────────┘    └───────────────────┘
```

---

## 📁 Project Structure

```
linguawork-backend/
├── prisma/
│   ├── schema.prisma              # Development schema (SQLite)
│   ├── schema.production.prisma   # Production schema (PostgreSQL)
│   └── seed.js                    # Demo data seeder
├── src/
│   ├── server.js                  # Express entry point
│   ├── lib/
│   │   ├── prisma.js              # Prisma client singleton
│   │   ├── gemini.js              # Gemini API integration + scenarios
│   │   └── streak.js              # Daily activity streak logic
│   ├── middleware/
│   │   └── auth.js                # JWT verification + role checks
│   └── routes/
│       ├── auth.js                # POST /register, /login, GET /me
│       ├── ai.js                  # POST /chat, /evaluate, GET /sessions
│       ├── lessons.js             # GET /lessons, POST /complete, /stats
│       └── trainer.js             # GET /employees, POST /assignments
├── package.json
├── railway.toml                   # Deployment config for Railway
├── .env.example
└── .gitignore
```

---

## 📡 API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/auth/register` | Create new user account | Public |
| `POST` | `/api/auth/login` | Authenticate & receive JWT | Public |
| `GET` | `/api/auth/me` | Get current user profile | Required |

### AI Sessions

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/api/ai/scenarios` | List available conversation scenarios | Required |
| `POST` | `/api/ai/chat` | Send message to AI (with history) | Required |
| `POST` | `/api/ai/evaluate` | Evaluate conversation & save session | Required |
| `GET` | `/api/ai/sessions` | Get user's past sessions | Required |

### Lessons & Progress

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/api/lessons` | List all lessons + user's completion status | Required |
| `POST` | `/api/lessons/:id/complete` | Mark lesson as completed | Required |
| `POST` | `/api/lessons/flashcard-seen` | Track flashcard interaction | Required |
| `POST` | `/api/lessons/quiz-result` | Save quiz score | Required |
| `GET` | `/api/lessons/stats` | Aggregated user statistics | Required |

### Trainer Operations (RBAC-protected)

| Method | Endpoint | Description | Role |
|---|---|---|---|
| `GET` | `/api/trainer/employees` | List employees in organization | trainer / admin |
| `GET` | `/api/trainer/team-stats` | Aggregated team analytics | trainer / admin |
| `GET` | `/api/trainer/assignments` | List assignments given | trainer / admin |
| `POST` | `/api/trainer/assignments` | Assign scenario to employee | trainer / admin |

---

## 🗄️ Database Schema

The data model supports multi-tenant organizations with role-based hierarchies:

```
Organization ──┬── User (employee / trainer / admin)
               │   ├── Session (AI conversations + scores)
               │   ├── LessonProgress (completed lessons)
               │   ├── QuizResult (vocabulary quizzes)
               │   └── Assignment (given / received)
               │
               └── Team ──── User (team members)
                   └── User (team trainer)

Lesson ────── LessonProgress (many-to-many with User)
       └───── Assignment
```

Key features:
- **cuid()** for all primary keys (better than UUID for URLs)
- **Cascade deletes** for referential integrity
- **Composite unique** on `(userId, lessonId)` for lesson progress
- **Automatic timestamps** on all entities

See [`prisma/schema.prisma`](prisma/schema.prisma) for full schema.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or higher
- npm 10 or higher
- A Google Gemini API key ([get one free](https://aistudio.google.com/app/apikey))

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/Weedfi/linguawork-backend.git
cd linguawork-backend

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your values (see below)

# 4. Initialize the database
npx prisma db push
node prisma/seed.js

# 5. Start the server
node src/server.js
```

The server will be running at **http://localhost:4000**.

### Environment Variables

```env
# Database
DATABASE_URL="file:./dev.db"                          # SQLite for dev

# JWT
JWT_SECRET="your-secret-key-min-32-characters-long"   # Use a strong random string

# Google Gemini
GEMINI_API_KEY="AIza..."                              # From aistudio.google.com
GEMINI_MODEL="gemini-flash-latest"

# Server
PORT=4000
NODE_ENV="development"

# CORS
CORS_ORIGIN="http://localhost:5173"                   # Your frontend URL
```

### Demo Accounts (seeded)

After running `node prisma/seed.js`, three demo accounts are available:

| Role | Email | Password |
|---|---|---|
| 👤 Employee | jan.kowalski@linguawork.demo | demo123 |
| 👨‍🏫 Trainer | trener@linguawork.demo | trainer123 |
| ⚙️ Admin | admin@linguawork.demo | admin123 |

The trainer account has access to a pre-populated team of 6 employees with realistic session data.

---

## 🔐 Security Considerations

### Password Storage
- Passwords are hashed using **bcrypt** with a work factor of 10
- Plaintext passwords are never stored or logged
- Password comparison uses constant-time algorithm

### API Key Protection
- Gemini API key is stored **server-side only**
- All AI requests go through `/api/ai/*` endpoints
- Clients never see or handle the API key

### Authentication
- JWT tokens signed with **HS256** algorithm
- Tokens expire after **30 days**
- Middleware validates every protected request

### Input Validation
- All request bodies validated with **Zod schemas**
- Type coercion and format enforcement
- Detailed error responses for invalid input

### Authorization
- Middleware-based role checks (`requireRole('trainer', 'admin')`)
- Trainers can only see employees in their organization
- Admins have full access to all endpoints

---

## 🎯 Production Deployment

### Deploying to Railway

The [`railway.toml`](railway.toml) file is pre-configured for deployment:

```bash
# 1. Push to GitHub
git push origin main

# 2. Connect Railway to your GitHub repo
# https://railway.app/new

# 3. Railway will automatically:
#    - Detect Node.js project
#    - Run: npm install && npx prisma generate && npx prisma db push
#    - Start: node src/server.js
```

### Deploying to Render, Fly.io, or Others

The server is a standard Node.js Express app. Any Node.js hosting platform works. Just ensure:

1. Set environment variables in your platform's dashboard
2. Set start command: `node src/server.js`
3. Set build command: `npm install && npx prisma generate && npx prisma db push`
4. Optionally run seed: `node prisma/seed.js`

### Database Setup

For production, use **PostgreSQL** instead of SQLite:

1. Copy `prisma/schema.production.prisma` over `prisma/schema.prisma`
2. Set `DATABASE_URL` to your PostgreSQL connection string
3. Run `npx prisma db push`

Recommended free PostgreSQL providers:
- [Neon](https://neon.tech) — serverless Postgres, generous free tier
- [Supabase](https://supabase.com) — Postgres + auth + storage
- [Railway](https://railway.app) — Postgres addon

---

## 🎓 Academic Context

Part of a bachelor's thesis at the **University of Gdańsk**:

> *Wykorzystanie technologii sztucznej inteligencji opartej na modelach językowych dla rozwijania kompetencji językowych pracowników*

| Field | Detail |
|---|---|
| **Institution** | Uniwersytet Gdański |
| **Faculty** | Informatyka i Ekonometria |
| **Supervisor** | dr hab. Michał Kuciapski |
| **Year** | 2026 |

See the [main frontend repo](https://github.com/Weedfi/linguawork-react) for the complete project description.

---

## 👤 Author

<div align="center">

### Dawid Filas
**Junior Fullstack Developer** · University of Gdańsk

Open to Junior Fullstack Developer positions.

[![Email](https://img.shields.io/badge/Email-dawidfilasdf@gmail.com-24292f?style=for-the-badge&logo=gmail&logoColor=white)](mailto:dawidfilasdf@gmail.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Dawid_Filas-0077b5?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/dawidfilas)
[![GitHub](https://img.shields.io/badge/GitHub-@Weedfi-24292f?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Weedfi)

</div>

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**[🎨 Frontend Code](https://github.com/Weedfi/linguawork-react)** · **[🌐 Live Demo](https://weedfi.github.io/linguawork-react/)** · **[📧 Contact](mailto:dawidfilasdf@gmail.com)**

Built with ☕ in Gdańsk, Poland · 2026

</div>
