import { caseName, cases } from "../../test/contract.ts";

export type Target = { runId: string; snapshotId: string };
export type Observation = { name: string; status: "pass" | "fail" };

// Narrow contract for the development fixture. No external analyzer result is trusted here.
export function validateRun(target: Target, evidence: unknown): string[] {
  if (
    !evidence ||
    typeof evidence !== "object" ||
    !("runId" in evidence) ||
    evidence.runId !== target.runId ||
    !("snapshotId" in evidence) ||
    evidence.snapshotId !== target.snapshotId
  ) {
    throw new Error("Missing or stale reminder evidence");
  }
  if (!("tests" in evidence) || !Array.isArray(evidence.tests)) {
    throw new Error("Missing test results");
  }
  const pending = new Set(cases.map(caseName));
  if (pending.size !== cases.length) throw new Error("Duplicate contract cases");
  const failed: string[] = [];
  for (const result of evidence.tests) {
    if (
      !result ||
      !pending.delete(result.name) ||
      (result.status !== "pass" && result.status !== "fail")
    ) {
      throw new Error("Unknown, duplicate or incomplete test result");
    }
    if (result.status === "fail") failed.push(result.name);
  }
  if (pending.size > 0) throw new Error("Missing required test results");
  return failed;
}
