import type { Action, Participant } from "../types.ts";

export function actionFor(person: Participant): Action {
  let action: Action = "wait";
  if (person.status !== "submitted") {
    if (!person.optedOut) {
      if (person.hoursSinceMessage === null) {
        action = "invite";
      } else if (person.hoursSinceMessage >= 24) {
        action = "remind";
      }
    }
  }
  return action;
}
