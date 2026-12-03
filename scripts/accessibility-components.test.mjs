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

test("analysis stages retain the selected language without exposing language or settings controls", () => {
  const { englishMessages } = load("src/i18n/messages.ts");
  for (const language of ["en", "zh-CN"]) {
    const translate = text => language === "en" ? englishMessages[text] ?? text : text;
    const { AnalyzingScreen } = loader({
      "@/i18n/LanguageProvider": { useLanguage: () => ({ language, t: translate, translateText: translate }) },
    })("src/components/AnalyzingScreen.tsx");
    for (const stage of ["decode", "detect", "segment"]) {
      const markup = render(AnalyzingScreen, { stage, fileName: "New dance.mp4" });
      assert.match(markup, /role="status" aria-live="polite"/);
      assert.match(markup, /New dance\.mp4/);
      assert.ok(markup.includes(translate("正在分析音频…")));
      assert.equal((markup.match(/<li\b/g) ?? []).length, 3);
      assert.equal((markup.match(/aria-current="step"/g) ?? []).length, 1);
      const steps = [...markup.matchAll(/<li\b[\s\S]*?<\/li>/g)].map(match => match[0]);
      assert.equal(steps.findIndex(step => step.includes('aria-current="step"')), ["decode", "detect", "segment"].indexOf(stage));
      ["解码音频", "AI 检测节拍（本地）", "切分八拍"].forEach((label, index) => assert.ok(steps[index].includes(translate(label))));
      assert.doesNotMatch(markup, /<button\b|<select\b|role="(?:menu|combobox)"/);
    }
  }
});

for (const engine of ["madmom", "essentia", "web-audio"]) {
  test(`analysis dispatch preserves ${engine} results and stage callbacks`, async context => {
    const previousWindow = global.window;
    context.after(() => { global.window = previousWindow; });
    context.mock.method(console, "warn", () => {});
    const calls = [];
    const stages = [];
    const times = Array.from({ length: 16 }, (_, index) => .25 + index * .5);
    const file = new File([new Uint8Array([0, 1, 2])], "New dance.mp4", { type: "video/mp4" });
    const legacy = { bpm: 120, offset: .25, musicStart: .2, beats: times.map(time => ({ time, beatInBar: null, confidence: .25 })) };
    global.window = {
      desktopApi: { async analyzeRhythm(bytes, metadata) {
        calls.push("madmom");
        assert.deepEqual([...bytes], [0, 1, 2]);
        assert.deepEqual(metadata, { name: file.name, type: file.type });
        if (engine !== "madmom") throw new Error("Desktop engine unavailable");
        return { bpm: 120, beats: times, positions: times.map((_, index) => index % 4 + 1), confidence: .8, musicStart: .2 };
      } },
      AudioContext: class {
        constructor() {
          calls.push("decode");
          if (engine === "web-audio") throw new Error("Browser engine unavailable");
        }
        async decodeAudioData() { return { sampleRate: 44100, duration: 8, getChannelData: () => new Float32Array(16) }; }
        async close() { calls.push("close"); }
      },
    };
    const { analyzeAudio } = loader({
      "./beatDetection.legacy": { analyzeAudio: async (input, onStage) => {
        calls.push("legacy");
        assert.equal(input, file);
        for (const stage of ["decode", "detect", "segment"]) onStage(stage);
        return legacy;
      } },
      "./audioOnset": { detectMusicStart: () => .2 },
      "essentia.js/dist/essentia-wasm.es.js": { EssentiaWASM: { calledRun: true } },
      "essentia.js/dist/essentia.js-core.es.js": { __esModule: true, default: class {
        arrayToVector() { return { delete: () => calls.push("release-signal") }; }
        RhythmExtractor2013() {
          calls.push("essentia");
          return { bpm: 120, confidence: 5.32, ticks: { delete: () => calls.push("release-ticks") } };
        }
        vectorToArray() { return times; }
      } },
    })("src/lib/beatDetection.ts");
    const result = await analyzeAudio(file, stage => stages.push(stage));
    assert.equal(result.engine, engine);
    assert.equal(result.bpm, 120);
    assert.equal(result.offset, .25);
    assert.equal(result.musicStart, .2);
    assert.deepEqual(result.beats.map(beat => beat.time), times);
    assert.equal(calls[0], "madmom");
    assert.equal(calls.includes("legacy"), engine === "web-audio");
    assert.equal(calls.includes("essentia"), engine === "essentia");
    if (engine === "madmom") {
      assert.deepEqual(stages, ["decode", "segment"]);
      assert.equal(calls.includes("decode"), false);
    } else if (engine === "essentia") {
      assert.deepEqual(stages, ["decode", "detect", "segment"]);
      for (const cleanup of ["release-ticks", "release-signal", "close"]) assert.ok(calls.includes(cleanup));
    } else {
      assert.deepEqual(stages, ["decode", "detect", "decode", "detect", "segment"]);
      assert.deepEqual(result, { ...legacy, engine: "web-audio", confidence: .25 });
    }
  });
}

test("upload and Library entry leave practice and performance calibration closed until manual activation", () => {
  const page = readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8");
  const practice = readFileSync(new URL("../src/components/Player.tsx", import.meta.url), "utf8");
  const performance = readFileSync(new URL("../src/components/PerformingWorkspace.tsx", import.meta.url), "utf8");
  assert.match(practice, /\[calibOpen, setCalibOpen\] = useState\(false\)/);
  assert.match(practice, /const toggleCalibration = useCallback\(\(\) => \{\s*setCalibOpen\(\(open\) => !open\);\s*\}, \[\]\)/);
  assert.match(practice, /onClick=\{toggleCalibration\}/);
  assert.equal((practice.match(/\bsetCalibOpen\(/g) ?? []).length, 1);
  assert.match(performance, /\[calibrationOpen, setCalibrationOpen\] = useState\(false\)/);
  assert.match(performance, /onClick=\{\(\) => setCalibrationOpen\(\(open\) => !open\)\}/);
  assert.match(performance, /onClose=\{\(\) => setCalibrationOpen\(false\)\}/);
  assert.equal((performance.match(/\bsetCalibrationOpen\(/g) ?? []).length, 2);
  assert.doesNotMatch(page + practice + performance, /initialCalibrationOpen|openCalibrationOnEnter/);
});

test("the shared ambient background is decorative and preserves Movement analysis", () => {
  const { AmbientBackground } = load("src/components/visual/AmbientBackground.tsx");
  const markup = render(AmbientBackground, { className: "dm-library-background" });
  assert.match(markup, /aria-hidden="true"/);
  assert.match(markup, /pointer-events-none/);
  assert.match(markup, /overflow-clip/);
  assert.match(markup, /dm-library-background/);
  assert.match(markup, /data-ambient-background/);
  assert.match(markup, /data-ambient-variant="default"/);
  const subtle = render(AmbientBackground, { className: "dm-library-background", variant: "subtle" });
  assert.match(subtle, /data-ambient-variant="subtle"/);
  const analysis = readFileSync(new URL("../src/features/motion-analyzer/MotionAnalyzer.tsx", import.meta.url), "utf8");
  assert.match(analysis, /<AmbientBackground \/>/);
});

test("neither library view mounts an ambient particle canvas", () => {
  for (const libraryView of ["cards", "cd"]) {
    const { Home } = loader({
      react: { ...React, useState: initial => React.useState(initial === "cards" ? libraryView : initial) },
      "./ProjectLibrary": { ProjectLibrary: props => React.createElement("div", { "data-gallery-view": props.libraryView }) },
      "./LandingExperience": { LandingExperience: () => null },
      "./UploadDialog": { UploadDialog: () => null },
      "./visual/libraryNavigation": { deleteProjectVersions() {} },
      "@/lib/projectLibrary": { pairProjects: () => [] },
      "./visual/AmbientBackground": { AmbientBackground: () => { throw new Error("Library must not mount particles"); } },
    })("src/components/Home.tsx");
    const markup = render(Home, { initialTarget: "workspace", mode: "learning", dances: [], performingProjects: [] });
    assert.ok(markup.includes(`data-library-view="${libraryView}"`));
    assert.ok(markup.includes(`data-gallery-view="${libraryView}"`));
    assert.doesNotMatch(markup, /data-ambient-background|dm-library-background|<canvas/);
  }
});

test("the shared subtle background retains full particle count and slower motion without changing defaults", context => {
  const previous = { window: global.window, document: global.document, ResizeObserver: global.ResizeObserver, requestAnimationFrame: global.requestAnimationFrame, cancelAnimationFrame: global.cancelAnimationFrame };
  const random = Math.random;
  Math.random = () => .5;
  context.after(() => { Math.random = random; Object.assign(global, previous); });
  const measure = variant => {
    let drawCount = 0;
    let frame;
    let start;
    let distance;
    const effects = [];
    const drawing = {
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {}, setTransform() {}, beginPath() {}, stroke() {},
      moveTo(horizontal, vertical) { start = [horizontal, vertical]; },
      lineTo(horizontal, vertical) { distance = Math.hypot(horizontal - start[0], vertical - start[1]); },
      drawImage() { drawCount++; },
    };
    const canvas = { getContext: () => drawing, getBoundingClientRect: () => ({ width: 1280, height: 720 }) };
    global.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
    global.document = { hidden: false, createElement: () => ({ getContext: () => drawing }), addEventListener() {}, removeEventListener() {} };
    global.ResizeObserver = class { constructor(callback) { this.callback = callback; } observe() { this.callback(); } disconnect() {} };
    global.requestAnimationFrame = callback => { frame = callback; return 1; };
    global.cancelAnimationFrame = () => {};
    const { AmbientBackground } = loader({ react: { ...React, useRef: () => ({ current: canvas }), useEffect: callback => effects.push(callback) } })("src/components/visual/AmbientBackground.tsx");
    AmbientBackground({ variant });
    const cleanup = effects[0]();
    frame(1000);
    cleanup();
    return { drawCount, distance };
  };
  const original = measure(undefined);
  const subtle = measure("subtle");
  assert.equal(original.drawCount, 384);
  assert.ok(Math.abs(original.distance - 39 / 30) < .00001);
  assert.equal(subtle.drawCount, 384);
  assert.ok(Math.abs(subtle.distance / original.distance - .7) < .001);
});

test("library particles concentrate on three weighted paths rather than a uniform field", () => {
  const { createLibraryParticlePath, sampleAmbientParticlePath } = load("src/components/visual/ambientPaths.ts");
  const counts = [0, 0, 0];
  let background = 0;
  for (let sample = 0; sample < 1000; sample++) {
    let first = true;
    const path = createLibraryParticlePath(() => { if (first) { first = false; return (sample + .5) / 1000; } return .5; });
    if (!path) { background++; continue; }
    counts[path.index]++;
    const point = sampleAmbientParticlePath(path, 1280, 720);
    assert.ok(point.y > 72 && point.y < 648);
    assert.ok(point.x >= 0 && point.x < 1280);
  }
  assert.deepEqual(counts, [425, 255, 170]);
  assert.equal(background, 150);
});

test("each library path has distinct dense segments with soft sparse connections", () => {
  const { createLibraryParticlePath } = load("src/components/visual/ambientPaths.ts");
  let seed = 123456;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const distributions = [.2, .55, .75].map(choice => {
    const bins = Array(12).fill(0);
    for (let sample = 0; sample < 10000; sample++) {
      let first = true;
      const path = createLibraryParticlePath(() => { if (first) { first = false; return choice; } return random(); });
      assert.ok(Number.isFinite(path.progress) && path.progress >= 0 && path.progress < 1);
      bins[Math.floor(path.progress * bins.length)]++;
    }
    assert.ok(Math.max(...bins) > Math.min(...bins) * 3);
    assert.ok(Math.min(...bins) > 100);
    return bins.indexOf(Math.max(...bins));
  });
  assert.equal(new Set(distributions).size, 3);
});

test("outer card spacing is tighter than center-neighbor spacing and stays symmetric", () => {
  const { CARD_STACK_SPACING, cardStackOffset, cardStackTilt, cardStackScale, fitCardStackWidth } = load("src/components/visual/cardStackLayout.ts");
  assert.deepEqual([-2, -1, 0, 1, 2].map(cardStackOffset), [-1.55, -1, 0, 1, 1.55]);
  for (const width of [320, 480, 586, 700, 860]) {
    const height = width * .75;
    const bottom = offset => {
      const tilt = cardStackTilt(offset) * Math.PI / 180;
      const localY = height / 2 * cardStackScale(width, offset);
      return (cardStackOffset(offset) * height * CARD_STACK_SPACING + localY * Math.cos(tilt)) * 660 / (660 + offset * 72 - localY * Math.sin(tilt));
    };
    const innerGap = bottom(1) - height / 2;
    const outerGap = bottom(2) - bottom(1);
    assert.ok(outerGap > 0 && outerGap < innerGap);
  }
  assert.equal(fitCardStackWidth(0, 0), 0);
  assert.ok(fitCardStackWidth(800, 600) > 0);
  const styles = readFileSync(new URL("../src/app/library-views.css", import.meta.url), "utf8");
  assert.match(styles, /var\(--card-stack-offset, var\(--offset\)\)/);
});

test("card thumbnail brightness increases by 10% without filtering video or CD covers", () => {
  const styles = readFileSync(new URL("../src/app/library-views.css", import.meta.url), "utf8");
  assert.match(styles, /--dm-card-thumbnail-brightness: 1\.1;/);
  assert.match(styles, /\.dm-gallery\[data-layout="cards"\] \.dm-editorial-cover > img \{ filter: brightness\(var\(--dm-card-thumbnail-brightness\)\); \}/);
  assert.match(styles, /\.dm-gallery\[data-layout="cards"\] \.dm-project-video \{ filter: none; \}/);
  assert.doesNotMatch(styles.match(/\.dm-editorial-cover > img \{([^}]+)\}/)[1], /filter/);
});

test("card rims retain the soft-border hue at 32 percent alpha without changing pagination or CD", () => {
  const styles = readFileSync(new URL("../src/app/library-views.css", import.meta.url), "utf8");
  const homeStyles = readFileSync(new URL("../src/app/home.css", import.meta.url), "utf8");
  const theme = readFileSync(new URL("../src/app/dance-theme.css", import.meta.url), "utf8");
  assert.match(styles, /--dm-library-card-stroke-width: \.5px;/);
  assert.match(styles, /--dm-library-card-stroke-color: rgb\(202 182 229 \/ 32%\);/);
  assert.match(theme, /--dm-border-soft: #cab6e529;/);
  assert.match(homeStyles, /\.dm-stack-pagination button \{[^}]*border: 1px solid var\(--dm-border-soft\)/);
  assert.doesNotMatch(styles, /--dm-library-card-stroke-opacity/);
  const cardEdge = styles.match(/\.dm-gallery\[data-layout="cards"\] \.dm-stack-card::after \{([^}]+)\}/)[1];
  assert.match(cardEdge, /box-sizing: border-box/);
  assert.match(cardEdge, /border: var\(--dm-library-card-stroke-width\) solid var\(--dm-library-card-stroke-color\)/);
  assert.match(cardEdge, /border-radius: inherit/);
  assert.match(cardEdge, /pointer-events: none/);
  assert.doesNotMatch(cardEdge, /box-shadow|filter|mask|background|padding|opacity|dm-library-edge-fill/);
  const discEdge = styles.match(/\.dm-gallery\[data-layout="cd"\] \.dm-stack-card::after \{([^}]+)\}/)[1];
  assert.match(discEdge, /background: var\(--dm-library-edge-fill\)/);
  assert.match(styles, /--dm-library-edge-fill: conic-gradient\(from -40deg, #f2edf890, #18131f, #f2edf8bd, #d3b5f144, #211729, #f2edf890\)/);
  assert.match(discEdge, /mask-image: radial-gradient\(circle closest-side, transparent 98.75%, #000 99%\)/);
});

test("card accent overlays are removed at every stack depth", () => {
  const styles = readFileSync(new URL("../src/app/library-views.css", import.meta.url), "utf8");
  assert.doesNotMatch(styles, /--dm-card-overlay/);
  assert.match(styles, /\.dm-gallery\[data-layout="cards"\] \.dm-project-artwork::after \{ content: none; \}/);
});

test("wide CD chrome is compact and bounded without constraining the disc stage", () => {
  const styles = readFileSync(new URL("../src/app/library-views.css", import.meta.url), "utf8");
  const wide = styles.slice(styles.indexOf("@media (min-width: 1440px)"), styles.indexOf("@media (max-width: 1100px)"));
  assert.match(styles, /--dm-cd-ui-max-width: 1360px;/);
  assert.match(wide, /--dm-cd-inline-inset: max\(48px, calc\(\(100vw - var\(--dm-cd-ui-max-width\)\) \/ 2\)\)/);
  assert.match(wide, /min-height: 44px/);
  assert.match(wide, /\.dm-stack-pagination \{ gap: var\(--dm-space-3\)/);
  assert.doesNotMatch(wide, /\.dm-stack-card|\.dm-project-stack/);
  assert.match(styles, /width: calc\(100% \+ var\(--dm-cd-inline-inset\) \* 2\)/);
  assert.match(styles, /margin-left: calc\(var\(--dm-cd-inline-inset\) \* -1\)/);
  assert.match(styles, /\.dm-gallery\[data-layout="cd"\] \.dm-stack-region \{[^}]*justify-self: start;/);
});

test("card covers omit titles and gradients without changing CD artwork", context => {
  const { composeEditorialCover, COVER_SIZE, EDITORIAL_COVER_STYLES } = loader({
    "@/lib/projectMedia": { getProjectVideo() {} },
    "@/lib/performingStore": { getPerformingProjectMedia() {} },
  })("src/components/visual/editorialCover.ts");
  const previous = { document: global.document, getComputedStyle: global.getComputedStyle };
  const canvases = [];
  global.getComputedStyle = () => ({ getPropertyValue: () => "#d3b5f1" });
  global.document = {
    documentElement: {},
    createElement() {
      const record = { gradients: [], titles: [] };
      canvases.push(record);
      let offsetY = 0;
      const stack = [];
      const drawing = {
        font: "12px sans-serif",
        save() { stack.push(offsetY); },
        restore() { offsetY = stack.pop(); },
        translate(horizontal, vertical) { offsetY += vertical; },
        rotate() {}, scale() {}, fillRect() {}, drawImage() {},
        measureText(text) { return { width: text.length * Number(this.font.match(/(\d+)px/)[1]) * .5 }; },
        fillText(text, horizontal, vertical) { record.titles.push({ text, y: offsetY + vertical, size: Number(this.font.match(/(\d+)px/)[1]) }); },
        createLinearGradient(...coordinates) { record.gradients.push(coordinates); return { addColorStop() {} }; },
      };
      return { getContext: () => drawing, toDataURL: () => "data:image/jpeg;base64,cover" };
    },
  };
  context.after(() => Object.assign(global, previous));
  for (const style of EDITORIAL_COVER_STYLES) {
    canvases.length = 0;
    composeEditorialCover({}, 1920, 1080, "Practice - Pink Venom Example copy 2", style, false);
    const disc = canvases[0];
    assert.deepEqual(disc.gradients, [[0, COVER_SIZE * .12, 0, COVER_SIZE * .42]]);
    assert.ok(disc.titles.every(title => title.y < COVER_SIZE * .4));
    canvases.length = 0;
    composeEditorialCover({}, 1920, 1080, "Practice - Pink Venom Example copy 2", style, true);
    const card = canvases[0];
    assert.deepEqual(card.gradients, []);
    assert.deepEqual(card.titles, []);
  }
});

test("the card background blends accent and original purple at 32 percent without changing homepage or CD", () => {
  const styles = readFileSync(new URL("../src/app/home.css", import.meta.url), "utf8");
  const library = styles.match(/\.dm-project-page\[data-library-view="cards"\] \{([^}]+)\}/)[1];
  const base = styles.match(/\.dm-project-page \{([^}]+)\}/)[1];
  const homepage = styles.match(/\.dm-landing-glow \{([^}]+)\}/)[1];
  assert.match(library, /color-mix\(in srgb, var\(--dm-accent\) 32%, transparent\)/);
  assert.match(library, /color-mix\(in srgb, var\(--dm-plum-800\) 32%, transparent\)/);
  assert.match(library, /background: radial-gradient\(ellipse 60% 60%/);
  assert.match(library, /var\(--dm-library-glow\), var\(--dm-library-glow-purple\) 40%, transparent 80%/);
  assert.match(base, /background: radial-gradient\(ellipse at 50% 45%, #39214f38, transparent 62%\), var\(--dm-canvas\)/);
  assert.match(homepage, /background: var\(--dm-home-atmosphere\)/);
  assert.doesNotMatch(library, /animation|glow-scale|glow-opacity/);
  assert.doesNotMatch(base, /dm-home-atmosphere/);
  assert.doesNotMatch(homepage, /dm-library-atmosphere/);
  assert.doesNotMatch(styles, /\.dm-library-background/);
});

test("library pagination keeps all controls mounted while preview media loads", () => {
  let preview = { videoRef: { current: null }, url: "blob:preview", playing: true, loading: false, toggle() {}, onPlay() {}, onPause() {} };
  const { ProjectGallery } = loader({
    "./visual/useProjectPreview": { useProjectPreview: () => preview },
    "./visual/EditorialProjectCover": { EditorialProjectCover: () => null },
    "@/lib/exampleProject": { isExampleProject: () => false },
    "./visual/useHomeCopy": { useHomeCopy: () => ({ previous: "Previous project", next: "Next project", playPreview: "Play video preview", pausePreview: "Pause video preview", view: "Library view", cardView: "Card view", cdView: "CD view", allProjects: "Browse projects", of: "of" }) },
  })("src/components/ProjectGallery.tsx");
  const props = { projects: [{ id: "sample", learning: { id: "sample", name: "Sample.mp4", duration: 30, bpm: 120, updatedAt: 0 } }], loading: false, previewEnabled: true, onLibraryViewChange() {}, onDeleteProject() {} };
  for (const libraryView of ["cards", "cd"]) {
    for (const state of [
      { url: "blob:preview", playing: true, loading: false },
      { url: undefined, playing: false, loading: true },
      { url: "blob:next", playing: false, loading: false },
      { url: undefined, playing: false, loading: false },
    ]) {
      preview = { ...preview, ...state };
      const markup = render(ProjectGallery, { ...props, libraryView });
      const pagination = markup.slice(markup.indexOf('class="dm-stack-pagination"'));
      assert.equal((pagination.match(/<button\b/g) ?? []).length, 5, `${libraryView}: all pagination controls must remain mounted`);
      assert.match(pagination, /aria-label="(?:Play|Pause) video preview"/);
      assert.match(pagination, /aria-label="Card view"/);
      assert.match(pagination, /aria-label="CD view"/);
      const previewButton = pagination.match(/<button[^>]*class="dm-preview-toggle"[^>]*>/)[0];
      assert.equal(previewButton.includes('disabled=""'), !state.url);
      assert.equal(previewButton.includes('aria-busy="true"'), state.loading);
      assert.equal(previewButton.includes('data-loading="true"'), state.loading);
    }
  }
  const styles = readFileSync(new URL("../src/app/library-views.css", import.meta.url), "utf8");
  assert.match(styles, /\.dm-stack-pagination \.dm-preview-toggle\[data-loading="true"\]:disabled \{ opacity: 1;/);
});

function galleryActionHarness(projects, libraryView, onDeleteProject = async () => true) {
  const states = [];
  const calls = [];
  let stateIndex = 0;
  let previewEnabled;
  const { ProjectGallery } = loader({
    react: {
      ...React,
      useId: () => "gallery",
      useCallback: callback => callback,
      useState: initial => {
        const index = stateIndex++;
        if (!(index in states)) states[index] = initial;
        return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }];
      },
    },
    "./visual/useCDViewSettings": { useCDViewSettings: () => ({ settings: load("src/components/visual/cdViewSettings.ts").DEFAULT_CD_VIEW_SETTINGS }) },
    "./visual/EditorialProjectCover": { EditorialProjectCover: () => null },
    "./visual/useCardStackWidth": { useCardStackWidth: () => undefined },
    "./visual/useGallerySwipe": { useGallerySwipe: () => ({ current: null }) },
    "./visual/useProjectPreview": { useProjectPreview: (_learning, _performing, enabled) => {
      previewEnabled = enabled;
      return { videoRef: { current: null }, url: "blob:preview", playing: false, loading: false, toggle() {}, onPlay() {}, onPause() {} };
    } },
    "@/lib/exampleProject": { isExampleProject: id => id === "example" },
    "./visual/useHomeCopy": { useHomeCopy: () => ({ practice: "Practice", editPerformance: "Performance", export: "Export", deleteProject: "Delete", previous: "Previous", next: "Next", cardView: "Cards", cdView: "CD" }) },
  })("src/components/ProjectGallery.tsx");
  const props = { projects, libraryView, loading: false, previewEnabled: true, onDeleteProject };
  for (const action of ["onOpenLearning", "onOpenPerforming", "onCreateLearning", "onCreatePerformance", "onExportLearning", "onLibraryViewChange"]) {
    props[action] = value => calls.push([action, value]);
  }
  return {
    calls,
    render(changes = {}) {
      Object.assign(props, changes);
      stateIndex = 0;
      const nodes = [];
      const visit = node => {
        if (!React.isValidElement(node)) return;
        nodes.push(node);
        React.Children.forEach(node.props.children, visit);
      };
      visit(ProjectGallery(props));
      return {
        nodes,
        previewEnabled,
        control: label => nodes.find(node => typeof node.props.onClick === "function" && (node.props["aria-label"] === label || React.Children.toArray(node.props.children).includes(label))),
        selected: nodes.find(node => node.props.role === "option" && node.props["aria-selected"]),
        list: nodes.find(node => node.props.role === "listbox"),
      };
    },
  };
}

test("both library views preserve workspace opening, conversion, and export targets", () => {
  const learning = { id: "learning", name: "Sample.mp4", duration: 30, bpm: 120 };
  const performing = { id: "performing", name: "Performance", duration: 30 };
  for (const libraryView of ["cards", "cd"]) {
    for (const scenario of [
      { learning, performing, expected: [["onOpenLearning", "learning"], ["onOpenPerforming", "performing"], ["onExportLearning", "learning"]] },
      { learning, expected: [["onOpenLearning", "learning"], ["onCreatePerformance", "learning"], ["onExportLearning", "learning"]] },
      { performing, expected: [["onCreateLearning", "performing"], ["onOpenPerforming", "performing"]] },
    ]) {
      const gallery = galleryActionHarness([{ id: "pair", learning: scenario.learning, performing: scenario.performing, updatedAt: 0 }], libraryView);
      const view = gallery.render();
      view.control("Practice").props.onClick();
      view.control("Performance").props.onClick();
      if (scenario.learning) view.control("Export").props.onClick();
      else assert.equal(view.control("Export"), undefined);
      assert.deepEqual(gallery.calls, scenario.expected);
    }
  }
});

test("library keyboard navigation clamps selection and busy state blocks navigation and preview", () => {
  const projects = ["first", "second", "third"].map(id => ({ id, learning: { id, name: id, duration: 30 }, updatedAt: 0 }));
  for (const libraryView of ["cards", "cd"]) {
    const gallery = galleryActionHarness(projects, libraryView);
    let view = gallery.render();
    assert.equal(view.control("Previous").props.disabled, true);
    view.control("Next").props.onClick();
    view = gallery.render();
    assert.equal(view.selected.props["aria-posinset"], 2);
    for (const [key, position] of [["End", 3], ["ArrowRight", 3], ["Home", 1], ["ArrowUp", 1]]) {
      view.list.props.onKeyDown({ key, preventDefault() {} });
      view = gallery.render();
      assert.equal(view.selected.props["aria-posinset"], position);
    }
    view = gallery.render({ openingLearningId: "first" });
    for (const label of ["Next", "Performance", "Export", "Delete"]) assert.equal(view.control(label).props.disabled, true);
    assert.equal(view.nodes.find(node => node.props.variant === "primary").props.disabled, true);
    view.control("Next").props.onClick();
    view.list.props.onKeyDown({ key: "End", preventDefault() {} });
    view = gallery.render();
    assert.equal(view.selected.props["aria-posinset"], 1);
    assert.equal(view.previewEnabled, false);
    view = gallery.render({ openingLearningId: null, previewEnabled: false });
    assert.equal(view.previewEnabled, false);
  }
});

test("library deletion preserves paired IDs, failure selection, confirmation, and example protection", async context => {
  const previousWindow = global.window;
  context.after(() => { global.window = previousWindow; });
  let confirmed = true;
  global.window = { confirm: () => confirmed };
  const projects = ["first", "second"].map(id => ({ id, learning: { id: `${id}-learning`, name: id }, performing: { id: `${id}-performing` }, updatedAt: 0 }));
  for (const libraryView of ["cards", "cd"]) {
    for (const result of [false, true]) {
      const deleted = [];
      const gallery = galleryActionHarness(projects, libraryView, async target => { deleted.push(target); return result; });
      confirmed = false;
      await gallery.render().control("Delete").props.onClick();
      assert.deepEqual(deleted, []);
      confirmed = true;
      await gallery.render().control("Delete").props.onClick();
      assert.deepEqual(deleted, [{ learningId: "first-learning", performingId: "first-performing" }]);
      assert.equal(gallery.render().selected.props["aria-posinset"], result ? 2 : 1);
    }
    const example = galleryActionHarness([{ id: "example", learning: { id: "example", name: "Example" }, updatedAt: 0 }], libraryView);
    assert.equal(example.render().control("Delete"), undefined);
  }
});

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
