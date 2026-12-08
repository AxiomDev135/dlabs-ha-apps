/* Light Show Studio card for Home Assistant (DLabs house, 2026-12-03).
   One custom element, five pages: live | lineup | design | auto | system.
   Each dashboard view holds one card with `page:` set; HA's own view tabs are the navigation.
   Talks to the DLabs Show Engine app over its HA entities and MQTT topics (dlabs/show_engine/...).
   The stage is drawn from the engine's state with the same math the engine uses; it is not a camera. */
(() => {
'use strict';
const VERSION = '1.1.0';
const BASE = '/local/light-show-studio/';
const GEO = {"R":[[65.9,367.8],[86.3,368.1],[106.8,368.4],[127.2,368.8],[147.7,369.1],[168.2,369.4],[188.6,369.7],[209.1,370.0],[229.5,370.3],[250.0,370.6],[270.5,370.9],[290.9,371.2],[311.4,371.5],[331.9,371.8],[352.3,372.1],[372.8,372.4],[393.2,372.7],[413.7,373.1],[434.2,373.4],[449.6,363.0],[467.1,352.5],[484.2,341.3],[501.3,330.0],[518.4,318.7],[535.4,307.5],[552.5,296.2],[569.6,284.9],[586.7,273.7],[603.7,262.4],[620.8,251.1],[637.9,239.9],[655.0,228.6],[672.0,217.3],[689.1,206.0],[706.2,194.8],[723.3,204.2],[740.3,215.4],[757.4,226.7],[774.5,238.0],[791.6,249.2],[808.6,260.5],[825.7,271.8],[821.9,283.4],[805.1,295.1],[788.4,306.9],[771.6,318.6],[754.9,330.3],[738.1,342.1],[773.7,348.7],[790.1,336.5],[806.5,324.2],[822.8,312.0],[839.2,299.7],[855.6,287.5],[872.4,294.1],[889.4,305.5],[906.4,317.0],[923.3,328.4],[940.3,339.9],[957.3,351.3]],"P":[[473.9,378.4],[496.0,378.6],[518.1,378.7],[540.2,378.9],[562.3,379.0],[584.4,379.2],[606.5,379.3],[628.6,379.5],[650.7,379.6],[672.8,379.8],[694.9,379.9],[717.0,380.1]],"G":[[128.2,513.8],[128.2,486.9],[128.2,460.0],[128.2,433.1],[128.2,406.1],[146.9,397.9],[173.8,397.9],[200.8,397.9],[227.7,397.9],[254.7,397.9],[281.6,397.9],[308.6,397.9],[335.5,397.9],[362.4,397.9],[389.4,397.9],[408.1,406.1],[408.1,433.1],[408.1,460.0],[408.1,486.9],[408.1,513.8]],"Gz":[[[128.2,527.3],[128.2,521.9],[128.2,516.5],[128.2,511.1],[128.2,505.8],[128.2,500.4]],[[128.2,500.4],[128.2,495.0],[128.2,489.6],[128.2,484.2],[128.2,478.8],[128.2,473.4]],[[128.2,473.4],[128.2,468.1],[128.2,462.7],[128.2,457.3],[128.2,451.9],[128.2,446.5]],[[128.2,446.5],[128.2,441.1],[128.2,435.8],[128.2,430.4],[128.2,425.0],[128.2,419.6]],[[128.2,419.6],[128.2,414.2],[128.2,408.8],[128.2,403.5],[128.2,398.1],[133.4,397.9]],[[133.4,397.9],[138.8,397.9],[144.2,397.9],[149.6,397.9],[155.0,397.9],[160.3,397.9]],[[160.3,397.9],[165.7,397.9],[171.1,397.9],[176.5,397.9],[181.9,397.9],[187.3,397.9]],[[187.3,397.9],[192.7,397.9],[198.1,397.9],[203.5,397.9],[208.9,397.9],[214.2,397.9]],[[214.2,397.9],[219.6,397.9],[225.0,397.9],[230.4,397.9],[235.8,397.9],[241.2,397.9]],[[241.2,397.9],[246.6,397.9],[252.0,397.9],[257.4,397.9],[262.7,397.9],[268.1,397.9]],[[268.1,397.9],[273.5,397.9],[278.9,397.9],[284.3,397.9],[289.7,397.9],[295.1,397.9]],[[295.1,397.9],[300.5,397.9],[305.9,397.9],[311.3,397.9],[316.6,397.9],[322.0,397.9]],[[322.0,397.9],[327.4,397.9],[332.8,397.9],[338.2,397.9],[343.6,397.9],[349.0,397.9]],[[349.0,397.9],[354.4,397.9],[359.8,397.9],[365.1,397.9],[370.5,397.9],[375.9,397.9]],[[375.9,397.9],[381.3,397.9],[386.7,397.9],[392.1,397.9],[397.5,397.9],[402.9,397.9]],[[402.9,397.9],[408.1,398.1],[408.1,403.5],[408.1,408.8],[408.1,414.2],[408.1,419.6]],[[408.1,419.6],[408.1,425.0],[408.1,430.4],[408.1,435.8],[408.1,441.1],[408.1,446.5]],[[408.1,446.5],[408.1,451.9],[408.1,457.3],[408.1,462.7],[408.1,468.1],[408.1,473.4]],[[408.1,473.4],[408.1,478.8],[408.1,484.2],[408.1,489.6],[408.1,495.0],[408.1,500.4]],[[408.1,500.4],[408.1,505.8],[408.1,511.1],[408.1,516.5],[408.1,521.9],[408.1,527.3]]],"Rs":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,5,5,5,5,5,5,6,6,6,6,6,6,7,7,7,7,7,7]};
const PFX = 'dlabs/show_engine';

/* ---------- entities (all PROVEN live 2026-12-03 except the three 0.4.0 ones, found by prefix) ---------- */
const E = {
  run: 'switch.show_engine_running', act: 'select.show_engine_act', alert: 'select.show_engine_alert',
  skip: 'button.show_engine_skip_act', over: 'button.show_engine_start_over', bri: 'number.show_engine_brightness',
  mins: 'number.show_engine_act_minutes', cd: 'switch.show_engine_porch_countdown', np: 'sensor.show_engine_now_playing',
  mode: 'sensor.show_engine_mode', hb: 'sensor.show_engine_heartbeat', upd: 'update.dlabs_show_engine_update',
  nights: 'input_boolean.light_show_nights', stopped: 'input_boolean.light_show_stopped_tonight',
  sos: 'input_boolean.exterior_lights_sos', police: 'input_boolean.exterior_lights_police',
  sec: 'input_boolean.exterior_lights_security_active', secLast: 'input_text.exterior_lights_security_last_trigger',
  secArm: 'input_boolean.exterior_lights_security_armed', secStart: 'input_datetime.exterior_lights_security_start', secEnd: 'input_datetime.exterior_lights_security_end',
  ap: 'input_boolean.exterior_lights_autopilot', ovr: 'input_boolean.exterior_lights_override',
  plan: 'input_text.exterior_lights_plan', last: 'input_text.exterior_lights_last_applied',
  peak: 'input_number.exterior_lights_peak_brightness', late: 'input_number.exterior_lights_late_brightness',
  dim: 'input_datetime.exterior_lights_dim_time', fav: 'input_text.exterior_lights_favorites',
  rHol: 'input_boolean.exterior_lights_rule_holidays', rEv: 'input_boolean.exterior_lights_rule_events',
  rWx: 'input_boolean.exterior_lights_rule_weather', rSea: 'input_boolean.exterior_lights_rule_season',
  nws: 'binary_sensor.nws_warning_active', wx: 'weather.nws_fletcher_nc', theme: 'sensor.holiday_theme',
  roofL: 'light.h805a_2654', garL: 'light.garage_door_strip_leds', porchL: 'light.perimeter_front_porch_strip',
  autopilot: 'automation.exterior_lights_autopilot', moments: 'automation.exterior_lights_show_moments',
  director: 'automation.exterior_lights_show_director', flood: 'automation.exterior_lights_security_floodlight',
  smoke: [['Front of house', 'binary_sensor.cul_de_sac_front_of_house_smoke_alarm_detected', 'binary_sensor.cul_de_sac_front_of_house_co_alarm_detected'],
          ['Backyard deck', 'binary_sensor.backyard_deck_smoke_alarm_detected', 'binary_sensor.backyard_deck_co_alarm_detected']],
  coPpm: 'sensor.carbon_monoxide_monitor_co_level',
};
const LIGHTS3 = [E.roofL, E.garL, E.porchL];
const find = (h, pre) => h && Object.keys(h.states).find(k => k.startsWith(pre));
const eLook = (h) => find(h, 'select.show_engine_look');
const eLooks = (h) => find(h, 'sensor.show_engine_saved_looks');
const eDesign = (h) => h && (h.states['sensor.show_engine_design'] ? 'sensor.show_engine_design' : Object.keys(h.states).find(k => /^sensor\.show_engine_design(_\d+)?$/.test(k)));

/* ---------- color + act library (ported 1:1 from Show Engine 0.3.1/0.4.0, sized 60 / 20 / 12) ---------- */
const N = { roof: 60, garage: 20, porch: 12 };
const TAU = Math.PI * 2, cl = (v, a = 0, b = 255) => v < a ? a : v > b ? b : v;
const mix = (a, b, f) => { f = cl(f, 0, 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
const sc = (c, f) => [c[0] * f, c[1] * f, c[2] * f], ad = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const hsv = (h, s = 1, v = 1) => { h = ((h % 1) + 1) % 1 * 6; const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)); const r = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6]; return [r[0] * 255, r[1] * 255, r[2] * 255]; };
const h01 = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const nz = (i, t) => { const k = Math.floor(t); let f = t - k; f = f * f * (3 - 2 * f); return h01(i, k) * (1 - f) + h01(i, k + 1) * f; };
const tw = (i, t, rate, ch, dc) => { const ph = t * rate + h01(i, 99), k = Math.floor(ph); if (h01(i, k) >= ch) return 0; const f = ph - k; return dc > 0 ? Math.max(0, 1 - f / dc) : 0; };
const RED = [255, 0, 0], GRN = [0, 160, 30], DGR = [0, 70, 12], WHT = [255, 255, 255], WRM = [255, 180, 110], GLD = [255, 160, 30], BLU = [0, 40, 255], NVY = [0, 8, 40], ICE = [120, 170, 255], ORG = [255, 90, 0], PUR = [150, 0, 210], PNK = [255, 50, 140], BLK = [0, 0, 0];
const cos = Math.cos, sin = Math.sin, ex = Math.exp, ab = Math.abs;
const ACTS = [
['Gold Rush', (x, t) => sc(GLD, 0.3 + 0.7 * Math.pow(Math.max(0, cos(TAU * (x * 3 - t * 0.4))), 4)), 'Gold waves roll along the roof'],
['Candy Cane Crawl', (x, t, i, n) => { const w = Math.max(1, Math.floor(n / 20)); return Math.floor((i + t * n / 6.75) / w) % 2 === 0 ? RED : WHT; }, 'Red and white stripes crawl'],
['Rainbow Chase', (x, t) => hsv(x - t * 0.15), 'Full spectrum on the move'],
['Snowfall', (x, t, i) => ad(sc([20, 45, 140], 0.6), sc(WHT, tw(i, t, 1.2, 0.22, 0.9) * 0.9)), 'White flakes on winter blue'],
['North Star', (x, t, i) => { const d = ab(x - 0.5), g = ex(-Math.pow(d / 0.09, 2)) * (0.75 + 0.25 * sin(TAU * t * 0.2)); return ad(ad(NVY, sc(WHT, 0.25 * tw(i, t, 0.4, 0.3, 0.8))), sc([255, 240, 210], g)); }, 'One bright star over the peak'],
['Tree Lights', (x, t, i) => sc([RED, GRN, BLU, ORG, [255, 200, 120]][i % 5], 0.85 + 0.15 * sin(t * 0.8 + i)), 'Classic C9 bulbs, one color per pod'],
['Garland', (x, t, i) => i % 6 === 0 ? RED : ad(DGR, sc(GLD, 0.8 * tw(i, t, 0.6, 0.35, 0.7))), 'Green garland, red bows, gold glints'],
['Heartbeat', (x, t) => { const ph = (t / 1.2) % 1, e = ex(-Math.pow((ph - 0.05) / 0.07, 2)) + 0.7 * ex(-Math.pow((ph - 0.3) / 0.07, 2)); return sc(RED, 0.25 + 0.75 * Math.min(1, e)); }, 'Slow red pulse'],
['Aurora', (x, t) => hsv(0.42 + 0.22 * sin(TAU * (x * 1.3 + t * 0.05)) + 0.08 * sin(TAU * (x * 3.1 - t * 0.08)), 0.9, 0.45 + 0.55 * (0.5 + 0.5 * sin(TAU * (x * 2 - t * 0.07)))), 'Northern lights drift'],
['Peppermint Twist', (x, t, i, n) => { const w = Math.max(1, Math.round(n / 30)), d = ab(i - (n - 1) / 2); return Math.floor((d - t * 3 * n / 27) / w) % 2 === 0 ? RED : WHT; }, 'Stripes spin out from the middle'],
['Icicle Drip', (x, t) => { let c = sc(ICE, 0.25); for (let k = 0; k < 4; k++) { const cy = Math.floor(t / 2 + k * 0.25), s = h01(k, cy), f = (t / 2 + k * 0.25) - cy, hd = s + f * 0.18, d = x - hd; if (d > -0.12 && d <= 0.02) c = ad(c, sc(WHT, Math.max(0, 1 - ab(d) / 0.12) * (1 - f))); } return c; }, 'Drips of light run down'],
['Fireplace', (x, t, i) => { const v = 0.6 * nz(i, t * 3) + 0.4 * nz(i + 50, t * 7); return sc(mix([160, 20, 0], [255, 120, 10], v), 0.55 + 0.45 * v); }, 'Warm flicker'],
['Silent Night', (x, t) => ad(sc(WRM, 0.55 + 0.1 * sin(TAU * t * 0.08)), sc(GLD, 0.25 * Math.pow(Math.max(0, cos(TAU * (x - t * 0.05))), 6))), 'Soft warm white'],
['Sugar Plum', (x, t) => mix(PUR, PNK, 0.5 + 0.5 * sin(TAU * (x * 2 + t * 0.2))), 'Purple and pink swirl'],
['Jingle Sparkle', (x, t, i) => ad(sc(GLD, 0.35), sc(WHT, tw(i, t, 2, 0.25, 0.35))), 'Gold with quick white sparkles'],
["Santa's Sleigh", (x, t, i) => { const p = 7, ph = (t % (2 * p)) / p, hd = ph <= 1 ? ph : 2 - ph, d = (x - hd) * (ph <= 1 ? 1 : -1), c = ad(NVY, sc(WHT, 0.2 * tw(i, t, 0.3, 0.3, 0.8))); if (d >= -0.04 && d <= 0.04) return RED; if (d > -0.3 && d < -0.04) return ad(c, sc(GLD, 1 + d / 0.3)); return c; }, 'A red sleigh with a gold trail'],
['Ornament Drop', (x, t, i, n) => { const p = 10, cy = Math.floor(t / p), f = (t - cy * p) / (p * 0.8); return (n - i) <= f * n ? [RED, GLD, BLU, GRN, PUR, WHT][Math.floor(h01(i, cy) * 6)] : sc(WRM, 0.08); }, 'Ornaments stack up pod by pod'],
['Holly Berry', (x, t, i) => i % 5 < 2 ? sc(RED, 0.7 + 0.3 * sin(t * 1.2 + i)) : DGR, 'Red berries on green'],
['Starlight Fade', (x, t, i) => { const s = 0.5 + 0.5 * sin(TAU * (t * (0.15 + 0.3 * h01(i, 7)) + h01(i, 3))); return ad(sc(NVY, 0.8), sc([255, 245, 225], 0.15 + 0.85 * s * s)); }, 'Each pod breathes on its own'],
['Finale', (x, t, i) => ad(sc(hsv(x - t * 0.3), 0.8), sc(WHT, tw(i, t, 2, 0.2, 0.3))), 'Rainbow with white bursts']];
const ACT_NAMES = ACTS.map(a => a[0]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const inShowId = (k) => 'switch.show_engine_in_show_' + slug(ACT_NAMES[k]);
const runAct = (k, t, b = 1) => { const f = ACTS[k][1], o = {}; for (const L in N) { const n = N[L], a = []; for (let i = 0; i < n; i++) a.push(sc(f(n > 1 ? i / (n - 1) : .5, t, i, n), b)); o[L] = a; } return o; };
const sos = (t) => { const S = [[1, 1], [0, 1], [1, 1], [0, 1], [1, 1], [0, 3], [1, 3], [0, 1], [1, 3], [0, 1], [1, 3], [0, 3], [1, 1], [0, 1], [1, 1], [0, 1], [1, 1], [0, 7]]; let u = (t / 0.4) % 34; for (const [on, n] of S) { if (u < n) return !!on; u -= n; } return false; };
const alertFrame = (kind, t) => { const o = {}; for (const L in N) { const n = N[L]; if (kind === 'SOS') { o[L] = Array(n).fill(sos(t) ? WHT : BLK); continue; } const p = t % 1, l = p < .12 || (p >= .2 && p < .32), r = (p >= .5 && p < .62) || (p >= .7 && p < .82), h = n >> 1; o[L] = Array.from({ length: n }, (_, k) => k < h ? (l ? RED : BLK) : (r ? [0, 60, 255] : BLK)); } return o; };
const dark = () => ({ roof: Array(60).fill(BLK), garage: Array(20).fill(BLK), porch: Array(12).fill(BLK) });
const fill = (c) => ({ roof: Array(60).fill(c), garage: Array(20).fill(c), porch: Array(12).fill(c) });

/* ---------- palettes (names from the Autopilot scene library) ---------- */
const PAL = [['Christmas', 'E8322E,22AA55,3D7BFF,FFC83D'], ['Candy Cane', 'E8322E,F5F6FA'], ['Winter Wonderland', 'BFE6FF,F5F6FA,6FB7FF'], ['Christmas Eve', 'F5F6FA,FFD24D,E8322E'], ['Hanukkah', '2F6BFF,F5F6FA,9CC2FF'], ["New Year's", 'FFD24D,F5F6FA,B6B6C1'], ["Valentine's Day", 'FF4D88,FF99BB,E8322E'], ["St. Patrick's Day", '33CC66,99FF99,0E8A3C'], ['July 4th', 'FF3333,F5F6FA,3366FF'], ['Halloween', 'FF7A00,9933FF,39D353'], ['Aurora', '39E6A3,3D9BFF,A259FF'], ['Sunset', 'FF7A3D,FF4D6D,8A4DFF'], ['Candlelight', 'FF9A3D,FFD08A,E87A1A'], ['Game Day', 'F5F6FA,3D9BFF,FF7A3D'], ['Fireworks', 'FF3333,FFD23D,3366FF'], ['Fall', 'D9601A,F2A33A,B5451A']];
const hx = (h) => { h = String(h).replace('#', ''); return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; };
const toHex = (c) => '#' + c.map(v => Math.round(cl(v)).toString(16).padStart(2, '0')).join('').toUpperCase();
const hex6 = (c) => toHex(c).slice(1);
const css = (c) => `rgb(${Math.round(cl(c[0]))},${Math.round(cl(c[1]))},${Math.round(cl(c[2]))})`;
const grad = (cols) => `linear-gradient(90deg,${cols.map((c, i) => `${c} ${Math.round(i / cols.length * 100)}% ${Math.round((i + 1) / cols.length * 100)}%`).join(',')})`;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const mk = (f) => { const d = {}; for (const L in N) d[L] = Array.from({ length: N[L] }, (_, i) => f(L, i)); return d; };
const palDesign = (pal) => { const cols = pal.split(',').map(hx); return { d: mk((L, i) => cols[i % cols.length]), fx: 'Fade', speed: 20, depth: 60, dir: 1 }; };
const lookFromJson = (j) => ({ name: j.name, fx: j.fx || 'Static', speed: +j.speed || 40, depth: +j.depth || 0, dir: +j.dir < 0 ? -1 : 1, d: { roof: (j.roof || []).map(hx), garage: (j.garage || []).map(hx), porch: (j.porch || []).map(hx) } });
const validD = (d) => d && ['roof', 'garage', 'porch'].every(L => Array.isArray(d[L]) && d[L].length === N[L]);

/* ---------- design effects (same math as engine design_colors) ---------- */
const FX = ['Static', 'Chase', 'Twinkle', 'Breathe', 'Wave', 'Sparkle', 'Rainbow', 'Fade'];
function runDesign(D, fx, sp, dp, dir, t) {
  const o = {}, k = sp / 100, d = dp / 100;
  for (const L in N) {
    const n = N[L], a = D[L];
    o[L] = a.map((c, i) => {
      switch (fx) {
        case 'Chase': { const j = ((i - dir * Math.floor(t * k * 12)) % n + n) % n; return a[j]; }
        case 'Twinkle': return sc(c, 1 - d + d * 0.35 + d * 0.65 * tw(i, t, 0.4 + k * 2, 0.5, 0.9));
        case 'Breathe': return sc(c, 1 - d * (0.5 - 0.5 * sin(TAU * t * k * 0.6)));
        case 'Wave': return sc(c, 1 - d + d * Math.pow(Math.max(0, cos(TAU * (i / n * 2 - dir * t * k * 0.8))), 2));
        case 'Sparkle': return ad(sc(c, 1 - d * 0.4), sc(WHT, tw(i, t, 1 + k * 3, 0.25, 0.35) * d));
        case 'Rainbow': return mix(c, hsv(i / n - dir * t * k * 0.3), d);
        case 'Fade': { const j = (i + Math.floor(t * k * 2)) % n; return mix(c, a[j], 0.5 + 0.5 * sin(TAU * t * k * 0.4)); }
        default: return c;
      }
    });
  }
  return o;
}
const scaleF = (f, m) => { const o = {}; for (const L in f) o[L] = f[L].map(c => sc(c, m)); return o; };

/* ---------- shared images ---------- */
const IMGS = {};
const loadImg = (k) => IMGS[k] || (IMGS[k] = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = BASE + k + '.webp?v=' + VERSION; }));
const R = GEO.R, P = GEO.P, Gz = GEO.Gz;
const podXY = (L, i) => L === 'roof' ? R[i] : L === 'porch' ? P[i] : Gz[i][2];

class Stage {
  constructor(el) {
    this.el = el; this.cv = el.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.off = document.createElement('canvas'); this.off.width = 500; this.off.height = 333; this.ox = this.off.getContext('2d');
    this.big = document.createElement('canvas'); this.big.width = 1000; this.big.height = 666; this.bx = this.big.getContext('2d');
    Promise.all([loadImg('base'), loadImg('mask')]).then(([b, m]) => { this.base = b; this.mask = m; const img = el.querySelector('img'); if (b && img) img.src = b.src; });
  }
  blob(x2, x, y, r, c, a) { const g = x2.createRadialGradient(x, y, 0, x, y, r), rg = (c, a) => `rgba(${Math.round(cl(c[0]))},${Math.round(cl(c[1]))},${Math.round(cl(c[2]))},${a})`; g.addColorStop(0, rg(c, a)); g.addColorStop(.5, rg(c, a * .42)); g.addColorStop(1, rg(c, 0)); x2.fillStyle = g; x2.fillRect(x - r, y - r, 2 * r, 2 * r); }
  draw(F, ov) {
    if (!this.base || !this.mask) return;
    const c = this.ctx, ox = this.ox, k = .5;
    c.globalCompositeOperation = 'source-over'; c.drawImage(this.base, 0, 0, 1000, 666);
    ox.globalCompositeOperation = 'source-over'; ox.fillStyle = '#000'; ox.fillRect(0, 0, 500, 333); ox.globalCompositeOperation = 'lighter';
    const pts = []; R.forEach((p, j) => pts.push([p, F.roof[j], 95, 1])); P.forEach((p, j) => pts.push([p, F.porch[j], 110, 1])); Gz.forEach((z, j) => [z[1], z[4]].forEach(p => pts.push([p, F.garage[j], 70, .22])));
    for (const [p, col, r, w] of pts) this.blob(ox, p[0] * k, p[1] * k, r * k, col, .33 * w);
    for (const [p, col, r, w] of pts) { if (w < 1) continue; this.blob(ox, p[0] * k, p[1] * k, 300 * k, col, .05); }
    Gz.forEach((z, j) => { if (j % 3 === 0) this.blob(ox, z[2][0] * k, z[2][1] * k, 300 * k, F.garage[j], .05); });
    const bx = this.bx; bx.globalCompositeOperation = 'source-over'; bx.drawImage(this.off, 0, 0, 1000, 666); bx.globalCompositeOperation = 'multiply'; bx.drawImage(this.mask, 0, 0, 1000, 666);
    c.globalCompositeOperation = 'lighter'; for (let r = 0; r < 2; r++) c.drawImage(this.big, 0, 0);
    const core = (x, y, col, s) => { const L = Math.max(col[0], col[1], col[2]) / 255; if (L < .02) return; const hot = [col[0] + (255 - col[0]) * .55 * L, col[1] + (255 - col[1]) * .55 * L, col[2] + (255 - col[2]) * .55 * L]; this.blob(c, x, y, 11 * s, col, .22 * L); const g = c.createRadialGradient(x, y, 0, x, y, 4.5 * s); g.addColorStop(0, css(hot)); g.addColorStop(.45, `rgba(${Math.round(cl(col[0]))},${Math.round(cl(col[1]))},${Math.round(cl(col[2]))},${.9 * L})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 4.5 * s, y - 4.5 * s, 9 * s, 9 * s); };
    R.forEach((p, j) => core(p[0], p[1], F.roof[j], 1)); P.forEach((p, j) => core(p[0], p[1], F.porch[j], 1));
    c.lineCap = 'round';
    Gz.forEach((z, j) => { const col = F.garage[j], L = Math.max(...col) / 255; if (L < .02) return; c.strokeStyle = `rgba(${col.map(v => Math.round(cl(v)))},${.35 * L})`; c.lineWidth = 6; c.beginPath(); c.moveTo(z[0][0], z[0][1]); z.forEach(p => c.lineTo(p[0], p[1])); c.stroke(); c.strokeStyle = css([col[0] + (255 - col[0]) * .5 * L, col[1] + (255 - col[1]) * .5 * L, col[2] + (255 - col[2]) * .5 * L]); c.lineWidth = 1.8; c.beginPath(); c.moveTo(z[0][0], z[0][1]); z.forEach(p => c.lineTo(p[0], p[1])); c.stroke(); });
    c.globalCompositeOperation = 'source-over';
    if (ov) ov(c);
  }
}
function drawStrip(cv, arr) { if (!cv) return; const x = cv.getContext('2d'); const n = arr.length; if (cv.width !== n) cv.width = n; const im = x.createImageData(n, 1); arr.forEach((c, i) => { im.data[i * 4] = cl(c[0]); im.data[i * 4 + 1] = cl(c[1]); im.data[i * 4 + 2] = cl(c[2]); im.data[i * 4 + 3] = 255; }); x.putImageData(im, 0, 0); }

/* ---------- fonts: load once into the document ---------- */
if (!document.getElementById('lss-fonts')) {
  const l = document.createElement('link'); l.id = 'lss-fonts'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..800&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap';
  document.head.appendChild(l);
}

const CSS = `*{box-sizing:border-box}
button{font:inherit;color:inherit}
.wrap{padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));max-width:1360px;margin:0 auto}
.mono{font-family:var(--f-mono);font-variant-numeric:tabular-nums}
.eyebrow{font:600 13px/1 var(--f-head);font-stretch:87%;letter-spacing:.12em;text-transform:uppercase;color:var(--fg3)}
h1,h2,h3{font-family:var(--f-head);font-stretch:87%;margin:0;text-wrap:balance}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.bar{border-bottom:1px solid var(--line)}
.status{display:flex;gap:8px;flex-wrap:wrap;flex:1;min-width:0}
.chip{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:15px;background:var(--s2);border:1px solid var(--line);font-size:13px;color:var(--fg2);white-space:nowrap}
.chip b{color:var(--fg);font-weight:600}
.dot{width:8px;height:8px;border-radius:50%;background:var(--fg3);flex:none}
.dot.live{background:var(--live);box-shadow:0 0 0 3px var(--live-soft)}
.dot.amber{background:var(--accent)}
.dot.red{background:var(--alert);box-shadow:0 0 0 3px var(--alert-soft)}
.master{display:flex;align-items:center;gap:10px}
@media (max-width:760px){.status{order:3;flex-basis:100%}.master{flex:1;justify-content:flex-end}.master input{flex:1;width:auto!important}}
.master label{font-size:13px;color:var(--fg3)}
.blackout{height:34px;padding:0 14px;border-radius:8px;border:1px solid var(--line2);background:var(--s2);font-weight:600;font-size:13px;letter-spacing:.06em;cursor:pointer}
.blackout:hover{border-color:var(--fg3)}
.panel{background:var(--s1);border:1px solid var(--line);border-radius:var(--r);padding:16px;min-width:0}
.panel>header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.panel>header h2{font-size:15px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.panel>header .aside{font-size:13px;color:var(--fg3)}
.grid-live{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(300px,1fr);gap:16px}
@media (max-width:980px){.grid-live{grid-template-columns:1fr}}
.stage{position:relative;border-radius:8px;overflow:hidden;background:#05070a;aspect-ratio:1000/666;max-width:100%}
.stage img{display:block;width:100%;height:100%}
.stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.stage .hud{position:absolute;left:12px;top:12px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}
.stage .hud span{background:rgba(9,11,14,.72);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:4px 8px;font:500 13px var(--f-mono);color:var(--fg2)}
.stage .hud span b{color:var(--fg);font-weight:500}
.stage.edit canvas{cursor:crosshair}
.strips{display:grid;gap:10px;margin-top:14px}
.strip{display:grid;grid-template-columns:96px minmax(0,1fr) 54px;align-items:center;gap:10px}
.strip .nm{font-size:13px;color:var(--fg2)}
.strip .ct{font:500 13px var(--f-mono);color:var(--fg3);text-align:right}
.strip canvas{width:100%;height:16px;border-radius:3px;background:#05070a;display:block}
@media (max-width:560px){.strip{grid-template-columns:72px minmax(0,1fr) 40px}}
.np-name{font:700 34px/1.05 var(--f-head);font-stretch:85%;letter-spacing:.005em}
.np-sub{color:var(--fg2);margin-top:6px}
.prog{height:6px;border-radius:3px;background:var(--s3);margin:14px 0 6px;overflow:hidden}
.prog i{display:block;height:100%;background:var(--accent);border-radius:3px}
.np-row{display:flex;justify-content:space-between;font-size:13px;color:var(--fg3)}
.np-next{margin-top:14px;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px}
.btns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:16px}
.btn{min-height:44px;padding:8px 12px;border-radius:8px;border:1px solid var(--line2);background:var(--s2);font-weight:600;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-align:center}
.btn:hover{background:var(--s3)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn.primary:hover{filter:brightness(1.07)}
.btn.ghost{background:transparent}
.btn.sm{min-height:34px;font-size:13px;padding:6px 10px}
.btn[aria-pressed="true"]{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.fader{display:grid;gap:8px}
.fader .top{display:flex;justify-content:space-between;align-items:baseline}
.fader .top span{font-size:13px;color:var(--fg2)}
.fader .top b{font:500 15px var(--f-mono)}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;background:transparent;margin:0}
input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--accent) var(--p,50%),var(--s3) var(--p,50%))}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:5px;background:var(--fg);border:3px solid var(--bg);margin-top:-8px;box-shadow:0 0 0 1px var(--line2)}
input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:var(--s3)}
input[type=range]::-moz-range-progress{height:6px;border-radius:3px;background:var(--accent)}
input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:5px;background:var(--fg);border:3px solid var(--bg)}
.mast{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;padding-top:16px;border-top:1px solid var(--line)}
.safety{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
@media (max-width:980px){.safety{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:480px){.safety{grid-template-columns:1fr}}
.sf{background:var(--s2);border:1px solid var(--line);border-radius:8px;padding:12px 14px;display:flex;flex-direction:column;gap:4px;min-width:0}
.sf .hold,.sf .foot{margin-top:auto}
.sf .h{display:flex;align-items:center;gap:8px;font-weight:600}
.sf .d{font-size:13px;color:var(--fg2)}
.sf.active{border-color:var(--alert);background:var(--alert-soft)}
.hold{position:relative;overflow:hidden;margin-top:6px;min-height:38px;border-radius:7px;border:1px solid var(--line2);background:var(--s1);font-weight:600;font-size:13px;letter-spacing:.04em;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none}
.hold i{position:absolute;inset:0 auto 0 0;width:0;background:rgba(255,92,97,.35)}
.hold span{position:relative}
.sf.active .hold{border-color:var(--alert);color:var(--alert)}
.looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.look{border:1px solid var(--line);background:var(--s2);border-radius:8px;padding:0;overflow:hidden;cursor:pointer;text-align:left;display:grid}
.look .sw{height:38px}
.look .lb{padding:8px 10px;display:grid;gap:1px}
.look .lb span{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.look .lb em{font-style:normal;font-size:13px;color:var(--fg3)}
.look:hover{border-color:var(--line2)}
.look[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent) inset}
.grid-lineup{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:16px;align-items:start}
@media (max-width:980px){.grid-lineup{grid-template-columns:1fr}}
.cues{display:grid;gap:4px}
.cue{display:grid;grid-template-columns:34px minmax(0,1fr) 120px 92px;gap:12px;align-items:center;padding:8px 10px;border-radius:8px;border:1px solid transparent}
.cue:hover{background:var(--s2)}
.cue.now{background:var(--accent-soft);border-color:rgba(244,166,42,.45)}
.cue.out{opacity:.55}
.cue .n{font:500 13px var(--f-mono);color:var(--fg3)}
.cue .nm{font-weight:600;min-width:0}
.cue .nm small{display:block;font-weight:400;font-size:13px;color:var(--fg3)}
.cue canvas{width:120px;height:18px;border-radius:3px;background:#05070a}
.tog{height:32px;border-radius:16px;border:1px solid var(--line2);background:var(--s1);font-size:13px;font-weight:600;cursor:pointer;padding:0 10px}
.tog[aria-pressed="true"]{background:var(--live-soft);border-color:rgba(61,213,152,.5);color:var(--live)}
@media (max-width:560px){.cue{grid-template-columns:26px minmax(0,1fr) 80px}.cue canvas{display:none}}
.cue-head{display:grid;grid-template-columns:34px minmax(0,1fr) 120px 92px;gap:12px;padding:0 10px 8px;border-bottom:1px solid var(--line);margin-bottom:6px}
.cue-head span{font-size:13px;color:var(--fg3)}
@media (max-width:560px){.cue-head{display:none}}
.rows{display:grid;gap:2px}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)}
.row:last-child{border-bottom:0}
.row .t{font-weight:600}
.row .t small{display:block;font-weight:400;font-size:13px;color:var(--fg2)}
.switch{width:46px;height:26px;border-radius:13px;background:var(--s3);border:1px solid var(--line2);position:relative;cursor:pointer;flex:none}
.switch::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:var(--fg2);transition:left .15s}
.switch[aria-checked="true"]{background:var(--live-soft);border-color:rgba(61,213,152,.55)}
.switch[aria-checked="true"]::after{left:23px;background:var(--live)}
.cd{display:grid;grid-template-columns:repeat(25,1fr);gap:3px;margin-top:8px}
.cd i{height:10px;border-radius:2px;background:var(--s3)}
.cd i.on{background:var(--accent)}
.dc-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.seg{display:inline-flex;border:1px solid var(--line2);border-radius:8px;overflow:hidden}
.seg button{border:0;background:var(--s2);height:36px;padding:0 14px;font-weight:600;font-size:13px;letter-spacing:.04em;cursor:pointer}
.seg button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink)}
.seg button.live[aria-pressed="true"]{background:var(--live);color:#04140D}
.grid-dc{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(300px,1fr);gap:16px;align-items:start}
@media (max-width:980px){.grid-dc{grid-template-columns:1fr}}
.cells{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
.cellrow{min-width:0}
.cellrow .lab{display:flex;justify-content:space-between;font-size:13px;color:var(--fg2);margin-bottom:6px}
.cellgrid{display:grid;gap:3px;min-width:0}
.cellgrid.r12{grid-template-columns:repeat(12,minmax(0,1fr))}
.cellgrid.r20{grid-template-columns:repeat(20,minmax(0,1fr))}
.runs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.run{min-width:0;display:grid;gap:4px}
.run .rl{font:500 13px var(--f-mono);color:var(--fg3)}
.runs .cellgrid{gap:2px}
@media (max-width:760px){.cellgrid.r20{grid-template-columns:repeat(10,minmax(0,1fr))}.runs{grid-template-columns:minmax(0,1fr);gap:8px}.run{grid-template-columns:48px minmax(0,1fr);align-items:center}.runs .cellgrid{gap:3px}}
.cell{height:30px;border-radius:3px;border:0;padding:0;cursor:pointer;position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.cell.sel{box-shadow:inset 0 0 0 2px var(--accent),0 0 0 1px var(--accent)}
.selbar{display:flex;gap:6px;flex-wrap:wrap}
.selbar .btn{min-height:32px}
.gels{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.gel{border:0;background:none;padding:0;cursor:pointer;display:grid;gap:4px;min-width:0}
.gel i{display:block;aspect-ratio:1.4;border-radius:6px;border:1px solid rgba(255,255,255,.12)}
.gel span{font-size:13px;color:var(--fg3);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gels{row-gap:10px}
.picker{display:grid;gap:10px}
.hue{height:28px;border-radius:6px;background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);position:relative;cursor:pointer;touch-action:none}
.hue i,.satv i{position:absolute;top:-3px;width:8px;height:34px;border-radius:3px;border:2px solid #fff;box-shadow:0 0 0 1px #000;transform:translateX(-50%);pointer-events:none}
.swatch-now{display:flex;align-items:center;gap:12px}
.swatch-now i{width:44px;height:44px;border-radius:8px;border:1px solid rgba(255,255,255,.15)}
.fxgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.fxgrid .btn{min-height:38px;font-size:13px}
.pals{display:grid;gap:6px}
.pal{display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:10px;align-items:center;padding:6px 8px;border-radius:7px;border:1px solid var(--line);background:var(--s2);cursor:pointer;text-align:left}
.pal:hover{border-color:var(--line2)}
.pal span{font-size:14px;font-weight:600}
.pal i{height:14px;border-radius:3px}
.sub{font-size:13px;color:var(--fg2);margin:16px 0 8px;display:flex;justify-content:space-between}
.sub b{font-family:var(--f-head);font-stretch:87%;letter-spacing:.1em;text-transform:uppercase;color:var(--fg3);font-size:13px}
.savebox{display:flex;gap:8px}
.savebox input{flex:1;min-width:0;height:44px;border-radius:8px;border:1px solid var(--line2);background:var(--bg);color:var(--fg);padding:0 12px;font:inherit}
.toast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:var(--s3);border:1px solid var(--line2);padding:10px 16px;border-radius:8px;font-size:14px;z-index:50;opacity:0;transition:opacity .2s;pointer-events:none;max-width:calc(100% - 32px)}
.toast.on{opacity:1}
.grid-auto{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}
@media (max-width:980px){.grid-auto{grid-template-columns:1fr}}
.stack{display:grid;gap:6px;counter-reset:s}
.lvl{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px;border-radius:8px;background:var(--s2);border:1px solid var(--line)}
.lvl .k{width:30px;height:30px;border-radius:7px;display:grid;place-items:center;font:600 13px var(--f-mono);background:var(--s3);color:var(--fg2)}
.lvl.safe .k{background:var(--alert-soft);color:var(--alert)}
.lvl .t{font-weight:600}
.lvl .t small{display:block;font-weight:400;font-size:13px;color:var(--fg2)}
.lvl .st{font-size:13px;color:var(--fg3);text-align:right}
.lvl.win{border-color:rgba(244,166,42,.5);background:var(--accent-soft)}
.lvl.win .st{color:var(--accent);font-weight:600}
.tl{position:relative;height:66px;margin-top:8px}
.tl .band{position:absolute;top:14px;height:26px;border-radius:5px;display:flex;align-items:center;padding:0 8px;font-size:13px;font-weight:600;overflow:hidden;white-space:nowrap}
.tl .ticks{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;font:500 13px var(--f-mono);color:var(--fg3)}
.tl .nowl{position:absolute;top:6px;bottom:22px;width:2px;background:var(--fg)}
.builder{display:grid;gap:12px}
.field{display:grid;gap:6px}
.field>span{font-size:13px;color:var(--fg2)}
select,.field input{height:44px;border-radius:8px;border:1px solid var(--line2);background:var(--bg);color:var(--fg);padding:0 12px;font:inherit;width:100%}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sentence{padding:14px;border-radius:8px;background:var(--bg);border:1px dashed var(--line2);font-size:15px;line-height:1.5}
.sentence b{color:var(--accent);font-weight:600}
.guards{display:flex;gap:6px;flex-wrap:wrap}
.guards span{font-size:13px;padding:4px 10px;border-radius:12px;background:var(--s3);color:var(--fg2)}
.mine{display:grid;gap:6px}
.auto{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px;border-radius:8px;border:1px solid var(--line);background:var(--s2)}
.auto .t{font-weight:600}
.auto .t small{display:block;font-weight:400;font-size:13px;color:var(--fg2)}
.tag{font-size:13px;padding:2px 8px;border-radius:10px;border:1px solid var(--line2);color:var(--fg3);margin-left:6px;font-weight:500}
.grid-sys{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
@media (max-width:980px){.grid-sys{grid-template-columns:1fr}}
.dev h3{font-size:19px;font-weight:700}
.dev .model{font:500 13px var(--f-mono);color:var(--fg3);margin-top:2px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;margin-top:14px;font-size:14px}
.kv dt{color:var(--fg3)}
.kv dd{margin:0;text-align:right;font-family:var(--f-mono);font-size:14px}
.kv dd.warn{color:var(--accent)}
.devstrip{margin-top:14px;height:18px;border-radius:3px;width:100%;background:#05070a;display:block}
.rules{display:grid;gap:8px;font-size:14px;color:var(--fg2)}
.rules li{margin-left:18px}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
:host{display:block;
  --bg:#090B0E; --s1:#101318; --s2:#161A20; --s3:#1D222A; --line:#252B34; --line2:#313946;
  --fg:#E9ECF0; --fg2:#A6AFBB; --fg3:#737D8A;
  --accent:#F4A62A; --accent-ink:#1B1204; --accent-soft:rgba(244,166,42,.14);
  --live:#3DD598; --live-soft:rgba(61,213,152,.13); --alert:#FF5C61; --alert-soft:rgba(255,92,97,.14); --info:#72B6FF;
  --f-ui:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;
  --f-head:"Archivo","Inter",system-ui,sans-serif;
  --f-mono:"IBM Plex Mono",ui-monospace,"SFMono-Regular",Menlo,monospace;
  --r:10px; color-scheme:dark}
.app{background:var(--bg);color:var(--fg);font:15px/1.45 var(--f-ui);-webkit-font-smoothing:antialiased;min-height:calc(100vh - var(--header-height,56px));text-align:left}
.bar{position:static;background:var(--bg);backdrop-filter:none}
.barin{display:flex;align-items:center;gap:18px;padding-block:12px;flex-wrap:wrap}
.main{padding-block:16px 48px}
.page{display:grid;gap:16px}
.col{display:grid;gap:16px;align-content:start;min-width:0}
.chip .cn{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.master input{width:120px}
.master b{width:44px;font:500 15px var(--f-mono)}
.blackout[aria-pressed="true"]{border-color:var(--alert);color:var(--alert)}
.banner{background:var(--accent-soft);border:1px solid rgba(244,166,42,.45);color:#F4C98A;border-radius:8px;padding:10px 14px;font-size:14px;margin-bottom:16px}
.pill{font-size:13px;padding:4px 10px;border-radius:12px;background:var(--s3);color:var(--fg2);white-space:nowrap}
.pill.ok{background:var(--live-soft);color:var(--live)}
.pill.red{background:var(--alert-soft);color:var(--alert)}
.btn:disabled{opacity:.45;cursor:default}
.switch:disabled{opacity:.45}
.np-next canvas,#np-next-c{width:110px;height:16px;border-radius:3px;background:#05070a;image-rendering:pixelated;flex:none}
.nx{font-weight:600;margin-top:4px}
.mast.one{grid-template-columns:1fr}
.mast.three{grid-template-columns:repeat(3,minmax(0,1fr))}
@media (max-width:480px){.mast.three{grid-template-columns:1fr}}
.tonight{margin-top:14px}
.strip canvas,.cue canvas,.devstrip{image-rendering:pixelated}
.tools{padding:12px 16px}
.help{font-size:13px;color:var(--fg2);flex:1;min-width:200px}
.mt8{margin-top:8px}.mt12{margin-top:12px}.nomt{margin-top:0!important}
.small{font-size:13px;margin-top:10px}
.b6{font-weight:600}.dim13{font-size:13px;color:var(--fg3)}
.inl{display:inline-block;vertical-align:middle;margin-right:6px}
.lk{display:grid;gap:6px}
.del{min-height:34px;border-radius:7px;border:1px solid var(--line2);background:transparent;color:var(--fg2);font-size:13px;font-weight:600;cursor:pointer}
.del.arm{border-color:var(--alert);color:var(--alert);background:var(--alert-soft)}
.auto .acts{display:flex;gap:10px;align-items:center}
.auto .del{padding:0 10px}
.stage.sm{margin:12px 0 0}
.field input[type=time]{color-scheme:dark}
select optgroup{color:var(--fg3)}
.secw{display:grid;gap:8px}
.secw .hold{margin-top:2px}
.hold.rearm{border-style:dashed;color:var(--fg2)}`;

/* ---------- the card ---------- */
class LightShowStudioCard extends HTMLElement {
  setConfig(cfg) { this._cfg = Object.assign({ page: 'live' }, cfg || {}); this._page = this._cfg.page; if (this._built) { this._built = false; this._build(); } }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: 'full' }; }
  set hass(h) { const first = !this._hass; this._hass = h; if (!this._built && this.isConnected) this._build(); if (first || this._dirtyStates(h)) this._slow(true); }
  connectedCallback() { if (!this._built && this._hass) this._build(); this._run = true; requestAnimationFrame(this._loop.bind(this)); }
  disconnectedCallback() { this._run = false; if (this._walkT) { clearInterval(this._walkT); this._walkT = null; } }
  _dirtyStates(h) { const keys = this._watch || []; let d = false; const sig = keys.map(k => { const s = h.states[k]; return s ? s.last_updated : '-'; }).join('|'); if (sig !== this._sig) { d = true; this._sig = sig; } return d; }

  /* ---- helpers ---- */
  st(id) { return this._hass && this._hass.states[id]; }
  sv(id) { const s = this.st(id); return s ? s.state : undefined; }
  on(id) { return this.sv(id) === 'on'; }
  call(d, s, data) { return this._hass.callService(d, s, data).catch(e => this.toast('Home Assistant said no: ' + (e && e.message ? e.message : e))); }
  pub(topic, payload) { return this.call('mqtt', 'publish', { topic: PFX + '/' + topic, payload: typeof payload === 'string' ? payload : JSON.stringify(payload) }); }
  $(s) { return this.shadowRoot.querySelector(s); }
  $$(s) { return [...this.shadowRoot.querySelectorAll(s)]; }
  toast(m) { const t = this.$('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(this._tk); this._tk = setTimeout(() => t.classList.remove('on'), 2600); }
  setP(r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
  has040() { return !!eLook(this._hass); }
  mode() { return this.sv(E.mode) || 'unknown'; }
  savedLooks() { const id = eLooks(this._hass), s = id && this.st(id); const arr = s && s.attributes && Array.isArray(s.attributes.looks) ? s.attributes.looks : []; return arr.map(lookFromJson).filter(l => validD(l.d)); }
  rotation() { const r = []; ACT_NAMES.forEach((_, k) => { if (this.on(inShowId(k))) r.push(k); }); return r; }
  engineUp() { const s = this.st(E.run); return s && !['unavailable', 'unknown'].includes(s.state); }

  /* what the house is showing now (drawn from engine state, same math as the engine) */
  frameNow(now) {
    const m = this.mode(), bri = (+this.sv(E.bri) || 100) / 100;
    if (this._walk) return { f: this._walk.frame, mode: 'POD CHECK', name: this._walk.label };
    const a = this.sv(E.alert);
    if (m === 'alert' && a && a !== 'Off') return { f: alertFrame(a, now), mode: 'ALERT', name: a === 'SOS' ? 'SOS signal' : 'Police lights' };
    if (m === 'design') {
      if (this._page === 'design' && this._live && this._D) return { f: scaleF(runDesign(this._D, this._fx, this._speed, this._depth, this._dir, now), bri), mode: 'DESIGN', name: 'Design Center' };
      const id = eDesign(this._hass), s = id && this.st(id), j = s && s.attributes;
      if (j && j.roof) { const L = lookFromJson(j); if (validD(L.d)) return { f: scaleF(runDesign(L.d, L.fx, L.speed, L.depth, L.dir, now), bri), mode: 'DESIGN', name: 'Design Center' }; }
      return { f: fill(sc(WRM, bri)), mode: 'DESIGN', name: 'Design Center' };
    }
    if (m === 'look') {
      const id = eLook(this._hass), nm = id && this.sv(id), L = this.savedLooks().find(l => l.name === nm);
      if (L) return { f: scaleF(runDesign(L.d, L.fx, L.speed, L.depth, L.dir, now), bri), mode: 'LOOK', name: L.name };
      return { f: fill(sc(WRM, bri)), mode: 'LOOK', name: nm || 'Look' };
    }
    if (m === 'show' || m === 'hold') {
      const k = ACT_NAMES.indexOf(this.sv(E.np));
      if (k >= 0) return { f: runAct(k, now, bri), mode: m === 'hold' ? 'HOLD' : 'SHOW', name: ACT_NAMES[k] };
    }
    // engine idle: show what Home Assistant says each light is doing (a scene's motion can't be seen from here)
    const lc = (id) => { const s = this.st(id); if (!s || s.state !== 'on') return BLK; const b = (s.attributes.brightness ?? 255) / 255, c = s.attributes.rgb_color || [255, 180, 110]; return sc(c, b); };
    const o = { roof: Array(60).fill(lc(E.roofL)), garage: Array(20).fill(lc(E.garL)), porch: Array(12).fill(lc(E.porchL)) };
    const anyOn = LIGHTS3.some(id => this.on(id));
    const fx = this.st(E.roofL) && this.st(E.roofL).attributes.effect;
    return { f: o, mode: anyOn ? 'AUTOPILOT' : 'OFF', name: anyOn ? (fx ? fx : 'Steady') : 'Lights off' };
  }

  /* ---------- build ---------- */
  _build() {
    if (!this._hass || this._built) return;
    this._built = true;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const p = this._page;
    const pages = { live: this._tplLive, lineup: this._tplLineup, design: this._tplDesign, auto: this._tplAuto, system: this._tplSystem };
    const tpl = (pages[p] || pages.live).call(this);
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="app">${this._tplBar()}<div class="wrap main">${this.has040() || p === 'live' || p === 'lineup' || p === 'auto' ? '' : `<div class="banner">Design Center tools need Show Engine 0.4.0. They stay read-only until the update is installed.</div>`}${tpl}</div><div class="toast" id="toast" role="status"></div></div>`;
    this._watch = [E.run, E.act, E.alert, E.bri, E.mins, E.cd, E.np, E.mode, E.hb, E.nights, E.stopped, E.sos, E.police, E.sec, E.secLast, E.ap, E.ovr, E.plan, E.peak, E.late, E.dim, E.rHol, E.rEv, E.rWx, E.rSea, E.nws, E.roofL, E.garL, E.porchL, eLook(this._hass), eLooks(this._hass), eDesign(this._hass), ...ACT_NAMES.map((_, k) => inShowId(k))].filter(Boolean);
    this._wireBar();
    ({ live: this._wireLive, lineup: this._wireLineup, design: this._wireDesign, auto: this._wireAuto, system: this._wireSystem }[p] || this._wireLive).call(this);
    this.$$('input[type=range]').forEach(r => this.setP(r));
    this._sig = null; this._slow(true);
  }

  _tplBar() {
    return `<div class="bar"><div class="wrap barin">
      <div class="status" id="status"></div>
      <div class="master"><label for="m-master">Master</label><input type="range" id="m-master" min="5" max="100" step="5" value="100"><b class="mono" id="m-master-v">--</b>
      <button class="blackout" id="blackout" type="button" aria-pressed="false">BLACKOUT</button></div></div></div>`;
  }
  _wireBar() {
    const m = this.$('#m-master');
    m.oninput = () => { this.$('#m-master-v').textContent = m.value + '%'; this.setP(m); this._masterHold = Date.now(); };
    m.onchange = () => { this.call('number', 'set_value', { entity_id: E.bri, value: +m.value }); this._masterHold = Date.now(); };
    this.$('#blackout').onclick = () => this._blackout();
  }
  isBlackout() { return LIGHTS3.every(id => this.sv(id) === 'off') && this.on(E.stopped) && this.on(E.ovr); }
  async _blackout() {
    if (this.isBlackout()) {
      await this.call('input_boolean', 'turn_off', { entity_id: [E.stopped, E.ovr] });
      await this.call('input_text', 'set_value', { entity_id: E.last, value: 'idle' });
      await this.call('automation', 'trigger', { entity_id: E.autopilot });
      this.toast('Lights handed back to Autopilot. The show comes back within 5 minutes if it is show time.');
      return;
    }
    if (this.on(E.sos) || this.on(E.police) || this.on(E.sec)) { this.toast('A safety pattern is running. Stop it first.'); return; }
    if (this.has040()) { await this.pub('design/clear', 'clear'); await this.pub('look/set', 'Off'); }
    await this.call('input_boolean', 'turn_on', { entity_id: [E.stopped, E.ovr] });
    await this.call('light', 'turn_off', { entity_id: LIGHTS3 });
    this.toast('Blackout: Govee lights off, show stopped tonight, Autopilot paused until sunrise. Tap again to undo.');
  }
  _renderBar(fr) {
    const sos = this.on(E.sos), pol = this.on(E.police), sec = this.on(E.sec);
    const safe = sos ? 'SOS on' : pol ? 'Police on' : sec ? 'Floodlight on' : 'Clear';
    const apOn = this.on(E.ap), ovr = this.on(E.ovr);
    const modeTxt = { SHOW: 'Show', HOLD: 'Holding', LOOK: 'Look', DESIGN: 'Design live', ALERT: 'Alert', 'POD CHECK': 'Pod check', AUTOPILOT: 'Autopilot', OFF: 'Off' }[fr.mode] || fr.mode;
    const up = this.engineUp();
    this.$('#status').innerHTML = `<span class="chip"><span class="dot ${fr.mode === 'ALERT' ? 'red' : fr.mode === 'OFF' ? '' : 'live'}"></span><b>${modeTxt}</b><span class="cn">${esc(fr.name)}</span></span>`
      + `<span class="chip"><span class="dot ${apOn && !ovr ? 'amber' : ''}"></span>Autopilot <b>${!apOn ? 'Off' : ovr ? 'Paused' : 'Armed'}</b></span>`
      + `<span class="chip"><span class="dot ${safe === 'Clear' ? 'live' : 'red'}"></span>Safety <b>${safe}</b></span>`
      + (up ? '' : `<span class="chip"><span class="dot red"></span>Engine <b>Offline</b></span>`);
    const m = this.$('#m-master');
    if (!this._masterHold || Date.now() - this._masterHold > 4000) { const v = +this.sv(E.bri); if (!isNaN(v)) { m.value = v; this.$('#m-master-v').textContent = v + '%'; this.setP(m); } else this.$('#m-master-v').textContent = '--'; }
    const b = this.$('#blackout'), bo = this.isBlackout(); b.setAttribute('aria-pressed', bo); b.textContent = bo ? 'RESTORE' : 'BLACKOUT';
  }

  /* ================= LIVE ================= */
  _tplLive() {
    return `<section class="page">
    <div class="grid-live">
      <div class="panel">
        <header><h2>Stage</h2><span class="aside mono">92 pods · drawn from engine state</span></header>
        <div class="stage" id="stage"><img alt="House at night with the outside lights"><canvas width="1000" height="666"></canvas>
          <div class="hud"><span>OUTPUT <b id="hud-mode">--</b></span><span id="hud-act">--</span></div></div>
        <div class="strips">${[['roof', 'Roofline', 60], ['garage', 'Garage door', 20], ['porch', 'Front porch', 12]].map(([k, n, c]) => `<div class="strip"><span class="nm">${n}</span><canvas data-s="${k}" width="${c}" height="1"></canvas><span class="ct">${c}</span></div>`).join('')}</div>
      </div>
      <div class="panel">
        <header><h2>Now playing</h2><span class="aside" id="np-pos">--</span></header>
        <div class="np-name" id="np-name">--</div>
        <div class="np-sub" id="np-sub">--</div>
        <div class="prog"><i id="np-bar" style="width:0"></i></div>
        <div class="np-row"><span class="mono" id="np-el">--</span><span class="mono" id="np-left"></span></div>
        <div class="np-next"><div><div class="eyebrow">Next</div><div class="nx" id="np-next">--</div></div><canvas id="np-next-c" width="92" height="1"></canvas></div>
        <div class="btns">
          <button class="btn" type="button" id="b-hold">Hold this act</button>
          <button class="btn" type="button" id="b-skip">Skip</button>
          <button class="btn" type="button" id="b-restart">Start over</button>
          <button class="btn" type="button" id="b-stop">Stop tonight</button>
        </div>
        <div class="mast one">
          <div class="fader"><div class="top"><span>Each act</span><b id="f-len-v">--</b></div><input type="range" id="f-len" min="1" max="20" step="1" value="4" aria-label="Minutes per act"></div>
        </div>
        <div class="np-row tonight"><span id="tonight">--</span></div>
      </div>
    </div>
    <div class="panel">
      <header><h2>Safety</h2><span class="aside">Always wins over shows, looks and automations</span></header>
      <div class="safety">
        <div class="sf" id="sf-flood"><div class="h"><span class="dot" id="fl-dot"></span>Security floodlight</div><div class="d" id="fl-d">--</div><div class="d mono" id="fl-last">--</div><button class="hold foot" type="button" data-arm="${E.secArm}"><i></i><span>Hold to turn off</span></button></div>
        <div class="sf" id="sf-sos"><div class="h"><span class="dot"></span>SOS signal</div><div class="d">Flashes S O S in Morse on every outside light. Stops by itself after 30 min.</div><button class="hold" type="button" data-b="${E.sos}"><i></i><span>Hold to start</span></button></div>
        <div class="sf" id="sf-police"><div class="h"><span class="dot"></span>Police lights</div><div class="d">Red and blue flashes to guide responders to the house. Stops after 30 min.</div><button class="hold" type="button" data-b="${E.police}"><i></i><span>Hold to start</span></button></div>
        <div class="sf" id="sf-smoke"><div class="h"><span class="dot" id="sm-dot"></span>Smoke and CO</div><div class="d" id="sm-d">--</div><div class="d foot">Not linked to the lights.</div></div>
      </div>
    </div>
    <div class="panel">
      <header><h2>Quick looks</h2><span class="aside">Tap to play · tap again for the show</span></header>
      <div class="looks" id="looks"></div>
    </div></section>`;
  }
  _wireLive() {
    this._stage = new Stage(this.$('#stage'));
    const fl = this.$('#f-len');
    fl.oninput = () => { this.$('#f-len-v').textContent = fl.value + ' min'; this.setP(fl); this._lenHold = Date.now(); };
    fl.onchange = () => { this.call('number', 'set_value', { entity_id: E.mins, value: +fl.value }); this._lenHold = Date.now(); };
    this.$('#b-hold').onclick = () => {
      const m = this.mode();
      if (m === 'design') { this.pub('design/clear', 'clear'); this.toast('Live design ended'); return; }
      if (m === 'look') { this.pub('look/set', 'Off'); this.toast(this.on(E.run) ? 'Back to the show' : 'Look ended · back to Autopilot'); this._handBack(); return; }
      if (!this.on(E.run)) { this._startShow(); return; }
      if (m === 'hold') { this.call('select', 'select_option', { entity_id: E.act, option: 'Show rotation' }); this.toast('Show resumed'); }
      else { const n = this.sv(E.np); if (ACT_NAMES.includes(n)) { this.call('select', 'select_option', { entity_id: E.act, option: n }); this.toast('Holding ' + n); } }
    };
    this.$('#b-skip').onclick = () => { this.call('button', 'press', { entity_id: E.skip }); this.toast('Skipped'); };
    this.$('#b-restart').onclick = () => { this.call('button', 'press', { entity_id: E.over }); this.toast('Lineup started over'); };
    this.$('#b-stop').onclick = () => {
      if (this.on(E.stopped)) { this.call('input_boolean', 'turn_off', { entity_id: E.stopped }); this.toast('Shows are back on. In show hours it starts within 5 minutes.'); }
      else { this.call('input_boolean', 'turn_on', { entity_id: E.stopped }); this.toast('Show stopped until sunset tomorrow. Autopilot takes over.'); }
    };
    this._wireHolds(); this._wireArm();
    this._renderLooks();
  }
  async _startShow() {
    if (this.on(E.sos) || this.on(E.police)) { this.toast('A safety pattern is running.'); return; }
    await this.call('light', 'turn_on', { entity_id: LIGHTS3, brightness_pct: 100 });
    setTimeout(() => this.call('switch', 'turn_on', { entity_id: E.run }), 2000);
    this.toast('Show starting. Outside show hours it plays until you stop it.');
  }
  _handBack() {
    setTimeout(() => {
      if (this.on(E.run)) return;
      this.call('input_text', 'set_value', { entity_id: E.last, value: 'idle' }).then(() => this.call('automation', 'trigger', { entity_id: E.autopilot }));
    }, 1500);
  }
  _wireHolds() {
    this.$$('.hold[data-b]').forEach(b => {
      let tm, st; const fillEl = b.querySelector('i'); const id = b.dataset.b;
      const down = (e) => { e.preventDefault(); if (this.on(id)) { this.call('input_boolean', 'turn_off', { entity_id: id }); this.toast('Stopping · lights go back to how they were'); return; } st = performance.now(); const f = () => { const p = Math.min(1, (performance.now() - st) / 1200); fillEl.style.width = p * 100 + '%'; if (p >= 1) { fillEl.style.width = 0; this.call('input_boolean', 'turn_on', { entity_id: id }); this.toast((id === E.sos ? 'SOS' : 'Police lights') + ' started · stops by itself in 30 min'); return; } tm = requestAnimationFrame(f); }; tm = requestAnimationFrame(f); };
      const up = () => { cancelAnimationFrame(tm); fillEl.style.width = 0; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.call('input_boolean', this.on(id) ? 'turn_off' : 'turn_on', { entity_id: id }); } });
    });
  }
  /* Security floodlight off switch: hold 1.2 s to switch it off (it stays off), tap to arm it again (Jason 2026-12-08). */
  _wireArm() {
    this.$$('.hold[data-arm]').forEach(b => {
      let tm, st; const fillEl = b.querySelector('i'); const id = b.dataset.arm;
      const armMsg = () => this.toast('Floodlight armed ' + this._secWin());
      const off = () => { const was = this.on(E.sec); this.call('input_boolean', 'turn_off', { entity_id: id }); this.toast(was ? 'Floodlight off. Lights go back to how they were, and it stays off until you turn it back on.' : 'Floodlight off. It stays off until you turn it back on.'); };
      const down = (e) => { e.preventDefault(); if (!this.st(id)) { this.toast('Floodlight switch not found in Home Assistant'); return; } if (!this.on(id)) { this.call('input_boolean', 'turn_on', { entity_id: id }); armMsg(); return; } st = performance.now(); const f = () => { const p = Math.min(1, (performance.now() - st) / 1200); fillEl.style.width = p * 100 + '%'; if (p >= 1) { fillEl.style.width = 0; off(); return; } tm = requestAnimationFrame(f); }; tm = requestAnimationFrame(f); };
      const up = () => { cancelAnimationFrame(tm); fillEl.style.width = 0; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (this.on(id)) off(); else { this.call('input_boolean', 'turn_on', { entity_id: id }); armMsg(); } } });
    });
  }
  _secArmed() { return !this.st(E.secArm) || this.on(E.secArm); }
  _tTxt(v, dflt) { if (!v || !/^\d/.test(v)) return dflt; const [h, mi] = v.split(':').map(Number); return `${h % 12 || 12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
  _secWin() { return `${this._tTxt(this.sv(E.secStart), this._dimTxt())} to ${this._tTxt(this.sv(E.secEnd), 'sunrise')}`; }
  _syncArm() {
    const armed = this._secArmed();
    this.$$('.hold[data-arm]').forEach(b => { const sp = b.querySelector('span'), t = armed ? 'Hold to turn off' : 'Tap to turn back on'; if (sp.textContent !== t) sp.textContent = t; b.classList.toggle('rearm', !armed); b.setAttribute('aria-label', armed ? 'Security floodlight armed. Hold to turn it off.' : 'Security floodlight off. Tap to arm it.'); });
    return { armed };
  }
  favs() { const raw = (this.sv(E.fav) || '').split('|').map(s => s.trim()).filter(Boolean); const out = []; for (const n of raw) { const p = PAL.find(q => q[0] === n); if (p) out.push({ name: p[0], pal: p[1] }); } return out.length ? out : ['Aurora', 'Sunset', 'Candlelight', 'Game Day', 'Fireworks', 'Fall'].map(n => ({ name: n, pal: PAL.find(p => p[0] === n)[1] })); }
  _lookCard(name, cols, sub, attrs) {
    const lookId = eLook(this._hass), cur = this.mode() === 'look' && lookId && this.sv(lookId) === name;
    return `<button class="look" type="button" ${attrs} aria-pressed="${!!cur}"><span class="sw" style="background:${grad(cols)}"></span><span class="lb"><span>${esc(name)}</span><em>${esc(sub)}</em></span></button>`;
  }
  _renderLooks() {
    const box = this.$('#looks'); if (!box) return;
    const saved = this.savedLooks(), favs = this.favs();
    const savedNames = new Set(saved.map(l => l.name));
    const colsOf = (L) => [...new Set([...L.d.roof.filter((_, k) => k % 6 === 0), ...L.d.porch].map(toHex))].slice(0, 6);
    const sig = saved.map(l => l.name).join('|') + '#' + (eLook(this._hass) ? this.sv(eLook(this._hass)) : '') + this.mode();
    if (sig === this._looksSig) return; this._looksSig = sig;
    box.innerHTML = favs.filter(f => !savedNames.has(f.name)).map(f => this._lookCard(f.name, f.pal.split(',').map(h => '#' + h), 'Palette', `data-fav="${esc(f.name)}"`)).join('')
      + saved.map(L => this._lookCard(L.name, colsOf(L), L.fx, `data-look="${esc(L.name)}"`)).join('');
    box.querySelectorAll('.look').forEach(b => b.onclick = () => this._playLook(b.dataset.look || b.dataset.fav, b.dataset.fav));
  }
  async _playLook(name, favName) {
    if (!this.has040()) { this.toast('Quick looks need Show Engine 0.4.0.'); return; }
    if (this.on(E.sos) || this.on(E.police) || this.on(E.sec)) { this.toast('A safety pattern owns the lights right now.'); return; }
    const lookId = eLook(this._hass);
    if (this.mode() === 'look' && this.sv(lookId) === name) { await this.pub('look/set', 'Off'); this.toast(this.on(E.run) ? 'Back to the show' : 'Look ended · back to Autopilot'); this._handBack(); return; }
    if (favName && !this.savedLooks().some(l => l.name === name)) {
      const p = PAL.find(q => q[0] === favName); const L = palDesign(p[1]);
      await this.pub('looks/save', { name, fx: L.fx, speed: L.speed, depth: L.depth, dir: L.dir, roof: L.d.roof.map(hex6), garage: L.d.garage.map(hex6), porch: L.d.porch.map(hex6) });
      await new Promise(r => setTimeout(r, 700));
    }
    if (!this.on(E.run)) await this.call('light', 'turn_on', { entity_id: LIGHTS3, brightness_pct: 100 });
    await this.pub('look/set', name);
    this.toast(name + ' is on the house. Tap it again for the show.');
  }
  _slowLive(fr, now) {
    const m = this.mode(), run = this.on(E.run), rot = this.rotation();
    const np = this.st(E.np), nm = np ? np.state : '--', k = ACT_NAMES.indexOf(nm);
    const len = (+this.sv(E.mins) || 4) * 60, el = np ? (Date.now() - new Date(np.last_changed).getTime()) / 1000 : 0;
    const set = (id, v) => { const e = this.$(id); if (e && e.textContent !== v) e.textContent = v; };
    let name = fr.name, sub = '', pos = '', left = '', bar = 0, elT = '';
    if (m === 'look') { sub = 'Your look · tap Back to show to end it'; pos = 'Look'; bar = 100; }
    else if (m === 'design') { sub = 'Live from the Design Center · ends 30 min after the last change'; pos = 'Design'; bar = 100; }
    else if (m === 'alert') { sub = 'Safety pattern · stops by itself after 30 min'; pos = 'Alert'; bar = 100; }
    else if (k >= 0 && (m === 'show' || m === 'hold')) { sub = m === 'hold' ? 'Holding this act · tap Resume for the lineup' : ACTS[k][2]; const p = rot.indexOf(k); pos = p >= 0 ? `Act ${p + 1} of ${rot.length}` : 'Act'; bar = m === 'hold' ? 100 : Math.min(100, el / len * 100); elT = fmt(el); left = m === 'hold' ? 'held' : fmt(len - el) + ' left'; }
    else { sub = run ? 'Starting…' : (this.on(E.stopped) ? 'Stopped tonight · Autopilot has the lights' : 'No show playing · Autopilot has the lights'); pos = run ? '' : 'Idle'; }
    set('#np-name', name); set('#np-sub', sub); set('#np-pos', pos); set('#np-el', elT); set('#np-left', left);
    this.$('#np-bar').style.width = bar + '%';
    const nx = k >= 0 ? (rot.filter(i => i > k)[0] ?? rot[0]) : rot[0];
    set('#np-next', nx !== undefined ? ACT_NAMES[nx] : '--');
    if (nx !== undefined) { const f = runAct(nx, now, 1); drawStrip(this.$('#np-next-c'), [...f.porch, ...f.garage, ...f.roof]); }
    const hb = this.$('#b-hold');
    const lbl = m === 'design' ? 'End live design' : m === 'look' ? 'Back to show' : !run ? 'Start show' : m === 'hold' ? 'Resume show' : 'Hold this act';
    set('#b-hold', lbl); hb.setAttribute('aria-pressed', m === 'hold' || m === 'look' || m === 'design');
    this.$('#b-skip').disabled = !run; this.$('#b-restart').disabled = !run;
    set('#b-stop', this.on(E.stopped) ? 'Shows back on' : 'Stop tonight');
    this.$('#b-stop').setAttribute('aria-pressed', this.on(E.stopped));
    const fl = this.$('#f-len'); if (!this._lenHold || Date.now() - this._lenHold > 4000) { const v = +this.sv(E.mins); if (!isNaN(v)) { fl.value = v; set('#f-len-v', v + ' min'); this.setP(fl); } }
    set('#tonight', this._tonightLine());
    // safety cards
    const sec = this.on(E.sec), floodOn = this.on(E.flood), armed = this._syncArm().armed;
    this.$('#fl-dot').className = 'dot ' + (sec ? 'red' : floodOn && armed ? 'live' : '');
    this.$('#sf-flood').classList.toggle('active', sec);
    set('#fl-d', sec ? 'On now: every outside light at full white. Back to normal 5 min after the last detection.' : !floodOn ? 'Its automation is switched off in Settings.' : !armed ? 'Switched off. It will not come on until you turn it back on.' : `Armed ${this._secWin()} (stops at sunrise if sooner). Person or vehicle on the Front Yard or Lower Deck camera turns every light full white for 5 min.`);
    set('#fl-last', 'Last: ' + (this.sv(E.secLast) || '--'));
    [[E.sos, '#sf-sos'], [E.police, '#sf-police']].forEach(([id, sel]) => { const on = this.on(id), c = this.$(sel); c.classList.toggle('active', on); c.querySelector('.dot').className = 'dot ' + (on ? 'red' : ''); const sp = c.querySelector('.hold span'); const t = on ? 'Tap to stop' : 'Hold to start'; if (sp.textContent !== t) sp.textContent = t; });
    const alarms = E.smoke.filter(([, s, c]) => this.on(s) || this.on(c)).map(a => a[0]);
    const ppm = this.sv(E.coPpm), ppmOk = ppm !== undefined && !isNaN(+ppm);
        this.$('#sm-dot').className = 'dot ' + (alarms.length || (ppmOk && +ppm >= 35) ? 'red' : 'live');
    set('#sm-d', alarms.length ? 'ALARM: ' + alarms.join(', ') : `Front of house and backyard deck alarms clear${ppmOk ? ` · CO monitor ${Math.round(+ppm)} ppm` : ''}.`);
    this._renderLooks();
  }
  _dimTxt() { const d = this.sv(E.dim); if (!d) return '11:00 PM'; const [h, mi] = d.split(':').map(Number); const hh = h % 12 || 12; return `${hh}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
  _tonightLine() {
    const s = this.st('sun.sun'), ns = s && s.attributes.next_setting;
    const t = ns ? new Date(ns).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '--';
    const plan = (this.sv(E.plan) || '').split('|');
    const late = this.sv(E.late) ? Math.round(+this.sv(E.late)) + '%' : '--';
    const nights = this.on(E.nights);
    return nights ? `Show nights: sunset (${t}) to ${this._dimTxt()}, then ${plan[0] || 'Autopilot'} at ${late}` : `Show nights are off · Autopilot plays ${plan[0] || '--'}`;
  }

  /* ================= LINEUP ================= */
  _tplLineup() {
    return `<section class="page"><div class="grid-lineup">
      <div class="panel">
        <header><h2>Tonight's lineup</h2><span class="aside" id="lu-count">--</span></header>
        <div class="cue-head"><span>#</span><span>Act</span><span>Preview</span><span>In show</span></div>
        <div class="cues" id="cues">${ACTS.map((a, k) => `<div class="cue" data-k="${k}"><span class="n">${String(k + 1).padStart(2, '0')}</span><span class="nm">${esc(a[0])}<small>${esc(a[2])}</small></span><canvas width="92" height="1"></canvas><button class="tog" type="button" aria-pressed="false">--</button></div>`).join('')}</div>
        <div class="np-sub small">Tap an act to hold it on the house. Hold ends with Resume show on the Live page.</div>
      </div>
      <div class="col">
        <div class="panel"><header><h2>Schedule</h2></header><div class="rows">
          <div class="row"><div class="t">Nightly shows<small id="sch-nights">--</small></div><button class="switch" role="switch" data-e="${E.nights}" aria-label="Nightly shows"></button></div>
          <div class="row"><div class="t">Stop tonight only<small>Back on at sunset tomorrow (clears at noon)</small></div><button class="switch" role="switch" data-e="${E.stopped}" aria-label="Stop tonight only"></button></div>
          <div class="row"><div class="t">Weather stop<small id="sch-wx">--</small></div><span class="pill" id="sch-wx-p">--</span></div>
        </div></div>
        <div class="panel"><header><h2>Porch countdown</h2><span class="aside mono" id="cd-left">--</span></header>
          <div class="np-sub nomt" id="cd-text">--</div>
          <div class="cd" id="cd">${Array.from({ length: 25 }, () => '<i></i>').join('')}</div>
          <div class="rows mt8"><div class="row"><div class="t">Porch countdown<small>Dec 1 to 25, opens each act</small></div><button class="switch" role="switch" data-e="${E.cd}" aria-label="Porch countdown"></button></div></div>
        </div>
      </div></div></section>`;
  }
  _wireLineup() {
    this.$$('#cues .tog').forEach(b => b.onclick = (e) => { e.stopPropagation(); const k = +b.closest('.cue').dataset.k, id = inShowId(k); const on = this.on(id); if (on && this.rotation().length <= 1) { this.toast('Keep at least one act in the show'); return; } this.call('switch', on ? 'turn_off' : 'turn_on', { entity_id: id }); });
    this.$$('#cues .cue').forEach(c => c.onclick = () => { const k = +c.dataset.k; if (!this.on(E.run)) { this.toast('No show playing. Start one on the Live page.'); return; } if (this.mode() === 'look') this.pub('look/set', 'Off'); this.call('select', 'select_option', { entity_id: E.act, option: ACT_NAMES[k] }); this.toast('Holding ' + ACT_NAMES[k]); });
    this._wireSwitches();
  }
  _wireSwitches() { this.$$('.switch[data-e]').forEach(s => s.onclick = () => { const id = s.dataset.e, d = id.split('.')[0]; this.call(d === 'automation' ? 'automation' : d, this.on(id) ? 'turn_off' : 'turn_on', { entity_id: id }); }); }
  _syncSwitches() { this.$$('.switch[data-e]').forEach(s => { const st = this.st(s.dataset.e); s.setAttribute('aria-checked', !!st && st.state === 'on'); s.disabled = !st || st.state === 'unavailable'; }); }
  _slowLineup(fr, now) {
    const rot = this.rotation(), len = +this.sv(E.mins) || 4, cur = ACT_NAMES.indexOf(this.sv(E.np)), m = this.mode();
    this.$('#lu-count').textContent = `${rot.length} of 20 in the show · ${rot.length * len} min loop`;
    this.$$('#cues .cue').forEach(c => { const k = +c.dataset.k, on = this.on(inShowId(k)); c.classList.toggle('now', k === cur && (m === 'show' || m === 'hold')); c.classList.toggle('out', !on); const b = c.querySelector('.tog'); b.setAttribute('aria-pressed', on); const t = on ? 'In show' : 'Out'; if (b.textContent !== t) b.textContent = t; const f = runAct(k, now, 1); drawStrip(c.querySelector('canvas'), [...f.porch, ...f.garage, ...f.roof]); });
    this._syncSwitches();
    this.$('#sch-nights').textContent = `Sunset to ${this._dimTxt()}, every night`;
    const wx = this.sv(E.wx) || '--', bad = ['snowy', 'snowy-rainy', 'lightning', 'lightning-rainy', 'pouring'].includes(wx), nws = this.on(E.nws);
    this.$('#sch-wx').textContent = 'Skips snow, storms, downpours and NWS warnings · sky now: ' + wx.replace(/-/g, ' ');
    const p = this.$('#sch-wx-p'); p.textContent = nws ? 'NWS warning' : bad ? 'Skipping' : 'Clear'; p.className = 'pill ' + (nws || bad ? 'red' : 'ok');
    const d = new Date(), dec = d.getMonth() === 11, day = d.getDate();
    const lit = dec && day <= 25 ? day : 0;
    this.$$('#cd i').forEach((i, n) => i.classList.toggle('on', n < lit));
    this.$('#cd-left').textContent = dec && day <= 25 ? `${25 - day} to go` : '--';
    this.$('#cd-text').textContent = dec && day <= 25 ? `Each act opens with the porch pods counting down to Christmas: day ${day} of 25 lit in gold.` : 'Runs Dec 1 to 25.';
  }

  /* ================= DESIGN CENTER ================= */
  _tplDesign() {
    const GELS = [['Red', 'FF0000'], ['Orange', 'FF5A00'], ['Gold', 'FFA01E'], ['Warm', 'FFB46E'], ['White', 'FFFFFF'], ['Ice', '78AAFF'], ['Blue', '0028FF'], ['Teal', '00D2B4'], ['Green', '00A01E'], ['Purple', '9600D2'], ['Pink', 'FF328C'], ['Off', '000000']];
    const btn = (L, n, i) => `<button class="cell" type="button" data-k="${L}:${i}" aria-label="${n} pod ${i + 1}" title="${n} ${i + 1}"></button>`;
    const roof = `<div class="cellrow"><div class="lab"><span>Roofline</span><span class="mono">60</span></div><div class="runs">${[0, 1, 2, 3, 4].map(r => `<div class="run"><span class="rl">Run ${r + 1}</span><div class="cellgrid r12">${Array.from({ length: 12 }, (_, j) => btn('roof', 'Roofline', r * 12 + j)).join('')}</div></div>`).join('')}</div></div>`;
    const rest = [['garage', 'Garage door', 20, 'r20'], ['porch', 'Front porch', 12, 'r12']].map(([L, n, c, cls]) => `<div class="cellrow"><div class="lab"><span>${n}</span><span class="mono">${c}</span></div><div class="cellgrid ${cls}">${Array.from({ length: c }, (_, i) => btn(L, n, i)).join('')}</div></div>`).join('');
    return `<section class="page">
    <div class="panel tools"><div class="dc-tools">
      <div class="seg" role="group" aria-label="Output"><button type="button" id="o-blind" aria-pressed="true">BLIND</button><button type="button" id="o-live" class="live" aria-pressed="false">LIVE</button></div>
      <span class="help" id="o-help">Blind: edit on screen only. The house keeps doing what it was doing.</span>
      <button class="btn sm" type="button" id="d-locate">Locate selected</button>
      <button class="btn sm" type="button" id="d-undo">Undo</button>
      <button class="btn sm" type="button" id="d-clear">Clear all</button>
    </div></div>
    <div class="grid-dc">
      <div class="panel">
        <header><h2>Layout</h2><span class="aside" id="sel-count">Tap pods or drag a box to select</span></header>
        <div class="stage edit" id="stage"><img alt="House layout with every pod selectable"><canvas width="1000" height="666"></canvas><div class="hud"><span id="dc-hud">BLIND</span></div></div>
        <div class="sub"><b>Select</b><span id="sel-n">0 selected</span></div>
        <div class="selbar" id="selbar"></div>
        <div class="sub"><b>Pods</b><span>Roofline in 5 runs of 12, as in the Govee app</span></div>
        <div class="cells" id="cells">${roof}${rest}</div>
      </div>
      <div class="col">
        <div class="panel"><header><h2>Color</h2><span class="aside">Applies to the selection</span></header>
          <div class="picker">
            <div class="swatch-now"><i id="cur-sw"></i><div><div class="b6" id="cur-name">Warm white</div><div class="mono dim13" id="cur-hex">#FFB46E</div></div></div>
            <div class="hue" id="hue"><i></i></div>
            <div class="fader"><div class="top"><span>Saturation</span><b id="sat-v">--</b></div><input type="range" id="sat" min="0" max="100" value="57" aria-label="Saturation"></div>
            <div class="fader"><div class="top"><span>Level</span><b id="lvl-v">--</b></div><input type="range" id="lvl" min="0" max="100" value="100" aria-label="Level"></div>
          </div>
          <div class="sub"><b>Gels</b></div>
          <div class="gels" id="gels">${GELS.map(([n, h]) => `<button class="gel" type="button" data-h="${h}" aria-label="${n}"><i style="background:#${h}"></i><span>${n}</span></button>`).join('')}</div>
          <div class="btns mt8"><button class="btn primary" type="button" id="d-apply">Apply color</button><button class="btn" type="button" id="d-grad">Fade to color</button></div>
        </div>
        <div class="panel"><header><h2>Motion</h2><span class="aside">For the whole look</span></header>
          <div class="fxgrid" id="fxgrid">${FX.map(f => `<button class="btn" type="button" data-fx="${f}">${f}</button>`).join('')}</div>
          <div class="mast">
            <div class="fader"><div class="top"><span>Speed</span><b id="sp-v">40</b></div><input type="range" id="sp" min="1" max="100" value="40" aria-label="Speed"></div>
            <div class="fader"><div class="top"><span>Depth</span><b id="in-v">60</b></div><input type="range" id="in" min="0" max="100" value="60" aria-label="Depth"></div>
          </div>
          <div class="seg mt12" role="group" aria-label="Direction"><button type="button" id="dir-l" aria-pressed="false">← Left</button><button type="button" id="dir-r" aria-pressed="true">Right →</button></div>
        </div>
        <div class="panel"><header><h2>Palettes</h2><span class="aside">Repeat across the selection</span></header>
          <div class="pals" id="pals">${PAL.slice(0, 10).map((p, i) => `<button class="pal" type="button" data-i="${i}"><span>${esc(p[0])}</span><i style="background:${grad(p[1].split(',').map(h => '#' + h))}"></i></button>`).join('')}</div>
        </div>
        <div class="panel"><header><h2>Save look</h2></header>
          <div class="savebox"><input id="look-name" placeholder="Name this look" maxlength="40" aria-label="Look name"><button class="btn primary" type="button" id="d-save">Save</button></div>
          <div class="np-sub small">Saved looks show up in Quick looks and the automation builder. Saving the same name replaces it.</div>
        </div>
      </div>
    </div>
    <div class="panel"><header><h2>My looks</h2><span class="aside">Tap to load into the editor</span></header><div class="looks" id="mylooks"></div></div>
    </section>`;
  }
  _wireDesign() {
    this._stage = new Stage(this.$('#stage'));
    this._sel = new Set(); this._undo = []; this._fx = 'Static'; this._speed = 40; this._depth = 60; this._dir = 1;
    this._cur = [255, 180, 110]; this._hue = 0.08; this._sat = 57; this._lvl = 100; this._live = false;
    this._D = mk(() => [...WRM]);
    // start from what the engine is showing, if it is a live design
    const id = eDesign(this._hass), s = id && this.st(id);
    if (s && s.state === 'live' && s.attributes.roof) { const L = lookFromJson(s.attributes); if (validD(L.d)) { this._D = L.d; this._fx = L.fx; this._speed = L.speed; this._depth = L.depth; this._dir = L.dir; this._live = true; } }
    const keys = (L) => Array.from({ length: N[L] }, (_, i) => L + ':' + i), keysAll = () => [...keys('roof'), ...keys('garage'), ...keys('porch')];
    this._keysAll = keysAll;
    const GROUPS = [['All', () => keysAll()], ['Roofline', () => keys('roof')], ['Garage', () => keys('garage')], ['Porch', () => keys('porch')], ['Garage eave', () => keys('roof').filter(k => GEO.Rs[+k.split(':')[1]] <= 2)], ['Big gable', () => keys('roof').filter(k => { const s = GEO.Rs[+k.split(':')[1]]; return s >= 3 && s <= 5; })], ['Small gable', () => keys('roof').filter(k => GEO.Rs[+k.split(':')[1]] >= 6)], ['Every other', null], ['Every 3rd', null], ['Invert', () => keysAll().filter(k => !this._sel.has(k))], ['None', () => []]];
    this.$('#selbar').innerHTML = GROUPS.map((g, i) => `<button class="btn sm" type="button" data-g="${i}">${g[0]}</button>`).join('');
    this.$$('#selbar .btn').forEach(b => b.onclick = () => { const g = GROUPS[b.dataset.g]; if (!g[1]) { const step = g[0] === 'Every other' ? 2 : 3; const base = this._sel.size ? keysAll().filter(k => this._sel.has(k)) : keysAll(); this._sel = new Set(base.filter((k, j) => j % step === 0)); } else this._sel = new Set(g[1]()); this._renderSel(); });
    // cells: tap and drag-paint selection
    let drag = null;
    this.$$('#cells .cell').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); const k = b.dataset.k; drag = !this._sel.has(k); if (!e.shiftKey && !e.metaKey && !e.ctrlKey && !this._sel.has(k)) this._sel.clear(); drag ? this._sel.add(k) : this._sel.delete(k); try { b.releasePointerCapture(e.pointerId); } catch (_) {} this._renderSel(); });
      b.addEventListener('pointerenter', () => { if (drag === null) return; drag ? this._sel.add(b.dataset.k) : this._sel.delete(b.dataset.k); this._renderSel(); });
    });
    this._pu = () => { drag = null; }; window.addEventListener('pointerup', this._pu);
    // stage pick + box select
    const cv = this.$('#stage canvas'); let a = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 666]; };
    const hit = (p) => { let best = null, bd = 18 * 18; for (const L in N) for (let i = 0; i < N[L]; i++) { const q = podXY(L, i), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; best = L + ':' + i; } } return best; };
    cv.addEventListener('pointerdown', e => { a = { p: pt(e), add: e.shiftKey || e.metaKey || e.ctrlKey }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (a) a.q = pt(e); });
    cv.addEventListener('pointerup', e => { if (!a) return; const q = pt(e), dx = Math.abs(q[0] - a.p[0]), dy = Math.abs(q[1] - a.p[1]);
      if (dx < 6 && dy < 6) { const k = hit(q); if (k) { if (!a.add && !this._sel.has(k)) this._sel.clear(); this._sel.has(k) && a.add ? this._sel.delete(k) : this._sel.add(k); } else if (!a.add) this._sel.clear(); }
      else { if (!a.add) this._sel.clear(); const x0 = Math.min(q[0], a.p[0]), x1 = Math.max(q[0], a.p[0]), y0 = Math.min(q[1], a.p[1]), y1 = Math.max(q[1], a.p[1]); for (const L in N) for (let i = 0; i < N[L]; i++) { const p = podXY(L, i); if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) this._sel.add(L + ':' + i); } }
      a = null; this._renderSel(); });
    this._box = () => a && a.q ? [a.p, a.q] : null;
    // editing
    const need = () => { if (!this._sel.size) { this.toast('Select some pods first'); return false; } return true; };
    const selList = () => keysAll().filter(k => this._sel.has(k));
    this.$('#d-apply').onclick = () => { if (!need()) return; this._pushUndo(); for (const k of this._sel) { const [L, i] = k.split(':'); this._D[L][i] = [...this._cur]; } this._changed(); this.toast(`Applied to ${this._sel.size} pods`); };
    this.$('#d-grad').onclick = () => { if (!need()) return; this._pushUndo(); const ks = selList(), [L0, i0] = ks[0].split(':'), a0 = this._D[L0][i0]; ks.forEach((k, j) => { const [L, i] = k.split(':'); this._D[L][i] = mix(a0, this._cur, ks.length > 1 ? j / (ks.length - 1) : 1); }); this._changed(); this.toast('Fade across the selection'); };
    this.$('#d-undo').onclick = () => { const u = this._undo.pop(); if (u) { this._D = JSON.parse(u); this._changed(); this.toast('Undone'); } };
    this.$('#d-clear').onclick = () => { this._pushUndo(); this._D = mk(() => [0, 0, 0]); this._changed(); this.toast('All pods set to off'); };
    this.$('#d-locate').onclick = () => { if (!need()) return; if (!this.has040()) { this.toast('Locate needs Show Engine 0.4.0'); return; } if (!['design', 'look'].includes(this.mode())) { this.toast('Switch to LIVE first, then Locate flashes the pods on the house'); return; } this.pub('locate/set', { pods: selList(), seconds: 3 }); this._locT = performance.now() / 1000; this.toast(`Flashing ${this._sel.size} pods white on the house for 3 s`); };
    this.$('#o-blind').onclick = () => this._setOut(false);
    this.$('#o-live').onclick = () => this._setOut(true);
    this.$$('#gels .gel').forEach(b => b.onclick = () => this._setCur(hx(b.dataset.h), b.getAttribute('aria-label')));
    const hue = this.$('#hue'); let hd = false; const hf = (e) => { const r = hue.getBoundingClientRect(); this._hue = cl((e.clientX - r.left) / r.width, 0, .999); this._fromHSV(); };
    hue.addEventListener('pointerdown', e => { hd = true; hue.setPointerCapture(e.pointerId); hf(e); }); hue.addEventListener('pointermove', e => hd && hf(e)); hue.addEventListener('pointerup', () => hd = false);
    this.$('#sat').oninput = () => { this._sat = +this.$('#sat').value; this._fromHSV(); };
    this.$('#lvl').oninput = () => { this._lvl = +this.$('#lvl').value; this._fromHSV(); };
    this.$$('#fxgrid .btn').forEach(b => b.onclick = () => { this._fx = b.dataset.fx; this._syncFx(); this._changed(); });
    this.$('#sp').oninput = () => { this._speed = +this.$('#sp').value; this._syncFx(); this._changed(); };
    this.$('#in').oninput = () => { this._depth = +this.$('#in').value; this._syncFx(); this._changed(); };
    this.$('#dir-l').onclick = () => { this._dir = -1; this._syncFx(); this._changed(); };
    this.$('#dir-r').onclick = () => { this._dir = 1; this._syncFx(); this._changed(); };
    this.$$('#pals .pal').forEach(b => b.onclick = () => { if (!need()) return; this._pushUndo(); const p = PAL[b.dataset.i], cols = p[1].split(',').map(hx); selList().forEach((k, j) => { const [L, i] = k.split(':'); this._D[L][i] = [...cols[j % cols.length]]; }); this._changed(); this.toast(p[0] + ' across ' + this._sel.size + ' pods'); });
    this.$('#d-save').onclick = () => this._save();
    this._setCur([255, 180, 110], 'Warm white'); this._syncFx(); this._renderSel(); this._setOutUI();
  }
  _pushUndo() { this._undo.push(JSON.stringify(this._D)); if (this._undo.length > 40) this._undo.shift(); }
  _payload(name) { const j = { fx: this._fx, speed: this._speed, depth: this._depth, dir: this._dir, roof: this._D.roof.map(hex6), garage: this._D.garage.map(hex6), porch: this._D.porch.map(hex6) }; if (name) j.name = name; return j; }
  _changed() { if (!this._live) return; clearTimeout(this._pubT); const go = () => { this._lastPub = Date.now(); this.pub('design/set', this._payload()); }; const since = Date.now() - (this._lastPub || 0); if (since > 250) go(); else this._pubT = setTimeout(go, 250 - since); }
  async _setOut(live) {
    if (live) {
      if (!this.has040()) { this.toast('LIVE needs Show Engine 0.4.0'); return; }
      if (this.on(E.sos) || this.on(E.police) || this.on(E.sec)) { this.toast('A safety pattern owns the lights right now.'); return; }
      this._live = true; this._setOutUI();
      if (!this.on(E.run)) await this.call('light', 'turn_on', { entity_id: LIGHTS3, brightness_pct: 100 });
      this._lastPub = Date.now(); await this.pub('design/set', this._payload());
      this.toast('LIVE: every change goes to the house. It ends 30 min after your last change.');
    } else {
      this._live = false; this._setOutUI();
      if (this.mode() === 'design') { await this.pub('design/clear', 'clear'); this._handBack(); }
      this.toast('Blind: the house is back to the show or Autopilot');
    }
  }
  _setOutUI() { const o = this._live; this.$('#o-blind').setAttribute('aria-pressed', !o); this.$('#o-live').setAttribute('aria-pressed', o); this.$('#o-help').textContent = o ? 'Live: every change goes to the house right away. It ends by itself 30 min after your last change.' : 'Blind: edit on screen only. The house keeps doing what it was doing.'; this.$('#dc-hud').textContent = o ? 'LIVE TO HOUSE' : 'BLIND'; }
  _renderSel() { this.$$('#cells .cell').forEach(b => b.classList.toggle('sel', this._sel.has(b.dataset.k))); const n = this._sel.size; this.$('#sel-n').textContent = n + ' selected'; this.$('#sel-count').textContent = n ? `${n} pods selected` : 'Tap pods or drag a box to select'; }
  _setCur(c, name) { this._cur = c; const [r, g, b] = c.map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; if (h < 0) h += 1; } this._hue = h; this._sat = Math.round((mx ? d / mx : 0) * 100); this._lvl = Math.round(mx * 100); this.$('#sat').value = this._sat; this.$('#lvl').value = this._lvl; this._syncCur(name); }
  _syncCur(name) { this.$('#cur-sw').style.background = css(this._cur); this.$('#cur-hex').textContent = toHex(this._cur); this.$('#cur-name').textContent = name || 'Custom'; this.$('#hue i').style.left = (this._hue * 100) + '%'; this.$('#sat-v').textContent = this._sat + '%'; this.$('#lvl-v').textContent = this._lvl + '%'; this.setP(this.$('#sat')); this.setP(this.$('#lvl')); }
  _fromHSV() { this._cur = hsv(this._hue, this._sat / 100, this._lvl / 100); this._syncCur(); }
  _syncFx() { this.$$('#fxgrid .btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.fx === this._fx)); this.$('#sp').value = this._speed; this.$('#in').value = this._depth; this.$('#sp-v').textContent = this._speed; this.$('#in-v').textContent = this._depth; this.setP(this.$('#sp')); this.setP(this.$('#in')); this.$('#dir-l').setAttribute('aria-pressed', this._dir < 0); this.$('#dir-r').setAttribute('aria-pressed', this._dir > 0); }
  async _save() {
    const n = this.$('#look-name').value.trim();
    if (!n) { this.toast('Give the look a name'); return; }
    if (n.toLowerCase() === 'off') { this.toast('"Off" is reserved. Pick another name.'); return; }
    if (!this.has040()) { this.toast('Saving looks needs Show Engine 0.4.0'); return; }
    const saved = this.savedLooks(); if (!saved.some(l => l.name === n) && saved.length >= 60) { this.toast('60 looks is the limit. Delete one first.'); return; }
    await this.pub('looks/save', this._payload(n));
    this.toast(`Saved "${n}". It is in Quick looks now.`);
  }
  _renderMyLooks() {
    const box = this.$('#mylooks'); if (!box) return;
    const saved = this.savedLooks(), sig = saved.map(l => l.name).join('|') + '#' + (this._delArm || '');
    if (sig === this._mySig) return; this._mySig = sig;
    if (!saved.length) { box.innerHTML = `<div class="np-sub nomt">${this.has040() ? 'No saved looks yet. Design one above and tap Save.' : 'Saved looks arrive with Show Engine 0.4.0.'}</div>`; return; }
    const colsOf = (L) => [...new Set([...L.d.roof.filter((_, k) => k % 6 === 0), ...L.d.porch].map(toHex))].slice(0, 6);
    box.innerHTML = saved.map(L => `<div class="lk"><button class="look" type="button" data-load="${esc(L.name)}"><span class="sw" style="background:${grad(colsOf(L))}"></span><span class="lb"><span>${esc(L.name)}</span><em>${esc(L.fx)}</em></span></button><button class="del ${this._delArm === L.name ? 'arm' : ''}" type="button" data-del="${esc(L.name)}">${this._delArm === L.name ? 'Tap to delete' : 'Delete'}</button></div>`).join('');
    box.querySelectorAll('[data-load]').forEach(b => b.onclick = () => { const L = this.savedLooks().find(l => l.name === b.dataset.load); if (!L) return; this._pushUndo(); this._D = JSON.parse(JSON.stringify(L.d)); this._fx = L.fx; this._speed = L.speed; this._depth = L.depth; this._dir = L.dir; this.$('#look-name').value = L.name; this._syncFx(); this._changed(); this.toast('Loaded ' + L.name); });
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const n = b.dataset.del; if (this._delArm === n) { this._delArm = null; this.pub('looks/delete', n); this.toast('Deleted ' + n); } else { this._delArm = n; clearTimeout(this._delT); this._delT = setTimeout(() => { this._delArm = null; this._mySig = null; this._renderMyLooks(); }, 4000); } this._mySig = null; this._renderMyLooks(); });
  }
  _slowDesign() {
    // engine released the design (30-min idle stop, safety, or another screen): fall back to Blind
    if (this._live && this.has040() && this._lastPub && Date.now() - this._lastPub > 4000 && this.mode() !== 'design') { this._live = false; this._setOutUI(); this.toast('The house left LIVE (timeout or safety). You are in Blind.'); }
    this._renderMyLooks();
  }

  /* ================= AUTOMATIONS ================= */
  _tplAuto() {
    const opt = (a) => a.map(x => `<option>${esc(x)}</option>`).join('');
    return `<section class="page">
    <div class="panel"><header><h2>Tonight, noon to noon</h2><span class="aside">Who is in charge, hour by hour</span></header><div class="tl" id="tl"></div></div>
    <div class="grid-auto">
      <div class="panel"><header><h2>Priority</h2><span class="aside">Higher rows win</span></header>
        <div class="stack">
          <div class="lvl safe" id="lv1"><div class="k">1</div><div class="t">Safety<small>Security floodlight, SOS, Police</small></div><div class="st">--</div></div>
          <div class="lvl" id="lv2"><div class="k">2</div><div class="t">Studio looks and live design<small>Quick looks, Design Center, your automations</small></div><div class="st">--</div></div>
          <div class="lvl" id="lv3"><div class="k">3</div><div class="t">Moments<small>Welcome home: Gold Rush 45 s · Doorbell: Jingle Sparkle 20 s</small></div><div class="st">--</div></div>
          <div class="lvl" id="lv4"><div class="k">4</div><div class="t">Light show nights<small id="lv4s">--</small></div><div class="st">--</div></div>
          <div class="lvl" id="lv5"><div class="k">5</div><div class="t">Autopilot<small>Holidays, family events, weather, season look</small></div><div class="st">--</div></div>
        </div>
        <div class="sub"><b>Security floodlight</b><span id="sec-st">--</span></div>
        <div class="secw">
          <div class="two">
            <label class="field"><span>Armed from</span><input type="time" id="sec-start" step="300" aria-label="Floodlight armed from"></label>
            <label class="field"><span>Until</span><input type="time" id="sec-end" step="300" aria-label="Floodlight armed until"></label>
          </div>
          <div class="np-sub" id="sec-d">--</div>
          <button class="hold" type="button" data-arm="${E.secArm}"><i></i><span>Hold to turn off</span></button>
        </div>
        <div class="sub"><b>Autopilot rules</b></div>
        <div class="rows">
          <div class="row"><div class="t">Autopilot<small>Picks the outside look when no show is playing</small></div><button class="switch" role="switch" data-e="${E.ap}" aria-label="Autopilot"></button></div>
          <div class="row"><div class="t">Holiday nights<small id="r-hol">--</small></div><button class="switch" role="switch" data-e="${E.rHol}" aria-label="Holiday nights"></button></div>
          <div class="row"><div class="t">Family calendar events<small>Birthdays, parties, "Lights: name" events</small></div><button class="switch" role="switch" data-e="${E.rEv}" aria-label="Family calendar events"></button></div>
          <div class="row"><div class="t">Snow, storm or downpour<small id="r-wx">--</small></div><button class="switch" role="switch" data-e="${E.rWx}" aria-label="Weather looks"></button></div>
          <div class="row"><div class="t">Season look<small id="r-sea">--</small></div><button class="switch" role="switch" data-e="${E.rSea}" aria-label="Season look"></button></div>
        </div>
        <div class="mast three">
          <div class="fader"><div class="top"><span>Peak</span><b id="pk-v">--</b></div><input type="range" id="pk" min="5" max="100" step="5" aria-label="Peak brightness"></div>
          <div class="fader"><div class="top"><span>Late</span><b id="lt-v">--</b></div><input type="range" id="lt" min="5" max="100" step="5" aria-label="Late brightness"></div>
          <div class="fader"><div class="top"><span>Dims at</span><b id="dm-v">--</b></div><input type="range" id="dm" min="38" max="47" step="1" aria-label="Dim time"></div>
        </div>
      </div>
      <div class="col">
        <div class="panel"><header><h2>New automation</h2><span class="aside">Saved as a normal Home Assistant automation</span></header>
          <div class="builder">
            <div class="two">
              <label class="field"><span>When</span><select id="w-when">${opt(['At sunset', 'At a time', 'Doorbell rings', 'Jason or Holly gets home', 'Family calendar event starts'])}</select></label>
              <label class="field" id="w-at-f" hidden><span>Time</span><input type="time" id="w-at" value="18:00"></label>
              <label class="field"><span>On</span><select id="w-on">${opt(['Every day', 'Weekends', 'Weekdays', 'Dec 1 to 25', 'Dec 24 only', 'Dec 31 only'])}</select></label>
            </div>
            <div class="two">
              <label class="field"><span>Play</span><select id="w-play"></select></label>
              <label class="field"><span>For</span><select id="w-for">${opt(['30 seconds', '5 minutes', '30 minutes', '1 hour', '2 hours', 'Until dim time', 'Until sunrise'])}</select></label>
            </div>
            <label class="field"><span>Then</span><select id="w-then">${opt(['Hand back (show or Autopilot)', 'Turn the lights off'])}</select></label>
            <div class="sentence" id="w-sentence"></div>
            <div class="guards"><span>Yields to the floodlight</span><span>Yields to SOS and Police</span><span>Skips NWS warnings</span><span>Checked by Home Assistant</span></div>
            <button class="btn primary" type="button" id="w-save">Create automation</button>
          </div>
        </div>
        <div class="panel"><header><h2>My automations</h2><span class="aside" id="mine-n">--</span></header><div class="mine" id="mine"></div></div>
      </div>
    </div></section>`;
  }
  _wireAuto() {
    this._wireSwitches();
    const bindNum = (sel, id, fmtv) => { const r = this.$(sel), v = this.$(sel + '-v'); r.oninput = () => { v.textContent = fmtv(+r.value); this.setP(r); r._hold = Date.now(); }; r.onchange = () => { this.call('input_number', 'set_value', { entity_id: id, value: +r.value }); r._hold = Date.now(); }; };
    bindNum('#pk', E.peak, v => v + '%'); bindNum('#lt', E.late, v => v + '%');
    const dm = this.$('#dm'); const dmTxt = (v) => { const h = Math.floor(v / 2), mi = v % 2 ? 30 : 0; return `${h % 12 || 12}:${mi ? '30' : '00'} ${h < 12 ? 'AM' : 'PM'}`; };
    this._dmTxt = dmTxt;
    dm.oninput = () => { this.$('#dm-v').textContent = dmTxt(+dm.value); this.setP(dm); dm._hold = Date.now(); };
    dm.onchange = () => { const v = +dm.value, h = Math.floor(v / 2), mi = v % 2 ? 30 : 0; this.call('input_datetime', 'set_datetime', { entity_id: E.dim, time: `${String(h).padStart(2, '0')}:${mi ? '30' : '00'}:00` }); dm._hold = Date.now(); };
    ['#w-when', '#w-at', '#w-on', '#w-play', '#w-for', '#w-then'].forEach(s => this.$(s).onchange = () => this._sentence());
    this.$('#w-save').onclick = () => this._createAuto();
    this._wireArm();
    [['#sec-start', E.secStart], ['#sec-end', E.secEnd]].forEach(([sel, id]) => { const t = this.$(sel); const busy = () => { t._hold = Date.now() + 60000; }; t.onfocus = busy; t.oninput = busy; t.onblur = () => { t._hold = Date.now(); }; t.onchange = () => { t._hold = Date.now() + 4000; if (!t.value) return; if (!this.st(id)) { this.toast('Arming time not found in Home Assistant'); return; } this.call('input_datetime', 'set_datetime', { entity_id: id, time: t.value + ':00' }).then(() => setTimeout(() => this.toast('Floodlight armed ' + this._secWin()), 400)); }; });
    this._fillPlay(); this._sentence();
  }
  _fillPlay() {
    const sel = this.$('#w-play'); if (!sel) return;
    const looks = this.savedLooks().map(l => l.name);
    const sig = looks.join('|'); if (sig === this._playSig) return; this._playSig = sig;
    const v = sel.value;
    sel.innerHTML = (looks.length ? `<optgroup label="My looks">${looks.map(n => `<option value="look:${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>` : '') + `<optgroup label="Show acts">${ACT_NAMES.map(n => `<option value="act:${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`;
    if (v && [...sel.options].some(o => o.value === v)) sel.value = v;
    this._sentence();
  }
  _sentence() {
    const w = this.$('#w-when').value, o = this.$('#w-on').value, pv = this.$('#w-play').value || '', p = pv.split(':').slice(1).join(':'), f = this.$('#w-for').value, t = this.$('#w-then').value;
    this.$('#w-at-f').hidden = w !== 'At a time';
    const when = w === 'At a time' ? 'At ' + (this.$('#w-at').value || '--') : w;
    const on = { 'Every day': 'every day', 'Weekends': 'on weekends', 'Weekdays': 'on weekdays', 'Dec 1 to 25': 'from Dec 1 to 25', 'Dec 24 only': 'on Dec 24', 'Dec 31 only': 'on Dec 31' }[o];
    this.$('#w-sentence').innerHTML = `<b>${esc(when)}</b>, <b>${esc(on)}</b>: play <b>${esc(p || '--')}</b>${pv.startsWith('act:') ? ' (show act)' : ''} for <b>${esc(f.toLowerCase())}</b>, then <b>${esc(t.toLowerCase())}</b>. Only after dark unless the trigger is a time.`;
  }
  _buildAuto() {
    const w = this.$('#w-when').value, o = this.$('#w-on').value, pv = this.$('#w-play').value, f = this.$('#w-for').value, then = this.$('#w-then').value;
    const [kind, ...rest] = pv.split(':'); const what = rest.join(':');
    const triggers = { 'At sunset': [{ trigger: 'sun', event: 'sunset' }], 'At a time': [{ trigger: 'time', at: (this.$('#w-at').value || '18:00') + ':00' }], 'Doorbell rings': [{ trigger: 'state', entity_id: 'binary_sensor.front_door_ding', from: 'off', to: 'on' }], 'Jason or Holly gets home': [{ trigger: 'state', entity_id: ['person.jason_rockwood', 'person.holly_rockwood'], to: 'home' }], 'Family calendar event starts': [{ trigger: 'calendar', event: 'start', entity_id: 'calendar.family' }] }[w];
    const conds = [
      { alias: 'No SOS or Police pattern running', condition: 'state', entity_id: [E.sos, E.police], state: 'off' },
      { alias: 'Security floodlight not running', condition: 'state', entity_id: E.sec, state: 'off' },
      { alias: 'No NWS warning', condition: 'not', conditions: [{ condition: 'state', entity_id: E.nws, state: 'on' }] },
      { alias: 'Show Engine app is up', condition: 'not', conditions: [{ condition: 'state', entity_id: E.run, state: ['unavailable', 'unknown'] }] },
    ];
    if (w !== 'At a time') conds.push({ alias: 'Only after dark', condition: 'state', entity_id: 'sun.sun', state: 'below_horizon' });
    const day = { 'Weekends': { condition: 'time', weekday: ['sat', 'sun'] }, 'Weekdays': { condition: 'time', weekday: ['mon', 'tue', 'wed', 'thu', 'fri'] }, 'Dec 1 to 25': { condition: 'template', value_template: '{{ now().month == 12 and now().day <= 25 }}' }, 'Dec 24 only': { condition: 'template', value_template: '{{ now().month == 12 and now().day == 24 }}' }, 'Dec 31 only': { condition: 'template', value_template: '{{ now().month == 12 and now().day == 31 }}' } }[o];
    if (day) conds.push(Object.assign({ alias: 'Day: ' + o }, day));
    const actions = [{ variables: { was_running: "{{ is_state('" + E.run + "', 'on') }}" } }];
    actions.push({ action: 'light.turn_on', alias: 'Govee lights on at 100% so the engine frames show', continue_on_error: true, target: { entity_id: LIGHTS3 }, data: { brightness_pct: 100 } }, { delay: { seconds: 2 } });
    if (kind === 'look') actions.push({ action: 'mqtt.publish', alias: 'Play the saved look', data: { topic: PFX + '/look/set', payload: what } });
    else actions.push({ action: 'select.select_option', alias: 'Hold the show act', target: { entity_id: E.act }, data: { option: what } }, { action: 'switch.turn_on', target: { entity_id: E.run } });
    const dur = { '30 seconds': { seconds: 30 }, '5 minutes': { minutes: 5 }, '30 minutes': { minutes: 30 }, '1 hour': { hours: 1 }, '2 hours': { hours: 2 } }[f];
    const stopSafety = { trigger: 'state', entity_id: [E.sos, E.police, E.sec], to: 'on' };
    if (dur) actions.push({ alias: 'Play for ' + f + ' (ends early if a safety pattern starts)', wait_for_trigger: [stopSafety], timeout: dur, continue_on_timeout: true });
    else if (f === 'Until dim time') actions.push({ alias: 'Play until dim time (ends early if a safety pattern starts)', wait_for_trigger: [{ trigger: 'time', at: E.dim }, stopSafety], timeout: { hours: 14 }, continue_on_timeout: true });
    else actions.push({ alias: 'Play until sunrise (ends early if a safety pattern starts)', wait_for_trigger: [{ trigger: 'sun', event: 'sunrise' }, stopSafety], timeout: { hours: 16 }, continue_on_timeout: true });
    const end = [];
    if (kind === 'look') end.push({ action: 'mqtt.publish', alias: 'End the look (only if it is still ours)', data: { topic: PFX + '/look/set', payload: 'Off' } });
    else end.push({ action: 'select.select_option', target: { entity_id: E.act }, data: { option: 'Show rotation' } }, { if: [{ condition: 'template', value_template: '{{ not was_running }}' }], then: [{ action: 'switch.turn_off', target: { entity_id: E.run } }] });
    const lookGuard = kind === 'look' ? [{ condition: 'state', entity_id: eLook(this._hass) || 'select.show_engine_look', state: what }] : [];
    if (kind === 'look') actions.push({ if: lookGuard, then: end });
    else actions.push(...end);
    if (then === 'Turn the lights off') actions.push({ if: [{ condition: 'state', entity_id: [E.sos, E.police, E.sec], state: 'off' }], then: [{ delay: { seconds: 2 } }, { action: 'light.turn_off', continue_on_error: true, target: { entity_id: LIGHTS3 } }] });
    else actions.push({ if: [{ condition: 'state', entity_id: E.run, state: 'off' }, { condition: 'state', entity_id: [E.sos, E.police, E.sec], state: 'off' }], then: [{ delay: { seconds: 2 } }, { action: 'input_text.set_value', target: { entity_id: E.last }, data: { value: 'idle' } }, { action: 'automation.trigger', target: { entity_id: E.autopilot } }] });
    const id = 'light_show_studio_' + Date.now();
    const whenTxt = w === 'At a time' ? 'at ' + this.$('#w-at').value : w.toLowerCase();
    return { id, cfg: { id, alias: `Light Show Studio - ${what} ${whenTxt}`.slice(0, 120), description: 'Made in Light Show Studio (' + new Date().toISOString().slice(0, 10) + '): ' + this.$('#w-sentence').textContent + ' Yields to the floodlight, SOS and Police, skips NWS warnings. Delete it from the Studio Automations page or Settings.', mode: 'restart', triggers, conditions: conds, actions } };
  }
  async _createAuto() {
    if (!this.$('#w-play').value) { this.toast('Pick something to play'); return; }
    if (this.$('#w-play').value.startsWith('look:') && !this.has040()) { this.toast('Looks need Show Engine 0.4.0'); return; }
    const { id, cfg } = this._buildAuto();
    try { await this._hass.callApi('POST', 'config/automation/config/' + id, cfg); this.toast('Created "' + cfg.alias + '". It is on.'); }
    catch (e) { this.toast('Not created: ' + (e && e.body && e.body.message ? e.body.message : e && e.message ? e.message : 'error')); }
  }
  _mine() { const h = this._hass; return Object.values(h.states).filter(s => s.entity_id.startsWith('automation.') && String(s.attributes.id || '').startsWith('light_show_studio_')).sort((a, b) => String(b.attributes.id).localeCompare(String(a.attributes.id))); }
  _renderMine() {
    const box = this.$('#mine'); if (!box) return;
    const list = this._mine(), sig = list.map(s => s.entity_id + s.state + s.attributes.friendly_name + (s.attributes.last_triggered || '')).join('|') + '#' + (this._delAuto || '');
    if (sig === this._mineSig) return; this._mineSig = sig;
    this.$('#mine-n').textContent = list.length ? `${list.filter(s => s.state === 'on').length} of ${list.length} on` : 'None yet';
    if (!list.length) { box.innerHTML = '<div class="np-sub nomt">Automations you create above show up here.</div>'; return; }
    box.innerHTML = list.map(s => { const lt = s.attributes.last_triggered ? new Date(s.attributes.last_triggered).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'never'; const arm = this._delAuto === s.attributes.id; return `<div class="auto"><div class="t">${esc(String(s.attributes.friendly_name || '').replace(/^Light Show Studio - /, ''))}<small>Last ran: ${esc(lt)}</small></div><div class="acts"><button class="del ${arm ? 'arm' : ''}" type="button" data-id="${esc(s.attributes.id)}">${arm ? 'Tap to delete' : 'Delete'}</button><button class="switch" role="switch" aria-checked="${s.state === 'on'}" data-a="${esc(s.entity_id)}" aria-label="On or off"></button></div></div>`; }).join('');
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => this.call('automation', this.on(b.dataset.a) ? 'turn_off' : 'turn_on', { entity_id: b.dataset.a }));
    box.querySelectorAll('.del').forEach(b => b.onclick = async () => { const id = b.dataset.id; if (this._delAuto === id) { this._delAuto = null; try { await this._hass.callApi('DELETE', 'config/automation/config/' + id); this.toast('Deleted'); } catch (e) { this.toast('Not deleted: ' + (e && e.message ? e.message : 'error')); } } else { this._delAuto = id; clearTimeout(this._delAT); this._delAT = setTimeout(() => { this._delAuto = null; this._mineSig = null; this._renderMine(); }, 4000); } this._mineSig = null; this._renderMine(); });
  }
  _slowAuto() {
    this._syncSwitches(); this._fillPlay(); this._renderMine();
    const hold = (r) => r._hold && Date.now() - r._hold < 4000;
    [['#pk', E.peak, v => v + '%'], ['#lt', E.late, v => v + '%']].forEach(([s, id, f]) => { const r = this.$(s), v = +this.sv(id); if (!hold(r) && !isNaN(v)) { r.value = v; this.$(s + '-v').textContent = f(Math.round(v)); this.setP(r); } });
    const { armed } = this._syncArm(), secOn = this.on(E.sec);
    [['#sec-start', E.secStart], ['#sec-end', E.secEnd]].forEach(([sel, id]) => { const t = this.$(sel), v = this.sv(id); if (t && !(t._hold && Date.now() - t._hold < 4000) && v && /^\d/.test(v) && t.value !== v.slice(0, 5)) t.value = v.slice(0, 5); });
    this.$('#sec-st').textContent = secOn ? 'On now' : armed ? 'Armed' : 'Off';
    this.$('#sec-d').textContent = !armed ? 'Switched off. A person or car on camera will not turn the lights on until you tap below.' : `Person or vehicle on the Front Yard or Lower Deck camera, ${this._secWin()}, turns every outside light full white for 5 min. Only after dark: stops at sunrise if that comes first.`;
    const dm = this.$('#dm'), d = this.sv(E.dim); if (!hold(dm) && d) { const [h, mi] = d.split(':').map(Number); dm.value = h * 2 + (mi >= 30 ? 1 : 0); this.$('#dm-v').textContent = this._dimTxt(); this.setP(dm); }
    const plan = (this.sv(E.plan) || '').split('|'), theme = this.sv(E.theme);
    this.$('#r-hol').textContent = 'Today: ' + (theme && theme !== 'none' && theme !== 'unknown' ? theme.replace(/_/g, ' ') : 'no holiday');
    this.$('#r-wx').textContent = 'Sky now: ' + (this.sv(E.wx) || '--').replace(/-/g, ' ');
    const mo = new Date().getMonth(); this.$('#r-sea').textContent = 'This month: ' + ([11, 0, 1].includes(mo) ? 'Winter' : mo < 5 ? 'Spring' : mo < 8 ? 'Summer' : 'Fall');
    // priority ladder
    const m = this.mode(), run = this.on(E.run), sos = this.on(E.sos), pol = this.on(E.police), sec = this.on(E.sec);
    const setL = (id, txt, win) => { const el = this.$(id); el.querySelector('.st').textContent = txt; el.classList.toggle('win', !!win); };
    const safe = sos || pol || sec;
    setL('#lv1', sos ? 'SOS on' : pol ? 'Police on' : sec ? 'Floodlight on' : this._secArmed() ? 'Standing by' : 'Floodlight off', safe);
    const mine = this._mine();
    setL('#lv2', m === 'design' ? 'Live design' : m === 'look' ? (this.sv(eLook(this._hass)) || 'Look') : `${mine.filter(s => s.state === 'on').length} automations on`, !safe && (m === 'design' || m === 'look'));
    setL('#lv3', this.on(E.moments) ? 'Ready' : 'Off', false);
    this.$('#lv4s').textContent = `Sunset to ${this._dimTxt()}, skips bad weather and NWS warnings`;
    setL('#lv4', !this.on(E.nights) ? 'Nights off' : this.on(E.stopped) ? 'Stopped tonight' : run ? 'Playing now' : 'Waiting for sunset', !safe && run && (m === 'show' || m === 'hold'));
    const apOn = this.on(E.ap), ovr = this.on(E.ovr);
    setL('#lv5', !apOn ? 'Off' : ovr ? 'Paused until sunrise' : `${plan[0] || '--'} · ${plan[1] || ''}`, !safe && !run && apOn && !ovr && m !== 'design' && m !== 'look');
    this._renderTL();
  }
  _renderTL() {
    const s = this.st('sun.sun'); if (!s) return;
    const now = new Date(); const hr = (d) => d.getHours() + d.getMinutes() / 60;
    let set = new Date(s.attributes.next_setting), rise = new Date(s.attributes.next_rising);
    const ss = hr(set), sr = hr(rise);
    const d = this.sv(E.dim) || '23:00:00', [dh, dmn] = d.split(':').map(Number), dim = dh + dmn / 60;
    const H = (h) => ((h - 12 + 24) % 24) / 24 * 100, band = (a, b, c, t, fg) => { const L = H(a), Wd = ((H(b) || 100) - L); return Wd > 0 ? `<div class="band" style="left:${L}%;width:${Wd}%;background:${c};color:${fg || 'var(--fg)'}">${esc(t)}</div>` : ''; };
    const plan = (this.sv(E.plan) || '').split('|'), late = Math.round(+this.sv(E.late) || 0);
    const showOn = this.on(E.nights) && !this.on(E.stopped);
    const sig = [ss.toFixed(2), sr.toFixed(2), dim, plan[0], late, showOn, now.getMinutes(), this._secArmed(), this.sv(E.secStart)].join('|'); if (sig === this._tlSig) return; this._tlSig = sig;
    this.$('#tl').innerHTML = band(12, ss, 'var(--s2)', 'Daylight · lights off', 'var(--fg3)')
      + band(ss, dim, showOn ? 'var(--accent)' : '#3A2A12', showOn ? 'Light show' : (plan[0] || 'Autopilot') + ' look', showOn ? 'var(--accent-ink)' : '#F4C98A')
      + band(dim, sr, '#3A2A12', `${plan[0] || 'Autopilot'} look · ${late}% · ${this._secArmed() ? 'floodlight armed from ' + this._tTxt(this.sv(E.secStart), this._dimTxt()) : 'floodlight off'}`, '#F4C98A')
      + band(sr, 12, 'var(--s2)', 'Off', 'var(--fg3)')
      + `<div class="nowl" style="left:${H(hr(now))}%"></div><div class="ticks"><span>Noon</span><span>3 PM</span><span>6 PM</span><span>9 PM</span><span>12 AM</span><span>3 AM</span><span>6 AM</span><span>9 AM</span><span>Noon</span></div>`;
  }

  /* ================= SYSTEM ================= */
  _tplSystem() {
    const dev = (id, nm, model, rows, n) => `<div class="panel dev"><h3>${nm}</h3><div class="model">${model}</div><canvas class="devstrip" data-s="${id}" width="${n}" height="1"></canvas><dl class="kv">${rows}</dl></div>`;
    return `<section class="page">
    <div class="grid-sys">
      ${dev('roof', 'Roofline', 'Govee H805A · Permanent Outdoor Lights Elite', '<dt>Pods</dt><dd>60 · 5 runs of 12</dd><dt>Control</dt><dd>Local stream</dd><dt>Home Assistant</dt><dd id="st-roof">--</dd>', 60)}
      ${dev('garage', 'Garage door', 'Govee H70A1 · LED strip', '<dt>Zones</dt><dd>20 · 9 LEDs each</dd><dt>Control</dt><dd>Local stream</dd><dt>Home Assistant</dt><dd id="st-garage">--</dd>', 20)}
      ${dev('porch', 'Front porch', 'Govee H705D · Permanent Outdoor Lights 2', '<dt>Pods</dt><dd>12 · 1 run</dd><dt>Control</dt><dd>Local stream</dd><dt>Home Assistant</dt><dd id="st-porch">--</dd>', 12)}
    </div>
    <div class="grid-auto">
      <div class="panel"><header><h2>Show Engine</h2><span class="aside" id="eng-on">--</span></header>
        <dl class="kv nomt"><dt>Version</dt><dd id="eng-v">--</dd><dt>Heartbeat</dt><dd id="eng-hb">--</dd><dt>Mode</dt><dd id="eng-m">--</dd><dt>Saved looks</dt><dd id="eng-l">--</dd><dt>Cloud</dt><dd>Not used</dd><dt>Weather stop</dt><dd id="eng-w">--</dd></dl>
      </div>
      <div class="panel"><header><h2>Pod check</h2><span class="aside">Confirms pod 1 to 60 run where the layout shows them</span></header>
        <div class="np-sub nomt">Walks one white pod at a time along each light with its number on screen. Watch from the yard; if a number lands somewhere else, tell Claude the number and where you saw it.</div>
        <div class="stage sm" id="stage"><img alt="House layout"><canvas width="1000" height="666"></canvas><div class="hud"><span id="walk-hud">Pod check idle</span></div></div>
        <div class="btns"><button class="btn" type="button" id="walk">Walk the pods</button><button class="btn ghost" type="button" id="walk-stop">Stop</button></div>
        <div class="sub"><b>Rules the lights follow</b></div>
        <ul class="rules"><li>Every frame carries exactly 60, 20 and 12 colors. More are ignored by the light.</li><li>Streaming is switched on once. Re-sending it makes the light jump.</li><li>Safety (floodlight, SOS, Police) always wins over looks and live design.</li></ul>
      </div>
    </div></section>`;
  }
  _wireSystem() {
    this._stage = new Stage(this.$('#stage'));
    this.$('#walk').onclick = async () => {
      if (!this.has040()) { this.toast('Pod check needs Show Engine 0.4.0'); return; }
      if (this.on(E.sos) || this.on(E.police) || this.on(E.sec)) { this.toast('A safety pattern owns the lights right now.'); return; }
      if (!this.on(E.run)) await this.call('light', 'turn_on', { entity_id: LIGHTS3, brightness_pct: 100 });
      const order = []; ['roof', 'garage', 'porch'].forEach(L => { for (let i = 0; i < N[L]; i++) order.push([L, i]); });
      let k = 0; clearInterval(this._walkT);
      const step = () => {
        if (k >= order.length) { this._stopWalk('Pod check finished'); return; }
        const [L, i] = order[k++]; const f = dark(); f[L][i] = WHT;
        const nm = L === 'roof' ? 'Roofline' : L === 'garage' ? 'Garage' : 'Porch';
        this._walk = { frame: f, label: `${nm} ${i + 1}`, at: [L, i] };
        this.pub('design/set', { fx: 'Static', speed: 40, depth: 0, dir: 1, roof: f.roof.map(hex6), garage: f.garage.map(hex6), porch: f.porch.map(hex6) });
      };
      step(); this._walkT = setInterval(step, 1200);
      this.toast('Walking the pods: 92 steps, about 2 minutes');
    };
    this.$('#walk-stop').onclick = () => this._stopWalk('Pod check stopped');
  }
  _stopWalk(msg) { clearInterval(this._walkT); this._walkT = null; if (this._walk) { this._walk = null; this.pub('design/clear', 'clear'); this._handBack(); this.toast(msg); } }
  _slowSystem(fr) {
    const li = (id) => { const s = this.st(id); if (!s) return '--'; if (s.state === 'unavailable') return 'Unavailable'; if (s.state === 'off') return 'Off'; const b = s.attributes.brightness != null ? Math.round(s.attributes.brightness / 2.55) + '%' : ''; return ['On', b, s.attributes.effect || ''].filter(Boolean).join(' · '); };
    this.$('#st-roof').textContent = li(E.roofL); this.$('#st-garage').textContent = li(E.garL); this.$('#st-porch').textContent = li(E.porchL);
    const u = this.st(E.upd), ver = u ? (u.attributes.installed_version || '--') + (u.state === 'on' ? ' (update ready: ' + u.attributes.latest_version + ')' : '') : '--';
    this.$('#eng-v').textContent = ver;
    const hb = this.st(E.hb), age = hb && !isNaN(Date.parse(hb.state)) ? Math.round((Date.now() - Date.parse(hb.state)) / 1000) : null;
    this.$('#eng-hb').textContent = age == null ? '--' : age < 120 ? age + ' s ago' : Math.round(age / 60) + ' min ago';
    const up = this.engineUp(); this.$('#eng-on').innerHTML = `<span class="dot ${up ? 'live' : 'red'} inl"></span>${up ? 'Online' : 'Offline'}`;
    const m = this.mode(); this.$('#eng-m').textContent = m.charAt(0).toUpperCase() + m.slice(1);
    this.$('#eng-l').textContent = this.has040() ? String(this.savedLooks().length) + ' of 60' : 'Needs 0.4.0';
    this.$('#eng-w').textContent = this.on(E.nws) ? 'NWS warning: shows skip' : 'No NWS warning';
    this.$('#walk-hud').textContent = this._walk ? 'POD CHECK · ' + this._walk.label : 'Pod check idle';
  }

  /* ---------- loops ---------- */
  _slow(force) {
    if (!this._built || !this._hass) return;
    const now = performance.now() / 1000; const fr = this.frameNow(now); this._fr = fr;
    this._renderBar(fr);
    const p = this._page;
    try {
      if (p === 'live') this._slowLive(fr, now); else if (p === 'lineup') this._slowLineup(fr, now); else if (p === 'design') this._slowDesign(); else if (p === 'auto') this._slowAuto(); else if (p === 'system') this._slowSystem(fr);
    } catch (e) { console.warn('Light Show Studio', e); }
  }
  _loop(ts) {
    if (!this._run) return; requestAnimationFrame(this._loop.bind(this));
    if (!this._built || !this._hass || document.hidden) return;
    if (ts - (this._last || 0) < 40) return; this._last = ts; const now = ts / 1000;
    const fr = this.frameNow(now);
    if (this._page === 'live') { this._stage.draw(fr.f); this.$$('.strips canvas').forEach(c => drawStrip(c, fr.f[c.dataset.s])); const hm = this.$('#hud-mode'), ha = this.$('#hud-act'); if (hm.textContent !== fr.mode) hm.textContent = fr.mode; if (ha.textContent !== fr.name) ha.textContent = fr.name; }
    if (this._page === 'design') {
      const D = runDesign(this._D, this._fx, this._speed, this._depth, this._dir, now); const loc = this._locT && now - this._locT < 3;
      this._stage.draw(D, (c) => { c.lineWidth = 2; for (const k of this._sel) { const [L, i] = k.split(':'), p = podXY(L, +i); c.strokeStyle = loc && Math.floor((now - this._locT) * 4) % 2 ? '#fff' : '#F4A62A'; c.beginPath(); c.arc(p[0], p[1], 8, 0, TAU); c.stroke(); } const b = this._box && this._box(); if (b) { c.strokeStyle = '#F4A62A'; c.setLineDash([6, 4]); c.strokeRect(b[0][0], b[0][1], b[1][0] - b[0][0], b[1][1] - b[0][1]); c.setLineDash([]); c.fillStyle = 'rgba(244,166,42,.08)'; c.fillRect(b[0][0], b[0][1], b[1][0] - b[0][0], b[1][1] - b[0][1]); } });
      this.$$('#cells .cell').forEach(b => { const [L, i] = b.dataset.k.split(':'); b.style.background = css(D[L][i]); });
    }
    if (this._page === 'system') {
      this.$$('.devstrip').forEach(c => drawStrip(c, fr.f[c.dataset.s]));
      this._stage.draw(fr.f, this._walk ? (c) => { const [L, i] = this._walk.at, p = podXY(L, i); c.strokeStyle = '#F4A62A'; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], 14, 0, TAU); c.stroke(); c.font = '700 44px Archivo, Inter, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 6; const t = String(i + 1), y = p[1] - 28; c.textAlign = 'center'; c.strokeText(t, p[0], y); c.fillText(t, p[0], y); } : null);
    }
    if (ts - (this._lastSlow || 0) > 1000) { this._lastSlow = ts; this._slow(); }
  }
}
if (!customElements.get('light-show-studio-card')) customElements.define('light-show-studio-card', LightShowStudioCard);
window.customCards = window.customCards || [];
if (!window.customCards.some(c => c.type === 'light-show-studio-card')) window.customCards.push({ type: 'light-show-studio-card', name: 'Light Show Studio', description: 'Show console for the DLabs Show Engine (page: live, lineup, design, auto, system)' });
console.info('%c LIGHT SHOW STUDIO %c ' + VERSION, 'background:#F4A62A;color:#1B1204;font-weight:700', 'color:#F4A62A');
})();
