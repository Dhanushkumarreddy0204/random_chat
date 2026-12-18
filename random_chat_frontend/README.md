# Random Chat

## Run locally

Use Node 22 and a running MongoDB instance. In `random_chat_backend`, set `MONGODB_URI` and a private `JWT_SECRET` in the environment or local `.env`, then run `npm ci` and `npm run dev`. In `random_chat_frontend`, run `npm ci` and `npm run dev`. The Vite development server proxies `/api` and `/socket.io` to port 5000.

## Host the app

For a frontend and backend on different origins, set `VITE_API_URL` to the backend HTTPS URL ending in `/api` and `VITE_SOCKET_URL` to the backend HTTPS origin before building. Set `CLIENT_URL` to the exact frontend origin and `NODE_ENV=production` on the backend. Express and Socket.IO both use this same allowlist; production startup requires `CLIENT_URL`. For Vercel, configure the two `VITE_` variables in the frontend project's environment settings and redeploy after changing them. Same-origin hosting can use the default paths if the proxy forwards API and WebSocket traffic. The frontend host needs history fallback to `index.html` for client-side routes.

## Run an event round

Set these backend variables and restart the API. Keep the invite code private and distribute it through the event organizer.

| Variable | Value |
| --- | --- |
| `CHAT_EVENT_ID` | A unique identifier for the event. |
| `CHAT_EVENT_NAME` | The name shown to attendees. |
| `CHAT_EVENT_CODE` | A randomly generated code shared only with attendees. |
| `CHAT_EVENT_PROMPT` | An optional icebreaker displayed inside the chat. |
| `CHAT_MODERATOR_ID` | The MongoDB user ID of the account that reviews reports. The Reports link appears after sign-in. |

Participants enter the invite code in the lobby to join the event Duo queue. Public Duo, Trio, and Group still run independently. One backend process owns the queues and active rooms. Keep one instance for a pilot.

Use `/metrics` on the backend to see queued users who matched, timed out, or canceled, match wait times, and rooms where at least two people sent a message. In production, this endpoint requires a bearer token from the moderator account.

Unsaved transcripts from new rooms are scheduled for deletion after 24 hours through a MongoDB TTL index. Confirm the index exists when the host disables automatic index creation. Saved copies remain in the history of the participant who saved them. Moderation reports contain the reported account and reason and expire after 30 days.
