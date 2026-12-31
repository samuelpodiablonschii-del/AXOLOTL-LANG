import test from "node:test";
import assert from "node:assert/strict";
import { TrgConnectRoom } from "../worker.js";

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
    const ws = {
      readyState: 1,
      messages,
      send(raw) { messages.push(JSON.parse(raw)); },
      close(code, reason) { this.closed = { code, reason }; },
      deserializeAttachment() { return { username, color: "#b197fc", connectedAt: 1, lastSeenAt: Date.now() }; },
      serializeAttachment() {}
    };
    sockets.push(ws);
    return ws;
  }
  return { room, ctx, values, socket };
}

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
