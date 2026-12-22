# VERA local brain architecture

## Goal
Build VERA as a capable multimodal conversational system that can run locally without requiring a paid hosted AI API. Local execution is the product direction; the application must clearly disclose when a model is downloading, loading, unavailable, or running.

## Current implementation facts
- The browser app imports WebLLM and initializes Qwen2.5-0.5B-Instruct-q4f16_1-MLC for local text generation.
- The model streams text responses after it has loaded.
- This small model is a proof of local inference, not yet the final high-intelligence brain.
- Current speech input uses the browser SpeechRecognition API when available. Browser implementations may use platform services and are not guaranteed to be fully offline.
- Current speech output uses browser SpeechSynthesis. Voice availability, accent quality and offline behavior depend on the operating system and browser.
- Camera preview is local and user-controlled, but camera frames are not currently passed to a vision model. VERA cannot yet identify objects in the camera view.

## Target local architecture
1. **Conversation model:** evaluate a stronger quantized local instruct model that fits the target computer's RAM/VRAM and browser WebGPU capabilities. Keep model selection configurable rather than assuming one model works on every device.
2. **Conversation state:** maintain a bounded conversation history, explicit system persona, and clear controls to reset or clear local conversation state.
3. **Speech recognition:** evaluate an offline speech-to-text model with multilingual coverage, including English, Hausa, Yoruba and Nigerian Pidgin. Measure real accuracy; do not infer support from model marketing.
4. **Speech generation:** evaluate local neural TTS voices for natural American English and multilingual output. A browser voice is only a temporary fallback and cannot guarantee the desired voice identity.
5. **Vision:** add a local image understanding model that receives user-authorized camera snapshots or frames. Camera access alone is not vision understanding. Show clear camera-active status and provide a physical in-app off control.
6. **Orchestration:** coordinate speech, language model, vision and speech synthesis with interruption handling and turn-taking. Keep all inference local where feasible.

## Hardware-aware startup
Before downloading a large model, detect WebGPU availability and expose model size/requirements. Provide a graceful unsupported-device message. Model download is expected on first use; after cached assets are available, inference should work offline if all selected assets and dependencies are local.

## Acceptance tests
- Text conversation works with network disconnected after the model and required assets are cached.
- VERA can maintain relevant context across multiple turns.
- Voice input works offline using the selected offline STT model.
- Speech output works offline using the selected local TTS model.
- User-authorized camera frames are passed to a local vision model and VERA can answer grounded questions about visible objects.
- VERA never claims to see, hear, remember or do something unless the corresponding capability is active.
- Multilingual support is tested language by language with real speech samples.
- Performance, memory use, first-load size, latency and licensing are recorded for the chosen models.

## Next engineering gate
Do not replace the current small model with a larger one until target hardware is profiled. First measure available RAM, GPU/WebGPU support, browser and expected offline model storage. Then benchmark candidate models and select the strongest reliable configuration for that hardware.
