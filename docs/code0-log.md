# Code0 Usage Log

This is a record of how I used the Code0 VS Code extension while building DevFlow: what I asked, what it answered, what I checked myself, and what came out of it.

**Environment:** Code0 (CodeZero AI IDE) 2.3.0 in VS Code, AI provider GitHub Copilot, GitHub Copilot CLI 1.0.124, agent mode "asks first" (it cannot change files until a plan is approved).

## Setup notes

- The first chat message failed with "GitHub Copilot CLI is not installed". Code0 uses the Copilot CLI as its AI engine, so I installed it with `npm install -g @github/copilot`.
- The next attempt failed with "Not authenticated". I ran `copilot login`, signed in through the browser, and the chat worked.
- The **Functions** and **Graph** tabs stayed empty. Code0 reported that the checkout has no remote it recognises, so DevFlow is not an indexed repository. I could not test its cross-repository features. The Git Tree, Chat and Tasks views all worked.

---

## 1. Understand the project structure

**Asked:** "Explain the folder structure of this project."

**What Code0 did:** It searched for files, read the `package.json` files, and returned a tree of `client/` (React with Vite) and `server/`, plus a short explanation of how `main.jsx` mounts `App.jsx`.

**What I verified:** I compared the tree with the real folders.
- Correct: the client/server split, the Vite entry files, and that `server/` had dependencies but no source files yet.
- Noise: it listed `node_modules/` and `.git/`, which do not belong in an architecture summary.
- It described the project as it was at that moment. The backend did not exist yet, so the answer is out of date after the build.

**Outcome:** A useful starting map. Because of the last point, I treated it as a snapshot and compared my own understanding with the code once the backend was written.

---

## 2. Security review of the authentication code

**Asked:** "Review authController.js and middleware/auth.js for security issues."

**What Code0 did:** It read the controller, middleware, routes, models and the client code that handles tokens, and reported that it found no security vulnerabilities.

**What I verified:** I read the code myself against its claims.
- Confirmed: passwords are hashed with bcrypt, tokens are verified with the JWT secret, and a token for a deleted user is rejected.
- Not mentioned by Code0, but true in my code:
  - there is no rate limiting on login
  - registering with an existing email returns 409, which reveals that the account exists
  - the token is stored in `localStorage`
  - the minimum password length is only 6 characters

**Outcome:** The core mechanics are sound, but "no vulnerabilities found" was too optimistic. I documented the gaps under Known Limitations in the README rather than hide them.

---

## 3. Trace the status-change flow

**Asked:** "Trace what happens from clicking 'Move to In Progress' in the UI to the database update."

**What Code0 did:** It searched the client and server code, read the relevant files, and traced: button in `IssueModal.jsx` → `PATCH /api/projects/:projectId/issues/:issueId/status` → the Axios interceptor adds the token → `protect` → `projectMember` → route validation → `changeStatus` → `issue.save()` → the board reloads issues and stats.

**What I verified:** I followed each step in `IssueModal.jsx`, `api.js`, `issueRoutes.js` and `issueController.js`. The chain matched.
- One imprecision: it showed the database update as filtering by both `_id` and `project`. In reality `issue.save()` updates by `_id`; the project check happens earlier in `findIssue`. The access control is real, but it sits in a different place than the trace suggested.
- While reading the controller I also noticed that the status check and the save are two separate steps, so two simultaneous requests could both pass the check.

**Outcome:** I now understand the full request path from button to database. I added the non-atomic status check to Known Limitations.

---

## 4. Refactor: share the duplicated `findIssue` lookup

**Asked:** "`findIssue` is duplicated in `issueController.js` and `commentController.js`. Plan moving it into a shared helper in `server/src/utils`. Don't change any files until I approve the plan."

**What Code0 did:** It wrote a plan with three tasks: create `server/src/utils/findIssue.js`, update both controllers to use it, and run the integration tests. Its stated risk was a broken import, with the existing test suite as verification. It then waited for my approval. After I approved, it created a separate branch and I ran the tasks. The run was interrupted once when my VS Code window closed. On resume, Code0 checked the work-item status and the files first, found the helper and both controller edits already done, and re-ran the allowed test command: 1 suite, 20 tests passed.

**What I verified:**
- I read the plan before approving it and checked that it touched only the helper and the two controllers.
- After the run, I reviewed the diff and confirmed that nothing else had changed.
- I ran `npm test` myself instead of relying on Code0's report.
- Only after all tests passed did I merge the branch into `main`.

**Outcome:** The duplicated function is gone and behaviour is unchanged. The existing tests acted as a safety net, and the plan-approval step plus the separate branch made the change easy to review.

---

## 5. Find missing test cases

**Asked:** "What important edge cases in the issue workflow are not covered by my tests in tests/devflow.test.js?"

**What Code0 did:** It compared the test file with the issue and comment routes and listed six gaps: the full status-transition matrix, missing or cross-project issue ids, issue edits and assignee changes, delete permissions and comment cleanup, comment length limits, and concurrent issue creation.

**What I verified:** I picked the delete-permission gap and checked `deleteIssue`: only the reporter or the project owner may delete. No test covered a member who is neither, so I added one:

`a member who is neither reporter nor owner cannot delete an issue (403)`

It also checks that the issue still exists afterwards. I left concurrent creation for later because issue numbers come from an atomic `$inc` counter.

**Outcome:** 21 passing tests. The other gaps (full transition matrix, cross-project ids, edit validation, comment cleanup) are planned test work.

---

## Reflection

- **Where Code0 helped:** tracing a flow across many files quickly, listing test gaps, and the plan-then-approve workflow, which kept an AI-made change small and reviewable.
- **Where it fell short for this project:** the cross-repository views (Functions, Graph) did not apply to a new, unindexed repository, and its security review missed hardening gaps I found by reading the code.
- **Compared with plain tools:** on a small project, `git log` and VS Code's search can answer many structure questions as well. Code0's advantage should grow with larger, multi-repository systems, which I could not test here.
- **My rule:** every Code0 answer is a claim to verify against the source code and the test suite, never something to accept on trust.