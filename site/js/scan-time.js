/** The bottom marquee knows when you scanned the card, and has opinions. It only reads this phone's clock. */

const DAYS = Object.freeze(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']);
const WEEKEND = Object.freeze(['SATURDAY', 'SUNDAY']);
const LATE_UNTIL = 5;

// Each remark holds until its hour.
const REMARKS = Object.freeze([
  Object.freeze({ until: LATE_UNTIL, text: 'WHY ARE YOU AWAKE? GO TO BED' }),
  Object.freeze({ until: 9, text: 'TOO EARLY FOR THIS MUCH PINK' }),
  Object.freeze({ until: 12, text: 'THIS COUNTS AS A MEETING' }),
  Object.freeze({ until: 14, text: 'WHO NETWORKS DURING LUNCH? YOU DO' }),
  Object.freeze({ until: 17, text: 'THIS IS TECHNICALLY WORK' }),
  Object.freeze({ until: 21, text: 'AFTER-HOURS NETWORKING DETECTED' }),
  Object.freeze({ until: 24, text: 'NOTHING GOOD HAPPENS AFTER 9 PM' }),
]);

function clock(date) {
  const hours = date.getHours();
  return `${hours % 12 || 12}:${String(date.getMinutes()).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

function remark(day, hour) {
  if (hour >= LATE_UNTIL && WEEKEND.includes(day)) return `NETWORKING ON A ${day}? RESPECT`;
  return REMARKS.find(({ until }) => hour < until).text;
}

export function scanMarquee(date) {
  const day = DAYS[date.getDay()];
  return `★ SCANNED ON A ${day} AT ${clock(date)} ★ ${remark(day, date.getHours())} ★ THE CARD KNOWS THINGS `;
}
