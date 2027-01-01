import assert from "node:assert/strict";
import test from "node:test";
import { actionFor } from "../fixtures/reminders/src/reminders.ts";
import { cases, caseName } from "./contract.ts";

for (const row of cases) {
  const [, status, optedOut, hoursSinceMessage, expected] = row;
  test(caseName(row), () => {
    assert.equal(actionFor({ status, optedOut, hoursSinceMessage }), expected);
  });
}
