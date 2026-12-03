import assert from "node:assert/strict";
import test from "node:test";
import { PROJECT_PREVIEW_DELAY_MS, scheduleProjectPreview } from "../src/components/visual/projectPreviewPlayback.ts";

function previewHarness(context) {
  const previous = { window: global.window, requestAnimationFrame: global.requestAnimationFrame, cancelAnimationFrame: global.cancelAnimationFrame };
  const timers = new Map();
  const frames = new Map();
  const cancellations = [];
  const plays = [];
  let now = 0;
  let nextId = 0;
  let animations = [];
  let allowed = true;
  const card = new EventTarget();
  card.getAnimations = () => animations;
  const video = {
    paused: true,
    muted: false,
    closest: () => card,
    pause() { this.paused = true; },
    play() { this.paused = false; plays.push(now); return Promise.resolve(); },
  };
  global.window = {
    setTimeout(callback, delay) { const id = ++nextId; timers.set(id, { callback, due: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  global.requestAnimationFrame = callback => { const id = ++nextId; frames.set(id, callback); return id; };
  global.cancelAnimationFrame = id => frames.delete(id);
  context.after(() => {
    cancellations.forEach(cancel => cancel());
    Object.assign(global, previous);
  });
  return {
    video, plays, timers, frames,
    start() { const cancel = scheduleProjectPreview(video, () => allowed); cancellations.push(cancel); return cancel; },
    allow(value) { allowed = value; },
    frame() { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(now)); },
    advance(milliseconds) {
      now += milliseconds;
      for (const [id, timer] of [...timers]) {
        if (timer.due <= now) { timers.delete(id); timer.callback(); }
      }
    },
    animate() {
      let finish;
      let cancel;
      const animation = { finished: new Promise((resolve, reject) => { finish = resolve; cancel = reject; }) };
      animations = [animation];
      return {
        finish() { animations = []; finish(); },
        cancel() { animations = []; cancel(new Error("Transition cancelled")); },
      };
    },
    transition() { card.dispatchEvent(Object.assign(new Event("transitionrun"), { propertyName: "transform" })); },
  };
}

const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

test("a settled preview waits exactly 200ms before muted autoplay", async context => {
  const preview = previewHarness(context);
  preview.start();
  preview.frame();
  await flush();
  assert.equal(PROJECT_PREVIEW_DELAY_MS, 200);
  preview.advance(199);
  assert.equal(preview.video.paused, true);
  preview.advance(1);
  assert.deepEqual(preview.plays, [200]);
  assert.equal(preview.video.muted, true);
});

for (const duration of [600, 680]) {
  test(`preview waits for the ${duration}ms transition, then the full delay`, async context => {
    const preview = previewHarness(context);
    const animation = preview.animate();
    preview.start();
    preview.frame();
    preview.advance(duration);
    assert.equal(preview.plays.length, 0);
    assert.equal(preview.timers.size, 0);
    animation.finish();
    await flush();
    preview.advance(199);
    assert.equal(preview.plays.length, 0);
    preview.advance(1);
    assert.deepEqual(preview.plays, [duration + 200]);
  });
}

test("rapid selection cancels stale timers and animation completions", async context => {
  const preview = previewHarness(context);
  const animation = preview.animate();
  const cancel = preview.start();
  preview.frame();
  cancel();
  animation.finish();
  await flush();
  assert.equal(preview.timers.size, 0);
  const cancelSecond = preview.start();
  preview.frame();
  await flush();
  preview.advance(150);
  cancelSecond();
  preview.start();
  preview.frame();
  await flush();
  preview.advance(199);
  assert.equal(preview.plays.length, 0);
  preview.advance(1);
  assert.deepEqual(preview.plays, [350]);
});

test("new card motion restarts settling instead of playing during a view change", async context => {
  const preview = previewHarness(context);
  preview.start();
  preview.frame();
  await flush();
  preview.advance(100);
  const animation = preview.animate();
  preview.transition();
  preview.frame();
  preview.advance(680);
  assert.equal(preview.plays.length, 0);
  animation.finish();
  await flush();
  preview.advance(200);
  assert.deepEqual(preview.plays, [980]);
});

test("disabled autoplay and eligibility changes cannot play a stale preview", async context => {
  const preview = previewHarness(context);
  preview.allow(false);
  preview.start();
  assert.equal(preview.frames.size, 0);
  preview.allow(true);
  preview.start();
  preview.frame();
  await flush();
  preview.allow(false);
  preview.advance(200);
  assert.equal(preview.plays.length, 0);
});

test("manual playback and unmount cleanup cancel automatic playback", async context => {
  const preview = previewHarness(context);
  const cancel = preview.start();
  preview.frame();
  await flush();
  cancel();
  await preview.video.play();
  preview.transition();
  preview.advance(200);
  assert.deepEqual(preview.plays, [0]);
  assert.equal(preview.frames.size, 0);
  assert.equal(preview.timers.size, 0);
});

test("cancelled transitions settle safely and autoplay rejection is handled", async context => {
  const preview = previewHarness(context);
  const animation = preview.animate();
  preview.video.play = () => Promise.reject(new Error("Autoplay unavailable"));
  preview.start();
  preview.frame();
  animation.cancel();
  await flush();
  preview.advance(200);
  await flush();
  assert.equal(preview.timers.size, 0);
});
