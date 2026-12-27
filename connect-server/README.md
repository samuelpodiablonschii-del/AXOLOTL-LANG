# TRG Connect

Cloudflare Worker + SQLite Durable Objects backend for TRG Studio collaboration.

## Deployed endpoint

- Base URL: https://trg-connect-relay.trgconnectstudio.workers.dev
- Health: GET /health
- Protocol version: 2

## Accounts

- Register with `POST /api/auth/register` using `{ "username": "...", "password": "..." }`.
- Sign in with `POST /api/auth/login`; the response contains a bearer token and username.
- Passwords are PBKDF2-SHA-256 hashes; plaintext passwords are not stored.
- Authenticated API requests use `Authorization: Bearer <accountToken>`.

## Rooms

- Create a room with `POST /api/rooms` and `{ "name": "...", "visibility": "public|friends|private" }`.
- Join with `POST /api/rooms/{roomId}/join` and the account bearer token.
- Room IDs are eight characters.
- Public rooms are discoverable to signed-in users. Friends-only rooms are shown to friends of the owner. Private rooms are shown to their owner and require an invitation for other users.
- `GET /api/rooms/list` returns rooms available to the signed-in user.
- `GET /api/rooms/{roomId}/data` returns the shared project for a room member.
- `POST /api/rooms/{roomId}/invite` invites a username.
- `POST /api/rooms/{roomId}/delete` deletes a room when authenticated with its owner token.

## Live collaboration

WebSocket URL:

`wss://trg-connect-relay.trgconnectstudio.workers.dev/api/rooms/{roomId}/ws`

Authenticate the WebSocket upgrade with:

`Authorization: Bearer <participantToken-or-ownerToken>`

Messages use the envelope:

`{ "type": "edit|snapshot|cursor|presence|file_create|file_delete|folder_create", "payload": { ... } }`

- The Durable Object stores project file contents and sends the current project in the initial `connected` message.
- Edits and snapshots are persisted before being relayed to other participants.
- Cursor and presence messages identify the participant and cursor color.
- The relay assigns increasing sequence numbers to collaboration messages.
- The Worker rejects oversized messages.

The Android editor applies incoming document updates while suppressing echo broadcasts, and sends local text and cursor changes over the authenticated WebSocket.

## Deploy/update

This Worker uses the existing SQLite-backed `TrgConnectRoom` Durable Object namespace. Keep the existing binding and declarative export in `wrangler.toml` when deploying updates.
