# DevFlow: Developer Issue & Engineering Workflow Manager

DevFlow is a MERN-stack web app where engineering teams create projects, track bugs, features and tasks, and move them through a controlled workflow, with comments, filters and a live status dashboard.

## Problem

Teams often track work across chat threads and spreadsheets, so ownership and status get lost. DevFlow gives every project one board where each issue has a type, priority, assignee, status and discussion. The workflow is enforced by the server, so an issue cannot jump from Todo straight to Done.

## Features

- Register and log in with JWT authentication; passwords are hashed with bcrypt
- Projects with an owner and members. Only members can see a project; the owner adds members by email
- Issues (Bug / Feature / Task) with priority, assignee and automatic numbering per project (for example `DEV-3`)
- **Enforced workflow:** Todo → In Progress → In Review → Done, with only valid transitions allowed (checked on the server; the UI only offers allowed moves)
- Kanban-style board with search and filters (priority, type, assignee)
- Comments on issues
- Dashboard counts by status and priority
- Input validation and one consistent JSON error format
- 21 automated API tests (Jest + Supertest) running against a separate test database

## Tech Stack

MongoDB (Atlas) · Express.js · React (Vite) · Node.js · Mongoose · JWT · bcryptjs · express-validator · Helmet · CORS · Morgan · Axios · React Router · Jest · Supertest

## Architecture

```
React client  --Axios-->  Express REST API  --Mongoose-->  MongoDB
```

Every protected request passes through the same chain:

```
protect (valid token?) → projectMember (member of this project?) → validators → controller → model
```

```
server/
  server.js            entry point: load env, connect to MongoDB, start listening
  src/
    app.js             Express app: middleware, routes, 404 and error handling
    config/            database connection
    models/            User, Project, Issue, Comment (schemas and validation)
    controllers/       business logic
    routes/            URLs, validation rules, middleware chain
    middleware/        auth (JWT), projectMember (access control), validate, errorHandler
    utils/             AppError, asyncHandler, constants (statuses and allowed transitions), findIssue
  tests/               Jest + Supertest integration tests
client/src/
  pages/               AuthPage, Projects, ProjectBoard
  components/          IssueCard, IssueForm, IssueModal, Layout, ProtectedRoute
  context/             AuthContext (login state)
  services/            api.js (Axios instance and error helper)
```

### Design decisions

- **`app.js` and `server.js` are separate**, so tests can import the app without opening a port or a database connection.
- **Access control lives in one middleware** (`projectMember`) used by every project and issue route. Non-members get a 404 rather than a 403, so the existence of a project is not leaked.
- **Workflow rules live in `utils/constants.js`** and are enforced on the server. The client only mirrors them to show the right buttons.
- **Issue numbers** come from an atomic `$inc` counter on the project.
- **Errors** share one shape, produced by a single error-handling middleware: `{ "success": false, "message": "...", "errors": [...] }`.
- **Tests use a separate database** (`MONGO_URI_TEST`). The test setup refuses to run if it points at the same database as `MONGO_URI`, because the suite drops the database when it finishes.

## Setup

Prerequisites: Node.js 22 or newer (developed and tested on v24) and a MongoDB database. A free MongoDB Atlas cluster works, and so does a local MongoDB.

```bash
git clone https://github.com/mukila210/devflow.git
cd devflow

cd server
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
# edit .env and fill in the values below

cd ../client
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Environment variables

| File | Variable | Purpose |
|---|---|---|
| server/.env | `MONGO_URI` | MongoDB connection string (include a database name, e.g. `/devflow`) |
| server/.env | `MONGO_URI_TEST` | A different database used only by tests. It is dropped after every run |
| server/.env | `JWT_SECRET` | Secret used to sign tokens |
| server/.env | `PORT`, `CLIENT_URL` | API port (default 5000) and the allowed frontend origin |
| client/.env | `VITE_API_URL` | API base URL, e.g. `http://localhost:5000/api` |

## Running the application

```bash
# terminal 1: API on http://localhost:5000
cd server
npm run dev

# terminal 2: frontend on http://localhost:5173
cd client
npm run dev
```

Health check: `http://localhost:5000/api/health`

**Troubleshooting:** if the API cannot reach Atlas, check that your current IP address is in Atlas under Network Access. Some networks also block the DNS lookup used by `mongodb+srv://` strings; switching DNS (for example to 8.8.8.8) or using Atlas's non-SRV connection string fixes this.

## API

All routes except register and login need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Authenticate and receive a token |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/projects` | List my projects / create a project |
| GET | `/api/projects/:projectId` | Project details (members only) |
| POST | `/api/projects/:projectId/members` | Add a member by email (owner only) |
| GET | `/api/projects/:projectId/stats` | Counts by status and priority |
| GET, POST | `/api/projects/:projectId/issues` | List (filters: `status`, `priority`, `type`, `assignee`, `search`) / create |
| GET, PUT, DELETE | `/api/projects/:projectId/issues/:issueId` | Read / update / delete (delete: reporter or project owner) |
| PATCH | `/api/projects/:projectId/issues/:issueId/status` | Change status (validated transitions) |
| GET, POST | `/api/projects/:projectId/issues/:issueId/comments` | List / add comments |

Status codes used: 400 validation error, 401 missing or invalid token, 403 not allowed, 404 not found (including projects you are not a member of), 409 duplicate.

## Testing

```bash
cd server
npm test
```

21 integration tests run against the separate `devflow_test` database and cover:

- **Authentication:** registration, duplicate email, validation, wrong password, token checks
- **Projects and membership:** creation, duplicate and invalid keys, non-members blocked, owner-only member management
- **Issues and workflow:** auto-numbering, validation, assignee must be a member, invalid status jumps blocked, filters and search, comments, stats, delete permissions

I also tested every workflow by hand in Postman and in the browser, including a second user in a private window to confirm non-members cannot see a project.

## Screenshots

**Login**
![Login](docs/screenshots/login.png)

**Projects**
![Projects](docs/screenshots/projects.png)

**Board with status columns, filters and dashboard counts**
![Board](docs/screenshots/board.png)

**Issue detail with status moves and comments**
![Issue detail](docs/screenshots/issue-modal.png)

**Project members**
![Members](docs/screenshots/members.png)

**Access control: a non-member opening a project URL**
![Access control](docs/screenshots/not-member.png)

**Test results**
![Tests](docs/screenshots/tests.png)

## AI Development Experience (Code0)

I used the Code0 VS Code extension (version 2.3.0) with GitHub Copilot as its AI provider. Code0's chat needed the GitHub Copilot CLI, which I had to install and sign in to before the chat worked. I used Code0 for five tasks: understanding the project layout, reviewing the authentication code, tracing a request through the stack, planning and applying a refactor, and finding gaps in my tests. Code0 was most useful for tracing a flow across many files and for its plan-then-approve workflow: the refactor ran on a separate branch and was limited to one allowed test command, so I could review exactly what changed.

It also had limits. The Functions and Graph views stayed empty because my project is not an indexed repository for Code0, so I did not test its cross-repository features. Its security review reported no vulnerabilities, but reading the code myself I found hardening gaps it did not mention (listed under Known limitations). My rule throughout was to treat every Code0 answer as a claim to check: I opened the files it named, compared its statements with the code, ran the test suite after every change, and recorded what was right and what was missing. The full log is in [docs/code0-log.md](docs/code0-log.md).

### Code0 tasks

| # | Task | What Code0 did | What I verified | Outcome |
|---|------|----------------|-----------------|---------|
| 1 | Understand the project structure | Summarised the client/server layout and entry files | The layout and Vite entry files were accurate; it listed `node_modules` and `.git`, which are noise | Used as a starting map |
| 2 | Security review of auth code | Reported no vulnerabilities | Confirmed the bcrypt and JWT handling; found gaps it did not mention (no login rate limiting, the register 409 reveals existing emails, token in localStorage, 6-character minimum password) | Gaps documented as known limitations |
| 3 | Trace the "Move to In Progress" flow | Traced button, request, middleware, controller and refresh | The chain matched my files; one imprecision: the save updates by id, and the project check happens earlier in `findIssue` | Understood the full request path; noted that check-then-save is not atomic |
| 4 | Refactor duplicated `findIssue` | Wrote a plan, I approved it, then it created `utils/findIssue.js` and updated both controllers | Reviewed the diff, re-ran the tests myself, merged after all tests passed | Duplication removed, behaviour unchanged |
| 5 | Find missing test cases | Listed six coverage gaps | Confirmed the delete-permission gap by reading `deleteIssue` and added a test | 21 tests passing |

## Known Limitations

- No password reset or email verification; the minimum password length is only 6
- No rate limiting on login, and registration reveals whether an email already exists (409)
- The JWT is stored in `localStorage`: convenient, but exposed if there is ever an XSS bug
- Issue numbers can skip if issue creation fails after the project counter increments
- Status changes check the current status and then save, so two simultaneous requests could both pass the check
- Status changes use buttons, not drag and drop
- No pagination on the issue list and no real-time updates
- Backend tests run in sequence and share state; the frontend has no automated tests yet

## Future Improvements

Activity log per issue, labels, drag and drop, pagination, refresh tokens with httpOnly cookies, rate limiting, frontend tests, and deployment.

## Author

Mukila Murugan · [github.com/mukila210](https://github.com/mukila210)