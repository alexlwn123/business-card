# business-card

The most obnoxious business card ever made, live at [qr.lwn.lol](https://qr.lwn.lol), plus an
American Psycho-style Apple Wallet pass whose QR code opens it.

- `site/`: the static site, deployed to Vercel. Public contact details live in `site/js/config.js`.
  Vercel Web Analytics and Speed Insights load from `/_vercel/insights/` and `/_vercel/speed-insights/`, which only
  exist on the deployed site (they 404 locally, which is harmless). `site/js/analytics.js` keeps the VIP key out of
  what they report.
  The fonts in `site/fonts/` are the Latin subsets of Bungee, VT323 and EB Garamond from Google Fonts (SIL Open Font
  License), served from this site so the page never waits on another host.
  Seven taps on the card set off the meltdown (`site/js/meltdown.js`), which ends on the Wallet pass's bone card. Its copy
  is in `site/index.html`, and a test keeps it the same as the pass.
- `wallet/`: the pass design and `pass.json`. The copy is in `wallet/config.js`.
- `scripts/`: build, render, sign and deploy.
- `tests/`: unit, integration and Playwright end-to-end tests.

## Setup

You need Node 22+, OpenSSL, and Chrome, Brave or Edge (used to render the pass art and run the e2e tests).

```sh
pnpm install
pnpm test           # unit + integration
pnpm test:e2e       # drives the real page in a browser
```

## VIP mode

The public page only shows public links. The Wallet pass QR code adds a secret key (`#vip=<key>`) that also
unlocks Signal, a phone number and a personal email. Those details live in `private/contact.json`, which is
git-ignored. Every field is optional:

```json
{
  "signalUrl": "https://signal.me/#eu/…",
  "phone": "+1 404 555 0123",
  "personalEmail": "you@example.com"
}
```

On its first run, `pnpm build` creates the key in `private/vip.key` and writes the private details to
`site/vip/<key>.json` and `.vcf`. It also saves the unlock link to `private/vip-url.txt`.
`pnpm vip:rotate` swaps in a new key and pushes it to Vercel. Then deploy, re-sign and re-add the pass.

- **Back up `private/`.** It holds the only copy of the key. If you build without it, VIP mode is switched off.
- **Vercel gets its own copy.** Production builds read the key and details from the `VIP_KEY` and `VIP_CONTACT`
  environment variables (see [Deploying](#deploying)). Run `pnpm vip:push` after you edit `private/contact.json`.

## Deploying

Every merge to `main` deploys to production through Vercel's Git integration. Other branches get preview
deployments, with VIP mode off. Vercel builds from the repo root (`vercel.json`) and serves `site/`.

The `private/` folder is never uploaded. The build recreates it from two sensitive, production-only environment variables:
`VIP_KEY` (the contents of `private/vip.key`) and `VIP_CONTACT` (the contents of `private/contact.json`). A
production build without them fails, rather than going live with VIP mode off.

After you edit `private/contact.json` (`pnpm vip:rotate` runs the push for you):

```sh
pnpm vip:push        # copies private/ into Vercel's production environment variables
pnpm run deploy      # or merge to main: env changes only take effect on the next build
```

Both commands need the repo root linked to the Vercel project once: `vercel link --project alexlewin-card`.
`.vercelignore` keeps `private/`, `wallet/certs/` and `out/` out of CLI uploads (the CLI ignores `.gitignore`).

## Commands

| Command | What it does |
| --- | --- |
| `pnpm build` | Writes the public vCard (`site/alex-lewin.vcf`) and the VIP files |
| `pnpm run deploy` | Deploys the working tree to production now, without waiting for a merge |
| `pnpm vip:push` | Copies `private/vip.key` and `private/contact.json` into Vercel's production env vars |
| `pnpm pass:art` | Renders the pass artwork into `wallet/pass/` and a mock-up into `out/pass-preview.png` |
| `pnpm pass:sign <cert.p12>` | Signs `out/alex-lewin.pkpass` (set `P12_PASSWORD`) |
| `pnpm qr <url>` | Writes a QR code for any URL to `out/card-qr.png` and `.svg` |

## Signing the Wallet pass

Signing needs a Pass Type ID certificate from your Apple Developer account, exported as a `.p12` file:

```sh
pnpm build   # the pass picks up the VIP link from here
P12_PASSWORD='…' pnpm pass:sign ~/Downloads/PassTypeID.p12
```

The pass type and team IDs are read from the certificate. Apple's WWDR certificate is downloaded on the
first run. AirDrop `out/alex-lewin.pkpass` to your phone. Re-adding it replaces the old card.
