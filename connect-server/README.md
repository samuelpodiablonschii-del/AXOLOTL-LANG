# TRG Connect Relay

Cloudflare Worker + SQLite Durable Object backend for TRG Studio collaboration.

## Deployed endpoint

- Base URL: https://trg-connect-relay.trgconnectstudio.workers.dev
- Health: GET /health
- Protocol version: 1

## Current server capabilities

- Create password-protected collaboration rooms.
- Eight-character room IDs.
- PBKDF2-SHA-256 password hashing (120,000 iterations); passwords are not stored in plaintext.
- Host-only approval/decline of incoming join requests.
- Random bearer tokens for the host and accepted participants.
- WebSocket relay for edit, cursor, snapshot and presence messages.
- Maximum 8 participants per room; invitations expire after 2 minutes.
- Rooms expire after 24 hours.
- Failed password attempts are rate-limited per source IP.
- Maximum relayed message size is 48 KiB.

## API

- `POST /api/rooms` with `{ "password": "...", "nickname": "..." }`
- `POST /api/rooms/{roomId}/join` with `{ "password": "...", "nickname": "..." }`
- `GET /api/rooms/{roomId}/requests/{requestId}` to poll an invitation decision
- `POST /api/rooms/{roomId}/requests/{requestId}/decision` with `Authorization: Bearer <hostToken>` and `{ "accept": true|false }`
- `wss://.../api/rooms/{roomId}/ws?token=<hostToken-or-participantToken>`

WebSocket message envelope:
`{ "type": "edit|cursor|snapshot|presence", "payload": { ... } }`

The relay assigns a monotonically increasing sequence number and forwards messages to other connected participants. It is a transport layer; conflict-free document editing and Android Studio UI integration must be implemented in the client before claiming end-to-end live collaboration.

## Deploy/update

Requires Wrangler and a Cloudflare account with Workers Scripts permissions:

```sh
npx wrangler deploy
```

The Worker uses a SQLite-backed Durable Object namespace declared in `wrangler.toml`.
