# DLabs Show Engine

Plays a custom light show on the outdoor Govee lights, entirely on the local network.

Since 0.3.0 all three lights use Govee's LAN streaming mode, about 20 frames a second, one color
per pod or zone (counts proven live on 2026-12-02):

- **Roofline (H805A):** 60 pods (`soffit_zones`).
- **Porch (H705D):** 12 pods (`porch_segments`).
- **Garage door strip (H70A1):** 20 zones of about 6 to 8 LEDs (`garage_segments`).

A frame with more colors than the light has is ignored, so these counts must match the lights.
`garage_mode` / `porch_mode` = `segments` falls back to the older segment-color command (about 2
updates a second). Streaming is switched on once when the show or an alert starts: re-sending that
command makes a light jump back to its own look for a split second. `reenable_seconds` (default 0 =
never) adds a periodic re-send if a light ever drops out of streaming.

It shows up in Home Assistant through MQTT as a device called **Show Engine** with:
Running (on/off), Act (pick one to hold it, or "Show rotation" to resume), Skip Act, Start Over,
Brightness, Act Minutes, Porch Countdown, one "In Show" switch per act, Now Playing, Mode and Heartbeat.

The engine starts with Running **off** after every restart. A Home Assistant automation decides when
the show runs. When Running turns off, the lights leave streaming mode and the lights keep their
last colors until Home Assistant sets a scene.

Each light must have **LAN Control** turned on in the Govee app. Nothing here uses the Govee cloud,
and no passwords or keys are stored: the MQTT login comes from the Supervisor.

Flicker safety: no act flashes the whole house faster than 3 times a second.

## Alert patterns (0.2.0)

An **Alert** select (Off, SOS, Police) overrides the show on all three lights at full brightness,
whether or not Running is on:

- **SOS:** white flashes in Morse code (... --- ...), unit 0.4 s, one SOS every 13.6 s.
- **Police:** left half red, right half blue, taking turns once a second (roofline double-flashes).

When the alert goes back to Off the show carries on if Running is on; otherwise the lights leave
streaming mode and Home Assistant puts the lights back. The alert is never saved (a restart starts at
Off) and it stops by itself after 60 minutes as a failsafe. No side flashes more than 3 times a second.

## Design Center (0.4.0)

Lets the dashboard drive every pod by hand. New in Home Assistant: **Look** (select: Off or a saved
look), **Saved Looks** and **Design** (diagnostic sensors whose attributes hold the colors).

MQTT topics under `dlabs/show_engine/`:

- `design/set`: JSON `{"roof": [60 hex colors], "garage": [20], "porch": [12], "fx": "Static", "speed": 40, "depth": 60, "dir": 1}`.
  Plays right away on all three lights. A shorter color list repeats to fill the run.
  Motions: Static, Chase, Twinkle, Breathe, Wave, Sparkle, Rainbow, Fade.
- `design/clear`: ends the live design. A live design also ends by itself 30 minutes after its last change.
- `look/set`: name of a saved look (or `Off`). A look plays until it is set back to Off.
- `looks/save`: the same JSON as `design/set` plus `"name"`. Up to 60 looks, kept in `/data/looks.json`.
- `looks/delete`: the look's name.
- `locate/set`: JSON `{"pods": ["roof:3", "porch:0"], "seconds": 3}` flashes those pods white twice a
  second during a design or look (max 10 s).

Priority: Alert > live design > look > show. Brightness applies to designs and looks too. When a design
or look ends and Running is off, the lights leave streaming mode as before.
