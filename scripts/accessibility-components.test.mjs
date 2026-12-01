import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);

function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    const absolute = resolve(root, file);
    if (cache.has(absolute)) return cache.get(absolute).exports;
    const compiledModule = { exports: {} };
    cache.set(absolute, compiledModule);
    const source = readFileSync(absolute, "utf8");
    const compiled = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    } });
    const localRequire = name => {
      if (name in overrides) return overrides[name];
      if (name === "@/i18n/LanguageProvider") {
        const messages = load("src/i18n/messages.ts").englishMessages;
        const translate = text => messages[text] ?? text;
        return { useLanguage: () => ({ language: "en", t: translate, translateText: translate }) };
      }
      if (name === "./visual/useHomeCopy") return { useHomeCopy: () => ({ practiceTitle: "Find your rhythm.", performanceTitle: "Make it a performance.", uploadNote: "Start with your video." }) };
      if (name.startsWith("@/") || name.startsWith(".")) {
        const target = name.startsWith("@/") ? join(root, "src", name.slice(2)) : resolve(dirname(absolute), name);
        for (const extension of [".ts", ".tsx"]) {
          try { readFileSync(target + extension); } catch { continue; }
          return load(target + extension);
        }
        throw new Error(`Missing test dependency: ${name}`);
      }
      return require(name);
    };
    new Function("require", "module", "exports", compiled.outputText)(localRequire, compiledModule, compiledModule.exports);
    return compiledModule.exports;
  }
  return load;
}

const load = loader();
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const { InspectorCard } = load("src/components/InspectorCard.tsx");
const { OverlayInspector } = load("src/components/OverlayInspector.tsx");
const { ClipInspector } = load("src/components/ClipInspector.tsx");
const { UploadDialog } = load("src/components/UploadDialog.tsx");
const { TimelineNavigationControls } = load("src/components/TimelineNavigation.tsx");
const { DEFAULT_PERFORMING_STAGE } = load("src/lib/types.ts");
const { beatTimeStep, BeatTimeField } = load("src/components/BeatTimeField.tsx");

test("inspector cards share selection semantics without making child controls nested buttons", () => {
  const props = { title: "Material", selected: true, onSelect() {}, children: "Controls" };
  const selected = render(InspectorCard, props);
  assert.match(selected, /data-selected="true"/);
  assert.match(selected, /aria-current="true"/);
  assert.match(selected, /border-dm-accent bg-dm-selected/);
  assert.match(selected, /aria-pressed="true"/);
  const inactive = render(InspectorCard, { ...props, selected: false });
  assert.match(inactive, /border-dm-border bg-dm-card/);
  assert.doesNotMatch(inactive, /aria-current=/);
  assert.doesNotMatch(inactive, /hover:bg-/);
});

test("beat signal starts collapsed with all settings contained under the parent card", () => {
  const markup = render(OverlayInspector, { settings: DEFAULT_PERFORMING_STAGE, selected: false, onSelect() {}, onChange() {} });
  assert.match(markup, /aria-label="Beat signal"/);
  assert.match(markup, /aria-expanded="false"/);
  assert.match(markup, /hidden="" class="space-y-4 pt-3"/);
  assert.equal((markup.match(/data-inspector-card/g) ?? []).length, 1);
  assert.doesNotMatch(markup, /Beat settings|Signal visuals/);
  const messages = load("src/i18n/messages.ts").englishMessages;
  assert.ok(markup.indexOf(messages["拍点视觉"]) < markup.indexOf(messages["四角闪烁"]));
  const disabled = render(OverlayInspector, { settings: { ...DEFAULT_PERFORMING_STAGE, showBeatCode: false }, selected: false, onSelect() {}, onChange() {} });
  assert.match(disabled, /<fieldset[^>]*disabled=""/);
});

test("generated and video inspector cards retain their controls and share selected styling", () => {
  const clip = { id: "generated", name: "Material", kind: "generated", generatedTemplate: "street", sourceDuration: 20, sourceIn: 0, timelineStart: 0, timelineDuration: 10, timelineEnd: 10, sourceOut: 10, playbackRate: 1 };
  const props = { clip, selected: true, onSelect() {}, beatTimes: [0, .6, 1.2, 1.8], duration: 20, previousEnd: 0, nextStart: 20, onChange() {}, onChangeRange() {}, onDelete() {} };
  const generated = render(ClipInspector, props);
  assert.match(generated, /data-selected="true"/);
  assert.match(generated, /Prismatic Spectrum Start/);
  assert.match(generated, /Prismatic Spectrum End/);
  assert.match(generated, /Delete Prismatic Spectrum/);
  const video = render(ClipInspector, { ...props, clip: { ...clip, kind: "video" } });
  assert.equal((video.match(/type="range"/g) ?? []).length, 2);
  assert.match(video, /role="switch"/);
});

test("both upload modes omit the redundant note and use the same fill-layout uploader", () => {
  for (const mode of ["learning", "performing"]) {
    const markup = render(UploadDialog, { mode, onFile() {}, onClose() {} });
    assert.doesNotMatch(markup, /Start with your video/);
    assert.match(markup, /dm-uploader-fill/);
    assert.match(markup, /H\.264/);
    assert.match(markup, /aria-describedby=/);
    assert.match(markup, /accept="video\/\*"/);
  }
});

test("shared timeline scrollbar hides at 100% and preserves its zoomed appearance and focus", () => {
  const navigation = { zoom: 1, viewportId: "timeline", scrollbarRef: { current: null }, scrollMetrics: { position: 0, visibleRatio: 1 }, changeZoom() {} };
  const fit = render(TimelineNavigationControls, { navigation });
  assert.match(fit, /role="scrollbar"/);
  assert.match(fit, /data-fit="true"/);
  assert.match(fit, /tabIndex="-1"/i);
  assert.match(fit, /aria-disabled="true"/);
  assert.match(fit, /bg-dm-stage/);
  assert.doesNotMatch(fit, /border-dm-secondary/);
  assert.match(fit, /dm-timeline-thumb/);
  assert.match(fit, /dm-timeline-track/);
  assert.match(fit, /width:100%/);
  const styles = readFileSync(new URL("../src/app/workspace-components.css", import.meta.url), "utf8");
  assert.match(styles, /\.dm-timeline-scrollbar\[data-fit="true"\] \{ visibility: hidden; \}/);
  assert.match(styles, /\.dm-timeline-scrollbar\[aria-disabled="true"\] \.dm-timeline-track \{ visibility: hidden; \}/);
  const zoomed = render(TimelineNavigationControls, { navigation: { ...navigation, zoom: 2, scrollMetrics: { position: .5, visibleRatio: .5 } } });
  assert.match(zoomed, /tabIndex="0"/i);
  assert.match(zoomed, /bg-dm-secondary/);
  assert.match(zoomed, /left:25%;width:50%/);
  for (const zoom of [1.5, 2, 3, 4, 6, 8]) {
    const expanded = render(TimelineNavigationControls, { navigation: { ...navigation, zoom, scrollMetrics: { position: .5, visibleRatio: 1 / zoom } } });
    assert.match(expanded, /data-fit="false"/);
    assert.match(expanded, /aria-disabled="false"/);
    assert.match(expanded, /tabIndex="0"/i);
    assert.match(expanded, /group-hover\/scrollbar:bg-dm-accent/);
    assert.match(expanded, /group-focus-visible\/scrollbar:bg-dm-accent/);
  }
  const roundingOverflow = render(TimelineNavigationControls, { navigation: { ...navigation, scrollMetrics: { position: 0, visibleRatio: .999 } } });
  assert.match(roundingOverflow, /data-fit="true"/);
});

test("timeline keyboard and pointer panning clamp to bounds and do not reach playback shortcuts", () => {
  const states = []; const refs = []; let stateIndex = 0; let refIndex = 0;
  const mockedReact = {
    useId: () => "timeline",
    useState: initial => { const index = stateIndex++; states[index] ??= initial; return [states[index], value => { states[index] = value; }]; },
    useRef: initial => refs[refIndex++] ?? (refs[refIndex - 1] = { current: initial }),
    useEffect() {},
  };
  const { useTimelineNavigation: runNavigation } = loader({ react: mockedReact })("src/components/TimelineNavigation.tsx");
  const renderHook = () => { stateIndex = refIndex = 0; return runNavigation(20); };
  let navigation = renderHook();
  const viewport = { scrollWidth: 1600, clientWidth: 400, scrollLeft: 0 };
  const track = { getBoundingClientRect: () => ({ left: 0, width: 200 }), setPointerCapture() {}, releasePointerCapture() {} };
  navigation.viewportRef.current = viewport;
  navigation.scrollbarRef.current = track;
  navigation.syncScrollMetrics(); navigation = renderHook();
  let intercepted = 0;
  const key = value => { navigation.onScrollbarKeyDown({ key: value, preventDefault() { intercepted++; }, stopPropagation() { intercepted++; } }); navigation = renderHook(); };
  key("ArrowRight"); assert.equal(viewport.scrollLeft, 40);
  key("PageDown"); assert.equal(viewport.scrollLeft, 400);
  key("End"); assert.equal(viewport.scrollLeft, 1200);
  key("ArrowRight"); assert.equal(viewport.scrollLeft, 1200);
  key("Home"); assert.equal(viewport.scrollLeft, 0);
  assert.equal(intercepted, 10);
  navigation.onScrollbarPointerDown({ pointerId: 1, clientX: 180, currentTarget: track });
  assert.equal(viewport.scrollLeft, 1200);
  navigation.onScrollbarPointerMove({ pointerId: 1, clientX: 80 });
  assert.ok(Math.abs(viewport.scrollLeft - 440) < 1e-8);
  navigation.onScrollbarPointerUp({ pointerId: 1, currentTarget: track });
  viewport.scrollWidth = 400; viewport.scrollLeft = 0;
  navigation.syncScrollMetrics(); navigation = renderHook();
  key("ArrowRight"); assert.equal(viewport.scrollLeft, 0);
});

test("time tiles step over the actual variable-tempo beat grid without crossing editing bounds", () => {
  const beats = [.25, .78, 1.42, 2.1];
  assert.equal(beatTimeStep(beats, .78, 1, 3, 0, 3), 1.42);
  assert.equal(beatTimeStep(beats, 1.42, -1, 3, 0, 3), .78);
  assert.equal(beatTimeStep(beats, 1, 1, 3, 0, 3), 1.42);
  assert.equal(beatTimeStep(beats, 1.42, -1, 3, 1, 3), null);
  assert.equal(beatTimeStep(beats, 1.42, 1, 3, 0, 1.9), null);
  assert.equal(beatTimeStep(beats, .25, -1, 3, 0, 3), 0);
  assert.equal(beatTimeStep(beats, 2.1, 1, 3, 0, 3), 3);
  assert.equal(beatTimeStep([], 1, 1, 3, 0, 3), null);
});

test("the entire time tile is an edit button with separate earlier/later beat controls", () => {
  const markup = render(BeatTimeField, { label: "Start", accessibleLabel: "Clip Start", value: .78, min: 0, max: 3, duration: 3, beatTimes: [.25, .78, 1.42, 2.1], onChange() {} });
  assert.match(markup, /aria-label="Clip Start"[^>]*><span[^>]*>Start<\/span><span[^>]*>1-2/);
  assert.match(markup, /dm-beat-time-steps/);
  assert.match(markup, /Clip Start — Move one beat earlier/);
  assert.match(markup, /Clip Start — Move one beat later/);
});

test("arrow keys edit by beat, Enter commits, and Escape discards a time draft", () => {
  const states = []; const refs = []; let stateIndex = 0; let refIndex = 0;
  const mockedReact = {
    useId: () => "beat-field-hint",
    useState: initial => { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = value; }]; },
    useRef: initial => refs[refIndex++] ?? (refs[refIndex - 1] = { current: initial }),
  };
  const { BeatTimeField: runField } = loader({ react: mockedReact })("src/components/BeatTimeField.tsx");
  const changes = [];
  const props = { label: "Start", accessibleLabel: "Clip Start", value: .78, min: 0, max: 3, duration: 3, beatTimes: [.25, .78, 1.42, 2.1], onChange: value => changes.push(value) };
  const nodes = node => Array.isArray(node) ? node.flatMap(nodes) : node?.props ? [node, ...nodes(node.props.children)] : [];
  const renderField = () => { stateIndex = refIndex = 0; return nodes(runField(props)); };
  const findInput = () => renderField().find(node => node.type === "input");
  renderField().find(node => node.type === "button" && node.props["aria-label"] === "Clip Start").props.onClick();
  let prevented = false;
  findInput().props.onKeyDown({ key: "ArrowUp", preventDefault() { prevented = true; }, stopPropagation() {} });
  assert.equal(findInput().props.value, "1-3");
  assert.equal(prevented, true);
  assert.deepEqual(changes, []);
  let blurred = false;
  findInput().props.onKeyDown({ key: "Enter", preventDefault() {}, currentTarget: { blur() { blurred = true; } } });
  assert.equal(blurred, true);
  findInput().props.onBlur({ currentTarget: { reportValidity: () => true, setCustomValidity() {} } });
  assert.deepEqual(changes, [1.42]);
  renderField().find(node => node.type === "button" && node.props["aria-label"] === "Clip Start").props.onClick();
  const input = findInput();
  input.props.onChange({ target: { value: "1-4" }, currentTarget: { setCustomValidity() {} } });
  findInput().props.onKeyDown({ key: "Escape", preventDefault() {} });
  input.props.onBlur({ currentTarget: { reportValidity: () => true, setCustomValidity() {} } });
  assert.deepEqual(changes, [1.42]);
  assert.equal(findInput(), undefined);
});

test("checkbox and switch states expose native keyboard semantics and separate high-contrast indicators", () => {
  const { Checkbox } = load("src/components/Checkbox.tsx");
  const { Toggle } = load("src/components/Toggle.tsx");
  const checkbox = render(Checkbox, { checked: true, label: "Beat markers", descriptionId: "marker-help", onChange() {} });
  assert.match(checkbox, /type="checkbox"/);
  assert.match(checkbox, /checked=""/);
  assert.match(checkbox, /aria-describedby="marker-help"/);
  assert.match(checkbox, /dm-checkbox-indicator/);
  const toggle = render(Toggle, { checked: false, label: "Movement cues", descriptionId: "cue-help", onChange() {} });
  assert.match(toggle, /role="switch" aria-checked="false"/);
  assert.match(toggle, /dm-toggle-track/);
  assert.match(toggle, /dm-toggle-thumb/);
  const disabled = render(Toggle, { checked: true, label: "Movement cues", disabled: true, onChange() {} });
  assert.match(disabled, /disabled=""/);
  const changes = [];
  Toggle({ checked: false, label: "Movement cues", onChange: checked => changes.push(checked) }).props.onClick();
  assert.deepEqual(changes, [true]);
  const styles = readFileSync(new URL("../src/app/workspace-components.css", import.meta.url), "utf8");
  assert.match(styles, /--dm-choice-border-width: 1px;/);
  assert.match(styles, /--dm-checkbox-indicator-size: 16px;/);
  for (const component of ["dm-checkbox-indicator", "dm-toggle-track"]) {
    assert.match(styles, new RegExp(`\\.${component} \\{[^}]*border: var\\(--dm-choice-border-width\\) solid var\\(--dm-choice-border\\);`));
  }
  assert.match(styles, /input:focus-visible \+ \.dm-checkbox-indicator \{ outline: 2px/);
});

test("formation selection highlights endpoints without outlining transition cards", () => {
  const { FormationSidebar } = load("src/components/FormationSidebar.tsx");
  const { meta } = JSON.parse(readFileSync(new URL("../src/data/examples/pink-venom.json", import.meta.url), "utf8"));
  const props = { changes: meta.formationChanges.slice(0, 2), duration: meta.duration, bpm: meta.bpm, offset: meta.offset, beatTimes: meta.detectedBeats, audiencePosition: meta.formationAudiencePosition, selected: null, onAdd() {}, onDelete() {}, onSelectEndpoint() {}, onTimeChange() {} };
  const idle = render(FormationSidebar, props);
  const selected = render(FormationSidebar, { ...props, selected: { id: props.changes[0].id, endpoint: "end" } });
  const cardClasses = markup => [...markup.matchAll(/class="(dm-formation-change[^"]*)"/g)].map(match => match[1]);
  assert.equal(cardClasses(idle).length, 2);
  assert.deepEqual(cardClasses(selected), cardClasses(idle));
  for (const className of cardClasses(selected)) {
    assert.match(className, /border-dm-border/);
    assert.doesNotMatch(className, /accent|ring-|hover:/);
  }
  assert.equal((selected.match(/aria-pressed="true" data-formation-thumbnail=/g) ?? []).length, 2);
  assert.doesNotMatch(selected, /ring-1 ring-dm-accent/);
});

test("visual-settings cards use one checkbox component, consistent gaps, and subordinate options", () => {
  const { VizModeButton } = loader({ react: { ...React, useState: initial => [initial === false ? true : initial, () => {}] } })("src/components/Controls.tsx");
  const markup = render(VizModeButton, { config: { countPoints: true, countPointStyle: "tiles", countPointPosition: "top", pulse: false, breath: true, breathSize: 140 }, onChange() {} });
  assert.equal((markup.match(/type="checkbox"/g) ?? []).length, 3);
  assert.match(markup, /space-y-3" data-beat-visual-options/);
  assert.match(markup, /Breathing glow size/);
  assert.match(markup, /aria-valuetext="140%"/);
  assert.doesNotMatch(markup, /role="checkbox"/);
});

test("semantic control boundaries and primary text have adequate contrast in the current palette", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  const color = name => css.match(new RegExp("--color-dm-" + name + ": (#[0-9a-f]{6});"))[1];
  const luminance = hex => {
    const linear = hex.slice(1).match(/../g).map(channel => {
      const value = Number.parseInt(channel, 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  };
  const contrast = (first, second) => (Math.max(luminance(first), luminance(second)) + .05) / (Math.min(luminance(first), luminance(second)) + .05);
  assert.ok(contrast(color("secondary"), color("control")) >= 3);
  assert.ok(contrast(color("secondary"), color("card")) >= 3);
  assert.ok(contrast(color("accent"), color("on-accent")) >= 4.5);
  const components = readFileSync(new URL("../src/app/workspace-components.css", import.meta.url), "utf8");
  assert.match(components, /--dm-timeline-thumb-disabled-opacity: \.18/);
  assert.match(components, /dm-primary-button:hover:not\(:disabled\)/);
  assert.match(components, /prefers-reduced-motion/);
  assert.match(components, /forced-colors/);
});

test("count-in retains the requested selection despite native seek rounding, rapid reselection, and loops", () => {
  const states = []; const refs = []; let stateIndex = 0; let refIndex = 0; let effects = [];
  const timers = new Map(); let timerId = 0; let plays = 0;
  const previous = { window: global.window, clearTimeout: global.clearTimeout, requestAnimationFrame: global.requestAnimationFrame, cancelAnimationFrame: global.cancelAnimationFrame };
  global.window = { setTimeout: (callback, delay) => { timers.set(++timerId, { callback, delay }); return timerId; } };
  global.clearTimeout = id => timers.delete(id);
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  try {
    const mockedReact = {
      useState: initial => { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }]; },
      useRef: initial => refs[refIndex++] ?? (refs[refIndex - 1] = { current: initial }),
      useCallback: callback => callback,
      useEffect: callback => { effects.push(callback); },
    };
    const { usePlayer: runPlayer } = loader({ react: mockedReact })("src/hooks/usePlayer.ts");
    const renderPlayer = () => { stateIndex = refIndex = 0; effects = []; const result = runPlayer(); effects.forEach(effect => effect()); return result; };
    let player = renderPlayer();
    player.videoRef.current = { duration: 30, currentTime: 0, paused: true, pause() {}, play: async () => { plays++; } };
    player.actions.setCountInBeatMs(400);
    player.actions.startWithCountIn(8); player = renderPlayer();
    assert.equal(player.state.countdownTarget, 8);
    assert.deepEqual([...timers.values()].map(timer => timer.delay), [400, 800, 1200, 1600]);
    player.videoProps.onTimeUpdate({ currentTarget: { currentTime: 7.999 } }); player = renderPlayer();
    const { deriveSegments, findSegmentIndex } = load("src/lib/segments.ts");
    const segments = deriveSegments(120, 0, 30);
    assert.equal(findSegmentIndex(segments, player.state.currentTime), 1);
    assert.equal(findSegmentIndex(segments, player.state.countdownTarget), 2);
    player.actions.startWithCountIn(16); player = renderPlayer();
    assert.equal(player.state.countdownTarget, 16); assert.equal(timers.size, 4);
    const scheduled = [...timers.values()]; timers.clear(); scheduled.forEach(timer => timer.callback()); player = renderPlayer();
    assert.equal(player.state.countdown, null); assert.equal(player.state.countdownTarget, null); assert.equal(plays, 1);
    player.actions.startLoop({ start: 12, end: 16 }); player = renderPlayer();
    assert.equal(player.state.countdownTarget, 12);
    player.actions.seek(13); player = renderPlayer(); assert.equal(player.state.countdownTarget, 13);
    player.actions.stopLoop(); player = renderPlayer(); assert.equal(player.state.countdownTarget, null); assert.equal(timers.size, 0);
    player.actions.startWithCountIn(8); player = renderPlayer(); player.actions.togglePlay(); player = renderPlayer();
    assert.equal(player.state.countdownTarget, null); assert.equal(timers.size, 0); assert.equal(plays, 2);
  } finally {
    Object.assign(global, previous);
  }
});

test("countdown export colors resolve from the same semantic tokens as playback", () => {
  const { readCountInPalette } = load("src/lib/countInAppearance.ts");
  const values = { "--dm-count-in-pulse": "#d3b5f1", "--dm-count-in-muted": "#737373", "--dm-count-in-text": "#f2edf8" };
  assert.deepEqual(readCountInPalette({ getPropertyValue: name => values[name] ?? "" }), { pulse: "#d3b5f1", muted: "#737373", text: "#f2edf8" });
});
