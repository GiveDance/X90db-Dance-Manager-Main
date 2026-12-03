import { createHash } from "node:crypto";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const HUB = "https://vibehub.microsoft.com";
const operationPattern = /^[a-f0-9]{64}$/;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function operationPath(id) {
  if (!operationPattern.test(id)) throw new Error("Invalid VibeHub operation ID.");
  return `/api/external/uploads/${id}`;
}

export function statusPath(data) {
  const path = operationPath(data.operationId);
  if (data.statusUrl !== undefined && new URL(data.statusUrl, HUB).href !== `${HUB}${path}`) {
    throw new Error("VibeHub returned an unexpected status URL; credentials were not forwarded.");
  }
  return path;
}

export function retryDelay(response, data, now = Date.now()) {
  const header = response.headers.get("retry-after");
  const seconds = header === null
    ? data.retryAfterSeconds ?? 5
    : /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - now) / 1000;
  if (!Number.isFinite(seconds) || seconds < 0) throw new Error("Invalid VibeHub retry delay.");
  return Math.max(1000, seconds * 1000);
}

export async function publish({
  bytes, request, key, fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = Date.now, timeoutMs = 20 * 60 * 1000,
  record = async () => {},
}) {
  if (!key?.startsWith("vhpat_")) throw new Error("Set the VIBEHUB_API_KEY Actions secret to a current VibeHub key.");
  if (!request.projectId || !/^[a-zA-Z0-9_-]+$/.test(request.projectId)) throw new Error("Invalid VibeHub project ID.");
  if (typeof request.idempotencyKey !== "string" ||
      !/^[^\x00-\x1f]{1,256}$/.test(request.idempotencyKey)) throw new Error("Invalid upload key.");
  if (sha256(bytes) !== request.sha256) throw new Error("Archive changed; restore the original deployment artifact.");
  const deadline = now() + timeoutMs;
  const headers = { Authorization: `Bearer ${key}` };
  const safe = (value) => String(value).replaceAll(key, "[REDACTED]");
  const pause = async (ms) => {
    if (now() + ms >= deadline) {
      throw new Error("VibeHub completion is unconfirmed. Keep the original artifact and upload key; polling does not cancel publication.");
    }
    await sleep(ms);
  };
  async function call(path, options = {}) {
    if (now() >= deadline) throw new Error("VibeHub observation timed out; recover using the original artifact.");
    let response;
    try {
      response = await fetchImpl(`${HUB}${path}`, {
        ...options, headers: { ...headers, ...options.headers },
        redirect: "error", signal: AbortSignal.timeout(Math.min(120_000, deadline - now())),
      });
    } catch {
      console.warn("VibeHub connection interrupted; recovering with the original upload key.");
      return null;
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error(`VibeHub authentication/authorization rejected (${response.status}); correct the credential or project access before retrying.`);
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(`VibeHub returned non-JSON HTTP ${response.status}; completion is unconfirmed.`);
    }
    if (response.status === 429 || response.status === 503) {
      console.warn(`VibeHub temporarily unavailable (HTTP ${response.status}); honoring Retry-After.`);
      await pause(retryDelay(response, data, now()));
      return null;
    }
    return { response, data };
  }
  const lookup = `/api/external/uploads/lookup?idempotencyKey=${encodeURIComponent(request.idempotencyKey)}`;
  let path;
  let shouldSubmit = false;
  while (true) {
    if (!path && !shouldSubmit) {
      const found = await call(lookup);
      if (!found) { await pause(5000); continue; }
      if (found.response.status === 404) shouldSubmit = true;
      else if (found.response.ok) path = statusPath(found.data);
      else throw new Error(`VibeHub lookup failed: HTTP ${found.response.status} ${safe(found.data.code ?? "")}`);
    }
    if (shouldSubmit) {
      const body = new FormData();
      body.set("file", new Blob([bytes], { type: "application/zip" }), "site.zip");
      body.set("projectId", request.projectId);
      const accepted = await call("/api/external/push", {
        method: "POST", headers: { "Idempotency-Key": request.idempotencyKey }, body,
      });
      shouldSubmit = false;
      if (!accepted) {
        path = undefined;
        await pause(5000);
        continue;
      }
      if (accepted.response.status !== 202) {
        throw new Error(`VibeHub upload rejected: HTTP ${accepted.response.status} ${safe(accepted.data.code ?? "")}. Verify the internal Project ID and durable-upload enrollment; no replacement project will be created.`);
      }
      path = statusPath(accepted.data);
      await record({ ...request, operationId: accepted.data.operationId, status: "accepted" });
      await pause(retryDelay(accepted.response, accepted.data, now()));
    }
    const observed = await call(path);
    if (!observed) { await pause(5000); continue; }
    if (!observed.response.ok) throw new Error(`VibeHub status failed: HTTP ${observed.response.status}. Recover the original operation, not a new upload.`);
    const { data, response } = observed;
    if (operationPath(data.operationId) !== path) throw new Error("VibeHub status operation mismatch.");
    if (response.headers.get("upload-protocol") !== "durable-v2") throw new Error("Unexpected VibeHub observation protocol.");
    const saved = { ...request, ...data };
    // Keep diagnostic metadata without ever persisting a credential echoed by an upstream error.
    await record(JSON.parse(safe(JSON.stringify(saved))));
    if (data.status === "ready") {
      if (!data.result?.id || !data.result.versionId || data.result.isNewProject !== false) {
        throw new Error("VibeHub Ready did not confirm an existing-project version.");
      }
      const url = new URL(data.result.url);
      if (url.origin !== HUB || !url.pathname.startsWith("/app/")) throw new Error("Unexpected published URL.");
      return data.result;
    }
    if (data.status === "needs-attention") {
      throw new Error(`VibeHub needs attention: ${safe(data.failure ?? "inspect result.json")}. Do not start a replacement upload.`);
    }
    if (!["queued", "rendering", "finalizing", "retrying"].includes(data.status)) throw new Error("Unknown VibeHub upload status.");
    await pause(retryDelay(response, data, now()));
    if (data.status === "retrying" && data.failure === "acceptance-unconfirmed" && data.retryable === true) {
      shouldSubmit = true;
    }
  }
}

async function main() {
  const mode = process.argv[2];
  const bytes = await readFile("deployment/site.zip");
  if (mode === "prepare") {
    const projectId = process.env.VIBEHUB_PROJECT_ID;
    const run = process.env.GITHUB_RUN_ID;
    const repository = process.env.GITHUB_REPOSITORY;
    if (!projectId || !run || !repository) throw new Error("Missing deployment target or GitHub run identity.");
    await writeFile("deployment/request.json", JSON.stringify({
      projectId, idempotencyKey: `github:${repository}:${run}`,
      sha256: sha256(bytes), revision: process.env.GITHUB_SHA,
    }, null, 2));
  } else if (mode === "publish") {
    const request = JSON.parse(await readFile("deployment/request.json", "utf8"));
    const result = await publish({
      bytes, request, key: process.env.VIBEHUB_API_KEY,
      record: (data) => writeFile("deployment/result.json", JSON.stringify(data, null, 2)),
    });
    console.log("VibeHub publication confirmed Ready.");
    if (process.env.GITHUB_STEP_SUMMARY) {
      await appendFile(process.env.GITHUB_STEP_SUMMARY,
        `VibeHub publication confirmed **Ready**.\n\n${result.url}\n\nRevision: \`${request.revision}\`\n`);
    }
  } else {
    throw new Error("Usage: node scripts/vibehub-deploy.mjs prepare|publish");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    const key = process.env.VIBEHUB_API_KEY;
    console.error(key ? error.message.replaceAll(key, "[REDACTED]") : error.message);
    process.exitCode = 1;
  });
}
