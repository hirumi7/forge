import assert from "node:assert/strict";
import test from "node:test";
import { queueReminder } from "../fixtures/reminders/src/delivery.ts";

const invite = {
  status: "invited",
  optedOut: false,
  lastMessageMs: null,
  deliveryKey: "invitation:1",
} as const;
function fixture() {
  let timeMs = 0;
  const outbox = new Map<string, "invite" | "remind">();
  return {
    outbox,
    advance(ms: number) {
      timeMs += ms;
    },
    queue(request: Parameters<typeof queueReminder>[0]) {
      return queueReminder(request, () => timeMs, outbox);
    },
  };
}

test("first contact is queued once per delivery key, including a retry", () => {
  const { queue, outbox } = fixture();
  assert.equal(queue(invite), "queued");
  assert.equal(queue(invite), "duplicate");
  assert.equal(queue({ ...invite, deliveryKey: "invitation:2" }), "queued");
  assert.deepEqual(
    [...outbox],
    [
      ["invitation:1", "invite"],
      ["invitation:2", "invite"],
    ],
  );
});

test("a wait does not reserve a key, and epoch zero is a real prior contact", () => {
  const { queue, outbox, advance } = fixture();
  const request = { ...invite, deliveryKey: "reminder:1", lastMessageMs: 0 };
  assert.equal(queue(request), "wait");
  advance(86_399_999);
  assert.equal(queue(request), "wait");
  assert.equal(outbox.size, 0);
  advance(1);
  assert.equal(queue(request), "queued");
  assert.equal(queue(request), "duplicate");
  assert.deepEqual([...outbox], [["reminder:1", "remind"]]);
});

test("exclusions suppress delivery, even if a message would otherwise be due", () => {
  const { queue, advance, outbox } = fixture();
  advance(100_000_000);
  assert.equal(queue({ ...invite, optedOut: true }), "wait");
  assert.equal(queue({ ...invite, status: "submitted", lastMessageMs: 0 }), "wait");
  assert.equal(outbox.size, 0);
});

test("the same clock can make a started survey due before an invited survey", () => {
  const { queue, advance, outbox } = fixture();
  const request = { ...invite, lastMessageMs: 0 };
  advance(18 * 3_600_000);
  assert.equal(queue(request), "wait");
  assert.equal(queue({ ...request, status: "started" }), "queued");
  assert.deepEqual([...outbox], [["invitation:1", "remind"]]);
});
