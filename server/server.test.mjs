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


    await t.test("chat endpoint rejects non-JSON requests", async () => {
      const response = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "hello"
      });
      assert.equal(response.status, 415);
    });

    await t.test("unknown routes return 404", async () => {
      const response = await fetch(`${baseUrl}/not-a-route`);
      assert.equal(response.status, 404);
    });
  } finally {
    server.kill();
  }
});

test("VERA forwards validated messages to the configured AI provider", async () => {
  const providerPort = 18792;
  const apiPort = 18793;
  const providerUrl = `http://127.0.0.1:${providerPort}/v1/chat/completions`;
  let receivedRequest;
  const { createServer } = await import("node:http");
  const provider = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    receivedRequest = {
      authorization: request.headers.authorization,
      body: JSON.parse(Buffer.concat(chunks).toString("utf8"))
    };
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "Hello. I'm VERA." } }] }));
  });
  await new Promise(resolve => provider.listen(providerPort, "127.0.0.1", resolve));
  const api = spawn(process.execPath, ["server/index.mjs"], {
    env: {
      ...process.env,
      API_PORT: String(apiPort),
      AI_API_URL: providerUrl,
      AI_API_KEY: "test-secret-not-for-client",
      AI_MODEL: "test-model"
    },
    stdio: "ignore"
  });
  const apiUrl = `http://127.0.0.1:${apiPort}`;
  try {
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      try {
        const response = await fetch(`${apiUrl}/api/health`);
        if (response.ok) { ready = true; break; }
      } catch {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    assert.equal(ready, true, "configured VERA API should start");

    const response = await fetch(`${apiUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Hello" }] })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { reply: "Hello. I'm VERA." });
    assert.equal(receivedRequest.authorization, "Bearer test-secret-not-for-client");
    assert.equal(receivedRequest.body.model, "test-model");
    assert.equal(receivedRequest.body.messages.at(-1).content, "Hello");
  } finally {
    api.kill();
    await new Promise(resolve => provider.close(resolve));
  }
});

test("VERA streams provider event chunks without exposing the API key", async () => {
  const providerPort = 18794;
  const apiPort = 18795;
  const providerUrl = `http://127.0.0.1:${providerPort}/v1/chat/completions`;
  let authorization;
  const { createServer } = await import("node:http");
  const provider = createServer(async (request, response) => {
    authorization = request.headers.authorization;
    for await (const _chunk of request) { /* consume request */ }
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.write('data: {"choices":[{"delta":{"content":"Hello "}}]}\n\n');
    response.write('data: {"choices":[{"delta":{"content":"there."}}]}\n\n');
    response.end("data: [DONE]\n\n");
  });
  await new Promise(resolve => provider.listen(providerPort, "127.0.0.1", resolve));
  const api = spawn(process.execPath, ["server/index.mjs"], {
    env: { ...process.env, API_PORT: String(apiPort), AI_API_URL: providerUrl, AI_API_KEY: "stream-test-secret", AI_MODEL: "stream-test-model" },
    stdio: "ignore"
  });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${apiPort}/api/health`);
        if (response.ok) { ready = true; break; }
      } catch {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    assert.equal(ready, true);
    const response = await fetch(`http://127.0.0.1:${apiPort}/api/chat/stream`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Hi" }] })
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") || "", /text\/event-stream/);
    const body = await response.text();
    assert.match(body, /Hello /);
    assert.match(body, /there\./);
    assert.equal(authorization, "Bearer stream-test-secret");
  } finally {
    api.kill();
    await new Promise(resolve => provider.close(resolve));
  }
});
