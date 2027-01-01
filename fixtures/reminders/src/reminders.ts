import type { Action, Participant } from "../types.ts";

const intervalHours = { invited: 24, started: 12 };

export function actionFor(person: Participant): Action {
  if (person.status === "submitted" || person.optedOut) return "wait";
  if (person.hoursSinceMessage === null) return "invite";
  return person.hoursSinceMessage >= intervalHours[person.status] ? "remind" : "wait";
}
