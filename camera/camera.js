'use strict';

/* =====================================================================
   SOTHERMA SAFE — système de détection (page séparée)
   1. Casque : hitbox sur la tête + mesure de couleur (heuristique)
   2. Zone   : position GPS ou simulée, alerte si sortie du rayon
   ===================================================================== */

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const stage   = $('#stage');
const video   = $('#video');
const canvas  = $('#overlay');
const ctx     = canvas.getContext('2d');
const simHead = $('#sim-head');

/* --- détection --- */
let mode = 'sim';                 // 'sim' | 'cam'
let simHelmet = true;             // scène simulée
let thr = 0.22;                   // seuil de surface casque
let lastRatio = 0;
let helmet = true;
let confidence = 0.9;
let faceState = 'yes';            // 'yes' | 'no' | 'na'
let frames = 0, fpsT = 0;

/* --- position --- */
let radius = 60;
let simDist = 0;
let anchor = null;
let lastFix = null;
let geoOn = false;
let watchId = null;
let wasOut = false;
let out = false;

const events = [];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function nowTime(){
  return new Date().toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
}

function log(text, kind){
  events.unshift({ t:nowTime(), text, kind:kind || '' });
  if(events.length > 8) events.pop();
  renderLog();
}

function renderLog(){
  $('#log').innerHTML = events.length
    ? events.map(e => `<li class="${e.kind}"><b>${e.t}</b><span>${e.text}</span></li>`).join('')
    : '<li><span>Aucun événement.</span></li>';
}

/* ===================== géométrie ===================== */
function sizeCanvas(){
  const w = stage.clientWidth, h = stage.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if(canvas.width !== cw || canvas.height !== ch){ canvas.width = cw; canvas.height = ch; }
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function fitRect(vw, vh){
  const sw = stage.clientWidth, sh = stage.clientHeight;
  const s = Math.min(sw / vw, sh / vh);
  return { x:(sw - vw * s) / 2, y:(sh - vh * s) / 2, w:vw * s, h:vh * s };
}

function drawBox(x, y, w, h, color, label){
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.strokeRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));

  /* coins épais */
  const k = Math.min(20, w / 3, h / 3);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + k); ctx.lineTo(x, y); ctx.lineTo(x + k, y);
  ctx.moveTo(x + w - k, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + k);
  ctx.moveTo(x + w, y + h - k); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - k, y + h);
  ctx.moveTo(x + k, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - k);
  ctx.stroke();

  /* étiquette */
  ctx.font = '500 11px Roboto, "Segoe UI", sans-serif';
  const tw = ctx.measureText(label).width;
  const bh = 21;
  const by = y - bh - 5 < 4 ? y + 6 : y - bh - 5;
  ctx.fillStyle = color;
  ctx.fillRect(x, by, tw + 18, bh);
  ctx.fillStyle = '#141308';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 9, by + bh / 2 + .5);
  ctx.restore();
}

/* ===================== caméra + analyse ===================== */
const PW = 320, PH = 240;
const work  = document.createElement('canvas');
work.width = PW; work.height = PH;
const wctx = work.getContext('2d', { willReadFrequently:true });

let detector = null, detecting = false, detectAt = 0;
let tracked = null;              // hitbox tête, coordonnées 0..1

try{
  if('FaceDetector' in window) detector = new FaceDetector({ fastMode:true, maxDetectedFaces:1 });
}catch(err){ detector = null; }

let stream = null;

async function startCam(){
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    log('Caméra non disponible dans ce navigateur', 'bad');
    return;
  }
  const btn = $('#btn-cam');
  btn.textContent = 'Demande d’accès…';
  btn.disabled = true;
  try{
    stream = await navigator.mediaDevices.getUserMedia({
      video:{ facingMode:'user', width:{ ideal:1280 }, height:{ ideal:720 } }, audio:false
    });
    video.srcObject = stream;
    await video.play().catch(() => {});
    mode = 'cam';
    tracked = null;
    document.body.classList.add('cam');
    btn.disabled = false;
    btn.textContent = 'Arrêter la caméra';
    $('#sim-set').classList.add('off');
    $('#cam-state').innerHTML = '<i class="dot ok"></i> Caméra réelle';
    log('Caméra activée · analyse de la zone de tête', 'ok');
  }catch(err){
    btn.disabled = false;
    btn.textContent = 'Activer la caméra';
    log('Caméra refusée (' + (err.name || 'erreur') + ') · mode simulé', 'bad');
  }
}

function stopCam(){
  if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  video.srcObject = null;
  mode = 'sim';
  document.body.classList.remove('cam');
  $('#btn-cam').textContent = 'Activer la caméra';
  $('#sim-set').classList.remove('off');
  $('#cam-state').innerHTML = '<i class="dot"></i> Simulation';
  log('Caméra arrêtée · mode simulé', '');
}

/* part de pixels « casque » (jaune vif ou blanc) dans la partie haute de la tête */
function helmetRatio(box){
  const x = clamp(Math.round(box.x), 0, PW - 4);
  const y = clamp(Math.round(box.y), 0, PH - 4);
  const w = Math.min(PW - x, Math.round(box.w));
  const h = Math.min(PH - y, Math.round(box.h * 0.75));
  if(w < 6 || h < 6) return 0;

  const data = wctx.getImageData(x, y, w, h).data;
  let n = 0, hit = 0;

  for(let i = 0; i < data.length; i += 16){
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const v = mx / 255;
    const s = mx ? (mx - mn) / mx : 0;
    let hue = 0;
    if(mx !== mn){
      if(mx === r) hue = 60 * (((g - b) / (mx - mn)) % 6);
      else if(mx === g) hue = 60 * ((b - r) / (mx - mn) + 2);
      else hue = 60 * ((r - g) / (mx - mn) + 4);
    }
    if(hue < 0) hue += 360;
    const yellow = hue >= 32 && hue <= 72 && s > 0.35 && v > 0.35;
    const white  = s < 0.16 && v > 0.80;
    n++;
    if(yellow || white) hit++;
  }
  return n ? hit / n : 0;
}

function analyseCamera(){
  if(!video.videoWidth) return;
  wctx.drawImage(video, 0, 0, PW, PH);

  const t = performance.now();
  if(detector && !detecting && t - detectAt > 220){
    detecting = true;
    detectAt = t;
    detector.detect(video).then(faces => {
      detecting = false;
      if(!faces || !faces.length) return;
      const bx = faces[0].boundingBox;
      const fw = bx.width / video.videoWidth, fh = bx.height / video.videoHeight;
      const fx = bx.x / video.videoWidth, fy = bx.y / video.videoHeight;
      /* la zone de tête monte au-dessus du visage pour couvrir le casque */
      tracked = {
        x: clamp(fx - fw * 0.20, 0, 0.94),
        y: clamp(fy - fh * 0.78, 0, 0.94),
        w: clamp(fw * 1.40, 0.06, 1),
        h: clamp(fh * 0.98, 0.06, 1)
      };
      faceState = 'yes';
    }).catch(() => { detector = null; detecting = false; faceState = 'na'; });
  }

  if(!tracked){
    tracked = { x:0.32, y:0.10, w:0.36, h:0.32 };
    faceState = detector ? 'no' : 'na';
  }

  lastRatio = helmetRatio({ x:tracked.x * PW, y:tracked.y * PH, w:tracked.w * PW, h:tracked.h * PH });
  helmet = lastRatio >= thr;
  confidence = clamp(0.55 + Math.abs(lastRatio - thr) * 3.2, 0.05, 0.99);

  const r = fitRect(video.videoWidth, video.videoHeight);
  const box = {
    x: r.x + tracked.x * r.w,
    y: r.y + tracked.y * r.h,
    w: tracked.w * r.w,
    h: tracked.h * r.h
  };
  const label = (helmet ? 'Casque' : 'Sans casque') + ' · ' + Math.round(confidence * 100) + ' %';
  drawBox(box.x, box.y, box.w, box.h, helmet ? '#8FDA9C' : '#FFB4AB', label);
}

function analyseSim(){
  const s = stage.getBoundingClientRect();
  const h = simHead.getBoundingClientRect();

  lastRatio = simHelmet ? 0.62 : 0.03;
  helmet = lastRatio >= thr;
  confidence = clamp(0.55 + Math.abs(lastRatio - thr) * 0.6, 0.05, 0.97);
  faceState = 'yes';

  const label = (helmet ? 'Casque' : 'Sans casque') + ' · ' + Math.round(confidence * 100) + ' %';
  drawBox(h.left - s.left, h.top - s.top, h.width, h.height,
    helmet ? '#8FDA9C' : '#FFB4AB', label);
}

/* ===================== interface détection ===================== */
function paintDetection(){
  const ok = helmet;
  const v = $('#verdict');
  v.textContent = ok ? 'Casque détecté' : 'Pas de casque';
  v.className = 'verdict ' + (ok ? 'ok' : 'bad');
  stage.classList.toggle('bad', !ok);

  const d = $('#d-verdict');
  d.textContent = ok ? 'Casque' : 'Sans casque';
  d.className = 'big ' + (ok ? 'ok' : 'bad');

  const st = $('#d-state');
  st.textContent = ok ? 'Conforme' : 'Alerte';
  st.className = 'chipc ' + (ok ? 'ok' : 'bad');

  $('#d-face').textContent = faceState === 'na' ? 'Détecteur absent' : faceState === 'yes' ? 'Oui' : 'Non';
  $('#d-conf').textContent = Math.round(confidence * 100) + ' %';
  $('#d-ratio').textContent = Math.round(lastRatio * 100) + ' %';

  const m = $('#d-meter');
  m.style.width = Math.min(100, lastRatio * 130) + '%';
  m.className = ok ? '' : 'bad';

  $('#d-note').textContent = mode === 'cam'
    ? 'Mesure réelle par couleur sur la zone de tête. Le seuil se règle ou se calibre.'
    : 'Scène simulée : la hitbox suit la silhouette et le résultat suit la scène choisie.';
}

/* ===================== position ===================== */
function haversine(a, b){
  const R = 6371000, rad = d => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function distance(){
  if(geoOn && lastFix && anchor) return haversine(anchor, lastFix);
  return simDist;
}

function paintGeo(){
  const d = distance();
  const ratio = d / radius;
  out = d > radius;

  $('#g-dist').textContent = Math.round(d) + ' m';
  $('#g-rad').textContent = radius + ' m';
  $('#g-radl').textContent = radius + ' m';
  $('#g-siml').textContent = Math.round(simDist) + ' m';

  const m = $('#g-meter');
  m.style.width = Math.min(100, ratio * 100) + '%';
  m.className = out ? 'bad' : ratio > 0.8 ? 'warn' : '';

  const st = $('#g-state');
  st.textContent = out ? 'Hors zone' : 'Dans la zone';
  st.className = 'chipc ' + (out ? 'bad' : 'ok');
  $('#warn').classList.toggle('on', out);

  if(out && !wasOut) log('Sortie de zone à ' + Math.round(d) + ' m (rayon ' + radius + ' m) · alerte HSE', 'bad');
  if(!out && wasOut) log('Retour dans la zone à ' + Math.round(d) + ' m', 'ok');
  wasOut = out;
}

function toggleGps(){
  if(geoOn){
    geoOn = false;
    if(watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    $('#btn-gps').classList.remove('sel');
    $('#gps-state').textContent = 'GPS arrêté · position simulée';
    log('Suivi GPS arrêté · mode simulé', '');
    paintGeo();
    return;
  }
  if(!('geolocation' in navigator)){
    log('GPS non disponible sur cet appareil', 'bad');
    return;
  }
  geoOn = true;
  $('#btn-gps').classList.add('sel');
  $('#gps-state').textContent = 'Demande de position GPS…';

  watchId = navigator.geolocation.watchPosition(pos => {
    lastFix = { lat:pos.coords.latitude, lng:pos.coords.longitude };
    if(!anchor){
      anchor = { lat:lastFix.lat, lng:lastFix.lng };
      log('Zone ancrée sur votre position', 'ok');
    }
    $('#gps-state').textContent = 'GPS actif · précision ' + Math.round(pos.coords.accuracy || 0) + ' m';
    paintGeo();
  }, err => {
    geoOn = false;
    $('#btn-gps').classList.remove('sel');
    $('#gps-state').textContent = 'GPS refusé · position simulée';
    log('GPS refusé (' + (err.message || 'erreur') + ') · mode simulé', 'bad');
    paintGeo();
  }, { enableHighAccuracy:true, maximumAge:4000, timeout:8000 });
}

function anchorHere(){
  if(lastFix){
    anchor = { lat:lastFix.lat, lng:lastFix.lng };
    log('Zone ancrée au point GPS courant', 'ok');
  }else{
    log('Pas de GPS : le centre de zone reste la position de départ', '');
  }
  paintGeo();
}

function simulateMove(){
  if(geoOn){
    log('Arrêtez le GPS pour simuler un déplacement', '');
    return;
  }
  const target = Math.min(140, radius + 35);
  let d = simDist;
  const step = () => {
    d = Math.min(target, d + 12);
    simDist = d;
    $('#sim-move').value = String(Math.round(simDist));
    paintGeo();
    if(d < target) setTimeout(step, 90);
  };
  step();
}

/* ===================== boucle ===================== */
let lastFrame = 0;

function loop(ts){
  requestAnimationFrame(loop);
  if(ts - lastFrame < 110) return;
  lastFrame = ts;

  frames++;
  if(ts - fpsT > 1000){
    $('#fps').textContent = frames + ' im/s';
    frames = 0;
    fpsT = ts;
  }

  sizeCanvas();
  ctx.clearRect(0, 0, stage.clientWidth, stage.clientHeight);

  if(mode === 'cam' && video.readyState >= 2) analyseCamera();
  else analyseSim();

  paintDetection();
}

function clock(){
  $('#clock').textContent = new Date().toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });
}

/* ===================== liens ===================== */
$('#btn-cam').onclick = () => { if(mode === 'cam') stopCam(); else startCam(); };
$('#btn-sim').onclick = () => { if(mode === 'cam') stopCam(); else { log('Déjà en mode simulation', ''); } };

$('#sim-set').addEventListener('click', e => {
  const b = e.target.closest('[data-helmet]');
  if(!b) return;
  simHelmet = b.dataset.helmet === '1';
  simHead.classList.toggle('off', !simHelmet);
  $$('#sim-set button').forEach(x => x.classList.toggle('sel', x === b));
  log('Scène : ' + (simHelmet ? 'avec casque' : 'sans casque'), '');
});

$('#btn-cal').onclick = () => {
  thr = clamp(lastRatio + 0.08, 0.05, 0.9);
  $('#thr').value = String(Math.round(thr * 100));
  $('#d-thr').textContent = Math.round(thr * 100) + ' %';
  log('Seuil calibré à ' + Math.round(thr * 100) + ' % d’après le fond mesuré', '');
};

$('#thr').oninput = e => {
  thr = Number(e.target.value) / 100;
  $('#d-thr').textContent = e.target.value + ' %';
};

$('#rad').oninput = e => {
  radius = Number(e.target.value);
  paintGeo();
};

$('#sim-move').oninput = e => {
  if(geoOn){ log('Le GPS est actif : la position vient du satellite', ''); return; }
  simDist = Number(e.target.value);
  paintGeo();
};

$('#btn-anchor').onclick = anchorHere;
$('#btn-gps').onclick = toggleGps;
$('#btn-move').onclick = simulateMove;

$('#btn-clear').onclick = () => {
  events.length = 0;
  renderLog();
};

/* ===================== démarrage ===================== */
sizeCanvas();
paintGeo();
renderLog();
clock();
setInterval(clock, 15000);
setInterval(paintGeo, 1000);
log('Système de détection prêt · mode simulé', 'ok');
requestAnimationFrame(loop);
