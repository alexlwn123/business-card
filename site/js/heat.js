/** Counts taps on the card. There is one line of copy per tap, and the last tap is the one too many. */
export function createHeat(lines) {
  let level = 0;
  return {
    tap() {
      level = Math.min(level + 1, lines.length);
      return { level, ratio: level / lines.length, line: lines[level - 1], melted: level === lines.length };
    },
    cool() {
      level = 0;
    },
  };
}
