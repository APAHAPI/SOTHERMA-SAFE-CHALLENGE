'use strict';

/* =====================================================================
   SOTHERMA SAFE — détection caméra (page séparée)
   1. Objet   : modèle AI local (YOLO11n PPE, ONNX) — pas de règle de couleur
   2. Casque  : classe « Casque » / « Sans casque » / « Personne »
   3. Zone    : position GPS ou simulée, alerte si sortie du rayon
   ===================================================================== */

const $  = (s, r = document) => r.querySelector(s);

const stage   = $('#stage');
const video   = $('#video');
const headbox = $('#headbox');
const hbLabel = $('#hb-label');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;

/* --- caméra --- */
let stream = null;
let camToken = 0;              // annule une demande de caméra restée sans réponse
const CAM_TIMEOUT = 12000;
let camReady = false;

/* --- détection AI --- */
let conf = 0.35;               // seuil de confiance du modèle
const DETECT_EVERY = 220;      // ms entre deux analyses
const HOLD = 1500;             // garde le dernier résultat si le modèle ne voit rien

let pick = null;               // meilleure détection utile
let pickAt = 0;
let verdict = null;            // true = casque
let pendingCls = null, pendingN = 0;
let scoreSm = null;
let boxSm = null;
let busy = false;
let detectAt = 0;
let runs = 0, runT = 0;
let frames = 0, fpsT = 0, lastFrame = 0;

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

/* ===================== modèle AI ===================== */
function loadModel(){
  $('#cam-state').innerHTML = '<i class="dot"></i> Chargement du modèle AI…';
  log('Chargement du modèle AI (local)…', '');
  AI.load()
    .then(() => {
      log('Modèle AI prêt · YOLO11n PPE', 'ok');
      $('#cam-state').innerHTML = '<i class="dot ok"></i> Modèle AI prêt';
      paintDetection();
    })
    .catch(err => {
      log('Modèle AI non chargé (' + (err && err.message || 'erreur') + ')', 'bad');
      $('#cam-state').innerHTML = '<i class="dot bad"></i> Modèle AI absent';
      paintDetection();
    });
}

/* ===================== cadre ===================== */
function positionBox(){
  if(!camReady || !boxSm){ headbox.hidden = true; return; }
  headbox.hidden = false;
  const vw = video.videoWidth || 640, vh = video.videoHeight || 360;
  const sw = stage.clientWidth, sh = stage.clientHeight;
  const s = Math.min(sw / vw, sh / vh);
  const r = { x:(sw - vw * s) / 2, y:(sh - vh * s) / 2, w:vw * s, h:vh * s };
  headbox.style.left = (r.x + boxSm.x * r.w) + 'px';
  headbox.style.top = (r.y + boxSm.y * r.h) + 'px';
  headbox.style.width = (boxSm.w * r.w) + 'px';
  headbox.style.height = (boxSm.h * r.h) + 'px';
}

window.addEventListener('resize', positionBox);

/* ===================== caméra ===================== */
async function startCam(){
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    log('Caméra non disponible dans ce navigateur', 'bad');
    return;
  }

  const btn = $('#btn-cam');
  const token = ++camToken;
  btn.textContent = 'Demande d’accès…';
  btn.disabled = true;

  const timer = setTimeout(() => {
    if(token !== camToken) return;
    camToken++;
    btn.disabled = false;
    btn.textContent = 'Activer la caméra';
    log('Pas de réponse de la caméra après ' + CAM_TIMEOUT / 1000 + ' s', 'bad');
  }, CAM_TIMEOUT);

  try{
    const s = await navigator.mediaDevices.getUserMedia({
      video:{ facingMode:'user', width:{ ideal:1280 }, height:{ ideal:720 } }, audio:false
    });
    if(token !== camToken){ s.getTracks().forEach(t => t.stop()); return; }
    clearTimeout(timer);
    stream = s;
    video.srcObject = stream;
    await video.play().catch(() => {});

    camReady = true;
    pick = null;
    boxSm = null;
    document.body.classList.add('cam');
    stage.classList.add('live');
    btn.disabled = false;
    btn.textContent = 'Arrêter la caméra';
    $('#cam-state').innerHTML = AI.ready
      ? '<i class="dot ok"></i> Caméra réelle · modèle AI'
      : '<i class="dot"></i> Caméra réelle';
    log('Caméra activée · analyse AI', 'ok');
    paintDetection();
  }catch(err){
    clearTimeout(timer);
    if(token !== camToken) return;
    btn.disabled = false;
    btn.textContent = 'Activer la caméra';
    log('Caméra refusée (' + (err.name || 'erreur') + ')', 'bad');
  }
}

function stopCam(){
  if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  video.srcObject = null;
  camReady = false;
  pick = null;
  pickAt = 0;
  verdict = null;
  pendingCls = null; pendingN = 0;
  scoreSm = null;
  boxSm = null;
  busy = false;
  document.body.classList.remove('cam');
  stage.classList.remove('live');
  $('#btn-cam').disabled = false;
  $('#btn-cam').textContent = 'Activer la caméra';
  $('#cam-state').innerHTML = AI.ready
    ? '<i class="dot ok"></i> Modèle AI prêt'
    : '<i class="dot"></i> Caméra arrêtée';
  headbox.hidden = true;
  paintDetection();
  log('Caméra arrêtée', '');
}

/* ===================== interface ===================== */
function paintDetection(){
  const v = $('#verdict');
  const d = $('#d-verdict');
  const st = $('#d-state');
  const m = $('#d-meter');

  if(!camReady || verdict === null || !boxSm){
    v.textContent = '—';
    v.className = 'verdict';
    d.textContent = '—';
    d.className = 'big';
    st.textContent = '—';
    st.className = 'chipc';
    m.style.width = '0';
    m.className = '';
    $('#d-margin').textContent = '—';
    $('#d-ratio').textContent = '—';
    $('#d-note').textContent = !AI.ready
      ? 'Le modèle AI se charge. Il reste sur cette machine (aucune image envoyée).'
      : camReady
        ? 'Rien à l’image. Placez votre tête face à la caméra.'
        : 'Activez la caméra pour lancer la détection.';
    stage.classList.remove('bad');
    headbox.hidden = true;
    return;
  }

  const ok = verdict;

  v.textContent = ok ? 'Casque détecté' : 'Pas de casque';
  v.className = 'verdict ' + (ok ? 'ok' : 'bad');

  d.textContent = ok ? 'Casque' : 'Sans casque';
  d.className = 'big ' + (ok ? 'ok' : 'bad');

  st.textContent = ok ? 'Conforme' : 'Alerte';
  st.className = 'chipc ' + (ok ? 'ok' : 'bad');

  hbLabel.textContent = ok ? 'Casque' : 'Sans casque';
  headbox.classList.toggle('bad', !ok);

  $('#d-note').textContent = 'Modèle AI local (YOLO11n). Il reconnaît le casque, même sombre : la couleur n’est pas utilisée.';
  $('#d-margin').textContent = pick ? pick.name : '—';
  $('#d-ratio').textContent = Math.round((scoreSm || 0) * 100) + ' %';
  m.style.width = Math.min(100, (scoreSm || 0) * 130) + '%';
  m.className = ok ? '' : 'bad';
  stage.classList.toggle('bad', !ok);
}

/* ===================== analyse ===================== */
function headFrom(d){
  /* une « personne » est un corps : on cadre le haut, là où est la tête */
  if(d.i === 5) return { x:d.x, y:d.y, w:d.w, h:d.h * 0.38, score:d.score, name:d.name, i:d.i };
  return d;
}

function applyDetections(list, now){
  const cands = list.filter(d => d.i === 0 || d.i === 2 || d.i === 5);
  const best = cands.find(d => d.i === 0 || d.i === 2) || cands[0];

  if(!best){
    if(now - pickAt > HOLD){
      pick = null; verdict = null; scoreSm = null; boxSm = null;
      paintDetection();
    }
    return;
  }

  pickAt = now;
  pick = best;

  const b = headFrom(best);
  boxSm = boxSm
    ? { x:mix(boxSm.x, b.x, 0.45), y:mix(boxSm.y, b.y, 0.45), w:mix(boxSm.w, b.w, 0.45), h:mix(boxSm.h, b.h, 0.45) }
    : { x:b.x, y:b.y, w:b.w, h:b.h };

  scoreSm = scoreSm === null ? best.score : mix(scoreSm, best.score, 0.45);

  /* le verdict ne change qu'après deux analyses de suite dans le même sens */
  const cls = best.i === 0 ? 'ok' : 'bad';
  if(verdict === null){
    verdict = cls === 'ok';
  }else if((cls === 'ok') !== verdict){
    if(pendingCls === cls) pendingN++;
    else { pendingCls = cls; pendingN = 1; }
    if(pendingN >= 2){ verdict = cls === 'ok'; pendingCls = null; pendingN = 0; }
  }else{
    pendingCls = null; pendingN = 0;
  }

  paintDetection();
}

function loop(ts){
  requestAnimationFrame(loop);
  if(ts - lastFrame < 100) return;
  lastFrame = ts;

  frames++;
  if(ts - fpsT > 1000){
    $('#fps').textContent = runs + ' im/s';
    runs = 0;
    fpsT = ts;
  }

  if(!camReady || video.readyState < 2) return;

  positionBox();

  const now = performance.now();
  if(!AI.ready || busy || now - detectAt < DETECT_EVERY) return;

  detectAt = now;
  busy = true;
  const vw = video.videoWidth, vh = video.videoHeight;
  if(!vw || !vh){ busy = false; return; }

  AI.detect(video, vw, vh, conf)
    .then(list => {
      busy = false;
      if(!list) return;
      runs++;
      applyDetections(list, performance.now());
    })
    .catch(err => {
      busy = false;
      log('Erreur du modèle AI (' + (err && err.message || 'erreur') + ')', 'bad');
    });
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

function clock(){
  $('#clock').textContent = new Date().toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });
}

/* ===================== liens ===================== */
$('#btn-cam').onclick = () => { if(camReady) stopCam(); else startCam(); };

$('#thr').oninput = e => {
  conf = Number(e.target.value) / 100;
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
renderLog();
paintGeo();
paintDetection();
clock();
loadModel();
setInterval(clock, 15000);
setInterval(paintGeo, 1000);
log('Système prêt · activez la caméra', 'ok');
requestAnimationFrame(loop);
