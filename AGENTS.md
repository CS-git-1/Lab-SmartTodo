# Smart Todo — Workspace Rules & Guidelines

> Applies to all agent tasks across frontend and backend in this repository.

## 1. Project Overview & Architecture

- **Frontend:** React + Vite SPA (`frontend/`), communicating with backend via relative `/api` paths.
- **Backend:** Node.js + Express REST API (`backend/src/`).
- **Database:** Azure SQL (`sqldb-smarttodo.database.windows.net`), connected via `tedious` / parameterized queries.
- **Production Host:** Azure Container Apps (`app-todo-api-01` in `rg-camp-azure-01`), serving both compiled frontend assets and `/api` endpoints on the same origin.
- **Production URL:** `https://app-todo-api-01.orangeplant-6ae0cf94.southeastasia.azurecontainerapps.io`

---

## 2. Authentication & Data Ownership Rules

1. **Owner-Scoped Data Access (Mandatory):**
   - Every read, update, delete, and child-resource query for tasks MUST be scoped to the authenticated user ID.
   - Never accept or trust a client-supplied `X-User-Id` or user ID from request body/query parameter.
   - Always derive identity strictly from the verified session cookie or decoded token.

2. **Cookie & Token Conventions:**
   - Production cookies must use `SameSite=Lax; Secure; HttpOnly`.
   - Safe API requests require valid authentication; unsafe mutations (POST, PUT, DELETE) must verify origin.

3. **API Contracts & Response Envelope:**
   - Standard response envelope: `{ "success": true, "data": ... }` or `{ "success": false, "message": "..." }`.
   - Preserve existing status codes (200, 201, 400, 401, 403, 404, 500) and request/response schemas. Never make breaking contract changes without user approval.

---

## 3. Backend & Security Standards

- **Parameterization:** Parameterize ALL SQL parameters. Never concatenate user input into SQL queries.
- **Input Validation:** Validate all inputs (types, string lengths, date ranges, allowed enum values) at the trust boundary in controllers before calling database or services.
- **Secrets Management:** NEVER hardcode secrets, database passwords, or JWT secrets in source code, commits, or frontend bundles. All secrets must come from environment variables.
- **Error Handling:** Catch errors gracefully in controllers/services. Log internal diagnostic context on the server without leaking database internals, SQL strings, or credentials to the client.

---

## 4. Frontend Conventions

- **State Management & UI States:**
   - Always handle loading, empty, error, and success states cleanly.
   - Prevent duplicate form submissions (disable submit button during pending in-flight requests).
   - If an API request fails, retain user-entered form data so the user does not lose input.
- **API Base URL:**
   - In production, use `VITE_API_BASE_URL=/api` (same origin). Do not point to localhost in production builds.

---

## 5. Testing & Verification

- **Testing Stack:** Vitest, React Testing Library (frontend), and Supertest (backend).
- **Test Safety:**
   - NEVER run destructive tests or migrations against the production database.
   - Use isolated test data or test mocks (e.g. MSW or in-memory doubles).
   - Clean up any test records created during test execution.

---

## 6. Developer Workflow, Azure Lifecycle & Future Migration

1. **Local Development Policy:**
   - Always develop and edit code directly in the local workspace. Do NOT download/pull remote code to overwrite local edits unless explicitly instructed.
2. **Azure Free Tier Expiry (Deadline: 11 Dec 2026):**
   - Current Azure subscription/free tier expires on **December 11, 2026**.
   - All Azure resources (`rg-camp-azure-01`, Container Apps, ACR, Azure SQL) will be completely torn down / deleted after tasks are completed (or before Dec 11).
3. **Portfolio Migration Roadmap (Free-Tier Services):**
   - After tearing down Azure, the project will be adapted to permanent free hosting platforms (e.g., Vercel / Render / Supabase / Neon) so it can stay live online permanently for portfolio showcase.

---

## 7. Available Skills

- **`review-after-ai-coding`:** Audit and repair backend architecture, validation, error handling, and security.
- **`test-framework-builder`:** Set up or expand unit/integration test suites based on repository conventions.
- **`azure-deploy`:** Build container image, push to ACR, and deploy to Azure Container Apps.
