import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { publish, retryDelay, statusPath } from "./vibehub-deploy.mjs";

const operationId = "a".repeat(64);
const path = `/api/external/uploads/${operationId}`;
const bytes = Buffer.from("static website");
const request = {
  projectId: "existing-project", idempotencyKey: "github:owner/repo:123",
  sha256: createHash("sha256").update(bytes).digest("hex"),
};
const ready = {
  operationId, status: "ready",
  result: { id: "existing-project", versionId: "version-2", isNewProject: false, url: "https://vibehub.microsoft.com/app/existing-project/" },
};
const reply = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { "Upload-Protocol": "durable-v2", ...headers },
});
function fixture(steps) {
  const calls = [];
  return {
    calls,
    options: {
      bytes, request, key: "vhpat_test-only", sleep: async () => {},
      fetchImpl: async (url, init) => {
        calls.push({ url, ...init });
        assert.ok(steps.length, "Unexpected API call");
        const step = steps.shift();
        if (step instanceof Error) throw step;
        return step;
      },
    },
    done: () => assert.equal(steps.length, 0),
  };
}

test("publishes only to the existing project and waits beyond acceptance", async () => {
  const f = fixture([
    reply({}, 404), reply({ operationId, statusUrl: path }, 202),
    reply({ operationId, status: "rendering" }), reply(ready),
  ]);
  assert.deepEqual(await publish(f.options), ready.result);
  const upload = f.calls[1];
  assert.equal(upload.body.get("projectId"), "existing-project");
  assert.equal(upload.body.get("name"), null);
  assert.equal(upload.body.get("slug"), null);
  assert.equal(upload.body.get("overwrite"), null);
  assert.equal(upload.headers["Idempotency-Key"], request.idempotencyKey);
  assert.equal(upload.redirect, "error");
  f.done();
});

test("lost acceptance response is recovered by the original key, without another upload", async () => {
  const f = fixture([
    reply({}, 404), new Error("connection closed"),
    reply({ operationId }), reply(ready),
  ]);
  await publish(f.options);
  assert.equal(f.calls.filter((call) => call.method === "POST").length, 1);
  assert.equal(f.calls[0].url, f.calls[2].url);
  f.done();
});

test("unconfirmed acceptance replays identical bytes, fields and key", async () => {
  const f = fixture([
    reply({}, 404), reply({ operationId }, 202),
    reply({ operationId, status: "retrying", failure: "acceptance-unconfirmed", retryable: true }),
    reply({ operationId }, 202), reply(ready),
  ]);
  await publish(f.options);
  const uploads = f.calls.filter((call) => call.method === "POST");
  assert.equal(uploads.length, 2);
  assert.deepEqual(uploads[0].headers, uploads[1].headers);
  assert.deepEqual([...uploads[0].body.keys()], [...uploads[1].body.keys()]);
  assert.equal(uploads[0].body.get("file").name, uploads[1].body.get("file").name);
  assert.deepEqual(await uploads[0].body.get("file").arrayBuffer(), await uploads[1].body.get("file").arrayBuffer());
  f.done();
});

test("authentication errors stop immediately", async () => {
  const f = fixture([reply({}, 401)]);
  await assert.rejects(publish(f.options), /authentication\/authorization rejected/);
  f.done();
});

test("needs-attention is not success and echoed secrets are redacted", async () => {
  const f = fixture([
    reply({ operationId }),
    reply({ operationId, status: "needs-attention", failure: "vhpat_test-only" }),
  ]);
  const records = [];
  await assert.rejects(publish({ ...f.options, record: async (value) => records.push(value) }), /\[REDACTED\]/);
  assert.ok(!JSON.stringify(records).includes("vhpat_test-only"));
  f.done();
});

test("rejects foreign status URLs before forwarding credentials", () => {
  assert.throws(() => statusPath({ operationId, statusUrl: `https://other.example${path}` }), /unexpected status URL/);
  assert.throws(() => statusPath({ operationId, statusUrl: `${path}?token=bad` }), /unexpected status URL/);
});

test("changed archive cannot reuse a saved upload key", async () => {
  const f = fixture([]);
  await assert.rejects(publish({ ...f.options, bytes: Buffer.from("changed") }), /Archive changed/);
  f.done();
});

test("respects Retry-After seconds and HTTP dates", () => {
  assert.equal(retryDelay(reply({}, 503, { "Retry-After": "9" }), {}), 9000);
  assert.equal(retryDelay(reply({}, 503, { "Retry-After": "Thu, 03 Dec 2026 10:00:10 GMT" }), {}, Date.parse("2026-12-03T10:00:00Z")), 10000);
});

test("rate-limited lookup is observed again, not treated as absence", async () => {
  const f = fixture([reply({}, 503, { "Retry-After": "1" }), reply({ operationId }), reply(ready)]);
  await publish(f.options);
  assert.ok(f.calls.every((call) => call.method !== "POST"));
  f.done();
});

test("timeout preserves uncertainty instead of claiming publication", async () => {
  const f = fixture([reply({ operationId }), reply({ operationId, status: "queued" })]);
  await assert.rejects(publish({ ...f.options, timeoutMs: 1000 }), /completion is unconfirmed/);
  f.done();
});
