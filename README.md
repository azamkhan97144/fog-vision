# FogVision

*by Azam*

A phone web app that shows the rear camera's view enhanced to cut through fog and haze, and
brightened at night, in real time. Everything runs on the phone's GPU; no frame leaves the device.

Live: https://azamkhan97144.github.io/fog-vision/

## What it can and can't do

FogVision only enhances what the phone's camera captures. It improves contrast in
light-to-moderate fog and haze, and brightens dark roads using the light that reaches the camera.
It cannot see through dense fog or total darkness the way thermal cameras or radar can.
**It is a visibility aid, not a safety system.** Don't look at your phone while driving: mount it
or let a passenger use it.

## Privacy

No server, no account, no analytics. Camera frames are processed on the device and never
uploaded or stored. Settings are kept in the browser's local storage on the phone. A snapshot is
saved only when you tap the snapshot button, and only to the phone.

## Modes

| Side | Mode | What it does |
| --- | --- | --- |
| Fog | Dehaze (default) | Removes haze with the dark channel prior: estimates how much haze is in front of each part of the picture and takes it back out. |
| Fog | Clarity | Local contrast (CLAHE): stretches contrast tile by tile, so detail shows in both bright and dark areas. |
| Fog | Road edges | Marks strong edges (lane lines, kerbs, cars) in yellow over a dimmed picture. |
| Fog | Mono | High-contrast black and white, levels stretched to the picture's own range. |
| Night | Night vision (default) | Brightens dark scenes with a measured gain, softens highlights, and averages frames to reduce noise. |
| Night | Night fog | Dehaze, then Night vision. |
| Both | Original | The camera picture unchanged, for comparison. |

Brightness and Sharpness (in Settings) apply on top of every mode except Original. Split view
shows Original and the current mode side by side.

The controls fade after a few seconds and come back on a touch. For a view with no controls at
all, tap the crossed-out eye next to Split; the faint eye in the bottom-right corner brings them
back.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 20.19 or later (22.12 or later on the 22 line).

```bash
npm install
```

```bash
npm run dev
```

Opens a development server at https://localhost:5173 with live reload. The browser will warn
about the certificate: see the next section.

```bash
npm run build
```

Builds the finished app into `dist/`: plain files that any static web host can serve.

```bash
npm run preview
```

Serves `dist/` locally, to try the build (including offline support, which is off in `npm run dev`).

## Test it on your phone

Browsers only allow the camera on HTTPS pages (or on `localhost`), so a phone needs an HTTPS
address. Two ways:

**A. Your computer's dev server, over Wi-Fi.** The dev server uses a self-signed HTTPS
certificate (`@vitejs/plugin-basic-ssl`) and listens on your local network.

1. Put the phone on the same Wi-Fi as the computer.
2. Run `npm run dev`. It prints a `Network:` address such as `https://192.168.1.23:5173/`.
3. Open that address on the phone. The browser warns that the certificate isn't trusted, because
   it was made by your computer, not a certificate authority. Continue anyway: on Android Chrome,
   **Advanced → Proceed**; on iPhone Safari, **Show Details → visit this website**.
4. Tap **Start camera** and allow the camera.

If the phone can't reach the address, the network may keep devices apart (common on guest and
office Wi-Fi), or the computer's firewall may block port 5173. Use B instead.

**B. A deployed copy.** Deploy as below and open its `https://` address on the phone: no
certificate warning.

No phone at hand? **Use a video or image file** on the start screen runs any clip or photo
through the same filters.

## Deploy

The build is static files, so any static host works. `base: './'` in `vite.config.js` makes the
build work from any folder, not only a domain's root.

### Netlify

By hand:

1. `npm run build`
2. Open https://app.netlify.com/drop, drag the `dist` folder onto the page, and sign in when
   asked so the site stays up.

Or from GitHub, so every push redeploys:

1. Netlify → **Add new site → Import an existing project** → pick this repository.
2. Build command `npm run build`, publish directory `dist`.
3. **Deploy**.

### Vercel

1. https://vercel.com/new → import this repository.
2. Framework preset **Vite** (detected). Build command `npm run build`, output directory `dist`.
3. **Deploy**. Every push to the main branch redeploys.

### GitHub Pages (how the live link above is published)

The built files live on the `gh-pages` branch, and the repository's **Settings → Pages** is set
to **Deploy from a branch: `gh-pages`, `/ (root)`**. To publish a new version, from the
`fog-vision` folder:

```bash
npm run build
git fetch origin gh-pages
git worktree add --detach ../fog-vision-pages origin/gh-pages
cd ../fog-vision-pages
git rm -rq .
cp -r ../fog-vision/dist/. .
touch .nojekyll
git add -A
git commit -m "Deploy"
git push origin HEAD:gh-pages
cd ../fog-vision
git worktree remove ../fog-vision-pages
```

This puts the contents of `dist/` on the `gh-pages` branch in a second folder (a git worktree),
without touching your working copy. `.nojekyll` stops GitHub from running the files through
Jekyll, which would drop some of them. Pages takes a minute or two to update.

## Install it as an app

- **Android (Chrome):** menu **⋮ → Install app** (or **Add to Home screen**).
- **iPhone (Safari):** **Share → Add to Home Screen**.

It then opens from its own icon without browser bars, and works without a connection: the app's
files are kept on the phone (`public/sw.js`). When a new version is published, the phone fetches
it in the background and shows it from the next launch.

While the camera runs, the screen is kept on (Screen Wake Lock), so a mounted phone doesn't
lock mid-drive.

## Browser support

- **Camera:** any current phone browser, over HTTPS.
- **Modes:** need WebGL2 (all current phone browsers). Without it the app runs in basic mode:
  the plain camera picture with a fixed contrast boost and the Brightness setting.
- **Keeping the screen on:** Chrome on Android, Safari on iOS 16.4 or later. Elsewhere the
  screen follows the phone's usual sleep timer.
- **Fullscreen button:** not on iPhone, where Safari doesn't let pages go fullscreen; the
  installed app opens without browser bars anyway.

## How the code is organised

No frameworks and no runtime libraries: plain JavaScript modules, CSS and WebGL2 shaders,
built with Vite.

| File | Job |
| --- | --- |
| `index.html` | All screens and controls. |
| `src/main.js` | Connects the pieces: screens, camera, renderer, controls, settings. |
| `src/camera.js` | Opens the camera (or a test file), switches cameras, explains errors. |
| `src/renderer.js` | The frame loop: camera frame → filter passes → screen; split view, snapshot. |
| `src/gpu.js` | Small WebGL2 helpers: shaders, textures, render targets, non-blocking read-back. |
| `src/adaptiveResolution.js` | Steps the processing size down (720p → 540p → 360p) when frames are slow, and back up. |
| `src/filters/` | One file per mode, plus the shared denoiser and shader snippets. |
| `src/clahe.js`, `src/percentile.js` | The CPU parts of Clarity and Mono. |
| `src/ui.js` | The Fog / Night switch, mode chips, sliders and Settings sheet. |
| `src/settings.js` | What is remembered between visits (local storage). |
| `src/autoHide.js` | Fades the controls after 4 s without a touch. |
| `src/split.js` | The split-view divider. |
| `src/snapshot.js` | Saves a PNG. |
| `src/wakeLock.js` | Keeps the screen on while the camera runs. |
| `public/sw.js` | Offline support: keeps the app's files on the phone. |
| `public/manifest.webmanifest` | Name, icons and display mode for installing. |
