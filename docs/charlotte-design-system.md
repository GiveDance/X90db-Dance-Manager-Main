# Dance Manager visual system

## Source and boundary

This visual update extracts the direction from `Charlotte-Dance-Manager-Preview/source/index.html`, not its simulated application behavior. The existing Dance Manager remains the functional source of truth.

The home experience, upload entry and project browsing are presentation components. Practice, performance, formation editing, media analysis, calibration, persistence and export retain their existing implementations. Changes to existing editor/control components are limited to CSS class strings, including shared class constants; their event handlers, props, state, timing, geometry and processing are unchanged.

## Foundations

| Role | Charlotte reference | Implementation |
| --- | --- | --- |
| Landing canvas | Near-black violet `#08070e` | `--dm-landing-canvas` |
| Application canvas | `#0c0913` | `--dm-canvas` |
| Surface / raised surface | `#17111f` / `#211729` | `--dm-surface` / `--dm-surface-raised` |
| Brand accent | Lavender `#d3b5f1` | `--dm-accent` |
| Accent range | `#b98ae0` to `#e5ccfa` | Lavender primitive tokens |
| Primary / secondary text | `#f2edf8` / `#c7bcd8` | `--dm-text` / `--dm-text-secondary` |
| Muted text | `#aa9db9` | `--dm-text-muted` |
| Borders | `#34253f` / translucent lavender | `--dm-border` / `--dm-border-soft` |
| Selected surface | `#39214f` | `--dm-selected` |
| UI typography | Helvetica Neue, PingFang SC, Microsoft YaHei | `--dm-font-sans`, local system fonts only |
| Editorial accent | Palatino / Book Antiqua / Georgia, italic | `--dm-font-editorial`, hero only |
| Numbers and technical values | System monospace, tabular numerals | `--dm-font-mono` |

Spacing is normalized to a 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48 and 64px. Component dimensions such as editor timelines and stage coordinates are not replaced with this scale.

Radii: 10px compact controls, 18px cards, 24px large surfaces and pill-shaped actions. The home retains the source's irregular portrait masks rather than applying rounded rectangles everywhere.

## Token architecture

`src/app/dance-theme.css` defines three layers:

1. **Primitive:** ink and lavender palettes, spacing, font stacks, radii and motion durations.
2. **Semantic:** canvas, surface, border, text, accent, selected and focus roles.
3. **Component:** button fill/ink/border, control fill, card fill/selection and panel/toolbar treatments.

The existing Tailwind neutral colors are aliased only inside `.dm-editor-shell`. Named chrome components consume the semantic tokens. Interactive accents use `dm-accent`, `dm-on-accent` and `dm-focus` utilities rather than hard-coded blue or violet shades. On-screen practice counts now have explicit preroll, idle, active and strong-beat tokens. Their existing timing and strong-beat distinction are preserved. Marker colors, user-configured performance signals, stage rendering and export colors are not globally remapped. Black media backgrounds remain black.

## Components

- `BrandWordmark`: the stacked Dance Manager signature, optionally returning home.
- `BrandButton`: primary, secondary and quiet actions, consistent focus and disabled states.
- `LandingExperience`: original headline, restrained violet glow, eight local dancer portraits, photography credits and motion control. No static-preview navigation bar.
- `UploadDialog`: native modal dialog around the unchanged `Uploader`, with its mode fixed by the triggering practice/performance action. No mode tabs. Escape/backdrop dismissal and focus restoration are supported; file validation and accepted-file handling reuse the original implementation.
- `ProjectGallery`: real saved project pairs with two selectable views. Card view uses left-hand title/number, borderless 4:3 perspective cards and right-hand practice/performance actions. CD view places perspective discs along a curved path, metadata at the upper left, and playback/project controls at the bottom. Export and whole-project deletion are icon actions with accessible names and tooltips. Repeated headings, version badges, promotional copy, storage notes and the footer upload action are removed.
- `useProjectPreview`: reads the selected project's original video through the existing read-only store APIs; only the selected card plays, muted and looping. It falls back to the paired performance source if the learning source is unavailable. Selection changes and unmounting release object URLs. Hidden documents and upload dialogs pause playback; reduced-motion preferences suppress automatic playback, and a separate control allows pause/resume.
- `ProjectLibrary`: original pairing and sorting remain shared between the existing grid and new gallery.
- Editor chrome: toolbar, transport, tabs, panel, segment card, calibration popover, checkbox, badge, icon control, slider and toggle classes; no new editor workflows. Selected, hover, pressed, disabled and focus states consume explicit component tokens.
- `AnalyzingScreen`: matching canvas, lavender progress states and completed-stage checks, retaining the original analysis stage order.
- `CountTiles` / `BeatDots`: lavender active beats, a brighter downbeat, and distinguishable muted preroll; counts, flash timing and layout remain unchanged.

## Navigation and capability preservation

The hero provides **Start practicing**, **Create a performance** and **My projects**. Practice/performance open an upload dialog over the current page, fixed to the requested mode. An accepted video enters the original analysis and corresponding editor flow. There is no full-page upload destination. My projects opens `#projects`; the home uses `#home`, and legacy `#workspace` entry points resolve to the project gallery. The project header uses the same compact L2 layout as the editors: back and page title on the left, new-video action and developer tools on the right. Its new-video action uses the current mode. The user-requested removal of Explore more affects that navigation section only; the original motion analyzer and editor review functionality remain intact.

The gallery passes original IDs to existing callbacks. A practice-only project can create a performance using `onCreatePerformance`; a performance-only project can create practice using `onCreateLearning`. Already paired versions open directly. Export and confirmed deletion remain available. Loading, errors, empty libraries, missing covers and in-flight operations have explicit states.

The icon-only Card/CD toggle sits beside pagination and preview playback, not in the header. It keeps the selected project and its video mounted. Wheel/trackpad input uses the dominant axis, normalizes line/page deltas, and advances a neighboring project after a 32px threshold. A new impulse after deceleration or a deliberate reversal re-arms immediately; a 100ms meaningful-input gap also re-arms. Subpixel momentum noise does not extend the lock. This prevents a long inertia tail from swallowing the next swipe while suppressing accidental repeated steps from one decaying gesture. Stable listeners and functional selection updates preserve successive input during rendering. Pagination and keyboard input resolve the same project selection. Pinch-to-zoom is not intercepted. Touch swipes have a post-swipe click guard.

Deletion now has one project-level action and one confirmation covering both paired versions. It waits for both existing delete operations and reports partial failure rather than assuming success. Practice deletion waits for pending saves and surfaces errors; the performance callback retains its promise so combined deletion can await it. These are requested library-deletion changes only, not changes to editing, analysis or export behavior. Success selects the neighboring surviving project.

Local projects remain in the original IndexedDB stores. They are scoped to the browser and origin: a different hostname or port does not share the original library. This update does not migrate, clear or seed user data.

## Responsive and motion behavior

- Desktop: a three-column landscape layout, with the project artwork receiving the most space.
- At 760px and below: the stack moves above the metadata/actions, avoiding a squeezed desktop layout.
- Compact phones: hero actions wrap, portrait artwork stays decorative, and upload/tool cards reflow.
- Cards support click selection, previous/next controls and arrow/Home/End keys. At most five cover images render at once.
- Motion uses the source easing `cubic-bezier(.16, 1, .3, 1)`: 180ms control feedback, 350ms state transitions and 600ms gallery movement.
- Portrait animation pauses when the document is hidden or the landing is unmounted; the motion toggle preserves the orbit position.
- System reduced-motion disables decorative animation and card transitions. Keyboard focus remains visible.

## Assets

The eight bundled JPEGs are copied unchanged from Charlotte into `public/images/dancers/`. Photographer names and source links are retained in the homepage credits.

Library artwork uses three precomposed editorial templates: Nocturne (cool, restrained photo with condensed italic cream typography), Monument (monochrome photography and upright heavy typography), and Redline (warm photography with bold red typography). Each project receives a stable pseudorandom variant derived from its ID. A separate muted decoder seeks to 50% of the original video's duration and composites the frame below the title into a 768px square. The upper area fades into the quiet dark title space; there are no title panels, hard dividers or decorative overlays in the cover artwork.

Cover generation is serialized, bounded to a 48-entry in-memory cache, and reads existing media without modifying project data. A title-only styled placeholder remains if decoding fails; the original first-frame thumbnail is not substituted. Non-playing cards, including a paused selected card, display the generated artwork. The selected video remains mounted and muted, and is revealed only after its `playing` event; pausing, buffering and errors expose the cover again. No cover operation seeks or alters the actual playing preview.

The CD path is a symmetric upright U: the centered selected disc is lowest and both neighboring sides rise. Its outer edge has half the previous mask width.

## Review checklist

- Compare the home at 1440×900, 1067×989, 768×1024 and 390×844.
- Check real empty, single, paired and many-project libraries on the original application origin.
- Open existing practice and performance projects, then return to the library.
- Verify the original uploader, cross-mode creation, export and confirmed deletion.
- Check reduced motion, keyboard browsing and the original language control.
- Verify that application orchestration, stores, hooks, media/rendering code and export implementations have no changes.

## Verification completed

- Production compilation and TypeScript checking pass.
- AST comparisons confirm that the modified editor/control components differ only in presentation strings, including `className` attributes and the two shared input/menu class constants. All conditional expressions, callbacks, timing and data calculations remain unchanged.
- `src/lib`, `src/hooks`, motion analysis, the uploader, media-stage renderers and export processing are unchanged. Application-level changes are restricted to the explicitly requested project deletion behavior and forwarding its promise.
- The original project pairing and media-key functions are unchanged.
- Browser inspection on `localhost:3000` confirms that the gallery reads three existing local project pairs and renders the landscape layout; the original practice player also renders with the updated chrome.
- Browser inspection confirms both hero upload dialogs select the correct mode, Escape returns focus to the triggering action, and the updated practice tabs, calibration panel, count flashes, progress bar, visualization flyout, checkbox and add-section button render with lavender accents.
- Follow-up browser inspection confirms the compact project header, borderless 4:3 cards, aligned columns, selected-video playback, selection changes and tab-free upload dialog. The performance video-material tab/drop zone and existing formation-card selection also render with the updated accent.
- The L2 audit replaces remaining cyan/blue/violet controls in composition tracks, clip sliders, formation selection rings and export-dialog chrome. Template artwork, performer identity colors and user-authored stage settings remain unchanged. Export processing is unchanged; only the export dialog's presentation classes differ.
- Browser verification confirms Card/CD switching preserves selection, native scroll advances one project, pagination moves to the next item and disables at the final item, and the centered CD plays the selected video.
- Isolated checks cover gesture thresholds, long inertia bursts, separate gestures, direction changes, wheel input, curved path geometry, paired deletion, single-version deletion and partial failure. They use fake deletion callbacks, not user data.
- Follow-up checks cover renewed same-direction gestures during inertia, immediate reversals, subpixel tail noise, and momentum jitter. Browser inspection verifies repeated navigation in both views, icon-only controls grouped with pagination, actual mid-frame editorial covers, cover-on-pause, and resumed center playback.
- Mobile sizes, an actual new-file upload through the modal, cross-mode creation, deletion and export have not been interactively exercised in this pass. The analysis screen is verified by compilation/source inspection, not by a captured analysis run. No test data was added to the user's library.
