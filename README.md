<<<<<<< HEAD
# SkillSwap

A full-stack MERN marketplace where university students exchange skills **without involving money**.
Built for the Air University – Karachi Campus **Vibe Coding Challenge**.

## Mandatory Requirements Coverage

| Requirement | Implementation |
|---|---|
| **Student Profile** (info, offered & desired skills) | `client/src/pages/Profile.jsx`, `PUT /api/users/me`, `POST/PATCH/DELETE /api/users/me/skills`, reputation & peer reviews |
| **Skill Marketplace** (browse skills & students) | `client/src/pages/Marketplace.jsx`, `GET /api/users`, `GET /api/users/:id`, `StudentModal.jsx` |
| **Search & Filter** (skill, category, level, schedule) | Debounced live search, category/level/weekend/mutual filters, sorting (`Best match`, `Highest rated`, `Most swaps`) |
| **Skill Matching** (complementary mutual matching) | `server/utils/match.js` (semantic skill clusters, level fit, schedule alignment, match % & reasons), `GET /api/users/matches` |
| **Exchange Requests** (send, accept, decline, cancel) | `server/routes/exchanges.js`, `RequestModal.jsx` (mode, sessions, schedule, AI intro drafter) |
| **Exchange Dashboard** (pending, accepted, completed) | `client/src/pages/Dashboard.jsx`, `ExchangeWorkspaceModal.jsx` (AI 4-session roadmap, session logs, in-app chat, history & mutual feedback) |
| **Responsive, User-Friendly UI** | `client/src/styles.css`, interactive animations, mobile drawer, 1-click demo login |

## AI & Innovation Enhancements

- **Semantic Skill Matching Engine** (`server/utils/match.js`): Matches exact, stemmed, and related skills (e.g., `Graphic Designing` ↔ `Figma UI/UX`, `Python Programming` ↔ `Python`), factors in skill levels and weekend availability, and outputs a Match % + human-readable explanation.
- **AI Matchmaker Concierge** (`client/src/components/AIConcierge.jsx`, `POST /api/ai/concierge`): Interactive assistant that queries live database students to answer questions like *"Find my best mutual match"* or *"Who can teach me Python?"*.
- **AI Collaborative Swap Roadmaps** (`server/utils/ai.js`): Automatically generates a 4-session dual-sided learning plan (`teachGoal` + `learnGoal` per session) for every swap request, tracked inside the **Exchange Workspace** alongside **in-app chat** and **session logs**.
- **AI Intro Drafter & Profile Advisor**: One-click swap message drafting in `RequestModal.jsx`, plus profile completeness analysis, bio polishing, and campus skill demand insights in `Profile.jsx`.
- **Zero Monetary Transactions**: Skills are the only currency (`Rs 0` exchanged).

## Tech Stack

- **Frontend**: React 18, Vite 5, React Router 6
- **Backend**: Node.js, Express 4, MongoDB + Mongoose 8, JWT + bcryptjs

## Setup & Run Locally

Requirements: Node 18+ and MongoDB (local MongoDB Community Server or MongoDB Atlas URI).

```bash
# 1. Start MongoDB (if running locally on port 27017)

# 2. Backend API
cd server
npm install
cp .env.example .env      # set JWT_SECRET and MONGO_URI
npm run seed              # seeds demo students (Student A: Ayesha, Student B: Hamza, etc.)
npm run dev               # http://localhost:5000

# 3. Frontend Client (in a second terminal)
cd client
npm install
npm run dev               # http://localhost:5173 (proxies /api to :5000)
```

### Demo Accounts (Challenge Scenario)
After running `npm run seed`, you can use the **1-click Demo Login buttons** on the Sign-in page or enter:
- **Student A (Ayesha Khan — Graphic Designing ↔ Python Programming)**: `ayesha@example.com` / `password123`
- **Student B (Hamza Malik — Python Programming ↔ Graphic Designing)**: `hamza@example.com` / `password123`
- Others: `sara@example.com`, `zain@example.com`, `maha@example.com`, `usman@example.com`, `noor@example.com`, `bilal@example.com` (password: `password123`)

## API Summary

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/users/stats`, `GET /api/users?q=&categories=&level=&weekends=&mutualOnly=&sort=`, `GET /api/users/matches`, `GET /api/users/:id`
- `PUT /api/users/me`, `GET /api/users/me/reputation`, `POST /api/users/me/skills`, `PATCH /api/users/me/skills/:type/:skillId`, `DELETE /api/users/me/skills/:type/:skillId`
- `GET /api/exchanges`, `GET /api/exchanges/summary`, `POST /api/exchanges`
- `POST /api/exchanges/:id/{accept|decline|cancel|session|complete|feedback|messages|roadmap/toggle|roadmap/regenerate}`
- `POST /api/ai/draft-message`, `POST /api/ai/roadmap-preview`, `GET /api/ai/profile-insights`, `POST /api/ai/concierge`

## Security Note
- `.env` is git-ignored; never commit secrets or API keys. Only `.env.example` is tracked.
=======
# Skillswap
Skills exchange website
>>>>>>> d8ef192c62e6184ea77e3fcd736e63acd33b4422
