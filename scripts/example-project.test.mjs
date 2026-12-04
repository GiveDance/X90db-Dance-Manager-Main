import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  createExampleCopy,
  createExampleComposition,
  EXAMPLE_PROJECT_IDS,
  getExampleProject,
  getExampleProjects,
  getExampleVideoPath,
  withExampleProjects,
} from "../src/lib/exampleProject.ts";

const examples = [
  {
    id: "example-pink-venom",
    name: "Pink Venom · Example.mp4",
    sourceFile: "../src/data/examples/pink-venom.json",
    videoFile: "../public/examples/pink-venom.mp4",
    videoPath: "./examples/pink-venom.mp4",
    hash: "9ddc3c21719cb4cd7d657429b6476b29a702fe52217b2d3c354f9935fbc1dae3",
    compositionPreset: "pink-venom",
  },
  {
    id: "example-jennie-mantra",
    name: "JENNIE “Mantra” · Example.mp4",
    sourceFile: "../src/data/examples/jennie-mantra.json",
    videoFile: "../public/examples/jennie-mantra.mp4",
    videoPath: "./examples/jennie-mantra.mp4",
    hash: "4186fd032298bf2c12b10da2b918ad092334311e027f868d462302a86b8c0160",
  },
  {
    id: "example-zhang-yixing-mian-sha",
    name: "张艺兴《面纱》· Example.mp4",
    sourceFile: "../src/data/examples/zhang-yixing-mian-sha.json",
    videoFile: "../public/examples/zhang-yixing-mian-sha.mp4",
    videoPath: "./examples/zhang-yixing-mian-sha.mp4",
    hash: "75158bee8acc1a5494ae8c667174ef0b3fbb63430e6193e074860c455f8183b8",
  },
].map((example) => ({
  ...example,
  source: JSON.parse(readFileSync(new URL(example.sourceFile, import.meta.url), "utf8")),
}));

function content(meta) {
  const { id, name, createdAt, updatedAt, compositionPreset, ...data } = meta;
  void id; void name; void createdAt; void updatedAt; void compositionPreset;
  return data;
}

test("built-in examples preserve supplied metadata and exact video bytes", () => {
  assert.deepEqual(EXAMPLE_PROJECT_IDS, examples.map(({ id }) => id));
  for (const definition of examples) {
    const example = getExampleProject(definition.id);
    assert.equal(example.name, definition.name);
    assert.equal(example.compositionPreset, definition.compositionPreset);
    assert.deepEqual(content(example), content(definition.source.meta));
    assert.equal(getExampleVideoPath(definition.id), definition.videoPath);
    assert.equal(definition.source.videoFile, definition.videoPath.replace("./examples/", ""));
    const video = readFileSync(new URL(definition.videoFile, import.meta.url));
    assert.equal(video.length, definition.source.meta.size);
    assert.equal(createHash("sha256").update(video).digest("hex"), definition.hash);
    assert.ok(example.musicStart != null && example.detectedBpm != null &&
      example.detectedOffset != null && example.analysisEngine != null,
    "Opening an example copy must not trigger saved-project reanalysis");
  }
  assert.equal(getExampleProject("example-zhang-yixing-mian-sha").formationChanges.length, 6);
});

test("editing one copy cannot mutate bundled metadata or another copy", () => {
  for (const definition of examples) {
    const first = createExampleCopy(definition.id);
    const second = createExampleCopy(definition.id, [first]);
    assert.notEqual(first.id, second.id);
    assert.notEqual(first.id, definition.source.meta.id);
    assert.notEqual(first.id, definition.id);
    assert.notEqual(first.name, second.name);
    assert.deepEqual(content(first), content(definition.source.meta));
    first.analysisBeats[0].time = -10;
    if (first.formationChanges.length) first.formationChanges[0].startPositions[0].x = -10;
    assert.deepEqual(content(second), content(definition.source.meta));
    assert.deepEqual(content(getExampleProject(definition.id)), content(definition.source.meta));
  }
});

test("all examples survive an empty library without overwriting user projects", () => {
  assert.deepEqual(withExampleProjects([]).map(({ id }) => id), EXAMPLE_PROJECT_IDS);
  const original = structuredClone(examples[0].source.meta);
  const before = structuredClone(original);
  const library = withExampleProjects([original]);
  assert.equal(library.length, examples.length + 1);
  assert.equal(library.at(-1), original);
  assert.deepEqual(original, before);
  const staleExamples = getExampleProjects().map((example) => ({ ...example, formationChanges: [] }));
  const canonical = withExampleProjects([...staleExamples, original]);
  assert.deepEqual(canonical.slice(0, examples.length), getExampleProjects());
  assert.equal(canonical.length, examples.length + 1);
});

test("example composition copies preserve all eight configured ranges with independent clip identities", () => {
  const preset = JSON.parse(readFileSync(new URL("../src/data/examples/pink-venom-composition.json", import.meta.url), "utf8"));
  const copy = createExampleCopy("example-pink-venom");
  const clips = createExampleComposition(copy);
  const anotherCopy = createExampleComposition(createExampleCopy("example-pink-venom"));
  assert.equal(clips.length, 8);
  assert.equal(copy.compositionPreset, "pink-venom");
  assert.equal(createExampleComposition(structuredClone(copy)).length, 8);
  assert.deepEqual(clips.map(clip => ({ template: clip.generatedTemplate, name: clip.name, start: clip.timelineStart, end: clip.timelineStart + clip.timelineDuration })), preset.clips);
  assert.equal(clips[0].timelineStart, 0);
  assert.equal(clips.at(-1).timelineStart + clips.at(-1).timelineDuration, copy.duration);
  clips.forEach((clip, index) => {
    assert.equal(clip.kind, "generated");
    assert.equal(clip.placed, true);
    assert.equal(clip.playbackRate, 1);
    assert.notEqual(clip.id, anotherCopy[index].id);
    if (index > 0) assert.equal(clip.timelineStart, clips[index - 1].timelineStart + clips[index - 1].timelineDuration);
  });
  clips[0].timelineDuration = 1;
  assert.equal(createExampleComposition(getExampleProject("example-pink-venom"))[0].timelineDuration, 40.7045783996582);
});

test("examples without a preset and ordinary projects do not receive a composition", () => {
  for (const id of ["example-jennie-mantra", "example-zhang-yixing-mian-sha"]) {
    const example = getExampleProject(id);
    const copy = createExampleCopy(id);
    assert.equal(example.compositionPreset, undefined);
    assert.equal(copy.compositionPreset, undefined);
    assert.equal(createExampleComposition(example), undefined);
    assert.equal(createExampleComposition(copy), undefined);
  }
  const unrelated = { ...structuredClone(examples[0].source.meta), name: "Pink Venom · Example copy 48874c56.mp4" };
  const before = structuredClone(unrelated);
  assert.equal(createExampleComposition(unrelated), undefined);
  assert.deepEqual(unrelated, before);
});

test("new copies use independent readable incrementing names without mutating existing projects", () => {
  const first = createExampleCopy("example-pink-venom");
  const second = createExampleCopy("example-pink-venom", [first]);
  const third = createExampleCopy("example-pink-venom", [first, second]);
  assert.equal(first.name, "Pink Venom · Example copy 1.mp4");
  assert.equal(second.name, "Pink Venom · Example copy 2.mp4");
  assert.equal(third.name, "Pink Venom · Example copy 3.mp4");
  const existing = [{ ...first, name: "Pink Venom · Example copy 9.mp4" }, { ...second, name: "Pink Venom · Example copy 48874c56.mp4" }];
  const before = structuredClone(existing);
  assert.equal(createExampleCopy("example-pink-venom", existing).name, "Pink Venom · Example copy 10.mp4");
  assert.deepEqual(existing, before);
  assert.equal(createExampleCopy("example-pink-venom", [{ ...first, name: "copy4.mp4" }]).name, "Pink Venom · Example copy 5.mp4");

  const jennie = createExampleCopy("example-jennie-mantra", [first, second]);
  const mianSha = createExampleCopy("example-zhang-yixing-mian-sha", [jennie]);
  assert.equal(jennie.name, "JENNIE “Mantra” · Example copy 1.mp4");
  assert.equal(mianSha.name, "张艺兴《面纱》· Example copy 1.mp4");
  assert.equal(createExampleCopy("example-jennie-mantra", [jennie, mianSha]).name, "JENNIE “Mantra” · Example copy 2.mp4");
});

test("offline packaging explicitly includes every bundled example video", () => {
  const offlineBuild = readFileSync(new URL("./build-offline.mjs", import.meta.url), "utf8");
  for (const { videoPath } of examples) {
    assert.match(offlineBuild, new RegExp(videoPath.replace("./", "").replaceAll(".", "\\.")));
  }
  const workflow = readFileSync(new URL("../.github/workflows/vibehub.yml", import.meta.url), "utf8");
  assert.match(workflow, /actions\/checkout@v4\s+with:\s+lfs: true/);
});
