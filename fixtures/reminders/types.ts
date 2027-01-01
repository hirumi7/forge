export type Participant = {
  status: "invited" | "started" | "submitted";
  optedOut: boolean;
  hoursSinceMessage: number | null;
};
export type Action = "invite" | "remind" | "wait";
