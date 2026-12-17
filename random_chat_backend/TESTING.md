# Random Chat Backend Testing Guide

This project includes a comprehensive automated testing suite covering unit logic, API endpoints, real-time socket flows, and load testing.

## Prerequisites
- Node.js 22
- MongoDB (optional, tests use in-memory server)

## Local development

Use a private JWT_SECRET in .env. Keep the same secret across restarts.
Run npm run dev:local from random_chat_backend for a loopback-only MongoDB instance.
Its data lives in .local-mongo and stays separate from Atlas. The first run may download a MongoDB binary.
Run npm run dev in random_chat_frontend in a second terminal and open http://localhost:5173.
The frontend proxies API and socket requests to localhost port 5000.

To use the configured database, stop the local backend and run npm run dev instead.
Startup verifies MONGODB_URI with a ping. GET /ready returns 200 when connected.
A DNS failure before authentication requires working SRV/TXT resolution or a standard
connection string provided by Atlas. Keep the URI private.

For event matching set CHAT_EVENT_ID, CHAT_EVENT_NAME and CHAT_EVENT_CODE in the backend
environment and restart. Set CHAT_MODERATOR_ID to the account ID of the designated reviewer.
The event form stays hidden until all three event values exist.

Generate a one-time recovery code in the lobby while signed in. Store it privately.
Resetting a password consumes the code and revokes existing sessions. Generate another after login.

## Running Tests

### 1. Run All Tests
Executes unit, integration, and socket flow tests.
```bash
npm test
```

### 2. Watch Mode
Reruns tests on file changes.
```bash
npm run test:watch
```

### 3. Load Testing
Run the authenticated concurrency test for 20 clients in 10 rooms with an isolated database.

```bash
npm test -- --runInBand tests/socket/concurrency.test.js
```

The older Artillery scenario below uses placeholder room IDs and unauthenticated connections.
It does not verify successful chat delivery.
```bash
npm run test:load
```

## Test Structure

- **`tests/unit/`**: Tests for core logic (`UserStateManager`, `SafetyQueue`, `RoomRegistry`). Mocked where possible.
- **`tests/integration/`**: Tests for HTTP API endpoints (`auth`, `chat`) using `supertest`.
- **`tests/socket/`**: End-to-end tests for real-time flows using `socket.io-client`.
  - `matchmaking.test.js`: Verifies queue joining and match creation.
  - `messaging.test.js`: Verifies message delivery between clients.
  - `disconnect.test.js`: Verifies cleanup and notifications.
  - `reconnect.test.js`: Verifies session restoration.

## CI/CD
A GitHub Actions workflow is located at `.github/workflows/test.yml`. It runs:
- `npm ci`
- `npm test`
On every push/PR to `main`.
