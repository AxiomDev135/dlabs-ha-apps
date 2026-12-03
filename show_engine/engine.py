#!/usr/bin/env python3
"""DLabs Show Engine.

Renders a holiday light show and sends it to three Govee lights over the local network.
0.3.0: all three lights take LAN "razer" streaming frames (~20 fps), one color per pod/zone:
  - roofline (H805A): 60 pods
  - porch (H705D): 12 pods
  - garage strip (H70A1): 20 zones
(counts proven live 2026-12-02; a frame with more colors than the light has is ignored).
Garage and porch can fall back to the slow "ptReal" segment packets (~2 updates/s) with
garage_mode / porch_mode = segments. Streaming is enabled ONCE when it starts: re-sending the
enable makes the light jump back to its own look for a split second (optional keepalive:
reenable_seconds, 0 = never).
Control and status go through MQTT (Home Assistant MQTT discovery). Starts with Running OFF.

Alert patterns (0.2.0): an "Alert" select (Off, SOS, Police) overrides the show and plays on all three
lights at full brightness, whether or not Running is on. When the alert ends the show carries on if
Running is on; otherwise the lights are released and Home Assistant puts them back. An alert stops by
itself after ALERT_MAX_S as a failsafe.

Design Center (0.4.0): Home Assistant can send a hand-made design (one color per pod, plus one of 8
motions) on design/set, play a saved look with the Look select, save and delete looks, and flash chosen
pods white (locate). Priority: alert > live design > look > show. A live design stops by itself
DESIGN_IDLE_S after its last change; a look plays until the Look select goes back to Off.
"""
import base64
import datetime
import json
import math
import os
import random
import socket
import threading
import time
import urllib.request

import paho.mqtt.client as mqtt

OPTS_PATH = "/data/options.json"
STATE_PATH = "/data/state.json"
PFX = "dlabs/show_engine"
DISC = "homeassistant"
ROTATION = "Show rotation"
ALERT_OFF = "Off"
ALERTS = ["SOS", "Police"]
ALERT_MAX_S = 3600  # failsafe: an alert stops by itself after 60 minutes
VERSION = "0.4.0"
LOOKS_PATH = "/data/looks.json"
LOOK_OFF = "Off"
DESIGN_IDLE_S = 1800  # failsafe: a live Design Center session stops 30 min after its last change
LOCATE_MAX_S = 10
MAX_LOOKS = 60
FX = ["Static", "Chase", "Twinkle", "Breathe", "Wave", "Sparkle", "Rainbow", "Fade"]
LIGHTS = ("roof", "garage", "porch")


# --------------------------------------------------------------------------- helpers
def clamp(v, lo=0.0, hi=255.0):
    return lo if v < lo else hi if v > hi else v


def mix(a, b, f):
    f = clamp(f, 0.0, 1.0)
    return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f)


def scale(c, f):
    return (c[0] * f, c[1] * f, c[2] * f)


def add(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def hsv(h, s=1.0, v=1.0):
    h = (h % 1.0) * 6.0
    i = int(h)
    f = h - i
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    r, g, b = [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)][i % 6]
    return (r * 255, g * 255, b * 255)


def h01(*k):
    """Stable pseudo-random number in [0,1) from integers."""
    return random.Random(hash(k) & 0xFFFFFFFF).random()


def noise(i, t):
    """Smooth 1-D value noise per zone."""
    k = math.floor(t)
    f = t - k
    f = f * f * (3 - 2 * f)
    return h01(i, k) * (1 - f) + h01(i, k + 1) * f


def twinkle(i, t, rate, chance, decay):
    """0..1 spark that fires at random, then fades over `decay` of the slot."""
    ph = t * rate + h01(i, 99)
    k = math.floor(ph)
    if h01(i, k) >= chance:
        return 0.0
    f = ph - k
    return max(0.0, 1.0 - f / decay) if decay > 0 else 0.0


RED = (255, 0, 0)
GREEN = (0, 160, 30)
DGREEN = (0, 70, 12)
WHITE = (255, 255, 255)
WARM = (255, 180, 110)
GOLD = (255, 160, 30)
BLUE = (0, 40, 255)
NAVY = (0, 8, 40)
ICE = (120, 170, 255)
ORANGE = (255, 90, 0)
PURPLE = (150, 0, 210)
PINK = (255, 50, 140)
BLACK = (0, 0, 0)


# --------------------------------------------------------------------------- acts
# Each act: color(x, t, i, n) -> (r, g, b). x = 0..1 along the run, t = seconds into the act,
# i = zone index, n = zone count. slow lights call the same function with t * slow, unless the
# act gives its own `slow` function. No act flashes the whole house faster than 3 Hz.
def a_gold_rush(x, t, i, n):
    b = 0.3 + 0.7 * max(0.0, math.cos(2 * math.pi * (x * 3 - t * 0.4))) ** 4
    return scale(GOLD, b)


def a_candy_cane(x, t, i, n):
    # stripes are whole pods (3 on the 60-pod roofline, 1 on the porch and garage); the crawl
    # crosses each run in about 7 s whatever its length
    w = max(1, n // 20)
    return RED if int((i + t * n / 6.75) // w) % 2 == 0 else WHITE


def a_rainbow(x, t, i, n):
    return hsv(x - t * 0.15)


def a_snowfall(x, t, i, n):
    s = twinkle(i, t, 1.2, 0.22, 0.9)
    return add(scale((20, 45, 140), 0.6), scale(WHITE, s * 0.9))


def a_north_star(x, t, i, n):
    d = abs(x - 0.5)
    glow = math.exp(-(d / 0.09) ** 2) * (0.75 + 0.25 * math.sin(2 * math.pi * t * 0.2))
    base = add(scale(NAVY, 1.0), scale(WHITE, 0.25 * twinkle(i, t, 0.4, 0.3, 0.8)))
    return add(base, scale((255, 240, 210), glow))


def a_tree_lights(x, t, i, n):
    pal = [RED, GREEN, BLUE, ORANGE, (255, 200, 120)]
    c = pal[i % 5]  # one bulb color per pod, like a real C9 string
    return scale(c, 0.85 + 0.15 * math.sin(t * 0.8 + i))


def a_garland(x, t, i, n):
    if i % 6 == 0:  # a red bow every 6th pod
        return RED
    return add(DGREEN, scale(GOLD, 0.8 * twinkle(i, t, 0.6, 0.35, 0.7)))


def a_heartbeat(x, t, i, n):
    ph = (t / 1.2) % 1.0
    env = math.exp(-((ph - 0.05) / 0.07) ** 2) + 0.7 * math.exp(-((ph - 0.3) / 0.07) ** 2)
    return scale(RED, 0.25 + 0.75 * min(1.0, env))


def a_heartbeat_slow(x, t, i, n):
    return scale(RED, 0.45 + 0.35 * math.sin(2 * math.pi * t * 0.25))


def a_aurora(x, t, i, n):
    h = 0.42 + 0.22 * math.sin(2 * math.pi * (x * 1.3 + t * 0.05)) + 0.08 * math.sin(2 * math.pi * (x * 3.1 - t * 0.08))
    v = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(2 * math.pi * (x * 2.0 - t * 0.07)))
    return hsv(h, 0.9, v)


def a_peppermint(x, t, i, n):
    w = max(1, round(n / 30))  # 2-pod stripes on the roofline, 1 on the porch and garage
    d = abs(i - (n - 1) / 2)
    return RED if int((d - t * 3 * n / 27) // w) % 2 == 0 else WHITE


def a_icicle(x, t, i, n):
    c = scale(ICE, 0.25)
    for k in range(4):
        cyc = math.floor(t / 2.0 + k * 0.25)
        start = h01(k, cyc)
        f = (t / 2.0 + k * 0.25) - cyc
        head = start + f * 0.18
        d = x - head
        if -0.12 < d <= 0.02:
            c = add(c, scale(WHITE, max(0.0, 1 - abs(d) / 0.12) * (1 - f)))
    return c


def a_fireplace(x, t, i, n):
    v = 0.6 * noise(i, t * 3) + 0.4 * noise(i + 50, t * 7)
    return scale(mix((160, 20, 0), (255, 120, 10), v), 0.55 + 0.45 * v)


def a_silent_night(x, t, i, n):
    br = 0.55 + 0.1 * math.sin(2 * math.pi * t * 0.08)
    wave = 0.25 * max(0.0, math.cos(2 * math.pi * (x - t * 0.05))) ** 6
    return add(scale(WARM, br), scale(GOLD, wave))


def a_sugar_plum(x, t, i, n):
    return mix(PURPLE, PINK, 0.5 + 0.5 * math.sin(2 * math.pi * (x * 2 + t * 0.2)))


def a_jingle(x, t, i, n):
    s = twinkle(i, t, 2.0, 0.25, 0.35)
    return add(scale(GOLD, 0.35), scale(WHITE, s))


def a_jingle_slow(x, t, i, n):
    return GOLD if h01(i, int(t * 2)) < 0.7 else WHITE


def a_sleigh(x, t, i, n):
    per = 7.0
    ph = (t % (2 * per)) / per
    head = ph if ph <= 1 else 2 - ph
    d = (x - head) * (1 if ph <= 1 else -1)
    c = add(NAVY, scale(WHITE, 0.2 * twinkle(i, t, 0.3, 0.3, 0.8)))
    if -0.04 <= d <= 0.04:
        return RED
    if -0.3 < d < -0.04:
        return add(c, scale(GOLD, 1 + d / 0.3))
    return c


def a_ornament_drop(x, t, i, n):
    per = 10.0
    cyc = math.floor(t / per)
    f = (t - cyc * per) / (per * 0.8)
    pal = [RED, GOLD, BLUE, GREEN, PURPLE, WHITE]
    filled = f * n  # one ornament per pod, stacking up from the far end
    if (n - i) <= filled:
        return pal[int(h01(i, cyc) * len(pal))]
    return scale(WARM, 0.08)


def a_holly(x, t, i, n):
    if i % 5 in (0, 1):  # 2 red berries, 3 green leaves, per pod
        return scale(RED, 0.7 + 0.3 * math.sin(t * 1.2 + i))
    return DGREEN


def a_starlight(x, t, i, n):
    s = 0.5 + 0.5 * math.sin(2 * math.pi * (t * (0.15 + 0.3 * h01(i, 7)) + h01(i, 3)))
    return add(scale(NAVY, 0.8), scale((255, 245, 225), 0.15 + 0.85 * s * s))


def a_finale(x, t, i, n):
    base = hsv(x - t * 0.3)
    s = twinkle(i, t, 2.0, 0.2, 0.3)
    return add(scale(base, 0.8), scale(WHITE, s))


ACTS = [
    ("Gold Rush", a_gold_rush, 0.35, None),
    ("Candy Cane Crawl", a_candy_cane, 0.35, None),
    ("Rainbow Chase", a_rainbow, 0.5, None),
    ("Snowfall", a_snowfall, 0.6, None),
    ("North Star", a_north_star, 0.6, None),
    ("Tree Lights", a_tree_lights, 1.0, None),
    ("Garland", a_garland, 0.6, None),
    ("Heartbeat", a_heartbeat, 1.0, a_heartbeat_slow),
    ("Aurora", a_aurora, 1.0, None),
    ("Peppermint Twist", a_peppermint, 0.35, None),
    ("Icicle Drip", a_icicle, 0.5, None),
    ("Fireplace", a_fireplace, 0.3, None),
    ("Silent Night", a_silent_night, 1.0, None),
    ("Sugar Plum", a_sugar_plum, 1.0, None),
    ("Jingle Sparkle", a_jingle, 1.0, a_jingle_slow),
    ("Santa's Sleigh", a_sleigh, 0.5, None),
    ("Ornament Drop", a_ornament_drop, 1.0, None),
    ("Holly Berry", a_holly, 1.0, None),
    ("Starlight Fade", a_starlight, 1.0, None),
    ("Finale", a_finale, 0.5, None),
]
ACT_NAMES = [a[0] for a in ACTS]


# --------------------------------------------------------------------------- alert patterns
# SOS in Morse code: dot = 1 unit, dash = 3, gap inside a letter = 1, between letters = 3, between words = 7.
# Unit 0.4 s, so a dot flashes 1.25 times a second (under the 3 flashes/s guardrail) and one SOS takes 13.6 s.
MORSE_UNIT = 0.4
SOS_STEPS = []
for _letter in ("...", "---", "..."):
    for _k, _sym in enumerate(_letter):
        SOS_STEPS.append((True, 1 if _sym == "." else 3))
        if _k < len(_letter) - 1:
            SOS_STEPS.append((False, 1))
    SOS_STEPS.append((False, 3))
SOS_STEPS[-1] = (False, 7)
SOS_UNITS = sum(u for _, u in SOS_STEPS)  # 34


def sos_on(t):
    u = (t / MORSE_UNIT) % SOS_UNITS
    for on, n in SOS_STEPS:
        if u < n:
            return on
        u -= n
    return False


POLICE_RED = (255, 0, 0)
POLICE_BLUE = (0, 60, 255)


def alert_colors(kind, n, t, slow):
    """Full-brightness alert frame for n zones."""
    if kind == "SOS":
        c = WHITE if sos_on(t) else BLACK
        return [c] * n
    # Police: left half red, right half blue, taking turns once a second. Roofline (fast) does a
    # double flash per side (2 flashes/s per side); garage and porch (slow packets) do one long flash.
    p = t % 1.0
    if slow:
        left = p < 0.4
        right = 0.5 <= p < 0.9
    else:
        left = p < 0.12 or 0.2 <= p < 0.32
        right = 0.5 <= p < 0.62 or 0.7 <= p < 0.82
    half = n // 2 if n > 1 else 1
    return [(POLICE_RED if left else BLACK) if k < half else (POLICE_BLUE if right else BLACK) for k in range(n)]
DEFAULT_IN = {0, 1, 2, 3, 4, 7, 8, 9, 14, 15, 16, 19}


def slug(name):
    return "".join(ch if ch.isalnum() else "_" for ch in name.lower()).strip("_").replace("__", "_")


# --------------------------------------------------------------------------- Design Center
def hexrgb(h):
    h = str(h).strip().lstrip("#")
    if len(h) != 6:
        raise ValueError(h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def parse_design(d, counts):
    """Validate a design dict. counts = {"roof": 60, ...}. Returns a clean dict or raises ValueError."""
    if not isinstance(d, dict):
        raise ValueError("design must be an object")
    out = {}
    for k in LIGHTS:
        cols = d.get(k)
        if not isinstance(cols, list) or not cols:
            raise ValueError(f"{k}: list of colors needed")
        n = counts[k]
        c = [hexrgb(x) for x in cols[:n]]
        while len(c) < n:  # a short list repeats, so a design made for fewer pods still fills the run
            c.append(c[len(c) % len(cols)])
        out[k] = c
    fx = d.get("fx", "Static")
    out["fx"] = fx if fx in FX else "Static"
    out["speed"] = max(1, min(100, int(float(d.get("speed", 40)))))
    out["depth"] = max(0, min(100, int(float(d.get("depth", 60)))))
    out["dir"] = -1 if int(float(d.get("dir", 1))) < 0 else 1
    return out


def design_json(name, d):
    j = {"name": name, "fx": d["fx"], "speed": d["speed"], "depth": d["depth"], "dir": d["dir"]}
    for k in LIGHTS:
        j[k] = ["%02X%02X%02X" % tuple(int(v) for v in c) for c in d[k]]
    return j


def design_colors(d, light, t):
    """One frame for one light. Same math as the dashboard's on-screen preview."""
    a = d[light]
    n = len(a)
    k = d["speed"] / 100.0
    dp = d["depth"] / 100.0
    dr = d["dir"]
    fx = d["fx"]
    out = []
    for i, c in enumerate(a):
        if fx == "Chase":
            c = a[(i - dr * int(math.floor(t * k * 12))) % n]
        elif fx == "Twinkle":
            c = scale(c, 1 - dp + dp * 0.35 + dp * 0.65 * twinkle(i, t, 0.4 + k * 2, 0.5, 0.9))
        elif fx == "Breathe":
            c = scale(c, 1 - dp * (0.5 - 0.5 * math.sin(2 * math.pi * t * k * 0.6)))
        elif fx == "Wave":
            c = scale(c, 1 - dp + dp * max(0.0, math.cos(2 * math.pi * (i / n * 2 - dr * t * k * 0.8))) ** 2)
        elif fx == "Sparkle":
            c = add(scale(c, 1 - dp * 0.4), scale(WHITE, twinkle(i, t, 1 + k * 3, 0.25, 0.35) * dp))
        elif fx == "Rainbow":
            c = mix(c, hsv(i / n - dr * t * k * 0.3), dp)
        elif fx == "Fade":
            c = mix(c, a[(i + int(t * k * 2)) % n], 0.5 + 0.5 * math.sin(2 * math.pi * t * k * 0.4))
        out.append(c)
    return out


# --------------------------------------------------------------------------- Govee LAN
class Govee:
    def __init__(self):
        self.sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

    def _send(self, ip, msg):
        try:
            self.sock.sendto(json.dumps(msg).encode(), (ip, 4003))
        except OSError as e:
            print(f"send to {ip} failed: {e}", flush=True)

    @staticmethod
    def _razer(cmd, data):
        body = bytes([0xBB, (len(data) >> 8) & 0xFF, len(data) & 0xFF, cmd]) + bytes(data)
        x = 0
        for b in body:
            x ^= b
        return body + bytes([x])

    def razer_enable(self, ip, on, copies=3):
        """Sent 3 times: the porch Wi-Fi drops packets, and one lost enable would leave it dark."""
        raw = self._razer(0xB1, [0x01 if on else 0x00])
        msg = {"msg": {"cmd": "razer", "data": {"pt": base64.b64encode(raw).decode()}}}
        for k in range(copies):
            self._send(ip, msg)
            if k < copies - 1:
                time.sleep(0.03)

    def razer_frame(self, ip, colors):
        data = [0x00, len(colors)]
        for c in colors:
            data += [int(clamp(c[0])), int(clamp(c[1])), int(clamp(c[2]))]
        raw = self._razer(0xB0, data)
        self._send(ip, {"msg": {"cmd": "razer", "data": {"pt": base64.b64encode(raw).decode()}}})

    @staticmethod
    def _seg(r, g, b, mask):
        body = [0x33, 0x05, 0x15, 0x01, r, g, b, 0, 0, 0, 0, 0] + list(mask.to_bytes(4, "little"))
        body += [0] * (19 - len(body))
        x = 0
        for v in body:
            x ^= v
        return bytes(body + [x])

    def segments(self, ip, colors, max_packets=8):
        """Group equal colors into masks; quantize harder until it fits in max_packets."""
        for q in (8, 16, 32, 64, 128):
            groups = {}
            for idx, c in enumerate(colors):
                key = tuple(min(255, int(round(clamp(v) / q) * q)) for v in c)
                groups[key] = groups.get(key, 0) | (1 << idx)
            if len(groups) <= max_packets:
                break
        if len(groups) > max_packets:
            # keep the colors covering the most segments; move the rest to the nearest kept color
            ranked = sorted(groups.items(), key=lambda kv: -bin(kv[1]).count("1"))
            keep = dict(ranked[:max_packets])
            for k, m in ranked[max_packets:]:
                near = min(keep, key=lambda c: sum((a - b) ** 2 for a, b in zip(c, k)))
                keep[near] |= m
            groups = keep
        pkts = [base64.b64encode(self._seg(k[0], k[1], k[2], m)).decode() for k, m in groups.items()]
        self._send(ip, {"msg": {"cmd": "ptReal", "data": {"command": pkts}}})


# --------------------------------------------------------------------------- engine
class Engine:
    def __init__(self, opts):
        self.o = opts
        self.lock = threading.Lock()
        self.running = False
        self.held = None  # act index or None
        self.idx = 0
        self.act_start = time.monotonic()
        self.brightness = 100
        self.act_minutes = 4
        self.porch_countdown = True
        self.in_show = set(DEFAULT_IN)
        self.alert = None  # "SOS", "Police" or None; never saved, so a restart starts with no alert
        self.alert_start = time.monotonic()
        self.design = None  # live design from the Design Center (never saved)
        self.design_touch = time.monotonic()
        self.design_t0 = time.monotonic()
        self.looks = {}  # name -> clean design
        self.look = None  # name of the saved look playing, or None
        self.look_t0 = time.monotonic()
        self.locate = None  # (set of (light, index), until)
        self.load()
        self.load_looks()
        self.gov = Govee()
        self.client = None
        self.dirty = True

    # ---- persistence
    def load(self):
        try:
            s = json.load(open(STATE_PATH))
            self.brightness = int(s.get("brightness", 100))
            self.act_minutes = int(s.get("act_minutes", 4))
            self.porch_countdown = bool(s.get("porch_countdown", True))
            names = s.get("in_show")
            if isinstance(names, list):
                self.in_show = {ACT_NAMES.index(n) for n in names if n in ACT_NAMES}
        except (OSError, ValueError):
            pass

    def counts(self):
        o = self.o
        return {"roof": int(o["soffit_zones"]), "garage": int(o["garage_segments"]), "porch": int(o["porch_segments"])}

    def load_looks(self):
        try:
            raw = json.load(open(LOOKS_PATH))
        except (OSError, ValueError):
            return
        for j in raw if isinstance(raw, list) else []:
            try:
                name = str(j["name"]).strip()[:40]
                if name and name != LOOK_OFF:
                    self.looks[name] = parse_design(j, self.counts())
            except (KeyError, ValueError, TypeError):
                continue

    def save_looks(self):
        try:
            with open(LOOKS_PATH + ".tmp", "w") as f:
                json.dump([design_json(n, d) for n, d in self.looks.items()], f)
            os.replace(LOOKS_PATH + ".tmp", LOOKS_PATH)
        except OSError as e:
            print(f"looks save failed: {e}", flush=True)

    def save(self):
        s = {
            "brightness": self.brightness,
            "act_minutes": self.act_minutes,
            "porch_countdown": self.porch_countdown,
            "in_show": [ACT_NAMES[i] for i in sorted(self.in_show)],
        }
        try:
            with open(STATE_PATH + ".tmp", "w") as f:
                json.dump(s, f)
            os.replace(STATE_PATH + ".tmp", STATE_PATH)
        except OSError as e:
            print(f"state save failed: {e}", flush=True)

    # ---- rotation
    def rotation(self):
        r = sorted(self.in_show)
        return r if r else [0]

    def next_act(self):
        r = self.rotation()
        later = [i for i in r if i > self.idx]
        self.idx = later[0] if later else r[0]
        self.act_start = time.monotonic()
        self.dirty = True

    def start_over(self):
        self.held = None
        self.idx = self.rotation()[0]
        self.act_start = time.monotonic()
        self.dirty = True

    def mode(self):
        if self.alert:
            return "alert"
        if self.design is not None:
            return "design"
        if self.look is not None:
            return "look"
        if not self.running:
            return "off"
        return "hold" if self.held is not None else "show"

    # ---- MQTT
    def device(self):
        return {"identifiers": ["dlabs_show_engine"], "name": "Show Engine", "manufacturer": "DLabs",
                "model": "Show Engine", "sw_version": VERSION}

    def disc(self, comp, oid, cfg):
        cfg.update({"unique_id": f"dlabs_show_engine_{oid}", "device": self.device(),
                    "availability_topic": f"{PFX}/status"})
        self.client.publish(f"{DISC}/{comp}/dlabs_show_engine/{oid}/config", json.dumps(cfg), retain=True)

    def announce(self):
        self.disc("switch", "running", {"name": "Running", "icon": "mdi:play-circle",
                                        "command_topic": f"{PFX}/running/set", "state_topic": f"{PFX}/running"})
        self.disc("select", "act", {"name": "Act", "icon": "mdi:star-shooting",
                                    "command_topic": f"{PFX}/act/set", "state_topic": f"{PFX}/act",
                                    "options": [ROTATION] + ACT_NAMES})
        self.disc("select", "alert", {"name": "Alert", "icon": "mdi:alarm-light",
                                      "command_topic": f"{PFX}/alert/set", "state_topic": f"{PFX}/alert",
                                      "options": [ALERT_OFF] + ALERTS})
        self.disc("button", "skip", {"name": "Skip Act", "icon": "mdi:skip-next", "command_topic": f"{PFX}/skip"})
        self.disc("button", "start_over", {"name": "Start Over", "icon": "mdi:restart",
                                           "command_topic": f"{PFX}/start_over"})
        self.disc("number", "brightness", {"name": "Brightness", "icon": "mdi:brightness-6", "min": 5, "max": 100,
                                           "step": 5, "unit_of_measurement": "%", "mode": "slider",
                                           "command_topic": f"{PFX}/brightness/set",
                                           "state_topic": f"{PFX}/brightness"})
        self.disc("number", "act_minutes", {"name": "Act Minutes", "icon": "mdi:timer-outline", "min": 1,
                                            "max": 20, "step": 1, "unit_of_measurement": "min", "mode": "box",
                                            "command_topic": f"{PFX}/act_minutes/set",
                                            "state_topic": f"{PFX}/act_minutes", "entity_category": "config"})
        self.disc("switch", "porch_countdown", {"name": "Porch Countdown", "icon": "mdi:calendar-star",
                                                "command_topic": f"{PFX}/porch_countdown/set",
                                                "state_topic": f"{PFX}/porch_countdown",
                                                "entity_category": "config"})
        self.disc("sensor", "now_playing", {"name": "Now Playing", "icon": "mdi:music-note",
                                            "state_topic": f"{PFX}/now_playing"})
        self.disc("sensor", "mode", {"name": "Mode", "icon": "mdi:state-machine", "state_topic": f"{PFX}/mode"})
        self.disc("sensor", "heartbeat", {"name": "Heartbeat", "device_class": "timestamp",
                                          "state_topic": f"{PFX}/heartbeat", "entity_category": "diagnostic"})
        self.disc("select", "look", {"name": "Look", "icon": "mdi:palette",
                                     "command_topic": f"{PFX}/look/set", "state_topic": f"{PFX}/look",
                                     "options": [LOOK_OFF] + list(self.looks)})
        self.disc("sensor", "looks", {"name": "Saved Looks", "icon": "mdi:palette-swatch",
                                      "state_topic": f"{PFX}/looks_count",
                                      "json_attributes_topic": f"{PFX}/looks", "entity_category": "diagnostic"})
        self.disc("sensor", "design", {"name": "Design", "icon": "mdi:draw",
                                       "state_topic": f"{PFX}/design_state",
                                       "json_attributes_topic": f"{PFX}/design", "entity_category": "diagnostic"})
        for k, name in enumerate(ACT_NAMES):
            self.disc("switch", f"in_{slug(name)}", {"name": f"In Show {name}", "icon": "mdi:playlist-check",
                                                     "command_topic": f"{PFX}/in/{k}/set",
                                                     "state_topic": f"{PFX}/in/{k}",
                                                     "entity_category": "config"})
        self.client.publish(f"{PFX}/status", "online", retain=True)
        self.dirty = True

    def publish_state(self):
        c = self.client
        c.publish(f"{PFX}/running", "ON" if self.running else "OFF", retain=True)
        c.publish(f"{PFX}/act", ACT_NAMES[self.held] if self.held is not None else ROTATION, retain=True)
        c.publish(f"{PFX}/brightness", str(self.brightness), retain=True)
        c.publish(f"{PFX}/act_minutes", str(self.act_minutes), retain=True)
        c.publish(f"{PFX}/porch_countdown", "ON" if self.porch_countdown else "OFF", retain=True)
        c.publish(f"{PFX}/alert", self.alert or ALERT_OFF, retain=True)
        c.publish(f"{PFX}/look", self.look or LOOK_OFF, retain=True)
        c.publish(f"{PFX}/looks_count", str(len(self.looks)), retain=True)
        c.publish(f"{PFX}/looks", json.dumps({"looks": [design_json(n, d) for n, d in self.looks.items()]}),
                  retain=True)
        c.publish(f"{PFX}/design_state", "live" if self.design is not None else "off", retain=True)
        c.publish(f"{PFX}/design", json.dumps(design_json("Design", self.design) if self.design else {}),
                  retain=True)
        if self.alert:
            playing = self.alert
        elif self.design is not None:
            playing = "Design Center"
        elif self.look is not None:
            playing = self.look
        else:
            playing = ACT_NAMES[self.idx] if self.running else "Off"
        c.publish(f"{PFX}/now_playing", playing, retain=True)
        c.publish(f"{PFX}/mode", self.mode(), retain=True)
        for k in range(len(ACT_NAMES)):
            c.publish(f"{PFX}/in/{k}", "ON" if k in self.in_show else "OFF", retain=True)

    def on_message(self, client, userdata, msg):
        p = msg.payload.decode(errors="ignore").strip()
        t = msg.topic[len(PFX) + 1:]
        with self.lock:
            if t == "running/set":
                on = p.upper() == "ON"
                if on and not self.running:
                    self.act_start = time.monotonic()
                self.running = on
            elif t == "act/set":
                if p == ROTATION:
                    if self.held is not None:
                        self.held = None
                        self.next_act()
                elif p in ACT_NAMES:
                    self.held = ACT_NAMES.index(p)
                    self.idx = self.held
                    self.act_start = time.monotonic()
            elif t == "alert/set":
                kind = p if p in ALERTS else None
                if kind != self.alert:
                    self.alert = kind
                    self.alert_start = time.monotonic()
                    print(f"alert: {kind or ALERT_OFF}", flush=True)
            elif t == "design/set":
                try:
                    d = parse_design(json.loads(p), self.counts())
                except (ValueError, TypeError) as e:
                    print(f"design ignored: {e}", flush=True)
                    return
                if self.design is None:
                    self.design_t0 = time.monotonic()
                    print("design: live", flush=True)
                self.design = d
                self.design_touch = time.monotonic()
            elif t == "design/clear":
                if self.design is not None:
                    print("design: cleared", flush=True)
                self.design = None
            elif t == "look/set":
                name = p if p in self.looks else None
                if name != self.look:
                    self.look = name
                    self.look_t0 = time.monotonic()
                    print(f"look: {name or LOOK_OFF}", flush=True)
            elif t == "looks/save":
                try:
                    j = json.loads(p)
                    name = str(j.get("name", "")).strip()[:40]
                    if not name or name == LOOK_OFF:
                        raise ValueError("name needed")
                    d = parse_design(j, self.counts())
                except (ValueError, TypeError, AttributeError) as e:
                    print(f"look save ignored: {e}", flush=True)
                    return
                if name not in self.looks and len(self.looks) >= MAX_LOOKS:
                    print("look save ignored: too many looks", flush=True)
                    return
                self.looks[name] = d
                self.save_looks()
                self.announce()  # refresh the Look select's options
            elif t == "looks/delete":
                if p in self.looks:
                    del self.looks[p]
                    if self.look == p:
                        self.look = None
                    self.save_looks()
                    self.announce()
            elif t == "locate/set":
                try:
                    j = json.loads(p)
                    pods = set()
                    for key in j.get("pods", []):
                        light, idx = str(key).split(":")
                        if light in LIGHTS:
                            pods.add((light, int(idx)))
                    secs = max(1.0, min(LOCATE_MAX_S, float(j.get("seconds", 3))))
                except (ValueError, TypeError, AttributeError) as e:
                    print(f"locate ignored: {e}", flush=True)
                    return
                self.locate = (pods, time.monotonic() + secs) if pods else None
            elif t == "skip":
                self.held = None
                self.next_act()
            elif t == "start_over":
                self.start_over()
            elif t == "brightness/set":
                try:
                    self.brightness = max(5, min(100, int(float(p))))
                except ValueError:
                    pass
                self.save()
            elif t == "act_minutes/set":
                try:
                    self.act_minutes = max(1, min(20, int(float(p))))
                except ValueError:
                    pass
                self.save()
            elif t == "porch_countdown/set":
                self.porch_countdown = p.upper() == "ON"
                self.save()
            elif t.startswith("in/") and t.endswith("/set"):
                try:
                    k = int(t.split("/")[1])
                except ValueError:
                    return
                if 0 <= k < len(ACT_NAMES):
                    if p.upper() == "ON":
                        self.in_show.add(k)
                    else:
                        self.in_show.discard(k)
                    self.save()
            self.dirty = True

    def on_connect(self, client, userdata, flags, reason_code, properties=None):
        print(f"MQTT connected ({reason_code})", flush=True)
        client.subscribe(f"{PFX}/+/set")
        client.subscribe(f"{PFX}/in/+/set")
        client.subscribe(f"{PFX}/skip")
        client.subscribe(f"{PFX}/start_over")
        client.subscribe(f"{PFX}/design/set")
        client.subscribe(f"{PFX}/design/clear")
        client.subscribe(f"{PFX}/looks/save")
        client.subscribe(f"{PFX}/looks/delete")
        self.announce()

    def connect(self):
        tok = os.environ.get("SUPERVISOR_TOKEN", "")
        req = urllib.request.Request("http://supervisor/services/mqtt", headers={"Authorization": f"Bearer {tok}"})
        info = json.load(urllib.request.urlopen(req, timeout=10))["data"]
        c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="dlabs_show_engine")
        if info.get("username"):
            c.username_pw_set(info["username"], info.get("password"))
        c.will_set(f"{PFX}/status", "offline", retain=True)
        c.on_connect = self.on_connect
        c.on_message = self.on_message
        self.client = c
        c.connect(info["host"], int(info["port"]), keepalive=30)
        c.loop_start()
        print(f"MQTT: {info['host']}:{info['port']}", flush=True)

    # ---- render
    @staticmethod
    def countdown_frame(n, t):
        today = datetime.date.today()
        if today.month != 12 or today.day > 25:
            return None
        lit = math.ceil(today.day / 25 * n)
        sweep = min(lit, int(t / 8.0 * lit) + 1)
        return [GOLD if k < sweep else scale(GREEN, 0.5) for k in range(n)]

    def render(self, act, n, t, slow):
        name, fn, slow_k, slow_fn = act
        f = (slow_fn or fn) if slow else fn
        tt = t if (not slow or slow_fn) else t * slow_k
        b = self.brightness / 100.0
        out = []
        for i in range(n):
            x = i / (n - 1) if n > 1 else 0.5
            out.append(scale(f(x, tt, i, n), b))
        return out

    def lights(self):
        """(ip, count, streams) for roofline, garage, porch. Roofline always streams."""
        o = self.o
        return [
            (o["soffit_ip"], int(o["soffit_zones"]), True),
            (o["garage_ip"], int(o["garage_segments"]), o.get("garage_mode", "stream") == "stream"),
            (o["porch_ip"], int(o["porch_segments"]), o.get("porch_mode", "stream") == "stream"),
        ]

    def run(self):
        o = self.o
        frame_dt = 1.0 / max(5, int(o["fps"]))
        slow_dt = 1.0 / max(0.5, float(o["slow_updates_per_second"]))
        reenable = float(o.get("reenable_seconds", 0) or 0)
        lights = self.lights()
        stream_ips = [ip for ip, _, st in lights if st]
        print("lights: " + ", ".join(f"{ip} {n} {'stream' if st else 'segments'}" for ip, n, st in lights),
              flush=True)
        streaming = False
        last_enable = last_slow = last_beat = 0.0
        last_alert_send = 0.0
        sent_alert = {}

        def ensure_stream(now):
            nonlocal streaming, last_enable
            if not streaming or (reenable > 0 and now - last_enable >= reenable):
                for ip in stream_ips:
                    self.gov.razer_enable(ip, True)
                last_enable = now
                streaming = True

        while True:
            now = time.monotonic()
            with self.lock:
                if self.alert and now - self.alert_start >= ALERT_MAX_S:
                    print("alert failsafe: stopped after the maximum time", flush=True)
                    self.alert = None
                    self.dirty = True
                if self.design is not None and now - self.design_touch >= DESIGN_IDLE_S:
                    print("design failsafe: stopped after 30 min without a change", flush=True)
                    self.design = None
                    self.dirty = True
                if self.locate and now >= self.locate[1]:
                    self.locate = None
                alert = self.alert
                at = now - self.alert_start
                design = self.design
                dt0 = self.design_t0
                look = self.looks.get(self.look) if self.look else None
                lt0 = self.look_t0
                locate = self.locate
                running = self.running
                if running and self.held is None and now - self.act_start >= self.act_minutes * 60:
                    self.next_act()
                act = ACTS[self.idx]
                t = now - self.act_start
                pub = self.dirty
                self.dirty = False
            if pub and self.client:
                self.publish_state()
            if now - last_beat >= 30 and self.client:
                last_beat = now
                self.client.publish(f"{PFX}/heartbeat",
                                    datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
                                    retain=True)
            if alert:
                ensure_stream(now)
                # streaming lights get every frame; segment lights get every on/off edge (keeps the
                # Morse timing) plus a refresh once a second
                refresh = now - last_alert_send >= 1.0
                for ip, n, st in lights:
                    if st:
                        self.gov.razer_frame(ip, alert_colors(alert, n, at, False))
                    else:
                        cols = alert_colors(alert, n, at, True)
                        if refresh or sent_alert.get(ip) != cols:
                            self.gov.segments(ip, cols)
                            sent_alert[ip] = cols
                if refresh:
                    last_alert_send = now
                time.sleep(max(0.0, frame_dt - (time.monotonic() - now)))
                continue
            sent_alert = {}
            last_alert_send = 0.0
            if design is not None or look is not None:
                ensure_stream(now)
                d, t0 = (design, dt0) if design is not None else (look, lt0)
                b = self.brightness / 100.0
                names = {self.o["soffit_ip"]: "roof", self.o["garage_ip"]: "garage", self.o["porch_ip"]: "porch"}
                slow_due = now - last_slow >= slow_dt
                if slow_due:
                    last_slow = now
                for ip, n, st in lights:
                    if not st and not slow_due:
                        continue
                    light = names[ip]
                    cols = [scale(c, b) for c in design_colors(d, light, now - t0)]
                    if locate:
                        flash = int((now * 4)) % 2 == 0
                        for (lt, k) in locate[0]:
                            if lt == light and 0 <= k < n:
                                cols[k] = WHITE if flash else BLACK
                    if st:
                        self.gov.razer_frame(ip, cols)
                    else:
                        self.gov.segments(ip, cols)
                time.sleep(max(0.0, frame_dt - (time.monotonic() - now)))
                continue
            if running:
                ensure_stream(now)
                slow_due = now - last_slow >= slow_dt
                if slow_due:
                    last_slow = now
                porch_ip = o["porch_ip"]
                for ip, n, st in lights:
                    if not st and not slow_due:
                        continue
                    cd = None
                    if ip == porch_ip and self.porch_countdown and t < 10:
                        cd = self.countdown_frame(n, t)
                    if cd:
                        b = self.brightness / 100.0
                        cols = [scale(c, b) for c in cd]
                    else:
                        cols = self.render(act, n, t, not st)
                    if st:
                        self.gov.razer_frame(ip, cols)
                    else:
                        self.gov.segments(ip, cols)
                time.sleep(max(0.0, frame_dt - (time.monotonic() - now)))
            else:
                if streaming:
                    for ip in stream_ips:
                        self.gov.razer_enable(ip, False)
                    streaming = False
                time.sleep(0.2)


def main():
    opts = json.load(open(OPTS_PATH))
    eng = Engine(opts)
    while True:
        try:
            eng.connect()
            break
        except Exception as e:  # Supervisor or broker not ready yet
            print(f"MQTT connect failed: {e}; retrying in 15 s", flush=True)
            time.sleep(15)
    print("Show Engine ready (Running is off until Home Assistant turns it on)", flush=True)
    eng.run()


if __name__ == "__main__":
    main()
