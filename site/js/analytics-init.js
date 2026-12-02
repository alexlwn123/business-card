// Queues the analytics privacy hook before Vercel's trackers run. It is kept out of
// main.js so the hook is still in place if the app itself fails to load.
import { setupAnalytics } from './analytics.js';

setupAnalytics(window);
