# SOTHERMA SAFE — Challenge sécurité

Demo app for the SOTHERMA Innovation Camp (12 December 2026). It is a kiosk tablet app for a
factory floor: a worker identifies himself, an automatic PPE check runs, he can report a risk, and
the HSE manager sees the follow-up. A separate page runs real helmet detection with the local
camera. The language of the interface is French. The code and this file are in English.

Everything is plain HTML, CSS and JavaScript. There is no framework, no build step and no server
code. It must work offline during the demo, so all assets are local.

## Run it

```bash
python -m http.server 5199 --bind 127.0.0.1 --directory .
```

- Home app: `http://127.0.0.1:5199/index.html`
- Camera page: `http://127.0.0.1:5199/camera/index.html` — also reached from the gear icon →
  "Calibration caméra"

The camera needs a secure context. `127.0.0.1` counts as secure; a LAN IP over plain HTTP does not,
so `getUserMedia` fails there. Use `localhost`/`127.0.0.1` on the demo tablet, or a browser flag.

## Files

| Path | Role |
| --- | --- |
| `index.html` | All app screens, the SVG icon set, the two sheets (Réglages, Rappel du jour) and the notification container. |
| `app.js` | Demo data, state, rendering, screens, tips, notifications. |
| `styles.css` | Material 3 dark theme, seed `#FFD12E`. Tokens are at the top of the file. |
| `camera/index.html` | Camera page markup and panel. |
| `camera/camera.js` | Camera start/stop, detection loop, box smoothing, verdict, zone simulation. |
| `camera/detect-ai.js` | Loads the ONNX model and runs one detection (`AI.load`, `AI.detect`, `AI.NAMES`). |
| `camera/camera.css` | Camera page layout. |
| `camera/vendor/ai/` | `ppe.onnx` (10.7 MB), ONNX Runtime Web 1.20.1 (`ort.min.js`, `.mjs`, `.wasm`). See `camera/vendor/README.txt` for licences. |
| `manifest.webmanifest`, `icon.svg` | PWA metadata. No service worker: the app is served locally. |

## App screens and flow

`SCREENS` in `app.js` = `idle`, `checkin`, `scan`, `result`, `report`, `form`, `dash`. `go(id)` shows
one screen and calls its render function.

- **Accueil**: clock, two action cards (Contrôle EPI, Signaler un risque), the daily reminder card,
  the "Aujourd’hui" list, the daily challenge, and the gear icon that opens Réglages.
- **Contrôle EPI**: pick a worker, then a simulated 3-step scan. EPI come from the zone. The result
  screen gives points (40, +10 when the streak is 3 or more) or records a non-conformity.
- **Signaler un risque**: choose a category and a severity. Saves a report with id `S-0xx` and gives
  30 points.
- **Formation flash**: opens by itself after 3 non-conformities (`TRAIN_AT`). Short module, quiz,
  +50 points, the worker is then "Formé".
- **Pilotage HSE**: 5 KPIs, report list with Traiter/Rouvrir, conformity per zone, ranking, training
  list and "Priorité du mois" (the most frequent missing EPI).

## State

One object in `localStorage` under `sotherma-safe-v1`. `seed()` in `app.js` holds the demo data.

Key fields: `zone` (`emb`, `exp`, `fro`, `mnt`), `cam` (`ok`/`fail`, forces the scan result),
`worker`, `streak`, `stats {checks, conform}`, `zoneConf`, `scores`, `fails`, `formations`,
`reports`, `seq`, `tips` (date `YYYY-MM-DD` → time read), `aware` (boolean).

`state.worker` is reset to `null` on load, so the app always starts on the home screen.

**Reset for a demo**: gear icon → "Réinitialiser les données de démo". It clears the key and reloads
the seed.

## Daily reminder (Rappel du jour)

- `TIPS` in `app.js`: 14 tips, each with `theme`, `text`, `why` and the zones it fits (`null` = all).
- `tipOfDay()` picks by zone and by the tablet date, so it changes each morning and stays the same
  all day. No network.
- Home card opens the sheet: theme, tip, why, a 7-day strip and a streak (`tipStreak()`).
- "J’ai lu le rappel" stores the day in `state.tips`. No points and no obligation, on purpose.
- Pilotage HSE shows "Rappels du jour lus : n / 7".

## Notifications

`toast(msg, tone, ms)` in `app.js` builds a card in `#toasts`, fixed at top right (top 76 px,
right 20 px, 370 px wide). New cards are on top; 3 maximum, the oldest is dropped.

- Enter: slides in from the right with a small drop, 0.3 s.
- Timer: a bar at the bottom of the card empties over the card's life, `note-bar` keyframes.
- End of timer: the card slides out to the right at full size and full opacity, 0.32 s. **No shrink
  and no fade** — the user asked for this explicitly.
- Tap: the card shrinks to 0.9 and fades, then slides out. The timer stops.
- Lives: `NOTE_MS` 3800 ms for app messages, `NOTE_LIFE.aware` 8000 ms for awareness messages.
- Tones: `info` (bell, gold bar), `ok` (check, green), `warn` (alert, red), `aware` (shield, teal).

**Awareness messages**: `AWARENESS` (14 short lines). `maybeAwareness()` fires one every 30–55 s
(`scheduleAwareness()`), only when `state.aware` is true and no sheet is open. The same line never
appears twice in a row.

In Réglages: the switch `#set-aware` turns the random messages on/off (saved in `state.aware`), and
`#fire-aware` shows one now, even when the switch is off. Use this during the pitch.

## Camera page

Purpose: recognise a helmet on the worker's head and the zone (inside/outside), with a box that
follows the head by itself. No manual drag or resize.

- Local YOLO11n "Construction PPE" (`haroonx02/construction-ppe-yolo11n`, FP32, AGPL-3.0) run by ONNX
  Runtime Web in WASM, one thread. `AI.detect()` does letterbox to 640×640 (grey 114), inference,
  and class-aware NMS at IoU 0.5.
- Classes in `AI.NAMES`: `Casque, Masque, Sans casque, Sans masque, Sans gilet, Personne, Cône,
  Gilet, Engin, Véhicule`.
- Verdict: class 0 → "Casque"; class 2 or 5 → "Sans casque"; nothing → "—". A person box is cropped
  to its top 38 % as the head box.
- Stability: box and score EMA 0.45, verdict changes only after 2 equal analyses, the last result is
  held 1500 ms, one analysis every 220 ms (`DETECT_EVERY`), confidence slider 20–80 %, default 35 %.
- The page shows the model confidence and the recognised object, not a fake score.

Measured on this machine: model load about 0.3 s, about 4 analyses per second. A hard-hat reference
photo gave "Casque" at 91 % with the box on the hat. A bare head with black hair gave "Sans casque"
at 75–87 %. An empty room gave no detection.

**Known limit**: this model was trained on construction hard hats. On two photos of cyclists with
bike helmets it found only `Personne` and `Véhicule`, never `Casque`. The user's own helmet was never
tested in front of the camera.

The zone part is simulated on purpose (slider + "Simuler un déplacement hors zone"), because indoor
GPS is not reliable.

## Réglages (gear icon)

1. **Calibration caméra** — link to `camera/index.html`.
2. **Messages de sensibilisation** — switch, plus "Afficher un message maintenant".
3. **Mode démo** — tablet zone, forced camera result (Conforme / Non conforme), reset button.

## Verified and not verified

Verified in a browser with scripts and screenshots: both demo cases of the scan, reports, training
and QCM, dashboard actions, tips (read, streak 2→3, zone change), the calibration link, notifications
(position, 3.8 s life, slide-out without shrink, shrink+slide on tap, 3-card limit), the awareness
switch and button, and the 8 s awareness life.

Not verified: a real finger on the tablet, a real day change of the tip, the camera with the user's
own helmet, and the awareness timer firing on its own over a long session.

## Git

`02ac686 Add local AI helmet detection` is the last commit. `app.js`, `index.html` and `styles.css`
have uncommitted changes (Réglages calibration row, daily reminder, notifications). Commit only when
the user asks.

## Sensible next steps

1. Test the camera with the user's helmet. If it stays "Sans casque", offer the second model
   (`HelmetDetection.onnx`, 768×768, classes Rider/Helmet/Plate/NoHelmet, AGPL) or a hard hat.
2. If the pitch needs more messages, extend `AWARENESS` and `TIPS`; both are plain arrays.
3. A live capture loop (photo of the check) is possible but not built.
