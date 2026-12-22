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

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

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

## Security

Never commit API keys, access tokens, private credentials, or production secrets. Use server-side environment variables for private service credentials.