import test from "node:test";
import assert from "node:assert/strict";
import { actionFor as original } from "../fixtures/reminders/legacy/reminders.ts";
import { actionFor as candidate } from "../fixtures/reminders/src/reminders.ts";
import type { Action, Participant } from "../fixtures/reminders/types.ts";

const cases: [Participant["status"], boolean, number | null, Action][] = [
  ["invited", false, null, "invite"],
  ["invited", false, 0, "wait"],
  ["started", false, 23, "wait"],
  ["started", false, 24, "remind"],
  ["invited", false, 25, "remind"],
  ["submitted", false, 72, "wait"],
  ["submitted", false, null, "wait"],
  ["started", true, 72, "wait"],
  ["invited", true, null, "wait"],
];
for (const [status, optedOut, hoursSinceMessage, expected] of cases) {
  test(
    [status, optedOut, String(hoursSinceMessage), expected].join(" / "),
    () => {
      const person = { status, optedOut, hoursSinceMessage };
      assert.equal(original(person), expected);
      assert.equal(candidate(person), expected);
    },
  );
}
