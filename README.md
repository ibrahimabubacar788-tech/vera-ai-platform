# VERA AI

VERA AI is an interactive digital-human platform. This repository contains the first web application foundation.

## Current milestone

- Premium responsive conversation-studio interface
- VERA visual placeholder and studio layout
- Local message composer and preview conversation
- Browser-provided speech-to-text input (where supported); recognized words are placed in the composer
- Clear preview-state messaging so users are not led to believe an AI service is connected

**Important:** live AI responses, generated speech, real-time lip-sync, and the production 3D avatar are not connected yet. Speech-to-text uses the browser's SpeechRecognition API where available and may require microphone permission. The character illustration is a temporary interface placeholder, not the approved final VERA character model.

## Run locally

Requirements: Node.js 20 or newer. Open two terminals from the repository root.

Terminal 1 — API server:

```bash
cp .env.example .env
# Set AI_API_URL, AI_API_KEY, and AI_MODEL in your server environment.
npm run server
```

Terminal 2 — web interface:

```bash
npm install
npm run dev
```

The Vite development server forwards `/api` requests to the local API server on port 8787. The API returns a clear configuration error until valid server-side AI settings are provided. Never put the API key in frontend code or commit a real `.env` file.

Create a production build:

```bash
npm run build
npm run preview
```

## Planned milestones

1. Web application foundation (current)
2. Integrate the approved VERA 3D character and rig
3. Add streaming voice output and real-time conversation audio
4. Synchronize lip movement, expressions, gaze, and gestures
5. Connect the conversation service securely and test end-to-end

## API configuration

The backend accepts an OpenAI-compatible chat-completions endpoint through `AI_API_URL`, with `AI_API_KEY` and `AI_MODEL` supplied as server environment variables. The example values in `.env.example` are placeholders. A real provider account and valid credentials are required before VERA can generate responses.

The API includes request-size and message-length limits, basic per-IP rate limiting, input validation, and generic upstream error messages. For production, deploy behind HTTPS and a trusted reverse proxy, configure `VERA_ALLOWED_ORIGIN`, add persistent rate limiting and authentication, and review the provider's data-handling terms.

## Security

Never commit API keys, access tokens, private credentials, or production secrets. Use server-side environment variables for private service credentials.