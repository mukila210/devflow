# DevFlow: Developer Issue & Engineering Workflow Manager

DevFlow is a MERN-stack app where engineering teams create projects, track bugs, features and tasks, and move them through a controlled workflow with comments, filters and a live status dashboard.

## Problem
Teams track work in chat threads and spreadsheets, so ownership and status get lost. DevFlow gives each project one board where every issue has a type, priority, assignee, status and discussion, and where invalid status jumps are blocked (for example, Todo cannot jump straight to Done).

## Features
- Register / login with JWT authentication and bcrypt-hashed passwords
- Projects with an owner and members; only members can see a project
- Issues (Bug / Feature / Task) with priority, assignee and auto-numbering (e.g. DEV-3)
- **Enforced workflow:** Todo → In Progress → In Review → Done, with only valid transitions allowed (validated on the server)
- Kanban-style board, plus search and filters (priority, type, assignee)
- Comments on issues
- Dashboard counts by status and priority
- Input validation and consistent JSON error responses
- 20 automated API tests (Jest + Supertest)

## Tech stack
MongoDB (Atlas) · Express.js · React (Vite) · Node.js · Mongoose · JWT · bcryptjs · express-validator · Helmet · CORS · Morgan · Jest · Supertest · Axios · React Router

## Architecture
```
client/ (React)  --axios-->  server/ (Express REST API)  --Mongoose-->  MongoDB
```
```
server/src
  config/       database connection
  models/       User, Project, Issue, Comment
  controllers/  business logic
  routes/       URL definitions + validation rules
  middleware/   auth (JWT), projectMember (access control), validate, errorHandler
  utils/        AppError, asyncHandler, constants (statuses and allowed transitions)
client/src
  pages/ components/ context/ services/
```
**Design decisions**
- `app.js` and `server.js` are separate so tests can import the app without opening a port.
- Access control lives in one `projectMember` middleware, so every project and issue route is protected the same way. Non-members get 404 instead of 403, so project existence is not leaked.
- Workflow rules live in `utils/constants.js` and are enforced server-side; the UI only shows allowed moves.
- Issue numbers come from an atomic counter on the project.

## Setup
Prerequisites: Node.js 18+ and a MongoDB database (local, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/mukila210/devflow.git
cd devflow

cd server
npm install
cp .env.example .env     # on Windows: copy .env.example .env
# fill in MONGO_URI, JWT_SECRET (and MONGO_URI_TEST for tests)

cd ../client
npm install
cp .env.example .env
```

Generate a JWT secret:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Run
```bash
# terminal 1
cd server && npm run dev      # http://localhost:5000

# terminal 2
cd client && npm run dev      # http://localhost:5173
```

## Environment variables
| File | Variable | Purpose |
|---|---|---|
| server/.env | MONGO_URI | MongoDB connection string |
| server/.env | MONGO_URI_TEST | Separate database used by tests (it is dropped after each run) |
| server/.env | JWT_SECRET | Secret used to sign tokens |
| server/.env | PORT, CLIENT_URL | API port and allowed frontend origin |
| client/.env | VITE_API_URL | API base URL |

## API
All routes except register/login need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Authenticate |
| GET | /api/auth/me | Current user |
| GET, POST | /api/projects | List mine / create |
| GET | /api/projects/:projectId | Project details |
| POST | /api/projects/:projectId/members | Add member (owner only) |
| GET | /api/projects/:projectId/stats | Counts by status and priority |
| GET, POST | /api/projects/:projectId/issues | List (filters: status, priority, type, assignee, search) / create |
| GET, PUT, DELETE | /api/projects/:projectId/issues/:issueId | Read / update / delete (reporter or owner) |
| PATCH | .../issues/:issueId/status | Change status (validated transitions) |
| GET, POST | .../issues/:issueId/comments | List / add comments |

Errors use one shape: `{ "success": false, "message": "...", "errors": [...] }`.

## Testing
```bash
cd server
npm test
```
Runs 20 integration tests against a separate `devflow_test` database: authentication, validation, access control, issue workflow, comments and stats. A Postman collection is in `docs/` (optional).

## Screenshots
![Login](docs/screenshots/login.png)
![Projects](docs/screenshots/projects.png)
![Board](docs/screenshots/board.png)
![Issue detail](docs/screenshots/issue-modal.png)
![Members](docs/screenshots/members.png)
![Access control](docs/screenshots/not-member.png)
![Tests](docs/screenshots/tests.png)

## AI Development Experience (Code0)
[Write 4-6 honest sentences in your own words: how you set it up (it needed GitHub Copilot CLI and sign-in), what it helped with, where it was limited (for example, Functions and Graph stayed empty because the project is not an indexed repository), and your rule: every AI suggestion was checked against the source code and the tests before being kept.]

### Code0 tasks
| # | Task | What I asked | What Code0 produced | What I verified or changed | Outcome |
|---|------|--------------|---------------------|----------------------------|---------|
| 1 | Understand the project | | | | |
| 2 | Security review of auth | | | | |
| 3 | Trace the status-change flow | | | | |
| 4 | Refactor duplicated findIssue | | | | |
| 5 | Find missing test cases | | | | |

## Known limitations
- No password reset or email verification
- Login has no rate limiting
- JWT is stored in localStorage (convenient but exposed to XSS)
- Issue numbers can skip if a create fails after the counter increments
- Status changes use buttons, not drag and drop
- No pagination on the issue list
- Tests run in sequence and share state

## Future improvements
Activity log per issue, labels, drag and drop, pagination, refresh tokens, deployment.

## Author
Mukila Murugan · github.com/mukila210