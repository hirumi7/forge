import type { Action, Participant } from "../fixtures/reminders/types.ts";

// Fixed expectations from the product contract. Never derive a case from the implementation.
type Case = [
  id: string,
  status: Participant["status"],
  optedOut: boolean,
  hours: number | null,
  expected: Action,
];

export const cases: Case[] = [
  ["I-new", "invited", false, null, "invite"],
  ["I-zero", "invited", false, 0, "wait"],
  ["I23", "invited", false, 23, "wait"],
  ["I24", "invited", false, 24, "remind"],
  ["I25", "invited", false, 25, "remind"],
  ["R-new", "started", false, null, "invite"],
  ["R-zero", "started", false, 0, "wait"],
  ["R11", "started", false, 11, "wait"],
  ["R12", "started", false, 12, "remind"],
  ["R23", "started", false, 23, "remind"],
  ["R24", "started", false, 24, "remind"],
  ["STOP-1", "invited", true, null, "wait"],
  ["STOP-2", "invited", true, 24, "wait"],
  ["STOP-3", "started", true, null, "wait"],
  ["STOP-4", "started", true, 30, "wait"],
  ["DONE-1", "submitted", false, null, "wait"],
  ["DONE-2", "submitted", false, 72, "wait"],
  ["DONE-3", "submitted", true, 72, "wait"],
];

export function caseName([id, status, optedOut, hours, expected]: Case): string {
  const contact = hours === null ? "no prior message" : hours + "h";
  return (
    id + " | " + status + (optedOut ? " / opted out" : "") + " / " + contact + " -> " + expected
  );
}
