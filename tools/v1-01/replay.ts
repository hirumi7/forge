import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { run } from "node:test";
import { validateRun, type Observation } from "./evidence.ts";

const root = resolve(import.meta.dirname, "../..");
const source = "fixtures/reminders/src/reminders.ts";
const suite = "test/reminders.test.ts";
const inputs = [source, "fixtures/reminders/types.ts", suite, "test/contract.ts", "package.json"];
const scratch = mkdtempSync(join(tmpdir(), "v1-01-reminders-"));
const typed = process.argv.includes("--typecheck");
const compiler = join(root, "node_modules/typescript/bin/tsc");

function snapshot() {
  const hash = createHash("sha256");
  for (const file of inputs) {
    const data = readFileSync(join(scratch, file));
    hash.update(file + ":" + data.length + ":").update(data);
  }
  return hash.digest("hex");
}

function apply(patch: "good" | "fault", reverse = false) {
  const path = join(import.meta.dirname, "patches", patch + ".patch");
  const flags = reverse ? ["--reverse"] : [];
  execFileSync("git", ["apply", "--no-index", ...flags, path], { cwd: scratch });
}

async function inspect(stage: string) {
  const target = { runId: randomUUID(), snapshotId: snapshot() };
  if (typed)
    execFileSync(process.execPath, [compiler, "--project", scratch], {
      stdio: ["ignore", "inherit", "inherit"],
    });

  // Each run gets a fresh test process. A loader error or skip must never count as the intended failure.
  const tests: Observation[] = [];
  for await (const event of run({ files: [join(scratch, suite)], isolation: "process" })) {
    if (event.type !== "test:pass" && event.type !== "test:fail") continue;
    assert(!event.data.skip && !event.data.todo, "Unexpected skip or todo");
    if (event.type === "test:fail") {
      const error = event.data.details.error.cause;
      assert.equal(error?.code, "ERR_ASSERTION", "Unexpected test process error");
      assert.equal(error.actual, "wait");
      assert.equal(error.expected, "remind");
    }
    tests.push({ name: event.data.name, status: event.type === "test:pass" ? "pass" : "fail" });
  }
  const failed = validateRun({ ...target, snapshotId: snapshot() }, { ...target, tests });
  const reason = failed.length ? failed.join(", ") + " (got wait)" : null;
  return {
    stage,
    ...target,
    status: failed.length ? "FAIL" : "PASS",
    passed: tests.length - failed.length,
    total: tests.length,
    failed,
    reason,
  };
}

async function replay() {
  for (const file of inputs) {
    const from = file === source ? "fixtures/reminders/legacy/reminders.ts" : file;
    mkdirSync(dirname(join(scratch, file)), { recursive: true });
    copyFileSync(join(root, from), join(scratch, file));
  }
  writeFileSync(
    join(scratch, "tsconfig.json"),
    JSON.stringify({
      extends: join(root, "tsconfig.json"),
      compilerOptions: { types: [] },
      include: [source],
    }),
  );

  apply("good");
  const correctCode = readFileSync(join(scratch, source), "utf8");
  assert.equal(
    correctCode,
    readFileSync(join(root, source), "utf8"),
    "The reference patch and the current reminder source disagree",
  );
  const good = await inspect("good");
  assert.deepEqual(good.failed, []);
  apply("fault");
  assert.equal(
    readFileSync(join(scratch, source), "utf8"),
    correctCode.replace("started: 12", "started: 13"),
  );
  const fault = await inspect("fault");
  assert.notEqual(fault.snapshotId, good.snapshotId);
  assert.deepEqual(fault.failed, ["R12 | started / 12h -> remind"]);

  apply("fault", true);
  const repaired = await inspect("repaired");
  assert.deepEqual(repaired.failed, []);
  assert.equal(repaired.snapshotId, good.snapshotId);
  assert.notEqual(repaired.runId, good.runId);
  return [good, fault, repaired];
}

try {
  const runs = await replay();
  const typecheck = typed ? "passed for all three policy snapshots" : "not requested";
  if (process.argv.includes("--json")) {
    console.log(
      JSON.stringify({ ticket: "V1-01", node: process.version, typecheck, runs }, null, 2),
    );
  } else {
    for (const { stage, status, passed, total, snapshotId, reason } of runs) {
      console.log(stage.padEnd(10), status, passed + "/" + total, snapshotId.slice(0, 12));
      if (reason) console.log("  Expected regression:", reason);
    }
    console.log("Type check:", typecheck);
    console.log(
      "Replay passed. Only R12 caught the 13-hour fault. The corrected snapshot passed a fresh run.",
    );
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
