# Random Chat — Project and Market Report

26 November 2026 · Review of the local `random_chat` frontend and backend

## Executive summary

Random Chat is an account-based web app that puts people into live text conversations with others who choose the same room size. It already has source code for the full journey from signup and matchmaking to messaging and viewing saved conversations. Its strongest initial use is a scheduled, invite-only networking session for one adult campus club, orientation cohort, or hackathon. Organizers can bring participants online at the same time and give them a clear reason to talk.

The current code is suitable for a controlled development demo. Before a pilot with real users, fix real-time authentication and room authorization, define transcript retention, and verify the entire flow over a hosted connection. Market demand and willingness to pay remain hypotheses.

## How the project works

| Stage | What the code does |
| --- | --- |
| Account | React renders signup and login. Express handles account requests, and the frontend stores a JWT for authenticated REST calls. MongoDB stores user records. |
| Queue | The dashboard offers Duo (2 people), Trio (3), and Group (4). Each mode has a separate, in-process queue. It takes the earliest eligible entries from that queue. The server sets a 60-second timeout. |
| Room | When enough users are waiting, the server creates a chat record in MongoDB, joins the participants to a Socket.IO room, and emits a match event. React navigates to the chat screen. |
| Conversation | Clients send text through Socket.IO. The server checks length and message rate, writes messages into the MongoDB chat record, and then broadcasts them to the room. The UI has skip and exit flows. |
| History | The saved-chat API reads transcripts marked `SAVED` for the signed-in participant. Save and discard set a shared room status. Discard leaves the stored transcript in the database. |
| Operations | The backend exposes `/api/health` for liveness, `/ready` for MongoDB readiness, and `/metrics` for operational metrics. Queues, room tracking, and session state live in the Node process, so restarting it clears that in-memory state. Multiple instances would need coordinated matchmaking and room state. |

Example: At a hackathon, two registered attendees select Duo. The first waits until the second joins. The server opens a shared text room, and each person can introduce themselves and discuss what they want to build. Event-only access, topic prompts, and interest-based matching would be additions. Current matches are based on queue order and room size.

## Where it can be used

| Use case | How people would use it | Fit |
| --- | --- | --- |
| Hackathons and campus clubs | Meet potential teammates or other members in short, scheduled 1-to-1 rounds. | Best first pilot. An organizer can recruit participants and concentrate activity in one time slot. |
| Campus orientation | Offer guided introductions for a single incoming adult cohort. | Promising once organizer controls, access restrictions, and moderation are in place. |
| Language or interview practice | Match participants for text prompts, written answers, or feedback. | Plausible after adding topic or skill filters. Spoken practice would need voice or a handoff to another tool. |
| Open stranger chat | Let anyone join at any time for social discovery. | Weakest initial fit. Each queue needs enough simultaneous arrivals, and the operator needs a continuously staffed moderation process. |

## How it could work in the real market

| Product | What it offers today | Implication for Random Chat |
| --- | --- | --- |
| [Chatroulette](https://chatroulette.com/) | Random video conversations, with text chat available in its mobile app. It describes automated and human moderation. | Generic stranger matching already exists. A defined group, a specific activity, and clear moderation ownership give participants a concrete reason to choose Random Chat. |
| [Tandem](https://tandem.net/en/pages/about-us) | Language exchange over text, audio, and video. | Language is an established use case. A shorter, organizer-led text practice format would need its own audience and evidence of repeat use. |
| [Unibuddy Community](https://unibuddy.com/community/) | Peer introductions, profile-based connections, and recommended groups for incoming students. | Campus relationships are an established use case. A small live networking round is a narrower starting offer than a full campus community platform. |

**Proposed positioning:** Live, text-first introductions for people attending the same campus event or participating in the same community.

The main commercial risk is matching availability. Someone can time out in Duo while other attendees wait in Trio or Group. For a first pilot, run one scheduled Duo queue. Recruit through organizers that already have an audience. Run repeat sessions before adding more queues, filters, or communities that divide the available participants.

**Revenue hypothesis:** Keep joining free for attendees. After a successful pilot, test a flat fee per event with organizers that ask for repeat sessions, branded entry pages, or attendance and matchmaking summaries. Consider a recurring plan only after organizers repeatedly use and pay for the product. Pricing and demand have yet to be validated.

### Pilot design and success criteria

1. Recruit one organizer and aim for 30–50 adult participants at one 30-minute event. Start with Duo and a short introduction prompt. Assign an organizer to handle reports during the event.
2. Track the share of queue joins that match within 60 seconds, median and 90th-percentile wait, the share of matched rooms where both people send at least one message, and reports and resolution time. Add these measurements where current telemetry does not capture them. Use aggregate event data for evaluation.
3. Use provisional targets of at least 80% of queue joins matched within 60 seconds and at least 60% of matched rooms with a message from both sides. Ask the organizer whether they would host a second round and whether they would pay. These are pilot decision thresholds, not measured results or market benchmarks.

## Readiness before inviting users

| Priority | Finding | Required change |
| --- | --- | --- |
| Critical | `socketAuth.js` accepts a client-supplied identity before JWT verification. Some room operations lack consistent participant authorization, and the message path accepts sender data from the client. | Require a verified token for every socket, derive identity server-side, and enforce active room membership on messaging and room state changes. |
| High | All messages are written as they are exchanged. Save/discard changes the shared room status. Discard retains data, and the history API also includes other participants’ email addresses. | Decide who can save and view a transcript, document when unsaved messages expire, remove unnecessary email fields, and test that the UI accurately explains retention and deletion. |
| High | The frontend HTTP and Socket.IO URLs point to localhost. Socket.IO has separate hardcoded local origins. | Configure production HTTPS/WSS endpoints and align permitted origins. Smoke-test deployed signup, queueing, two-way messaging, skip, and history from separate devices. |
| High | The source reviewed has no dedicated user reporting, blocking, or moderation workflow. | Add report and block controls, restricted organizer access, a review process, and basic account/connection abuse controls before a pilot with real participants. |
| Medium | Reconnect handling coexists with disconnect cleanup that closes active rooms. Save/discard and end are emitted separately. | Specify behavior for transient disconnects and participant exit, then test reconnection, save/discard ordering, and skip/requeue with multiple clients. |
| Later | Matchmaking and active room state are in memory. | Measure a single instance in the pilot. Add shared state and multi-instance Socket.IO coordination before horizontal scaling. |

## Verification and evidence

- Reviewed frontend routes, socket and chat contexts, dashboard, backend routes, JWT middleware, matchmaking and room services, chat schema, and tests. Key files include `random_chat_frontend/src/context/ChatContext.jsx`, `random_chat_frontend/src/context/SocketContext.jsx`, `random_chat_backend/src/services/socketManager.js`, `random_chat_backend/src/services/SafetyQueue.js`, `random_chat_backend/src/middleware/socketAuth.js`, and `random_chat_backend/src/controllers/chatController.js`.
- Node.js syntax checks passed for all 33 backend source and test JavaScript files. The repository includes tests for authentication, chat APIs, matchmaking, messaging, disconnects, and reconnects.
- Package installation failed. Offline caches lacked required packages, the backend registry lookup failed, and the frontend online retry ended with an npm error. The frontend build, automated test suite, end-to-end behavior, and live deployment remain unverified.
- The market comparison uses the linked vendors’ public product pages. User demand, retention, market size, and willingness to pay have not been measured for Random Chat.
