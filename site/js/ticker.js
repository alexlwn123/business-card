/**
 * Runs per-frame motion at 60 steps a second on any display. Browsers call
 * requestAnimationFrame once per screen refresh, so without this a 120 Hz phone
 * plays the canvas effects at double speed and draws them twice as often.
 * Pure (timestamps are passed in), so it is unit tested in Node.
 */

const STEP_MS = 1000 / 60;
const EARLY = 0.75; // frames are never exactly on time: step once most of one has passed
const MAX_STEPS = 4; // slow phones catch up this far; after a longer gap the backlog is dropped

export function createTicker() {
  let last = null;

  return {
    /** How many steps to advance at this frame. 0 means there is nothing new to draw. */
    steps(now) {
      if (last === null) {
        last = now;
        return 1;
      }
      const due = (now - last) / STEP_MS;
      if (due < EARLY) return 0;
      const steps = Math.min(MAX_STEPS, Math.max(1, Math.round(due)));
      last = due > MAX_STEPS ? now : last + steps * STEP_MS;
      return steps;
    },
    reset() {
      last = null;
    },
  };
}
