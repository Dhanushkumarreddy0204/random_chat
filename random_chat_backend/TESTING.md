# Random Chat Backend Testing Guide

This project includes a comprehensive automated testing suite covering unit logic, API endpoints, real-time socket flows, and load testing.

## Prerequisites
- Node.js (v18+)
- MongoDB (optional, tests use in-memory server)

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
Simulates high concurrency using Artillery.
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
