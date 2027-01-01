import assert from "node:assert/strict";
import test from "node:test";
import { validateRun } from "../tools/v1-01/evidence.ts";
import { caseName, cases } from "./contract.ts";

const target = { runId: "current", snapshotId: "current-source" };
const tests = cases.map((row) => ({ name: caseName(row), status: "pass" }));
const complete = { ...target, tests };

test("a complete fresh capture passes and a real failure remains visible", () => {
  assert.deepEqual(validateRun(target, complete), []);
  const failed = tests.map((t) => (t.name.startsWith("R12 ") ? { ...t, status: "fail" } : t));
  assert.deepEqual(validateRun(target, { ...target, tests: failed }), [
    "R12 | started / 12h -> remind",
  ]);
});

for (const [description, evidence] of Object.entries({
  "different snapshot": { ...complete, snapshotId: "older-source" },
  "previous run of the same code": { ...complete, runId: "previous" },
  "missing capture": undefined,
  "malformed result list": { ...target, tests: "pass" },
  "missing case": { ...target, tests: tests.slice(1) },
  "duplicate case": { ...target, tests: [...tests, tests[0]] },
  "skipped test": { ...target, tests: tests.map((t) => ({ ...t, status: "skip" })) },
})) {
  test("rejects " + description, () => {
    assert.throws(() => validateRun(target, evidence));
  });
}
