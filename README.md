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

This repository contains the **backend REST API** for LinguaWork AI. The server handles:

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

## 👤 Author

<div align="center">

### Dawid Filas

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

</div>
