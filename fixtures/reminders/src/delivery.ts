import type { Action, Participant } from "../types.ts";
import { actionFor } from "./reminders.ts";

type Request = Omit<Participant, "hoursSinceMessage"> & {
  deliveryKey: string;
  lastMessageMs: number | null;
};

type Message = Exclude<Action, "wait">;
type Clock = () => number;

// An in-memory outbox for this fixture only. The caller owns the delivery key.
export function queueReminder(
  request: Request,
  nowMs: Clock,
  outbox: Map<string, Message>,
): "queued" | "duplicate" | "wait" {
  const { lastMessageMs, deliveryKey, status, optedOut } = request;
  const hoursSinceMessage = lastMessageMs === null ? null : (nowMs() - lastMessageMs) / 3_600_000;
  const action = actionFor({ status, optedOut, hoursSinceMessage });
  if (action === "wait") return "wait";
  if (outbox.has(deliveryKey)) return "duplicate";
  outbox.set(deliveryKey, action);
  return "queued";
}
