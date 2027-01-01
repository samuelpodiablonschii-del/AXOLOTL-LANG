# Axolotl Connect

Cloudflare Worker + SQLite Durable Objects backend for Axolotl Studio collaboration.

## Deployed endpoint

The product is branded **Axolotl Connect** (short name **AxoConnect**). The current Cloudflare hostname below is a legacy infrastructure name, not the product name; it remains unchanged for backward compatibility.

- Base URL: https://trg-connect-relay.trgconnectstudio.workers.dev
- Health: GET /health
- Protocol version: 3 (revision-aware collaboration)

## Accounts

- Register with `POST /api/auth/register` using `{ "username": "...", "password": "..." }`.
- Sign in with `POST /api/auth/login`; the response contains a bearer token and username.
- Passwords are PBKDF2-SHA-256 hashes; plaintext passwords are not stored.
- Authenticated API requests use `Authorization: Bearer <accountToken>`.

## Rooms

- Create a room with `POST /api/rooms` and `{ "name": "...", "visibility": "public|friends|private" }`. Private rooms may include an optional `password` (8–128 characters); only a salted PBKDF2-SHA-256 hash is stored. Invited/whitelisted members can join without the password, while other users must provide it.
- Join with `POST /api/rooms/{roomId}/join` and the account bearer token. For password-protected private rooms, include `{ "password": "..." }`; invitations bypass the password.
- Room IDs are eight characters. Owners can rename a room with `POST /api/rooms/{roomId}/admin/rename` and `{ "name": "New room name" }`, authenticated with the room owner token.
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

- The Durable Object stores project file contents and sends the authoritative project in the initial `connected` message. File records include a monotonically increasing per-file `revision`.
- Protocol v3 document writes (`edit` and `snapshot`) include `baseRevision` and a unique `operationId`. The server accepts a write only when its base revision matches the current revision, persists the new content, increments the revision and sequence, then returns an `ack`.
- Duplicate operation IDs are acknowledged idempotently for a bounded recent-operation window. A stale base revision returns a `conflict` message containing the current room copy; stale writes are not silently accepted.
- Clients must keep local edits when a conflict is reported. Android offers an explicit keep-mine/use-room-version choice. Windows preserves the local file, writes the room copy to a sibling `.room-conflict` file, and provides an explicit keep-local-and-publish action after manual merging.
- Cursor and presence messages identify the participant and cursor color. The relay assigns increasing sequence numbers to collaboration messages.
- `file_create`, `file_delete`, and `folder_create` synchronise project-tree changes. Windows Connect currently supports sending individual files up to 48 KiB and live synchronisation of the active source file.
- A `resync` message returns a fresh authoritative project snapshot without publishing client text; clients use it when switching documents or recovering a connection. The `connected` response to both a new WebSocket connection and `resync` includes the room-wide `sequence` watermark, allowing clients to establish a clear ordering boundary between the snapshot and subsequent events. Valid `heartbeat` messages receive a `heartbeat_ack` containing server time and the current sequence watermark, so clients can measure relay responsiveness rather than treating an open socket as proof of a healthy connection.
- Project paths are validated and messages larger than 64 KiB are rejected.
- Legacy clients that omit `baseRevision` remain compatible, but do not receive stale-write protection. All current Android and Windows editor clients should use protocol v3.

The Android editor uses debounced revision-aware writes, acknowledgements, exponential reconnect backoff, heartbeat presence, and a project polling fallback. It does not blindly publish a full snapshot on every reconnect. Windows uses a single in-flight document write, revision acknowledgements, 15-second presence heartbeats, exponential reconnect backoff, conflict-copy preservation, and an explicit publish action after manual merging.

Room sessions are now checked against the Durable Object's current membership record on every incoming WebSocket message, not only during the initial upgrade. Revoking a participant therefore invalidates an already-open socket before its next edit or heartbeat can be accepted. Participant heartbeats refresh the server-side inactivity timestamp; the seven-day expiry is an inactivity limit rather than a fixed maximum connection age. The room alarm closes sockets whose heartbeat is older than 45 seconds, whose membership was revoked, or whose inactivity session expired. A reconnect within the active session receives the authoritative room snapshot through the initial `connected` message or an explicit `resync`.

**Reliability boundary:** this protocol provides optimistic concurrency control and explicit conflict detection, not a CRDT or character-level operational transform. Simultaneous edits to the same document are protected from silent overwrites, but require a user to resolve the conflict.

## Deploy/update

This Worker uses the existing SQLite-backed `TrgConnectRoom` Durable Object namespace. Both the deployed Worker name (`trg-connect-relay`) and Durable Object class (`TrgConnectRoom`) are intentionally retained as internal compatibility identifiers; renaming either requires a planned Cloudflare migration to avoid breaking the live endpoint or losing access to existing room storage. Keep the existing binding and declarative export in `wrangler.toml` when deploying updates.

Run the local protocol regression tests before deployment (Node.js 18 or newer):

```sh
cd connect-server
npm run test:collaboration
```

From the repository root, deploy the backend separately from the Android APK:

```sh
cd connect-server
npx wrangler deploy
```

The command uses the existing `wrangler.toml` and requires Wrangler authentication for the Cloudflare account that owns the existing `trg-connect-relay` worker (its legacy deployment name is intentionally retained to preserve the deployed URL and room storage). Deploying the Android APK alone does not publish Worker changes.

## Direct and group messaging

All messaging endpoints require the account bearer token.

- `GET /api/chat/direct/list` returns the signed-in account's direct conversations.
- `GET /api/chat/direct/history?with=username` loads the latest messages with an existing friend.
- `POST /api/chat/direct/send` accepts `{ "to": "username", "text": "..." }`. Direct messages are limited to existing friends.
- `GET /api/chat/groups/list` lists the groups the account belongs to.
- `POST /api/chat/groups/create` accepts `{ "name": "...", "members": ["friend1", "friend2"] }`.
- `GET /api/chat/groups/{groupId}/messages` loads group history.
- `POST /api/chat/groups/{groupId}/send` accepts `{ "text": "..." }`.
- Group admins can use `POST /api/chat/groups/{groupId}/add` with `{ "username": "..." }` and `POST /api/chat/groups/{groupId}/rename` with `{ "name": "..." }`.
- Members can leave with `POST /api/chat/groups/{groupId}/leave`.
- Message text is limited to 2,000 characters. Direct and group history is retained on the relay.

## Account deletion

- `POST /api/account/delete/prepare` requires the current bearer token and `{ "password": "..." }`. It verifies the password and returns a five-minute, single-session confirmation challenge.
- `POST /api/account/delete/confirm` requires `{ "challenge": "...", "confirmation": "DELETE MY ACCOUNT" }` and the same bearer token.
- Successful deletion revokes every session, removes the account and friend relationships, clears direct conversations and authored group messages, removes group membership, revokes the account's participant sessions from rooms it joined, deletes rooms owned by the account, and transfers group ownership where possible.
- Account deletion is permanent. Local Axolotl Studio project files are not part of the Connect account and are not deleted by this endpoint.


## Profiles and administrator controls

- `GET /api/profile/me` returns the signed-in user's private profile settings.
- `GET /api/profile/view?username=...` returns public profile fields only.
- `POST /api/profile/update` accepts `displayName`, `bio`, `email` and an optional HTTPS `avatarUrl`. Email addresses are not included in public profile responses.
- The existing `Samuel` account can be promoted once if it was created before the administrator bootstrap cutoff. The account must authenticate first; registering that username after deployment cannot claim admin rights.
- `GET /api/admin/users` lists account names, creation dates, roles and ban state. `POST /api/admin/ban` and `POST /api/admin/unban` accept `{ "username": "..." } and require administrator access. Bans revoke account sessions and room memberships, and suspend owner access to rooms owned by that account. Existing collaborators can continue using those rooms.
- The admin role is checked on the server for every administrative action; the shield badge in the Android app is only a display indicator.

## Two-factor authentication

- `POST /api/security/2fa/setup` creates a pending TOTP secret and returns an `otpauth://` URI.
- Add the secret to an authenticator app, then call `POST /api/security/2fa/verify` with `{ "code": "123456" } to enable it.
- Subsequent logins require the current six-digit authenticator code in the login body as `totp`.
- `POST /api/security/2fa/disable` requires the current password and authenticator code.
- Email addresses can be stored privately on profiles, but email-delivered codes are not enabled. Cloudflare needs a verified sender domain and an Email Sending binding before it can send transactional codes; the Proton address is a recipient, not a sender domain.


## Server-driven Connect interface and account IDs

- Account IDs are permanent public identifiers such as `TRG-000001`. Existing accounts are assigned IDs on their next request in original creation-time order; new accounts receive the next sequence. IDs are returned by identity/profile APIs and shown in the admin account list.
- `GET /api/connect/config` returns the versioned declarative Connect menu and announcement. The Android app downloads this configuration when opening Connect and caches it for offline fallback.
- Administrators publish configuration with `POST /api/admin/connect-config` and `{ "config": { "announcement": "...", "menu": [...] } }`. Menu actions are restricted to a fixed allowlist in the native app; the server cannot send executable code.
- Remote menu labels, visibility and announcements can change without an APK update. Changes to native screens or Android capabilities still require an app update. This is the first server-driven UI layer; individual native screens can be migrated progressively.


## Server-driven Connect interface and account IDs

- Account IDs are permanent public identifiers such as `TRG-000001`. Existing accounts are assigned IDs on their next request in original creation-time order; new accounts receive the next sequence. IDs are returned by identity/profile APIs and shown in the admin account list.
- `GET /api/connect/config` returns the versioned declarative Connect menu and announcement. The Android app downloads this configuration when opening Connect and caches it for offline fallback.
- Administrators publish configuration with `POST /api/admin/connect-config` and `{ "config": { "announcement": "...", "menu": [...] } }`. Menu actions are restricted to a fixed allowlist in the native app; the server cannot send executable code.
- Remote menu labels, visibility and announcements can change without an APK update. Changes to native screens or Android capabilities still require an app update. This is the first server-driven UI layer; individual native screens can be migrated progressively.


## Server-driven Connect interface and account IDs

- Account IDs are permanent public identifiers such as `TRG-000001`. Existing accounts are assigned IDs on their next request in original creation-time order; new accounts receive the next sequence. IDs are returned by identity/profile APIs and shown in the admin account list.
- `GET /api/connect/config` returns the versioned declarative Connect menu and announcement. The Android app downloads this configuration when opening Connect and caches it for offline fallback.
- Administrators publish configuration with `POST /api/admin/connect-config` and `{ "config": { "announcement": "...", "menu": [...] } }`. Menu actions are restricted to a fixed allowlist in the native app; the server cannot send executable code.
- Remote menu labels, visibility and announcements can change without an APK update. Changes to native screens or Android capabilities still require an app update. This is the first server-driven UI layer; individual native screens can be migrated progressively.

## Administrator account and room management

All routes below require a valid administrator bearer token. The server verifies the admin role for every action.

- `POST /api/admin/rename-account` accepts `{ "username": "oldName", "newUsername": "newName" }`. It preserves the permanent account ID and migrates sessions, friend/block lists, direct-message history, group membership, invitations, room ownership and room participants.
- `POST /api/admin/temp-ban` accepts `{ "username": "name", "hours": 24 }`. Durations must be 1–8760 hours. Sessions and active room memberships are revoked; the ban expires automatically.
- `POST /api/admin/ban` and `POST /api/admin/unban` remain available for permanent bans and reinstatement. The primary `Samuel` administrator account is protected.
- `GET /api/admin/rooms` lists all registered rooms, including private rooms.
- `POST /api/admin/room/rename` accepts `{ "id": "ROOMCODE", "name": "New room name" }` and updates room listings and pending invitations.
- `POST /api/admin/room/delete` accepts `{ "id": "ROOMCODE" }`. This permanently deletes the room's Durable Object data, shared project files, memberships and invitations.

The Android admin panel exposes these actions under **ROOM MANAGEMENT** and the account controls on each user row.


## Windows desktop client

The repository builds `AxoConnect.exe` from `Axolotl-Connect-Windows.cpp` as the primary native Win32/WinHTTP client (the build also emits `Axolotl-Connect.exe` as a legacy filename alias). The Axolotl Studio toolbar opens Axolotl Connect with the current source file. It supports account registration and login, optional TOTP codes, room listing/creation/joining (including private-room passwords), owner room renaming, active-file WebSocket sync, and sending individual files to room members. Shared file transfers from this first Windows client are limited to 48 KiB per file. Multi-file project navigation, chat, friend/profile management, presence/cursor UI, and the full Android administration interface remain future parity work.

Build the Windows suite with `build.bat`; build the self-contained installer with `build-installer.bat`. The installer places `AxoConnect.exe` and the `Axolotl-Connect.exe` compatibility alias beside Axolotl Studio.
