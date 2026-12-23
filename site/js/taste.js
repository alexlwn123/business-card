/**
 * What is left after the meltdown: silence, and one tasteful card (css/taste.css times each beat).
 */

const BLACKOUT_MS = 850;
const DEAF_MS = 1800; // people are still mashing the card when it appears, so the first taps do not count
const CLOSE_KEYS = Object.freeze(['Escape', 'Enter', ' ']);

/** Cuts the power, shows the overlay, and resolves once someone dismisses it. */
export function showTaste(overlay, root) {
  return new Promise((resolve) => {
    const close = () => {
      overlay.removeEventListener('click', close);
      overlay.removeEventListener('keydown', onKey);
      overlay.hidden = true;
      root.classList.remove('is-dark');
      resolve();
    };
    const onKey = (event) => {
      if (CLOSE_KEYS.includes(event.key)) close();
    };

    root.classList.add('is-dark');
    setTimeout(() => {
      overlay.hidden = false;
      overlay.focus({ preventScroll: true });
    }, BLACKOUT_MS);
    setTimeout(() => {
      overlay.addEventListener('click', close);
      overlay.addEventListener('keydown', onKey);
    }, BLACKOUT_MS + DEAF_MS);
  });
}
