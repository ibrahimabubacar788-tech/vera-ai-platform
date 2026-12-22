import "dotenv/config";
import { createServer } from "node:http";

const port = Number(process.env.API_PORT || 8787);
const maxBodyBytes = 16 * 1024;
const requestWindowMs = 60_000;
const requestLimit = 20;
const requestsByIp = new Map();

function sendJson(response, status, data) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  response.end(JSON.stringify(data));
}

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (requestsByIp.get(ip) || []).filter(time => now - time < requestWindowMs);
  if (recent.length >= requestLimit) {
    requestsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  requestsByIp.set(ip, recent);
  return false;
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBodyBytes) throw new Error("BODY_TOO_LARGE");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  const ip = request.socket.remoteAddress || "unknown";

  if (request.method === "GET" && url.pathname === "/api/health") {
    return sendJson(response, 200, {
      ok: true,
      configured: Boolean(process.env.AI_API_URL && process.env.AI_API_KEY && process.env.AI_MODEL)
    });
  }

  if (request.method !== "POST" || !["/api/chat", "/api/chat/stream"].includes(url.pathname)) {
    return sendJson(response, 404, { error: "Route not found." });
  }

  const streaming = url.pathname === "/api/chat/stream";
  const allowedOrigin = process.env.VERA_ALLOWED_ORIGIN;
  const origin = request.headers.origin;
  if (allowedOrigin && origin && origin !== allowedOrigin) {
    return sendJson(response, 403, { error: "This origin is not allowed." });
  }

  if (!String(request.headers["content-type"] || "").includes("application/json")) {
    return sendJson(response, 415, { error: "Send a JSON request." });
  }

  if (isRateLimited(ip)) {
    return sendJson(response, 429, { error: "Too many messages. Please wait a moment and try again." });
  }

  if (!process.env.AI_API_URL || !process.env.AI_API_KEY || !process.env.AI_MODEL) {
    return sendJson(response, 503, {
      error: "The VERA conversation service is not configured yet. Add the server-side AI settings to enable replies."
    });
  }

  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "BODY_TOO_LARGE";
    return sendJson(response, tooLarge ? 413 : 400, {
      error: tooLarge ? "Message is too large." : "The request body must be valid JSON."
    });
  }

  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 30) {
    return sendJson(response, 400, { error: "Provide between 1 and 30 conversation messages." });
  }

  const cleanMessages = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return sendJson(response, 400, { error: "A conversation message has an invalid format." });
    }
    const content = item.content.trim();
    if (!content || content.length > 4000) {
      return sendJson(response, 400, { error: "Each message must contain 1 to 4,000 characters." });
    }
    cleanMessages.push({ role: item.role, content });
  }

  try {
    const upstream = await fetch(process.env.AI_API_URL, {
      method: "POST",
      headers: {
        "authorization": `Bearer ${process.env.AI_API_KEY}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are VERA, a thoughtful, friendly and clear AI conversation companion. Be honest about uncertainty. Do not claim to perform actions you have not performed."
          },
          ...cleanMessages
        ],
        temperature: 0.7,
        stream: streaming
      }),
      signal: AbortSignal.timeout(30_000)
    });

    if (!upstream.ok) {
      console.error("AI provider returned status", upstream.status);
      return sendJson(response, 502, { error: "The AI service could not complete that request. Please try again." });
    }

    if (streaming) {
      response.writeHead(200, {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        "connection": "keep-alive",
        "x-content-type-options": "nosniff"
      });
      for await (const chunk of upstream.body) {
        if (response.destroyed) break;
        response.write(chunk);
      }
      if (!response.destroyed) response.end();
      return;
    }

    const data = await upstream.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return sendJson(response, 502, { error: "The AI service returned an empty response." });
    }
    return sendJson(response, 200, { reply: reply.trim() });
  } catch (error) {
    console.error("AI request failed:", error instanceof Error ? error.message : "unknown error");
    if (response.headersSent) {
      response.destroy();
      return;
    }
    return sendJson(response, 502, { error: "VERA could not reach the AI service. Please try again shortly." });
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`VERA API listening on port ${port}`);
});
