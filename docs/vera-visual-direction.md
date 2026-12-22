# VERA visual direction: photorealistic live-human presence

## Reference
The user-provided image in the project conversation is the visual reference for VERA's on-screen presence. It shows a photorealistic adult woman presented in a direct-to-camera live conversation layout, in a purple-lit creator studio with a VERA AI sign.

## Non-negotiable direction
VERA must not be represented by a cartoon, stylized illustration, generic game character, or visibly synthetic low-detail avatar. The target is a believable, photorealistic human presence that feels like a person speaking directly with the user.

The reference guides the visual direction:
- Realistic human face, skin, eyes, hair and natural facial detail.
- Direct camera-facing composition and eye contact.
- Warm, conversational expression.
- Natural upper-body gestures visible in frame.
- Purple-lit VERA studio environment and branded background.
- Live-call interface elements kept separate from the human image.

## Product and engineering interpretation
The reference image is a still image of a person in a video-call style interface. It is not itself a rigged model, live video stream, or animation asset. Reproducing the experience requires a photorealistic human rendering/animation pipeline, not merely adding a 3D scene or placing a static image in the interface.

The implementation must support:
1. A consistent, approved VERA identity across frames.
2. Real-time facial animation: blinking, gaze, expressions and speech-synchronized mouth movement.
3. Upper-body movement and natural gestures.
4. Low-latency audio-driven interaction and interruption.
5. Local-first inference and processing wherever feasible, with no mandatory paid AI API.
6. Clear camera/microphone permission indicators and user-controlled activation.

## Important technical boundary
A static image cannot become a convincing, interactive talking human by itself. A suitable video/avatar animation model or a purpose-built real-time rendering pipeline is required. The project must not label a still image, CSS illustration, or basic 3D placeholder as the finished VERA human.

## Next milestone
Evaluate a photorealistic real-time human animation approach that can run locally on the target computer. Verify hardware requirements, licensing, model size, latency, and whether facial animation can be driven by locally generated speech before integrating it into the application.
