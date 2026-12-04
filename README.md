# DanceManager

DanceManager is a browser-based workspace for learning, organizing, and practicing dance videos. It combines local rhythm analysis, eight-count navigation, section management, looping, visual beat guidance, and local video persistence in one offline-first application.

All video and audio processing runs locally in the browser. Source media is never uploaded.

## Features

- Automatic music-onset, BPM, and beat-offset analysis.
- List and tile views for navigating eight-counts.
- `5-6-7-8` preparation count-in before beat playback and loops.
- Contiguous multi-selection for creating custom dance sections.
- Section timeline editing and looping.
- Dot, tile, pulse, and breath beat visualizations.
- Neutral grayscale visualization before music entry.
- Responsive playback controls with previous/next eight-count navigation.
- Playback speed, volume, mirror, markers, and danmaku tools.
- IndexedDB-backed local dance library with persistent videos and metadata.
- Local video export with optional overlays.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Built-in examples

My Projects always includes **Pink Venom · Example**, **JENNIE “Mantra” · Example**,
and **张艺兴《面纱》· Example**, independent of browser storage and hostname/port.
Each example preserves its supplied full video and saved rhythm analysis.
Pink Venom retains its seven formation changes, four sections, and movement cue;
《面纱》 retains all six supplied formation changes. Source metadata lives in
`src/data/examples/`, with matching videos in `public/examples/`:

| Example | Metadata | Video |
| --- | --- | --- |
| Pink Venom | `pink-venom.json` | `pink-venom.mp4` (20.8 MB) |
| JENNIE “Mantra” | `jennie-mantra.json` | `jennie-mantra.mp4` (13.9 MB) |
| 张艺兴《面纱》 | `zhang-yixing-mian-sha.json` | `zhang-yixing-mian-sha.mp4` (139.8 MB) |

All three videos are included in the static export and offline cache. The two
new videos use Git LFS because 《面纱》 exceeds GitHub's regular file-size limit.

**Copy and practice** saves a new editable practice project before opening it.
**Copy performance** first saves an editable practice copy, then links
the new performance project to that copy. Each copy has a new identity and is
saved normally; the example cannot be edited, deleted, or paired with a user's
performance project. Clearing site data removes user projects but not the bundled
example. Existing projects, media, and parsed rhythm data are not overwritten or
reanalyzed when copying. Offline access requires a completed offline installation;
the examples remain recoverable from the repository if browser caches are cleared.

Pink Venom also includes an eight-part generated composition in
`src/data/examples/pink-venom-composition.json`, using the exact ranges from the
requested `Pink Venom · Example copy 48874c56` project. **Copy performance** starts
with this composition. **Copy and practice** retains preset
provenance so its first performance counterpart also receives it. Clip identities
are regenerated for each new performance. Existing projects and existing paired
performances are not overwritten or reseeded, including when their names match
the example. JENNIE “Mantra” and 《面纱》 intentionally have no built-in composition;
their performance projects start without clips. Rhythm analysis, formations, and
source media are unchanged.

New copies use readable per-example incrementing names (`Pink Venom · Example copy 1`,
`JENNIE “Mantra” · Example copy 1`, `张艺兴《面纱》· Example copy 1`, ...).
The next number is chosen independently for each example from the saved local
library; existing copies retain their names and internal identities.

The supplied source media and formation data are distributed with this repository,
not uploaded by the app. Repository access and the source media's existing usage
rights still apply.

### Preview updates

After rebuilding the static preview, reload it on the same hostname and port to
keep access to the existing local library. Online page loads use the latest build;
cached pages remain available offline. Content-hashed assets stay cache-first.
For a tab still controlled by the older cache-only worker, open a fresh query URL
such as `http://127.0.0.1:5050/?preview=updated#projects` once. Do not clear site
data to update the preview: doing so would also remove locally saved videos.

`npm run build` also generates a content-versioned offline worker from the complete
static export, including its runtime JavaScript, styles, fonts, and images. The
new worker activates only after all required resources are cached; an interrupted
installation leaves the previous cache intact. Activation retains the preceding
build for existing tabs. Online navigation does not replace the installed build's
offline HTML with an incompatible newer shell. User libraries in IndexedDB are
not cleared or migrated by this update.

### Homepage motion

The homepage follows the Charlotte preview's 112 BPM four-beat glow envelope,
orbit speed, card bobbing, hover/focus hold, and mouse parallax. A stable opaque
canvas sits beneath the animated glow. Pause, tab visibility, and reduced-motion
preferences control the animation without changing the application workflows.

### Library view controls

Card view uses the original 3D vertical stack, editorial covers, project details,
side actions, and centered pagination. Navigation stops at the first and last
projects; only actual neighboring projects appear in the stack. Landscape layouts
use tighter stack spacing and maximize card size within the actual center region.
Sizing keeps the main card fully visible and reserves a visible strip for each
outer card. Perspective-compensated scaling keeps the center widest, followed by
neighbors at 88% and outer cards at 76% of the center's projected width. Overflow
is clipped at the gallery boundary from the header's bottom edge to the page
bottom, not inside the center column. Cards remain opaque, with no shadows or
edge feathering; their covers preserve editorial titles over crisp photographs.
CD view places export and delete to the
left of the practice and performance actions. CD view hides its
footer gradient and metadata while the selected video is playing, then restores
them when playback pauses or waits for data.

Open **DevTools → CD view** on the homepage to adjust arc spacing,
curvature, depth, disc angles, perspective, scale, and position. Sliders and
numeric inputs update the scene live, persist on this device, and synchronize
across same-origin tabs. **Reset** restores the default composition without
changing project or media data. Saved custom settings remain in effect until
Reset is selected. On narrow screens, the vertical position keeps
an additional 11% offset to leave room for the project caption.

### Workspace navigation

Uploads started on the homepage return directly to the homepage from either
workspace. Projects opened or uploaded from the library return to the library.
The practice and performance headers link to the other workspace for the same
source video, reusing an existing paired version when available. Switching keeps
the original return destination and waits for pending media and project saves.
Failed writes remain retryable instead of blocking later saves. Returning or
switching temporarily prevents edits and editor shortcuts, drains any pending
debounced writes, and retries unsaved writes once. If saving still fails, the
workspace remains open with its current work and an error; navigation can be
retried after storage recovers. Save debouncing and project identities are unchanged.
Developer tools appear only on the homepage, not in the library, analysis, or
editing screens.

The homepage shows practice and performance side by side, followed by a full-width
projects button. Its count uses the same paired-project list as the library, so
linked practice and performance versions count as one project.

## VibeHub publishing

`.github/workflows/vibehub.yml` builds and publishes the static `out/` website
after a push to `main`, or a manual run on `main`. Publishing runs are serialized;
an in-progress publication is not cancelled by a newer commit. This is
build-triggered deployment, not instantaneous live reload.

Set the repository Actions secret `VIBEHUB_API_KEY` to a current VibeHub personal
key. Never put it in code, logs, or chat. Keys expire after 90 days; regenerating
immediately revokes the previous key. Pause publishing, update the secret, then
resume. Authentication failures stop rather than repeatedly retrying a rejected key.

The target defaults to `charzhou-rh-yvi-si-on`, the supplied application's URL
identifier. Set the Actions repository variable `VIBEHUB_PROJECT_ID` to its exact
internal Project ID if the API does not resolve that alias. The upload supplies
only `projectId` and the built ZIP: it never creates a replacement project, claims
a slug, changes visibility, or attaches repository source. Each successful push
adds an active, rollback-capable version while preserving existing project metadata.
VibeHub may require the owner/operator to enable durable uploads on an older project
(`UPLOAD_V2_ENROLLMENT_REQUIRED`); retries cannot enable it.

VibeHub builds use `DANCE_RELATIVE_ASSETS=1` for relative Next.js bundle URLs.
Normal local builds and the rhythm-analysis implementation are unchanged.
Only a V2 `ready` response with an existing-project version confirms publication;
HTTP 202 alone does not. The Actions summary links the authoritative published URL.

Before submitting, Actions preserves the exact ZIP, its checksum, target and stable
upload key in `vibehub-request-<run-id>` for 30 days. If observation is interrupted,
do not dispatch a new run to recover it. Use **Re-run failed jobs** to rerun only
the failed publish job with that artifact and key; the script first looks up the
original operation. Do not rebuild or edit a pending request, change its identity,
or rotate its key to observe it. Rerunning all jobs intentionally fails on the
existing immutable request artifact rather than reusing its key with new bytes.
Operation metadata is retained in the result artifact. Resolve `needs-attention`
or an unconfirmed operation before starting another publication; ending an Actions
run does not cancel server-side work. Local recovery can use the downloaded
`deployment/` artifact and `node scripts/vibehub-deploy.mjs publish` with the same
credential supplied securely in the environment.

## Validation

```bash
npm run lint
npm run build
```

See [CHANGELOG.md](./CHANGELOG.md) for the complete list of changes made since the DancePlayer baseline.

## Workspace design

[Design.md](./Design.md) records the approved practice/performance visual baseline
and distinguishes reference evidence from implementation choices. Shared workspace
tokens live in `src/app/globals.css` under the `dm-` namespace; they do not retheme
the homepage or change rhythm analysis. Panel headings and item names use 16/24,
ordinary copy uses 14/22, and dense ruler/index exceptions use 12/18.

## Technology

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Web Audio API
- IndexedDB
- `web-audio-beat-detector`

## Rhythm analysis

Rhythm analysis uses a local, quality-gated provider chain:

1. A packaged desktop host may expose `window.desktopApi.analyzeRhythm` and run
   madmom for tracked beats and musical downbeats.
2. The browser build uses Essentia.js `RhythmExtractor2013` to retain actual
   per-beat timestamps, including local tempo changes.
3. If tracked-beat analysis is unavailable or fails validation, the original
   Dance Manager `web-audio-beat-detector` implementation remains the final
   BPM-and-offset fallback in `src/lib/beatDetection.legacy.ts`.

Projects created before tracked beats were introduced remain compatible. Their
saved BPM and offset calibration is applied to newly detected beat timestamps
when they are opened.

## Privacy

DanceManager has no application backend, account system, or cloud media storage. Videos, analysis results, sections, markers, and calibration data remain on the user's device. Clearing browser site data removes the local dance library.
