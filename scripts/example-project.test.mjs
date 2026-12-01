import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  createExampleCopy,
  createExampleComposition,
  EXAMPLE_PROJECT_ID,
  getExampleProject,
  withExampleProject,
} from "../src/lib/exampleProject.ts";

const source = JSON.parse(readFileSync(new URL("../src/data/examples/pink-venom.json", import.meta.url), "utf8"));

function content(meta) {
  const { id, name, createdAt, updatedAt, compositionPreset, ...data } = meta;
  void id; void name; void createdAt; void updatedAt; void compositionPreset;
  return data;
}

test("the built-in example preserves the supplied video, formations, and parsed timing", () => {
  const example = getExampleProject();
  assert.deepEqual(content(example), content(source.meta));
  const video = readFileSync(new URL("../public/examples/pink-venom.mp4", import.meta.url));
  assert.equal(video.length, source.meta.size);
  assert.equal(createHash("sha256").update(video).digest("hex"), "9ddc3c21719cb4cd7d657429b6476b29a702fe52217b2d3c354f9935fbc1dae3");
  assert.ok(example.musicStart != null && example.detectedBpm != null &&
    example.detectedOffset != null && example.analysisEngine != null,
  "Opening an example copy must not trigger saved-project reanalysis");
});

test("editing a copy cannot mutate the bundled example or another copy", () => {
  const first = createExampleCopy();
  const second = createExampleCopy([first]);
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.id, source.meta.id);
  assert.notEqual(first.id, EXAMPLE_PROJECT_ID);
  assert.notEqual(first.name, second.name);
  assert.deepEqual(content(first), content(source.meta));
  first.formationChanges[0].startPositions[0].x = -10;
  first.analysisBeats[0].time = -10;
  assert.deepEqual(content(second), content(source.meta));
  assert.deepEqual(content(getExampleProject()), content(source.meta));
});

test("the example survives an empty library without overwriting the original user project", () => {
  assert.equal(withExampleProject([])[0].id, EXAMPLE_PROJECT_ID);
  const original = structuredClone(source.meta);
  const before = structuredClone(original);
  const library = withExampleProject([original]);
  assert.equal(library.length, 2);
  assert.equal(library[1], original);
  assert.deepEqual(original, before);
  const canonical = withExampleProject([{ ...getExampleProject(), formationChanges: [] }, original]);
  assert.equal(canonical.filter(project => project.id === EXAMPLE_PROJECT_ID).length, 1);
  assert.deepEqual(content(canonical[0]), content(source.meta));
});

test("example composition copies preserve all eight configured ranges with independent clip identities", () => {
  const preset = JSON.parse(readFileSync(new URL("../src/data/examples/pink-venom-composition.json", import.meta.url), "utf8"));
  const copy = createExampleCopy();
  const clips = createExampleComposition(copy);
  const anotherCopy = createExampleComposition(createExampleCopy());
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
  assert.equal(createExampleComposition(getExampleProject())[0].timelineDuration, 40.7045783996582);
});

test("ordinary projects and existing copies are not silently reseeded based on a matching name", () => {
  const unrelated = { ...structuredClone(source.meta), name: "Pink Venom · Example copy 48874c56.mp4" };
  const before = structuredClone(unrelated);
  assert.equal(createExampleComposition(unrelated), undefined);
  assert.deepEqual(unrelated, before);
});

test("new copies use readable incrementing names without renaming existing projects", () => {
  const first = createExampleCopy();
  assert.equal(first.name, "Pink Venom · Example copy 1.mp4");
  const second = createExampleCopy([first]);
  assert.equal(second.name, "Pink Venom · Example copy 2.mp4");
  const third = createExampleCopy([first, second]);
  assert.equal(third.name, "Pink Venom · Example copy 3.mp4");
  const existing = [{ ...first, name: "Pink Venom · Example copy 9.mp4" }, { ...second, name: "Pink Venom · Example copy 48874c56.mp4" }];
  const before = structuredClone(existing);
  assert.equal(createExampleCopy(existing).name, "Pink Venom · Example copy 10.mp4");
  assert.deepEqual(existing, before);
  assert.equal(createExampleCopy([{ ...first, name: "copy4.mp4" }]).name, "Pink Venom · Example copy 5.mp4");
});
