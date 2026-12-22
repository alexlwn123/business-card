/**
 * Every tap on the card makes the page more obnoxious, until one tap too many blows the fuse.
 */
import { AFTERMATH_LINE, HEAT_LINES } from './config.js';
import { createHeat } from './heat.js';
import { showTaste } from './taste.js';
import { shake } from './ui.js';

const FRENZY_MS = 900;
const SHAKE_PX = Object.freeze({ min: 2, max: 24 });
const BONE_FONT = '1em "EB Garamond"';

const between = ({ min, max }, ratio) => min + (max - min) * ratio;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Returns what to do on each tap. `bang` is the big celebration: once as it blows, once when it comes back.
 * There is no flash per tap: fast tapping would strobe the screen.
 */
export function createMeltdown({ wrap, rave, hint, page, overlay }, { stars, bang, speed, calm }) {
  const heat = createHeat(HEAT_LINES);
  let melting = false;

  const show = (ratio, line) => {
    [wrap, rave].forEach((node) => node.style.setProperty('--heat', String(ratio)));
    wrap.classList.toggle('is-hot', ratio > 0);
    stars.setSpeed(between({ min: speed.cruise, max: speed.warp }, ratio));
    hint.textContent = line;
  };

  const melt = async () => {
    bang();
    if (!calm) await wait(FRENZY_MS);
    await showTaste(overlay, document.body);
    heat.cool();
    show(0, AFTERMATH_LINE);
    bang();
  };

  return function tap() {
    if (melting) return;
    const { level, ratio, line, melted } = heat.tap();
    if (level === 1) document.fonts.load(BONE_FONT).catch(reportError); // ready by the time the lights go out
    show(ratio, line);
    if (!calm) shake(page, between(SHAKE_PX, ratio));
    if (!melted) return;
    melting = true;
    melt().catch(reportError).finally(() => { melting = false; });
  };
}
