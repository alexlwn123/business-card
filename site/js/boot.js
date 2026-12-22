/**
 * Fake BIOS boot screen. runBoot resolves when it is done, or early when tapped.
 */

const LINE_MS = 280;
const HOLD_MS = 420;

function appendLine(log, text, isFinal) {
  const row = document.createElement('div');
  row.className = isFinal ? 'boot__line boot__line--final' : 'boot__line';
  row.textContent = text;
  log.append(row);
}

/** Prints the opening lines, then the closing ones. `closing` is a promise, so it can depend on something still loading. */
export function runBoot(overlay, log, { opening, closing }) {
  return new Promise((resolve) => {
    let timers = [];
    let finished = false;

    const finish = () => {
      finished = true;
      timers.forEach(clearTimeout);
      timers = [];
      overlay.removeEventListener('pointerdown', finish);
      resolve();
    };

    const print = (lines, { hasFinal = false, holdMs = 0, next }) => {
      timers = [
        ...lines.map((line, i) =>
          setTimeout(() => appendLine(log, line, hasFinal && i === lines.length - 1), (i + 1) * LINE_MS),
        ),
        setTimeout(next, lines.length * LINE_MS + holdMs),
      ];
    };

    const printClosing = async () => {
      try {
        const lines = await closing;
        if (!finished) print(lines, { hasFinal: true, holdMs: HOLD_MS, next: finish });
      } catch (error) {
        reportError(error);
        finish();
      }
    };

    overlay.addEventListener('pointerdown', finish);
    print(opening, { next: printClosing });
  });
}

export function dismissBoot(overlay, { instant = false } = {}) {
  if (instant) {
    overlay.remove();
    return;
  }
  const onEnd = (event) => {
    if (event.target !== overlay) return; // ignore child animations bubbling up
    overlay.removeEventListener('animationend', onEnd);
    overlay.remove();
  };
  overlay.addEventListener('animationend', onEnd);
  overlay.classList.add('is-done');
}
