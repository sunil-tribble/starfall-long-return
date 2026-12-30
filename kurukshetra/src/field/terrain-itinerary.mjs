// Terrain used to carry a second, increasingly stale copy of each mission's
// road survey. The campaign layout now owns that contract: objectives, wave
// ingress, deployment spaces and the renderer all read a single plan.
import { campaignLayouts } from '../mission/layouts.mjs';

export function itinerary(mission) {
  return campaignLayouts[mission]?.terrain;
}
