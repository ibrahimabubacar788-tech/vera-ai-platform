# VERA AI

VERA AI is an interactive digital-human platform. This repository contains the first web application foundation.

## Current milestone

- Premium responsive conversation-studio interface
- VERA visual placeholder and studio layout
- Browser-local AI inference using WebLLM and WebGPU (model downloads on first use, then runs on-device)
- Streaming local model responses without a third-party AI API
- Browser speech-to-text and speech playback where supported
- Browser-provided speech-to-text input (where supported); recognized words are placed in the composer
- Clear preview-state messaging so users are not led to believe an AI service is connected

**Important:** VERA's chat is being migrated to local browser inference. It requires a compatible WebGPU browser and a one-time model download; after that, inference runs on the device. No external AI API key or paid AI endpoint is required. Browser speech playback is available where supported. Real-time lip-sync and the production 3D avatar are not connected yet. The character illustration is a temporary interface placeholder, not the approved final VERA character model.

## Run locally

Requirements: Node.js 20 or newer and a browser/device with WebGPU support.

```bash
npm install
npm run dev
```

Open the local Vite URL printed in the terminal. On the first message, VERA downloads the selected compact language model into browser-managed storage. The first download can be large and requires an internet connection. After it is cached, model inference runs locally on the device without calling a third-party AI API.

The browser must support WebGPU and have enough available memory for the selected model. On unsupported devices, local chat will show a clear error rather than silently falling back to a cloud provider.

Create a production build:

```bash
npm run build
npm run preview
```

## Local AI architecture

- Runtime: WebLLM in the browser
- Acceleration: WebGPU where available
- Model: Qwen2.5 0.5B Instruct, quantized for browser inference
- Conversation: streamed locally from the in-browser model
- Voice: browser speech synthesis and speech recognition where supported

The server-side API remains in the repository for optional future experiments, but the current chat interface does not call it and does not require AI provider credentials.

## Planned milestones

1. Browser-local AI conversation foundation
2. Improve local model selection, device compatibility and offline startup
3. Integrate the approved VERA 3D character and rig
4. Add voice turn-taking and synchronized speech animation
5. Optimize performance for lower-memory devices

## Security

Never commit API keys, access tokens, private credentials, or production secrets. Use server-side environment variables for private service credentials.