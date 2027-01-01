import type { Action, Participant } from "../types.ts";

const reminderIntervalHours = 24;

export function actionFor(person: Participant): Action {
  if (person.status === "submitted" || person.optedOut) return "wait";
  if (person.hoursSinceMessage === null) return "invite";
  return person.hoursSinceMessage >= reminderIntervalHours ? "remind" : "wait";
}
