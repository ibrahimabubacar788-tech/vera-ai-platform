import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port = 18791;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["server/index.mjs"], {
  env: { ...process.env, API_PORT: String(port), AI_API_URL: "", AI_API_KEY: "", AI_MODEL: "" },
  stdio: "ignore"
});

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error("VERA API server did not start in time.");
}

test("VERA API smoke tests", async t => {
  try {
    await waitForServer();

    await t.test("health endpoint reports the AI provider as unconfigured", async () => {
      const response = await fetch(`${baseUrl}/api/health`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true, configured: false });
    });

    await t.test("chat endpoint returns a clear setup error without provider secrets", async () => {
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "Hello VERA" }] })
      });
      assert.equal(response.status, 503);
      const data = await response.json();
      assert.match(data.error, /not configured yet/i);
    });

    await t.test("unknown routes return 404", async () => {
      const response = await fetch(`${baseUrl}/not-a-route`);
      assert.equal(response.status, 404);
    });
  } finally {
    server.kill();
  }
});
