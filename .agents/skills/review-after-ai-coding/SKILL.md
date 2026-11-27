---
name: review-after-ai-coding
description: Review and fix recently AI-written application code, especially backend architecture, validation, error handling, and security. Use after code generation or when asked to audit and repair an implementation; preserve the existing API contract unless the user approves a change.
---

# Review After AI Coding

Review the code that was just written, verify it against the surrounding application, and repair confirmed defects with the smallest practical change. The goal is usable, maintainable code with the existing API behavior preserved.

## Workflow

1. Read applicable repository instructions (`GEMINI.md`, `AGENTS.md`, project docs) and inspect the current diff before editing. Identify user changes and avoid overwriting unrelated work.
2. Trace changed behavior from route/entry point through middleware, controller, service, repository, and response. Review the actual project conventions; do not force every layer into a tiny feature if separation would add indirection without clarifying responsibilities.
3. Check the areas below. Separate confirmed defects from risks or questions that need runtime/configuration evidence.
4. Fix confirmed, in-scope defects directly. Keep changes focused. Preserve routes, request/response schemas, status codes, and error envelope unless the user explicitly authorizes a contract change. If a safe fix requires a contract change, explain the mismatch and ask before making that change.
5. Run the narrowest relevant existing checks and tests after fixes, plus applicable CRUD/regression checks when available and safe. Never point destructive or data-changing checks at production. Do not claim a scenario passed unless it was actually run.
6. Report important findings, files changed, verification performed, and remaining limitations. Distinguish static review from runtime evidence.

## Architecture and responsibilities

- **Routes:** map HTTP methods/paths and compose middleware; keep business logic out of route declarations.
- **Middleware:** authentication, authorization shared across routes, request context, and other cross-cutting concerns.
- **Controllers:** translate HTTP input into application calls and translate results/errors into the established HTTP contract. Keep database details out.
- **Services:** implement business rules and coordinate operations that span repositories or domain actions.
- **Repositories:** own database queries and persistence details; parameterize values and avoid leaking driver-specific behavior upward.
- Keep validation close to the trust boundary (normally backend controllers or request schemas), even when the frontend validates too. Reuse shared validation rules where practical; avoid duplicate inconsistent rules.
- Do not perform a mechanical file split just to satisfy folder names. Move code only when it clarifies a responsibility or fixes a concrete coupling/testability issue.

## Backend validation

Inspect all untrusted inputs: path parameters, query parameters, headers, cookies, JSON/form bodies, and uploaded files where present.

- Validate type, required/optional/null semantics, format, length, numeric/date range, enum membership, and cross-field constraints before side effects or database calls.
- Reject unknown writable fields or map an explicit allowlist; prevent mass assignment of owner IDs, roles, internal state, or generated fields.
- Bound payload size, pagination, search/filter size, and collection counts. Check that validated values fit database column and driver types.
- Treat frontend validation as a usability feature only; enforce rules in the backend.
- Keep error messages useful without echoing secrets, raw SQL, or sensitive input.

## Error handling and responses

- Follow errors through middleware, controller, service, and repository. Check async rejection paths, transaction rollback/cleanup, and whether errors are swallowed or double-sent.
- Map expected validation, not-found, conflict, authorization, and dependency/database failures to the existing status and response envelope consistently.
- Return generic safe messages for unexpected failures; log diagnostic context on the server without logging passwords, tokens, cookies, or full connection strings.
- Ensure a failed write is not reported as success and does not leave UI state falsely committed. Preserve form input and retry paths where the UI owns the flow.
- Compare request/response shapes and status codes with existing clients, Postman collections, and API docs before changing them.

## Security review

- **SQL/data access:** parameterize every user-controlled value. Dynamic identifiers/order clauses must come from a fixed internal allowlist. Check owner/tenant scoping on every read, update, delete, and child-resource operation.
- **Authentication/authorization:** verify identity before protected data access; reject missing, malformed, expired, wrong-issuer/audience/scope tokens as applicable. Derive owner identity from verified credentials, never from a caller-supplied ID. Check object-level authorization, not only route-level login.
- **Secrets:** look for real credentials in changed/tracked files and configuration. Keep secrets server-side and out of frontend bundles, logs, examples, and responses. Redact matches in reports; do not print secret values. Distinguish current-tree inspection from Git-history or deployment-secret checks.
- **Input/output:** enforce limits and allowlists; return only fields required by the API. Check sensitive values, internal IDs, password hashes, stack traces, and driver messages for accidental exposure.
- **Browser/security config:** CORS is a browser policy, not authentication. Verify exact allowed origins and credential behavior. If cookies authenticate state-changing requests, review SameSite/Secure/HttpOnly and CSRF defenses. Check HTTPS assumptions, open redirects, SSRF, path traversal, and unsafe deserialization when relevant to changed code.
- **Dependencies/config:** review newly added packages and insecure defaults only where relevant; do not make broad upgrades unrelated to the reviewed change.

## Repair and verification boundaries

- Make safe, reversible code fixes without waiting when the defect and intended behavior are clear.
- Do not silently change the public API contract, data model, authentication provider, production settings, secrets, or external resources. Prepare the concrete change and explain what decision/input is missing when such a change is required.
- Prefer isolated/local test data for write-path verification. Avoid using real accounts or production rows for destructive tests.
- If no tests exist, use available static checks or a focused manual reproduction only when appropriate; label exactly what that evidence proves. Do not create a claim of full security certification from a code review.
