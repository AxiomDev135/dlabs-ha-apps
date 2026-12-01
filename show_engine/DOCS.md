# DLabs Show Engine

Plays a custom light show on the outdoor Govee lights, entirely on the local network.

- **Roofline (H805A):** Govee's LAN streaming mode, about 20 frames a second.
- **Garage door (H70A1) and porch (H705D):** Govee's LAN segment-color command, about 2 updates a second
  (these models ignore streaming frames).

It shows up in Home Assistant through MQTT as a device called **Show Engine** with:
Running (on/off), Act (pick one to hold it, or "Show rotation" to resume), Skip Act, Start Over,
Brightness, Act Minutes, Porch Countdown, one "In Show" switch per act, Now Playing, Mode and Heartbeat.

The engine starts with Running **off** after every restart. A Home Assistant automation decides when
the show runs. When Running turns off, the roofline leaves streaming mode and the lights keep their
last colors until Home Assistant sets a scene.

Each light must have **LAN Control** turned on in the Govee app. Nothing here uses the Govee cloud,
and no passwords or keys are stored: the MQTT login comes from the Supervisor.

Flicker safety: no act flashes the whole house faster than 3 times a second.
