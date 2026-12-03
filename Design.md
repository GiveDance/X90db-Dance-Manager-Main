# Dance Manager Design System

Implementation baseline for `GiveDance/X90db-Dance-Manager-Main`.
Adapted from Charlotte's approved specification dated 2026-11-28. This document
does not authorize changes to functionality, content, media, rhythm analysis,
navigation, or interaction behavior.

## 1. Source of truth

- [Practice](https://www.figma.com/design/iPoH5Lekk6EDbEXflps4PJ/Arco-Design-System--Community-?node-id=327759-1638)
- [Performance editor](https://www.figma.com/design/iPoH5Lekk6EDbEXflps4PJ/Arco-Design-System--Community-?node-id=327759-2239)

The source specification records inspection of Figma variable definitions,
node geometry, and screenshots on 2026-11-28. Those observations are inherited
evidence, not a claim of fresh Figma verification in this implementation.

Evidence categories:

- **Verified:** returned Figma variable or text-style definitions.
- **Measured:** geometry or flat screenshot samples.
- **Implementation-observed:** states in the separately reviewed HTML preview.
- **Proposed:** consolidation or necessary implementation choices.
- **Unspecified:** not established by the two reference screens.

The external white Arco component example is not application design guidance.
Arco does not require blue controls, square corners, or a framework migration.

## 2. Visual direction

A dark, lavender-accented creative workspace. Near-black purple surfaces keep
video and generated materials prominent. Lavender signals selection and progress.
Rounded containers, restrained outlines, compact readable typography, and soft
selected fills connect practice and performance editing. Gradients remain
intentional: creative stages and selected beat/segment/clip treatments, not every
control. Existing homepage imagery, expressive hero, orbit, and motion are outside
these two reference screens.

## 3. Typography

Verified font: PingFang SC, zero letter spacing. Platform fallback:

```css
font-family: "PingFang SC", -apple-system, BlinkMacSystemFont,
  "Microsoft YaHei", "Helvetica Neue", sans-serif;
```

| Role | Size / line height | Weight | Usage / evidence |
| --- | --- | --- | --- |
| `dm-title` | 16px / 24px | 500 | Panel/section headings; user's revision overrides the original 20/28 reference |
| `dm-item` | 16px / 24px | 500 | Segment and material names; verified 16/CN-Medium |
| `dm-body` | 14px / 22px | 400 | Copy, descriptions, timestamps, timing labels/values; verified 14/CN-Regular |
| Control | 14px / 22px | 500 | Segmented/control labels; verified 14/CN-Medium |
| `dm-micro` | 12px / 18px | 400 | Proposed exception for dense rulers and index badges only |

`舞蹈分段`, `素材设置`, `素材库`, and `合成时间线` use the title role.
Headings and item names are separate semantic roles despite sharing a size.
Primary and secondary body text share a size; priority is expressed through color.
Selected segment time ranges and emphasized timing values may use accent ink.
Use tabular numerals without changing precision, units, or formatting.
Beat numerals remain a functional display exception: the references do not verify
their exact size/weight. Ordinary 9-13px descriptions are not separate type roles.

## 4. Colors and surfaces

| Alias | Value | Evidence / use |
| --- | --- | --- |
| `dm-accent` | `#D3B5F1` | Verified Primary; selection, progress, enabled controls |
| `dm-secondary` | `#AA9DB9` | Verified Secondary; muted text/icons |
| `dm-primary` | `#F2EDF8` | Verified tertiary; primary readable text |
| `dm-control` | `#2C2532` | Verified Color 3; neutral controls |
| `dm-border` | `#34253F` | Verified Dark Stroke; neutral boundaries |
| `dm-app` | `#0C0913` | Measured app surface |
| `dm-toolbar` | `#110D19` | Measured practice toolbar |
| `dm-panel` | `#100C17` | Measured sidebar |
| `dm-card` | `#17111F` | Measured cards/field interiors |
| `dm-footer` | `#130D1B` | Measured footer |
| `dm-stage` | `#09060F` | Measured stage underneath creative gradients |

The Figma variable named tertiary is primary text in this UI, not a third
text-priority role. Typography and accent color remain independent namespaces.

### 4.1 Reviewed preview states

These are implementation-observed values, not additional verified Figma tokens:

| Alias / state | Value |
| --- | --- |
| On-accent ink | `#24152E` |
| Text-button hover | `#41334E` |
| Icon-button hover | `#2C2532` |
| Enabled icon-toggle fill | `#39214F` |
| Repeat-toggle ink | `#E2C7FC` |
| Selected material fill | `#2E1C3D` |
| Keyboard focus / focused field border | `#D3B5F1` |
| Validation-message ink | `#FF9EAB` |
| Inactive beat numeral | `#89709F` |
| Progress track | `#392A46` |

- Selected segmented option: accent fill and on-accent ink.
- Selected segment: `linear-gradient(120deg, #5230666B, #201429)`,
  primary name, accent time and badge, with a separate equalizer indicator.
- Selected material: selected fill, 1px accent border, primary name.
- Selected clip: `linear-gradient(100deg, #715080, #503061)`,
  1px accent border, primary name.
- Active beat: `linear-gradient(145deg, #F2EDF8, #D3B5F1)`,
  on-accent numeral, 1px accent border, `0 8px 30px #B98AE02E` shadow.
- Keyboard focus: 2px accent outline, 3px offset; no geometry change.
- Field focus-within: existing border changes to accent.
- Focus and persistent selection can coexist; do not replace accessible state
  attributes or selected indicators with a focus ring.
- Cards, segmented options, and clips have no separately verified hover fill.
  No global brightness filter is required.
- `aria-pressed` is persistent selection/enabled state, not pointer-down.

The source preview's selected segment border was overridden by a neutral rule.
This implementation explicitly gives the selected segment an accent border;
it does not describe that correction as a previously observed preview result.

### 4.2 Unspecified states and necessary choices

Disabled, loading, success, warning, pointer-down, and error-field borders are
not defined by the references. Preserve the real application's state logic,
messages, constraints, and recovery behavior.

This implementation uses neutral control fill, secondary ink, neutral border,
and a not-allowed cursor for native disabled buttons. This is a necessary
implementation choice, not a Figma-verified disabled palette. Existing success
and warning semantics remain, rather than inventing reference values.

The prototype's 0-195-second timing validation is not a requirement for this
application. Real duration/range validation and parser/calibration behavior
remain unchanged. Error messages use the documented error ink; no new red field
border or validation rule is introduced.

## 5. Spacing, shape, and layout

Reusable proposed spacing scale: 4, 8, 12, 16, 24, 32px.

- 8px for playback controls, material grid, and timing-field pairs.
- 12px list gutters; 16px standard card/panel/toolbar insets.
- 24px between functional control groups when space allows.
- Toolbar/heading reference height: 64px; standard toolbar control: 32px.
- Segmented group: 42px, 3px inset and gap, 36px options.
- Progress track: 4px; preserve the larger seek hit area.
- Proposed radii: 8px controls, 10px fields, 20px cards, 999px explicit pills.
  These are implementation choices, not exported Figma properties.

Reference frames are 1920px wide with different sidebar widths (440px practice,
373px performance). They do not establish one universal sidebar or responsive
rule. Keep stages flexible, video fitting and scrolling intact, and all real
toolbar functions available. Narrow-screen stacking in this implementation is
a necessary fit/legibility choice, not a measured Figma breakpoint.

## 6. Component and preservation contract

- Headings and material/segment names use their semantic roles consistently.
- Segment cards retain thumbnails, badges, selection, and repeat controls.
- Setting cards retain existing fields/actions; material cards retain all media,
  names, descriptions, identities, and order.
- Generated previews and signal-theme swatches are artwork/content, not UI tokens.
- Timeline labels use body text; only dense ruler ticks use micro text.
- Clip length, seeking, snapping, playhead, dragging, and zoom behavior are unchanged.
- Keep existing localized accessible names, keyboard operation, and state cues.
- Do not rename real functions to prototype labels such as `跟练叠盘`, or add
  prototype-only calibration notices to the real calibration workflow.
- Do not add a second independently timed material from the prototype shortcut.
- Do not modify analysis, fallback, beats, BPM, offset, onset, or persistence.
  The approved analyzer order is desktop madmom, browser Essentia, legacy Web Audio.
- Preserve homepage animation, hover/focus, pause, reduced-motion, and
  page-visibility behavior. No simulated workspace beat pulse is introduced.

## 7. Accessibility and validation

Target AA text contrast (4.5:1 normal text) on actual composited surfaces,
3:1 for essential boundaries, visible keyboard focus, and non-color state cues.
Do not claim all existing media/display colors have passed from the token table
alone. Validation must cover real workflows, states, overflow, and responsive
fit, as well as lint, types, and build; never claim unperformed checks.

### Audio analysis screen

The analysis screen uses the shared workspace font, app surface, title/body roles,
and lavender active-step treatment. Completed steps retain the existing green
checkmark semantics; loading and completion colors are implementation choices,
not newly verified Figma states. Pending steps use secondary ink and numbered
badges. The analysis loading screen has no language or developer-settings entry;
it inherits the selected application language without changing that preference.
Long filenames wrap, short viewports scroll, and reduced motion disables spinner
rotation while retaining the current-step cue. Stage order, messages, and analyzer
behavior remain unchanged; no estimated percentage or synthetic progress is added.

## 8. User-directed practice refinements (2026-11-29)

- Remove the eight-count list/grid switching row; retain the eight-count list.
- Match default transport/tool icon ink to the volume icon (`dm-primary`).
  Open/enabled control treatments remain distinct from the default state.
- Reveal inactive eight-count repeat controls on card hover or keyboard focus,
  matching the adjacent selection control. Active repeat remains visible.
- Likewise reveal section edit and inactive repeat actions only on card hover
  or keyboard focus. An enabled section repeat remains visible.
- Move the existing calibration entry into the toolbar immediately before
  developer tools, with its icon and localized "Calibrate" label. Preserve all
  existing calibration callbacks. Practice and performance calibration panels
  start collapsed both after a new upload finishes analysis and when opening a
  project from Library; only the manual calibration action opens them
  (user-directed revision, 2026-12-03).
- Size the practice video to its viewport with `object-fit: contain`, scaling up
  or down until either width or height fits first. Keep the whole frame visible
  and use black letterboxing for the remaining space.
- List every placed composition material in material settings, independent of
  timeline selection. Keep unplaced library assets out of this list.
- Allow start/end values to enter numeric editing on click or keyboard activation.
  Enter or blur commits a valid edit; Escape cancels. Use existing trim callbacks
  and retain adjacent-clip, source-duration, and minimum-duration boundaries.
- Remove the performance-mode badge from the editor toolbar.
- Material-setting delete buttons use the shared `dm-hover` background and
  `dm-primary` ink on hover, not a red destructive-hover treatment.
- First-beat active tile color only: Figma node `327783:2469` verifies a
  `169.413126440221deg` gradient from `#DDC0FF` at `19.159%` to `#8059A7` at
  `100.49%`, white number, and `#D3B5F1` border. Other beats and idle states
  retain their existing treatment.
- Strengthen the practice first-beat tile with a three-layer lavender
  glow (24/48/72px blur, 8/20/28px spread) radiating to 112% scale.
  Reach 109% scale at 45% of the glow duration and 112% at 70% for quicker
  outward diffusion without shortening the hold/fade duration.
  Keep the tile and number stationary, without a white outer stroke.
  Keep the tile flash at 220ms, but hold and gradually fade the halo for up to 650ms,
  capped at 90% of the current beat duration so it ends before the next beat.
  These motion values are user-directed implementation choices, not
  Figma-verified tokens. Other beats and analyzer output remain unchanged.
  Reduced-motion mode uses a stationary ring/glow without scaling or expansion.
- Practice edge pulses use theme lavender `#D3B5F1` on ordinary beats and a
  stronger purple `#A671DA` on the first beat. First-beat peak opacity is 0.95,
  with 160px blur and 48px inset spread (ordinary beats: 0.55, 85px, 18px).
  Exported edge pulses share the same color/decay definition and extend the
  first-beat gradient to 24% of the shorter frame edge. These are implementation
  choices. Preserve the existing phase decay and pre-music gray.

- Breathing light: use a solid circular radial glow with a pale pink-white center,
  lavender midtones, and a blue-violet edge fading to transparent. No star, hard
  central disk, or outlined ring. Consume the existing beat phase for a maximum
  scale from 100% to a 150% peak on ordinary beats, with a 190% peak and deeper
  violet midtones on the first beat. Add a larger, denser fading halo on the
  first beat only. First-beat scaling and halo opacity ease in during the
  initial 16% of the beat before smoothly decaying, rather than jumping to
  peak size at the beat boundary. Keep
  pre-music gray; reduced motion retains brightness feedback without scaling
  or expanding halos.
  The glow keeps 80–100% overall opacity through each beat, with an opaque
  inner core and denser midtones; only the outer edge fades to transparent.
  Count markers always use squares; remove the dot/square selector while
  retaining position controls. When breathing glow is enabled, show a size
  slider from 100% (default/current appearance) to 300%. Apply the multiplier
  to the entire glow and first-beat halo in both player and export, including
  static sizing in reduced-motion mode. Preserve size when toggling the glow.
  Player and export share the appearance parameters. These are user-approved
  visual direction and implementation choices, not Figma-verified motion values.

## 9. Movement analysis workspace

Apply the same `dm-workspace` typography, surfaces, borders, hover/focus, and
lavender controls to upload, processing, score/feedback, skeleton comparison,
playback, and alignment settings. Panel headings and video/dimension names use
16/24 Medium; instructions, statuses, values, legends, and controls use 14/22.
The overall numeric score remains a 36px functional display exception.

Reference/practice skeleton overlays use lavender and primary ink respectively,
with their existing labels preserved. Score thresholds, green/amber success and
warning cues, and the red-to-green similarity heatmap remain data encodings, not
theme accents. Error/low-score ink uses `dm-error`. No scoring, landmark
extraction, synchronization, playback, or rhythm-analysis data changes.

Center the upload/processing content vertically in the available area below the
toolbar. The attribution sits at the page bottom without a divider or separate
background strip. Short viewports scroll naturally; results remain top-aligned.

## 10. Language entry

Except on the analysis loading screen, former developer-tools entries are
language-only menus, labeled "语言"
("Language") with the Languages icon. Show the existing language choices directly,
without a duplicate menu heading or embedded Next.js developer-tools action.
Keep per-surface styling, selection persistence, and popover alignment unchanged.

## 11. Formation editor workspace

Apply `dm-workspace` tokens to the formation toolbar, endpoint cards/fields,
selection/marquee outlines, timeline ranges/rulers, history controls, and empty
states. Preserve dancer identity colors, stage/video backgrounds, beat labels,
grid geometry, snapping, linked endpoints, history, and persistence.
Headings and formation names use 16/24 Medium, values/controls use 14/22,
and timeline rulers use 12/18. Narrow layouts stack the editor and changes list
with scrolling rather than compressing or hiding controls.

## 12. Movement upload ambient background

The upload hero heading ("Compare your dance") uses 36px/48px Medium by explicit
user request; other headings and upload card labels retain their existing sizes.

The upload screen has a decorative lavender/pink/violet particle flow inspired by
[Codrops Swirl](https://tympanus.net/Development/AmbientCanvasBackgrounds/index2.html).
This is a locally implemented Canvas flow field, not an embedded external page.
Keep particles behind the existing cards, text, toolbar, and footer, without
changing the upload layout or analysis. Remove the background while processing
and displaying results. Cap animation at 30fps, density at 550 particles, and
pixel ratio at 1.5; pause while the page is hidden, clean up on navigation, and
use a stationary particle field when reduced motion is enabled.

## 13. Resizable side panes

Practice dance sections and performance inspector/library share a draggable
left divider and a collapse/expand control. Place the collapse button beside the first
panel heading, without reserving a full-height rail or changing content insets.
Expanded width defaults to the existing language-dependent width;
user resizing is constrained to 320–640px,
with at least 400px reserved for the main workspace on desktop. Arrow keys
adjust the focused divider; Home/End select the width limits. Collapsing keeps
the pane contents mounted and restores the chosen width when expanded.
These controls affect layout only, not rhythm, playback, selection, or edits.
Below 961px, retain the full-width stacked layout and collapse to a compact
expand strip; do not offer horizontal resizing. Width and collapsed state are
local to the workspace session. These are user-requested interactions and
implementation choices, not Figma-verified geometry.

The formation editor also supports dragging the right sidebar divider
(310–640px, retaining its original language-dependent default). Its sidebar
does not gain a collapse control. A horizontal divider between the video/count
area and formation toolbar/stage adjusts their height allocation, with a
216px video/count minimum and 240px toolbar/stage minimum. Up/Down and Home/End
adjust the focused horizontal divider. Keep the timeline and transport outside
this split, and preserve the chosen allocation across viewport changes without
changing formation data, editing history, playback, or rhythm analysis.

## 14. Integration boundary

Integrate the approved workspace UI with `b0c3ac7` as the functional baseline.
Retain its landing page, upload dialog, project library, and their visual
dependencies unchanged. Workspace styling must remain scoped and must not
restyle these protected screens. Preserve save-before-navigation, recoverable
save retries, paired practice/performance projects, workspace switching, and
the approved rhythm-analysis chain. Investigate integration regressions
against this baseline rather than restoring older application behavior.

## 15. Shared accessibility refinements (2026-12-01)

- `UploadDialog` keeps its 560px desktop width and approximately 488px height.
  Remove the redundant introductory note; the reusable fill-layout `Uploader`
  expands into the freed space, retains its format/privacy hint, and respects
  viewport insets on smaller screens.
- `TimelineNavigationControls` is shared by practice, formation, and composition
  timelines. Its 24px scrollbar hit area contains a distinct stage-colored track
  and secondary-ink thumb; hover/focus uses accent ink. At 100% zoom, hide the
  scrollbar with visibility while retaining its layout space. Keyboard arrows, PageUp/PageDown, and
  Home/End pan only the focused scrollbar, without triggering player shortcuts.
- `InspectorCard` owns the shared material-card surface, selection border,
  title role, action placement, focus treatment, and selected-card visibility.
  Timeline and inspector selections use the same clip identity. Card titles have
  no independent hover fill; selection belongs to the entire card.
- Beat signal is the first inspector card, collapsed by default, with a trailing
  chevron. Its child cards form one uninterrupted list without intermediate
  section headings. Signal options use inset panel surfaces and field radii,
  not peer material-card headings. Expanded state does not enable or disable
  the underlying signals.
- `BeatTimeField` makes the whole start/end tile an editing target. It displays
  and accepts eight-count/beat notation such as `7-1`, not seconds. Earlier/later
  controls and Up/Down use the calibrated timestamps and appear on hover or
  keyboard focus; coarse pointers keep these controls available. Unchanged
  labels preserve exact off-grid times, including intro and video-end bounds.
  Neighboring clips, source bounds, and the 0.2s minimum duration remain enforced.
  Escape cancels a typed draft.
- New Pink Venom example copies inherit the eight generated composition ranges
  read from the requested `48874c56` copy. New clip identities isolate each copy;
  existing user projects and their saved compositions are never reseeded.

## 16. Accessible selection and action states (2026-12-01)

- `workspace-components.css` maps component states to the existing semantic
  palette. Checkboxes use native inputs, 32px hit areas, compact 16px indicators,
  1px secondary-ink boundaries, accent checks, and explicit keyboard focus. `Toggle` separates its
  44x24 track from its 44x32 hit area, shares the 1px off-state border, and uses
  both thumb position and color to communicate state. Forced-color and reduced
  motion preferences have component-level treatments.
- `CheckboxCard` gives each Beat visuals option the same container and 12px
  inter-card gap. Position and size controls stay inside their enabled parent.
  Checkbox and switch interaction must not trigger the player's global shortcuts.
- `PrimaryButton` owns paired fill/ink states. Hover lightens the lavender fill
  without leaving dark text on a dark background; pressed and disabled states
  use the same semantic family. Legacy primary selections share that pairing.
- At 100% zoom the entire shared scrollbar is hidden, including its hit area
  and accessibility-tree presence, without changing layout or zoom controls.
  Above 100%, existing fill, track, hover, focus, and disabled treatments remain
  unchanged. Zoom calculations, scrolling handlers, and content timing are unchanged.
- Formation selection belongs to the endpoint thumbnail, with one thin accent
  boundary and `aria-pressed`. Transition containers keep a neutral border in
  both selected and hovered states; they do not gain a selection outline.
- Count-in holds a separate requested target for sidebar selection; native media
  seek rounding cannot move selection into the preceding segment during 5–8.
  Playback scheduling and loop cadence are unchanged. Countdown playback and
  export use the shared accent/text tokens, retaining gray pre-music feedback.
- New example copies are named `Pink Venom · Example copy 1`,
  `Pink Venom · Example copy 2`, and so on, using the next unused
  number above the current local library's maximum. Internal IDs remain unique;
  existing names and compositions are not rewritten.

## 17. Library atmosphere and preview settling (2026-12-03)

- Cards show clean, full-bleed photograph covers with no title, gradient mask,
  shadow, or accent overlay at any stack depth. A uniform 0.5px edge uses
  the `--dm-border-soft` hue (202, 182, 229) at 32% alpha in a Card-scoped token,
  without changing the pagination token or adding an opacity multiplier.
  It has no gradient, layout impact, or
  pointer handling. The edge uses a native rounded border instead of an
  excluded mask so the rounded stroke does not depend on two composited masks.
  CD artwork, titles, gradients, and rims use their separate existing layout.
- Card offsets use a symmetric non-linear spacing curve: the center-to-neighbor
  step stays unchanged, while each outer step is 55% of that distance. Rendering
  and responsive width fitting share this curve, keeping five cards visible.
- At widths of 1440px and above, CD metadata and footer controls align within
  a centered 1360px maximum UI width. Tighter spacing and capped type sizes
  keep controls compact while retaining 44px primary action targets. The disc
  stage stays full-bleed; arc settings, disc scale, and navigation are unchanged.
- Card thumbnails use `--dm-card-thumbnail-brightness: 1.1` for a 10% brightness
  increase. This image-only treatment does not affect playing video, CD covers,
  captured source frames, or saved project media.
- The Card view has a static radial background blending the accent token at
  the center into the original deep purple (`--dm-plum-800`) at the 40% stop,
  then fading to transparent at 80%. Both color stops use 32% opacity within
  one gradient, without stacking opacity. It does not pulse or tint the cards.
  The CD view retains its static background.
- Pagination keeps its preview button mounted while project media loads or is
  unavailable, so neighboring controls never shift. During loading the button
  is disabled and marked busy but retains normal opacity; failed or missing
  media uses the normal disabled appearance. Playback state still controls its
  play/pause icon, and all navigation and view controls keep their positions.
- Neither Library view mounts `visual/AmbientBackground`: particle canvases and
  their animation loops are absent, rather than only visually hidden.
  Movement analysis retains its existing ambient effect, including its original
  density, speed, brightness, colors, reduced-motion fallback, and hidden-tab
  suspension. Library card sizing, strokes, and navigation remain unchanged.
- `useProjectPreview` uses one playback scheduler for both library views. It
  waits for the selected card's transitions to finish, then waits another 200ms
  before muted autoplay. Switching selection or view, hiding the page, opening
  a modal, or manually toggling playback cancels pending automatic playback.
  Reduced-motion and explicit user pause still prevent autoplay. Existing
  animation durations, media loading, saved data, and workspace playback stay
  unchanged.
