/**
 * Vercel Web Analytics and Speed Insights. On deployments with them enabled,
 * Vercel serves each tracker at its TRACKERS src; index.html loads them with
 * plain <script> tags, which is what @vercel/analytics' inject() and
 * @vercel/speed-insights' injectSpeedInsights() add for you in bundled apps.
 *
 * Both trackers report URLs with the fragment, so a Wallet pass visit would send
 * the VIP key (#vip=…). Stripping it from the address bar is not enough: Speed
 * Insights reads the URL from the page's navigation timing entry, which keeps
 * the original. The beforeSend hook below drops the fragment from every report.
 * analytics-init.js queues it, and must load before the trackers for that to work.
 * Pure helpers with an injected window, so it is unit tested in Node.
 */

export const TRACKERS = Object.freeze({
  analytics: Object.freeze({ src: '/_vercel/insights/script.js', fn: 'va', queue: 'vaq' }),
  speedInsights: Object.freeze({ src: '/_vercel/speed-insights/script.js', fn: 'si', queue: 'siq' }),
});

export const withoutFragment = (url) => url.split('#')[0];

export function redactEvent(event) {
  if (typeof event?.url !== 'string') return event;
  return { ...event, url: withoutFragment(event.url) };
}

/** Same queue as the Vercel packages: calls made before a tracker loads wait in window[queue]. */
function queueBeforeSend(win, { fn, queue }) {
  if (!win[fn]) {
    win[fn] = (...params) => {
      win[queue] = [...(win[queue] ?? []), params];
    };
  }
  win[fn]('beforeSend', redactEvent);
}

export function setupAnalytics(win) {
  Object.values(TRACKERS).forEach((tracker) => queueBeforeSend(win, tracker));
}
