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
