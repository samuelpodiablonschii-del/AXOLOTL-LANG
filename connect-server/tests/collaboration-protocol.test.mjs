import test from "node:test";
import assert from "node:assert/strict";
import { TrgConnectRoom, leaderboardValue } from "../worker.js";

function makeHarness() {
  const values = new Map();
  const sockets = [];
  const ctx = {
    storage: {
      async get(key) { return values.get(key); },
      async put(key, value) { values.set(key, structuredClone(value)); },
      async setAlarm() {}
    },
    getWebSockets() { return sockets; }
  };
  const room = new TrgConnectRoom(ctx, {});
  function socket(username) {
    const messages = [];
    const token = "token-" + username;
    const participants = values.get("participants") || {};
    participants[token] = participants[token] || { username, joinedAt: Date.now() };
    values.set("participants", participants);
    let attachment = { username, participantToken: token, color: "#b197fc", connectedAt: Date.now(), lastSeenAt: Date.now() };
    const ws = {
      readyState: 1,
      messages,
      send(raw) { messages.push(JSON.parse(raw)); },
      close(code, reason) { this.closed = { code, reason }; this.readyState = 3; },
      deserializeAttachment() { return structuredClone(attachment); },
      serializeAttachment(value) { attachment = structuredClone(value); }
    };
    sockets.push(ws);
    return ws;
  }
  return { room, ctx, values, socket };
}

test("legacy TRG account IDs migrate to AXO IDs without changing their numeric identity", async () => {
  const values = new Map();
  values.set("users", {
    samuel: { username: "Samuel", accountId: "TRG-000007", createdAt: 1700000000000 }
  });
  values.set("sessions", { existingSession: { username: "Samuel", createdAt: Date.now() } });
  const ctx = {
    storage: {
      async get(key) { return values.get(key); },
      async put(key, value) { values.set(key, structuredClone(value)); },
      async setAlarm() {}
    },
    getWebSockets() { return []; }
  };
  const room = new TrgConnectRoom(ctx, {});
  const response = await room.fetch(new Request("https://global/identity", {
    headers: { Authorization: "Bearer existingSession" }
  }));
  assert.equal(response.status, 200);
  const identity = await response.json();
  assert.equal(identity.accountId, "AXO-000007");
  const users = await ctx.storage.get("users");
  assert.equal(users.samuel.accountId, "AXO-000007");
  assert.equal(users.samuel.legacyAccountId, "TRG-000007");
  assert.equal(await ctx.storage.get("nextAccountId"), 8);
});

test("sign out revokes the active AxoConnect bearer session", async () => {
  const values = new Map();
  values.set("users", { samuel: { username: "Samuel", accountId: "AXO-000007" } });
  values.set("sessions", { activeSession: { username: "Samuel", createdAt: Date.now() } });
  const ctx = {
    storage: {
      async get(key) { return values.get(key); },
      async put(key, value) { values.set(key, structuredClone(value)); },
      async setAlarm() {}
    },
    getWebSockets() { return []; }
  };
  const room = new TrgConnectRoom(ctx, {});
  const response = await room.fetch(new Request("https://global/logout", {
    method: "POST",
    headers: { Authorization: "Bearer activeSession" }
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { loggedOut: true });
  assert.equal((await ctx.storage.get("sessions")).activeSession, undefined);
});

test("revision writes persist, increment revisions, and broadcast only after commit", async () => {
  const h = makeHarness(), alice = h.socket("Alice"), bob = h.socket("Bob");
  await h.room.webSocketMessage(alice, JSON.stringify({
    type: "edit",
    payload: { path: "src/main.axo", text: "say one", baseRevision: 0, operationId: "alice-1" }
  }));
  const project = await h.ctx.storage.get("project");
  assert.equal(project["src/main.axo"].content, "say one");
  assert.equal(project["src/main.axo"].revision, 1);
  assert.equal(alice.messages.at(-1).type, "ack");
  assert.equal(alice.messages.at(-1).revision, 1);
  assert.equal(bob.messages.at(-1).type, "edit");
  assert.equal(bob.messages.at(-1).sequence, 1);
});

test("stale concurrent writes return the authoritative version without overwriting it", async () => {
  const h = makeHarness(), alice = h.socket("Alice"), bob = h.socket("Bob");
  await h.room.webSocketMessage(alice, JSON.stringify({
    type: "edit", payload: { path: "main.axo", text: "Alice", baseRevision: 0, operationId: "a1" }
  }));
  await h.room.webSocketMessage(bob, JSON.stringify({
    type: "edit", payload: { path: "main.axo", text: "Bob", baseRevision: 0, operationId: "b1" }
  }));
  const project = await h.ctx.storage.get("project");
  assert.equal(project["main.axo"].content, "Alice");
  assert.equal(project["main.axo"].revision, 1);
  const conflict = bob.messages.find(x => x.type === "conflict");
  assert.ok(conflict);
  assert.equal(conflict.payload.content, "Alice");
  assert.equal(conflict.payload.revision, 1);
});

test("duplicate operation IDs are acknowledged idempotently", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  const message = JSON.stringify({
    type: "edit", payload: { path: "main.axo", text: "once", baseRevision: 0, operationId: "retry-safe-id" }
  });
  await h.room.webSocketMessage(alice, message);
  await h.room.webSocketMessage(alice, message);
  const project = await h.ctx.storage.get("project");
  assert.equal(project["main.axo"].revision, 1);
  assert.equal(alice.messages.filter(x => x.type === "ack").length, 2);
  assert.equal(alice.messages.at(-1).duplicate, true);
});

test("path traversal is rejected and leaves the project unchanged", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  await h.room.webSocketMessage(alice, JSON.stringify({
    type: "edit", payload: { path: "../outside.axo", text: "unsafe", baseRevision: 0, operationId: "bad-path" }
  }));
  assert.equal(await h.ctx.storage.get("project"), undefined);
  assert.equal(alice.messages.at(-1).type, "protocol_error");
});

test("resync returns the authoritative room snapshot without writing", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  await h.ctx.storage.put("project", { "main.axo": { type: "file", content: "authoritative", revision: 7 } });
  await h.room.webSocketMessage(alice, JSON.stringify({ type: "resync" }));
  const connected = alice.messages.at(-1);
  assert.equal(connected.type, "connected");
  assert.equal(connected.project["main.axo"].revision, 7);
  assert.equal((await h.ctx.storage.get("project"))["main.axo"].revision, 7);
});


test("reconnect resync restores the committed room snapshot without replaying stale local text", async () => {
  const h = makeHarness(), first = h.socket("Alice");
  await h.room.webSocketMessage(first, JSON.stringify({
    type: "edit", payload: { path: "main.axo", text: "committed", baseRevision: 0, operationId: "before-drop" }
  }));
  first.close(1006, "simulated network loss");
  const reconnected = h.socket("Alice");
  await h.room.webSocketMessage(reconnected, JSON.stringify({ type: "resync" }));
  const snapshot = reconnected.messages.at(-1);
  assert.equal(snapshot.type, "connected");
  assert.equal(snapshot.project["main.axo"].content, "committed");
  assert.equal(snapshot.project["main.axo"].revision, 1);
  assert.equal(snapshot.sequence, 1);
});

test("resync sequence watermark advances with committed room operations", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  await h.room.webSocketMessage(alice, JSON.stringify({
    type: "edit", payload: { path: "main.axo", text: "v1", baseRevision: 0, operationId: "watermark-1" }
  }));
  await h.room.webSocketMessage(alice, JSON.stringify({ type: "resync" }));
  assert.equal(alice.messages.at(-1).sequence, 1);
});

test("revoked room membership closes an already-connected socket before accepting edits", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  const participants = await h.ctx.storage.get("participants");
  delete participants["token-Alice"];
  await h.ctx.storage.put("participants", participants);
  await h.room.webSocketMessage(alice, JSON.stringify({
    type: "edit", payload: { path: "main.axo", text: "must not persist", baseRevision: 0, operationId: "revoked-write" }
  }));
  assert.equal(alice.closed.code, 4003);
  assert.equal(await h.ctx.storage.get("project"), undefined);
});

test("expired room membership is rejected during WebSocket authentication", async () => {
  const h = makeHarness();
  await h.ctx.storage.put("meta", { id: "ROOM1234", owner: "Owner", ownerToken: "owner-secret" });
  const participants = await h.ctx.storage.get("participants");
  participants["token-Alice"].joinedAt = Date.now() - 604800001;
  await h.ctx.storage.put("participants", participants);
  const response = await h.room.fetch(new Request("https://room/ws", {
    headers: { Upgrade: "websocket", Authorization: "Bearer token-Alice" }
  }));
  assert.equal(response.status, 401);
});

test("heartbeat timeout closes stale sockets during the Durable Object alarm", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  const attachment = alice.deserializeAttachment();
  attachment.lastSeenAt = Date.now() - 46000;
  alice.serializeAttachment(attachment);
  await h.room.alarm();
  assert.equal(alice.closed.code, 4008);
});

test("revoked credentials cannot continue sending heartbeat messages", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  await h.ctx.storage.put("participants", {});
  await h.room.webSocketMessage(alice, JSON.stringify({ type: "heartbeat" }));
  assert.equal(alice.closed.code, 4003);
});


test("valid heartbeats receive a server acknowledgement and current sequence", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  await h.ctx.storage.put("seq", 12);
  await h.room.webSocketMessage(alice, JSON.stringify({ type: "heartbeat" }));
  const ack = alice.messages.at(-1);
  assert.equal(ack.type, "heartbeat_ack");
  assert.equal(ack.sequence, 12);
  assert.ok(Number.isFinite(ack.serverTime));
});

test("valid heartbeats extend an active room session beyond its original join date", async () => {
  const h = makeHarness(), alice = h.socket("Alice");
  const participants = await h.ctx.storage.get("participants");
  participants["token-Alice"].joinedAt = Date.now() - 8 * 24 * 60 * 60 * 1000;
  participants["token-Alice"].lastSeenAt = Date.now() - 15000;
  await h.ctx.storage.put("participants", participants);
  await h.room.webSocketMessage(alice, JSON.stringify({ type: "heartbeat" }));
  const refreshed = await h.ctx.storage.get("participants");
  assert.ok(refreshed["token-Alice"].lastSeenAt >= participants["token-Alice"].lastSeenAt);
  assert.equal(alice.closed, undefined);
});

test("unknown room credentials cannot open a live WebSocket", async () => {
  const h = makeHarness();
  await h.ctx.storage.put("meta", { id: "ROOM1234", owner: "Owner", ownerToken: "owner-secret" });
  const response = await h.room.fetch(new Request("https://room/ws", {
    headers: { Upgrade: "websocket", Authorization: "Bearer forged-token" }
  }));
  assert.equal(response.status, 401);
});


test("leaderboard reads room joins from roomStats and coding totals from codingStats", () => {
  const user = { username: "A", roomStats: { totalJoins: 7 }, codingStats: { totalSeconds: 120, totalCharacters: 450, totalLines: 12 } };
  assert.equal(leaderboardValue(user, "roomJoins"), 7);
  assert.equal(leaderboardValue(user, "seconds"), 120);
  assert.equal(leaderboardValue(user, "characters"), 450);
  assert.equal(leaderboardValue(user, "lines"), 12);
  assert.equal(leaderboardValue({ username: "B" }, "roomJoins"), 0);
});
