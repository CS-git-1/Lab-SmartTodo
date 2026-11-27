---
name: test-framework-builder
description: Inspect a repository and plan, configure, or expand a maintainable test framework for its stack. Use when asked to add unit, integration, or end-to-end tests; choose tools based on the existing project rather than imposing one stack.
---

# Test Framework Builder

Inspect the repository, recommend a fit-for-purpose test stack, then implement the test setup and requested coverage. Keep tests repeatable, fast at the unit level, and isolated from production data. Distinguish test design principles from the tools that implement them.

## Workflow

0. **Project-Specific Guide:** Consult [Smart Todo Testing Guide](./references/smart-todo-guide.md) for the exact proposed stack (Vitest, RTL, Supertest) and scope boundaries for this repository.
1. Read repository guidance and inspect package manifests, runtime/framework versions, existing tests, scripts, CI, architecture, API contracts, and test-data options. Do not assume the project matches a past stack.
2. Map important user flows and risk areas to unit, integration, and E2E coverage. Identify legacy/manual tests and mark historical or unrun results accurately.
3. Select the smallest compatible toolset already supported by the project. Explain material alternatives only when the choice affects maintenance, runtime, or coverage. Avoid adding duplicate runners or unnecessary dependencies.
4. Add configuration, scripts, and tests in the project's conventions. Prefer testing behavior and public boundaries over private implementation details.
5. Run the focused tests and relevant regression suite when safe. Fix test setup mistakes and verified product defects in scope; do not weaken assertions or alter product behavior just to make tests pass.
6. Report the test commands, actual pass/fail counts, skipped/unrun coverage, and any environmental limits. Separate tests implemented from tests executed.

## Test design principles

- **Testing Pyramid:** favor many focused unit tests, fewer integration tests, and a small number of high-value E2E journeys. Use this as a balance guide, not a rigid ratio.
- **Arrange–Act–Assert (AAA):** make setup, action, and expected result explicit in each test.
- **Risk-based coverage:** prioritize authentication/authorization, data writes, security boundaries, business-critical flows, and known failure modes.
- **Equivalence partitioning:** test representative valid and invalid input classes rather than every possible value.
- **Boundary value analysis:** test exact limits and adjacent values, such as maximum length and one over, minimum/maximum numeric values, and empty/null/type variations.
- **Test doubles:** use fakes/mocks at external boundaries (DB, HTTP, clock, filesystem) for isolated unit tests. Do not mistake fully mocked repository tests for proof that real SQL or deployment wiring works.
- Keep tests deterministic: control time/randomness when relevant, avoid order dependence, clean up resources, and make failures reproducible.

## Choosing the test level

- **Unit:** one function/component/service in isolation; fast feedback. Examples include validators, mapping functions, service rules, reducers, and UI states.
- **Integration:** neighboring modules connected through real interfaces. Examples include HTTP routes through middleware/controllers, API clients against a mock server, or repositories against an isolated test database.
- **E2E:** a browser or client exercises the full user-visible path through deployed/local services. Reserve for critical journeys and production-like wiring.
- Keep contract checks explicit: assert HTTP method/path, status, request/response shape, error envelope, and auth requirements when these are part of the public API.

## Tool selection

Choose tools by the repository's current language/framework and existing conventions:

- For JavaScript/TypeScript, consider the project's existing runner first; Vitest or Jest are common unit/component runners.
- For React, use React Testing Library for user-visible component behavior; use MSW or a small fetch mock to isolate network boundaries.
- For Express APIs, use Supertest or the existing HTTP test client to exercise routes without requiring a listening production server.
- For browser journeys, use the project's existing E2E tool or consider Playwright.
- For other stacks, select the idiomatic runner and libraries for that language/framework rather than adding a JavaScript-only solution.

Only install dependencies or alter scripts when requested work requires it. Pin/configure versions consistently with the repository lockfile and runtime. Keep test-only dependencies in the correct development/test dependency scope.

## Coverage checklist

Adapt this checklist to actual features; do not create irrelevant tests just to fill every row.

- **Backend input:** required/optional/null values, type/format, bounds, unknown fields, malformed payloads, pagination/filter limits, and validation before side effects.
- **Auth/security:** missing, malformed, expired, and wrong-scope/audience credentials as applicable; object-level authorization and cross-user/tenant isolation; safe error responses.
- **Persistence:** parameter binding, constraints, transaction success/rollback, concurrency behavior where relevant, and database outage mapping. Use a dedicated test DB for behavior that mocks cannot prove.
- **API contract:** success and failure status/body, not-found/conflict behavior, content types, and compatibility aliases when promised.
- **Frontend:** loading, empty, success, error, retry, disabled/in-flight controls, form retention on failure, state update only after server confirmation, filters, and refresh behavior.
- **End-to-end:** at least one critical success journey and a high-value failure/recovery path if the project is an interactive application.
- **Regression:** convert confirmed past bugs into focused reproducible tests.

## Safety and contract boundaries

- Never point destructive tests at production. Use disposable accounts/rows and a dedicated test database, then clean up.
- Do not put real credentials, tokens, cookies, personal data, or production connection strings in tests, fixtures, snapshots, reports, or logs.
- Preserve existing API contracts and data behavior unless the user explicitly authorizes a change. If the current behavior is ambiguous or a test requires changing the contract, surface the decision before changing it.
- Do not delete, truncate, or reset a database as routine test setup unless it is confirmed to be an isolated disposable test database.
- Do not report coverage percentages unless produced by an actual coverage tool; explain what the metric includes and excludes.
