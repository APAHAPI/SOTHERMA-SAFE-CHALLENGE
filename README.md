# SOTHERMA SAFE — Safety Challenge

A safety app for a factory floor, built as a kiosk tablet app for the **SOTHERMA Innovation Camp**
(12 December 2026). It shows that safety can be simple, fast and positive for the workers, and that
the HSE manager gets real data at the same time.

The app is plain HTML, CSS and JavaScript. There is no framework, no build step, no account and no
internet connection. Everything stays on the tablet.

![Home screen](docs/01-accueil.png)

> **This demo was the start of AMANIQ.** The work continues in a new repository:
> <https://github.com/louhmmeasma-create/AMANIQ>. This repository keeps the original challenge
> version, as it was shown on 12 December 2026.

The app screens are in French, because the workers and the host company are in Morocco. The table in
[Screen names](#screen-names) gives the English name used in this file and the French text that is on
the button.

---

## The event

**SOTHERMA Innovation Camp**, 12 December 2026.

An innovation camp is a short, intense workshop. A company gives a real problem. Teams of students
have a few hours to design a solution, then present it to a jury. The camp format belongs to
**INJAZ Al-Maghrib**, which runs it with a partner company and a university.

For this edition, the host company was **SOTHERMA**, and the problem was safety on the shop floor:
how to check PPE fast, how to collect risk reports, and how to keep workers involved after the check.
Our answer is this app.

### The host company

SOTHERMA (Société du Thermalisme Marocain) is a Moroccan bottled-water company, created in 1968 and
based in Fès, at Sidi Harazem.

- Brands: **Sidi Harazem**, **Aïn Saïss** (still, sparkling, flavoured) and **Ghayt**, launched in
  2023.
- About **700 employees**, two plants, and its own distribution fleet serving 50,000 points of sale.
- **ISO 22000:2018** certified since 2023 for its head office and both plants.
- Sources: [Groupe Al Mada](https://www.almada.ma/fr/distribution),
  [Sotherma on LinkedIn](https://linkedin.com/company/sothermamaroc).

A water plant has real risks: wet floors, forklifts, cold rooms, noise, and rotating machines. The
demo zones come from that world.

### Organisers and partners

| Who | Role |
| --- | --- |
| SOTHERMA | Host company. Owns the challenge and the industrial context. |
| INJAZ Al-Maghrib | Runs the Innovation Camp format, with the university and the company. |
| University partners | Host the students and the final pitch. |
| The team | Designed and built this app during the camp. |

The camp is a regular programme. In April 2025, an Innovation Camp with SOTHERMA took place at
USMBA in Fès, with about 100 students
([Industrie du Maroc](https://industries.ma/fes-une-centaine-detudiants-en-competition-a-la-finale-de-linnovation-camp-injaz)).
For the December 2026 edition, confirm the university, the jury and the full partner list with the
organisers before you publish this file.

### Credits

The app reuses open work. Keep these credits if you publish it.

| Work | Author | Licence |
| --- | --- | --- |
| YOLO11n "Construction PPE" model | haroonx02 (fine-tuned Ultralytics model) | AGPL-3.0 |
| Ultralytics YOLO11 | Ultralytics | AGPL-3.0 |
| ONNX Runtime Web 1.20.1 | Microsoft | MIT |
| Material 3 (Material You) design | Google | Design guidance |
| Roboto font | Google | Apache-2.0 |

The AGPL-3.0 licence of the model matters: if you publish a product that uses this model, read that
licence first, or replace the model.

---

## Why this app

Today a PPE check is a paper form or a supervisor walk. It takes time, it gives no trend, and the
worker sees it as a control. Reports arrive late, or never.

SOTHERMA SAFE changes three things:

1. **The check takes 3 seconds.** The worker touches his name and the zone camera checks his PPE.
   A green screen shows the access. A red screen tells him what is missing and why.
2. **The worker gets points, not a warning.** Good behaviour adds points and feeds a weekly ranking.
   A non-conformity opens a short training module instead of a punishment.
3. **The HSE manager sees everything.** Reports, conformity per zone, open actions and training
   progress are on one dashboard, updated each time a worker touches the tablet.

Two more features keep the topic alive during the day:

- **Daily reminder**: one 30-second safety reminder per day and per zone, with no obligation and no
  points. It becomes a routine, not an instruction.
- **Awareness messages**: short lines that pop up at the top right from time to time. They can be
  switched off, for a quiet pitch.

---

## Screen names

| English name in this file | French text on the screen |
| --- | --- |
| Home | Accueil |
| Sign-in | Identification |
| PPE check | Contrôle EPI |
| Result | Résultat |
| Report a risk | Signaler un risque |
| Flash training | Formation flash |
| HSE dashboard | Pilotage HSE |
| Daily reminder | Rappel du jour |
| Settings | Réglages |
| Awareness messages | Messages de sensibilisation |
| Show a message now | Afficher un message maintenant |
| Camera calibration | Calibration caméra |

Inside the screens: "Access allowed" is `Accès autorisé`, "Treated" and "Reopen" are `Traiter` and
`Rouvrir`, "Helmet" and "No helmet" are `Casque` and `Sans casque`, "Compliant" and "Not compliant"
are `Conforme` and `Non conforme`, "Anchor here" is `Ancrer ici`.

---

## The demo in five minutes

| Step | Screen | What happens |
| --- | --- | --- |
| 1 | Home | Clock, zone, two big cards, daily reminder, today's feed. |
| 2 | Sign-in | The worker touches his name. 6 workers are in the demo. |
| 3 | PPE check | Simulated camera check of the PPE required in the zone. |
| 4 | Result | Green "Access allowed" with points, or red with the missing PPE. |
| 5 | Report a risk | Category, gravity, send. +30 points, alert on the dashboard. |
| 6 | HSE dashboard | KPIs, reports with Treat/Reopen, conformity per zone, ranking. |

Suggested pitch path: do one good check (green), one bad check (red, then show the training that
opens), one risk report, then open the HSE dashboard and treat the report. Close with the daily
reminder and with the camera page.

### 1. Home

The worker sees his zone, the time, his next action and what happened today. The gear icon opens
Settings. The flash training and the HSE dashboard are at the top of the "Today" list.

The screenshot below also shows an awareness message at the top right, with its teal time bar.

![Home with an awareness message](docs/10-sensibilisation.png)

### 2. Sign-in

Six workers, each with a team and a badge number. The touch target is large: one row per person.
The list is `PEOPLE` in `app.js`. Without a chosen worker, the app shows "Visitor" and the result is
not scored.

![Sign-in](docs/02-identification.png)

### 3. PPE check

The camera view is a simulation: a worker silhouette, a scanning line, and the required PPE with a
status per item. The zone rule is written below. A real non-conformity is always the last PPE of the
zone, so the demo is predictable.

![PPE check in progress](docs/03-controle.png)

### 4. Result

Pass: +40 points, and +10 more when the streak reaches 3. The worker sees his weekly place.
Fail: the missing PPE, a short "why", and the option to start the training. A third non-conformity
in the month opens the training automatically.

![Result screen](docs/04-resultat.png)

### 5. Report a risk

Six categories (wet floor, electricity, machine, chemical, missing PPE, other), three gravity levels,
and the zone, time and author are filled in automatically. One touch sends it.

![Report a risk](docs/05-signalement.png)

### 6. Flash training

The module depends on the missing PPE. It shows a short simulation, a "why it matters" line and a
3-question quiz. +50 points when the quiz is validated, and the worker becomes "Trained" on the HSE
dashboard.

![Flash training](docs/06-formation.png)

### 7. HSE dashboard

Five KPIs: controls, conformity, open reports, validated trainings, daily reminders read this week.
Below: the report list with Treat/Reopen, conformity per zone, the weekly ranking, and the training
section with the main cause of the month.

![HSE dashboard](docs/07-pilotage.png)

---

## Daily reminder

One reminder per day, at the start of the shift. It is short, and it is never a test.

- 14 reminders in `TIPS`. Each one has a theme, a text, a "why", and the zones where it fits.
- The app picks a reminder by zone and by the tablet date. It changes each morning by itself.
- The sheet shows the 7-day strip and the streak of days read.
- The "I read the reminder" button is optional. No points, no score, no consequence.
- The HSE dashboard counts the reminders read this week.

![Daily reminder](docs/08-rappel.png)

## Notifications

Cards come in at the top right and leave by themselves. They never cover a decision, and they stay
short.

- App messages (zone change, report treated, reminder read, refused action) stay 3.8 s.
- Awareness messages stay 8 s, so there is time to read the line.
- A bar at the bottom of the card shows the remaining time.
- Touch a card to remove it at once.
- Three cards maximum. The oldest one goes first.
- Four colors: information (bell), success (check), warning (alert), awareness (shield).

### For a quiet pitch

Settings (gear icon) holds a switch for the awareness messages:

- **Off**: no random message appears. App messages still work.
- **On**: one short line every 30 to 55 seconds. The same line never comes twice in a row.

Under the switch, the "Show a message now" button shows one message at once, even when the switch is
off. Use it to show the feature when you want, not when the timer decides.

![Settings](docs/09-reglages.png)

The rest of Settings: camera calibration (opens the camera page), the demo zone of the tablet, the
forced camera result (compliant or not compliant), and the reset of the demo data.

---

## The camera page (helmet detection)

The camera link is in Settings, so the home screen stays clean.

![Camera page](docs/11-camera.png)

*The screenshot was taken with the browser test camera, so the green image is a test pattern and no
helmet is detected. On a real camera the box follows the head.*

- A local AI model finds the head and the hard hat. Nothing is sent to a server.
- The frame is placed by the model, not by the user. There is no color comparison, so a dark helmet
  with dark hair is still recognised.
- The panel shows the verdict, the model confidence and the recognised object.
- The confidence threshold is a slider (20 to 80 %, default 35 %).
- The zone part is a simulation: distance, allowed radius, an anchor button, GPS off, and a button to
  simulate a move out of the zone. Indoor GPS is not reliable enough for a live demo.

Measured on this machine: about 4 analyses per second, model load about 0.3 s. A hard-hat photo gave
"Helmet" at 91 %. A bare head gave "No helmet" at 75–87 %. An empty room gave no detection.

**Limit**: the model was trained on construction hard hats. On bike helmets it found only "Person"
and "Vehicle", never "Helmet". Test the real helmet before the pitch.

---

## Run the app

```bash
python -m http.server 5199 --bind 127.0.0.1 --directory .
```

- App: `http://127.0.0.1:5199/index.html`
- Camera page: `http://127.0.0.1:5199/camera/index.html`

Use `127.0.0.1` or `localhost`. The camera API needs a secure origin, and a plain `http://LAN-IP`
does not count. On the demo tablet, open the page from the tablet itself, or use a browser flag.

Any static server works. There is no npm install and no build.

To use it as an app on a tablet: open the page, then "Add to home screen". The manifest and the icon
are in the root.

---

## How it is built

| File | Role |
| --- | --- |
| `index.html` | All app screens, SVG icons, the two sheets, the notification container. |
| `app.js` | Demo data, state, screens, tips, notifications, camera simulation. |
| `styles.css` | Material 3 dark theme, seed color `#FFD12E`. Tokens at the top of the file. |
| `camera/index.html` | Camera page markup. |
| `camera/camera.js` | Camera start/stop, detection loop, box smoothing, verdict, zone simulation. |
| `camera/detect-ai.js` | Loads the ONNX model and runs one detection (`AI.load`, `AI.detect`, `AI.NAMES`). |
| `camera/vendor/ai/` | `ppe.onnx` (10.7 MB) and ONNX Runtime Web 1.20.1. Licences in `camera/vendor/README.txt`. |
| `manifest.webmanifest`, `icon.svg` | Install metadata. |

### Data

All data is one object in `localStorage`, key `sotherma-safe-v1`. `seed()` in `app.js` holds the demo
values, so the app opens with a busy day already on screen.

Fields: `zone`, `cam`, `worker`, `streak`, `stats`, `zoneConf`, `scores`, `fails`, `formations`,
`reports`, `seq`, `tips`, `aware`.

Reset: Settings, then the reset button. Nothing else is stored, no cookie, no analytics, no network
call.

### Screens

`SCREENS` in `app.js` = `idle`, `checkin`, `scan`, `result`, `report`, `form`, `dash`. One screen is
visible at a time. `go(id)` shows it and renders it.

### Layout

Two columns on a landscape tablet. The left column holds the clock and the feed, the right column
holds the two action cards and the daily reminder. Below 900 px the layout stacks. Font sizes use
`clamp()`, so it also reads well on a laptop during the pitch.

### Rules in the demo data

- 4 zones, code `emb`, `exp`, `fro`, `mnt`: bottling workshop, shipping dock, cold room, maintenance
  workshop.
- 5 PPE items: helmet, hi-vis vest, safety shoes, goggles, gloves. Each zone requires a subset.
- Points: check 40 (+10 with a streak of 3 or more), report 30, training 50.
- Training opens after 3 non-conformities (`TRAIN_AT`).

### AI pipeline (camera page)

YOLO11n "Construction PPE" model, ran by ONNX Runtime Web in WebAssembly, single thread:

1. Letterbox the video frame to 640×640 with grey 114 padding.
2. Run inference, then class-aware NMS at IoU 0.5.
3. Keep the best box: class 0 → helmet, class 2 or 5 → no helmet, nothing → no verdict.
4. For a person box (class 5), keep the top 38 % as the head box.
5. Smooth box and score with an EMA of 0.45. Change the verdict only after 2 equal analyses. Hold
   the last result for 1500 ms when the model sees nothing. One analysis every 220 ms.

---

## What is real and what is simulated

Be clear about this during the pitch.

| Real | Simulated |
| --- | --- |
| Helmet detection with a local AI model, live on the camera | The PPE check on the home app (3-second scan, silhouette) |
| The score, streak, reports, dashboard and training logic | The zone distance and the "out of zone" move |
| Daily reminder choice by zone and by day | The training video, replaced by a short animation |
| Notifications, timing, switch and settings | The workers and the day's history (demo data) |

The camera page is the only part that reads the real world.

---

## What was checked

Checked in a browser, with scripts and screenshots, on 12 December 2026:

- Both camera results (green and red), the report flow, the training with its quiz, and every
  dashboard action.
- The daily reminder: read, streak, zone change, 7-day strip.
- The notifications: position, life, slide out without shrink at the end of the timer, shrink then
  slide on touch, three-card limit, the switch, the button, the 8 s life.
- The settings link to the camera page, and the demo reset.
- Helmet detection: hard hat 91 %, bare head 75–87 %, empty room no detection.
- Layout at 1024×768, 1280×800, 1440×900, 1920×1080 and 820×1180.

Not checked: a real finger on the tablet, a real day change of the reminder, the camera with the
user's own helmet, and the automatic awareness timer over a long session.

The screenshots in `docs/` are 1800×1069. They were taken in Edge with the app at its demo state.

---

## Git and next steps

Last commit: `bbf5d15 Create README.md`. The camera detection (`02ac686`), the daily reminder and the
notifications (`8bdd5df`) are already in. This version of the README and the `docs/` screenshots are
not committed yet. Commit only when the user asks.

The project continues as **AMANIQ**: <https://github.com/louhmmeasma-create/AMANIQ>. Put new work
there. This repository keeps the challenge version.

Possible next steps:

1. Test the camera with the real helmet. If the verdict is "No helmet", try a hard hat, or the
   second model (`HelmetDetection.onnx`, 768×768, classes Rider / Helmet / Plate / NoHelmet).
2. Add more lines to `AWARENESS` and more reminders to `TIPS`. Both are plain arrays in `app.js`.
3. Keep a photo with each report. Not built.
4. Replace the simulated PPE check with the camera page once the helmet model is reliable.

### For a new developer

- Read `app.js` from top to bottom: data, then `render*`, then `wire()`. It is one file, about
  1000 lines, and every screen has its render function.
- `toast(msg, tone, ms)` is the only notification entry point. Do not add another one.
- Do not set `animation-fill-mode: both` on a card that later moves. It blocks the transition. The
  cards use `backwards` for this reason.
- The camera page works only on a secure origin. Test it on `127.0.0.1`.
- Everything must keep working offline. Do not add a CDN link.
- The interface text is French. If you add a string, write it in French, in the same tone: short and
  concrete.
