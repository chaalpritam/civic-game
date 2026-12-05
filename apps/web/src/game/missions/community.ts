import { COMMUNITY_CHALLENGE, type ChallengeState } from "@civic/shared";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { useNet } from "../net/store";
import { sendToWorld } from "../net/useNetwork";
import { useSharedWorld } from "../net/world";

/**
 * The community challenge: every player's correctly sorted waste counts
 * toward one neighbourhood goal. The server keeps the total and each
 * player's (capped) share; the client reports sorts and celebrates.
 */

const COMPLETION_XP = 50;

/** Report a correctly sorted item, if the challenge is open and this player can still contribute. */
export function contributeSort() {
  const { challenge } = useSharedWorld.getState();
  if (useNet.getState().status !== "online" || !challenge || challenge.completedAt !== null) return;
  if (challenge.yours >= COMMUNITY_CHALLENGE.perPlayerCap) return;
  sendToWorld({ event: "contribute", data: { challenge: challenge.id } });
}

/** The server sent a new challenge state: credit this player's share and celebrate completion. */
export function onChallengeUpdate(prev: ChallengeState | null, next: ChallengeState) {
  const progress = useProgress.getState();
  const ui = useGame.getState();
  if (prev && next.id === prev.id && next.yours > prev.yours) {
    progress.addStat("challengeContributions", next.yours - prev.yours);
    if (next.yours === COMMUNITY_CHALLENGE.perPlayerCap && next.completedAt === null) {
      ui.notify("You've done your share for Swachh Thiru Nagar. Bring a friend to finish it!", "good");
    }
  }
  if (prev && prev.completedAt === null && next.completedAt !== null) {
    ui.showBanner({ kicker: "Community challenge complete", title: COMMUNITY_CHALLENGE.title, detail: COMMUNITY_CHALLENGE.reward });
    if (next.yours > 0) progress.addXp(COMPLETION_XP, `${COMMUNITY_CHALLENGE.title}: thank you for helping`);
  }
}
