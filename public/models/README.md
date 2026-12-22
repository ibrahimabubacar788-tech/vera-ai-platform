# VERA 3D model asset

Place the approved VERA character model at:

`public/models/vera-avatar.glb`

Recommended export:
- GLB (glTF binary), optimized for web delivery
- Consistent with the approved VERA visual reference
- Rigged humanoid skeleton with facial blend shapes / morph targets
- Named animation clips where available (idle, blink, talk, smile, listening)
- Neutral, centered origin with sensible real-world scale

The application automatically uses the current visual fallback until this file exists. The 3D loader supports embedded animation clips, but facial speech synchronization, expression control, and gesture orchestration still need to be implemented after the rig's actual morph-target and bone names are known.

Do not add a model that does not match the approved VERA identity.