# Light Show Studio card

Dashboard card for the DLabs Show Engine app (0.4.0 or newer for looks, live design and locate).

- `studio.js`: built card (`python3 build.py` from `src/`). Install to `/config/www/light-show-studio/` with `base.webp` and `mask.webp`, register `/local/light-show-studio/studio.js?v=<version>` as a module resource.
- One card per view: `type: custom:light-show-studio-card` with `page: live | lineup | design | auto | system`.
- The stage is drawn from the engine's state with the engine's own math. It is a simulation, not a camera.
- House render and pod geometry belong to the DLabs house install; they are not product assets.
