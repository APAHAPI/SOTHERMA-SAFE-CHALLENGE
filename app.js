'use strict';

/* ===================== données de démo ===================== */
const ZONES = [
  { id:'emb', name:'Atelier embouteillage', ppe:['casque','gilet','chaussures','lunettes'] },
  { id:'exp', name:'Quai d’expédition',     ppe:['casque','gilet','chaussures'] },
  { id:'fro', name:'Chambre froide',        ppe:['casque','gilet','gants','chaussures'] },
  { id:'mnt', name:'Atelier maintenance',   ppe:['casque','lunettes','gants','chaussures'] }
];

const PPE = {
  casque:'Casque de protection',
  gilet:'Gilet réfléchissant',
  chaussures:'Chaussures de sécurité',
  lunettes:'Lunettes de protection',
  gants:'Gants anti-coupure'
};

const PEOPLE = [
  { id:'1042', name:'Amine Belhaj',   team:'Ligne 2',      hue:42 },
  { id:'1077', name:'Salma Idrissi',  team:'Expédition',   hue:210 },
  { id:'1093', name:'Youssef Amrani', team:'Maintenance',  hue:150 },
  { id:'1108', name:'Nadia Ouchen',   team:'Qualité',      hue:280 },
  { id:'1121', name:'Réda Bakkali',   team:'Quai',         hue:15 },
  { id:'1134', name:'Hind Fassi',     team:'Chambre froide', hue:190 }
];

const CATS = [
  { id:'sol',    n:'Sol glissant',      s:'Fuite, huile, eau' },
  { id:'elec',   n:'Électricité',       s:'Câble, prise, tableau' },
  { id:'machine',n:'Machine',           s:'Protection, arrêt' },
  { id:'chim',   n:'Produit chimique',  s:'Fuite, étiquette' },
  { id:'epi',    n:'EPI manquant',      s:'Casque, gilet, gants' },
  { id:'autre',  n:'Autre risque',      s:'À décrire au HSE' }
];

const SEV = [
  { id:'Faible', c:'low' },
  { id:'Moyen',  c:'mid' },
  { id:'Élevé',  c:'high' }
];

/* ===================== état ===================== */
const KEY = 'sotherma-safe-v1';

function seed(){
  return {
    zone:'emb',
    cam:'ok',
    worker:null,
    streak:0,
    stats:{ checks:41, conform:36 },
    zoneConf:{ emb:88, exp:94, fro:76, mnt:82 },
    scores:{
      '1077':{ name:'Salma Idrissi',   pts:240 },
      '1042':{ name:'Amine Belhaj',   pts:180 },
      '1093':{ name:'Youssef Amrani', pts:120 },
      '1108':{ name:'Nadia Ouchen',   pts:95  },
      '1121':{ name:'Réda Bakkali',   pts:80  }
    },
    reports:[
      { id:'S-014', cat:'Fuite / sol glissant', zone:'emb', sev:'Élevé', at:'09:12', status:'À traiter' },
      { id:'S-013', cat:'Palette mal rangée',   zone:'exp', sev:'Moyen', at:'08:40', status:'En cours'  },
      { id:'S-012', cat:'Câble dénudé',         zone:'mnt', sev:'Élevé', at:'07:55', status:'Traité'   },
      { id:'S-011', cat:'Chariot sans avertisseur', zone:'exp', sev:'Faible', at:'07:20', status:'Traité' }
    ],
    seq:15
  };
}

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return seed();
    const saved = JSON.parse(raw);
    const s = Object.assign(seed(), saved);
    s.worker = null;                 // on démarre toujours sur l'accueil
    return s;
  }catch(e){ return seed(); }
}

let state = load();

function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){}
}

/* ===================== outils ===================== */
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const currentZone = () => ZONES.find(z => z.id === state.zone) || ZONES[0];
const zoneName = id => (ZONES.find(z => z.id === id) || {}).name || '—';
const conformRate = () => state.stats.checks ? Math.round(state.stats.conform / state.stats.checks * 100) : 0;
const nowTime = () => new Date().toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });

function esc(s){
  return String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
}

function toast(msg){
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('on'), 2400);
}

function addPoints(w, pts){
  if(!w || !w.id) return;
  const entry = state.scores[w.id] || (state.scores[w.id] = { name:w.name, pts:0 });
  entry.name = w.name;
  entry.pts += pts;
}

function ranking(){
  return Object.entries(state.scores)
    .map(([id, v]) => ({ id, name:v.name, pts:v.pts }))
    .sort((a, b) => b.pts - a.pts);
}

function rankOf(id){
  const i = ranking().findIndex(r => r.id === id);
  return i < 0 ? null : { pos:i + 1, total:ranking().length };
}

/* ===================== navigation ===================== */
const SCREENS = ['idle','checkin','scan','result','report','dash'];
let current = 'idle';
let scanTimers = [];

function clearScan(){
  scanTimers.forEach(clearTimeout);
  scanTimers = [];
}

function syncZone(){
  $$('[data-zone-name]').forEach(el => { el.textContent = currentZone().name; });
}

function go(id){
  clearScan();
  current = id;
  SCREENS.forEach(s => $('#s-' + s).classList.toggle('on', s === id));
  syncZone();
  if(id === 'idle') renderIdle();
  if(id === 'dash') renderDash();
  if(id === 'report') renderReport();
  resetIdleTimer();
}

/* retour à l'accueil après inactivité (comportement borne) */
let idleTimer;
function resetIdleTimer(){
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if(current !== 'idle') go('idle');
  }, 100000);
}

/* ===================== horloge ===================== */
function tick(){
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  $$('[data-clock]').forEach(el => { el.textContent = hh + ':' + mm; });
  const date = d.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' });
  $$('[data-date]').forEach(el => { el.textContent = date; });
}

/* ===================== accueil ===================== */
function renderIdle(){
  syncZone();
  const open = state.reports.filter(r => r.status !== 'Traité').length;
  $('#kpi-inline').textContent =
    `${state.stats.checks} contrôles · ${conformRate()} % conformes`;

  const feed = [
    `<b>${state.stats.checks}</b> contrôles EPI aujourd’hui · <b>${conformRate()} %</b> conformes`,
    open
      ? `<b>${open}</b> signalement${open > 1 ? 's' : ''} en attente de traitement`
      : 'Aucun signalement en attente',
    state.zoneConf[state.zone] < 80
      ? `Zone fragile : ${state.zoneConf[state.zone]} % de conformité cette semaine`
      : `Bon réflexe : ${state.zoneConf[state.zone]} % de conformité cette semaine`
  ];
  $('#idle-feed').innerHTML = feed.map(t => `<li>${t}</li>`).join('');
}

/* ===================== identification ===================== */
function renderPeople(){
  $('#people').innerHTML = PEOPLE.map(p => `
    <button class="person" data-person="${p.id}">
      <span class="avatar" style="--h:${p.hue}">${p.name.split(' ').map(x => x[0]).join('')}</span>
      <span>
        <span class="p-name">${esc(p.name)}</span>
        <span class="p-team">${esc(p.team)} · ${p.id}</span>
      </span>
    </button>`).join('');
}

function chooseWorker(id){
  const p = PEOPLE.find(x => x.id === id);
  if(!p) return;
  state.worker = p;
  save();
  go('scan');
  startScan();
}

/* ===================== contrôle caméra ===================== */
function startScan(){
  const z = currentZone();
  const w = state.worker;

  $('#scan-who').textContent = w ? `${w.name} · ${w.id}` : 'Visiteur';
  $('#scan-rule').textContent =
    'Règle de la zone : ' + z.ppe.map(k => PPE[k].toLowerCase()).join(', ') + ' obligatoires.';
  $('#cam-status').textContent = 'Analyse de votre équipement…';

  const failKey = state.cam === 'fail' ? z.ppe[z.ppe.length - 1] : null;

  $('#checks').innerHTML = z.ppe.map(k => `
    <li class="check" data-k="${k}">
      <span class="ico">…</span>
      <span class="nm">${PPE[k]}</span>
      <span class="st">Analyse</span>
    </li>`).join('');

  const items = $$('#checks .check');

  items.forEach((li, i) => {
    scanTimers.push(setTimeout(() => {
      if(current !== 'scan') return;
      const bad = li.dataset.k === failKey;
      li.classList.add(bad ? 'bad' : 'ok');
      li.querySelector('.ico').textContent = bad ? '✕' : '✓';
      li.querySelector('.st').textContent = bad ? 'Manquant' : 'OK';
      if(bad) $('#cam-status').textContent = 'EPI manquant détecté';
    }, 500 + i * 460));
  });

  scanTimers.push(setTimeout(() => {
    if(current !== 'scan') return;
    finishScan(failKey);
  }, 700 + items.length * 460));
}

function finishScan(failKey){
  const z = currentZone();
  const w = state.worker || { id:'0000', name:'Visiteur' };

  state.stats.checks += 1;

  if(failKey){
    state.reports.unshift({
      id:'S-' + String(state.seq++).padStart(3, '0'),
      cat:'EPI manquant — ' + PPE[failKey],
      zone:z.id, sev:'Moyen', at:nowTime(), status:'À traiter', by:w.id
    });
    state.streak = 0;
    save();
    showFail(failKey);
  }else{
    state.stats.conform += 1;
    state.streak += 1;
    const pts = 40 + (state.streak >= 3 ? 10 : 0);
    addPoints(w, pts);
    save();
    showPass(pts);
  }
  go('result');
}

function showPass(pts){
  const z = currentZone();
  const w = state.worker || { name:'Visiteur' };
  const rank = rankOf(w.id);

  $('#result').className = 'result pass';
  $('#result').innerHTML = `
    <div class="badge-ico"><svg><use href="#i-check"/></svg></div>
    <p class="eyebrow">Contrôle terminé · ${nowTime()}</p>
    <h1>Accès autorisé</h1>
    <p class="muted">${esc(w.name)} · ${esc(z.name)}</p>
    <div class="pills">${z.ppe.map(k => `<span class="pill">${PPE[k]}</span>`).join('')}</div>
    <div class="pts">+${pts} points${state.streak >= 3 ? '<span>série de ' + state.streak + '</span>' : ''}</div>
    ${rank ? `<p class="muted small">${rank.pos}<sup>${rank.pos === 1 ? 'er' : 'e'}</sup> de la semaine · ${state.scores[w.id].pts} points</p>` : ''}
    <div class="actions">
      <button class="btn btn-primary" id="btn-done">Terminer</button>
    </div>`;
  $('#btn-done').onclick = () => go('idle');
}

function showFail(failKey){
  const z = currentZone();

  $('#result').className = 'result fail';
  $('#result').innerHTML = `
    <div class="badge-ico"><svg><use href="#i-x"/></svg></div>
    <p class="eyebrow">Contrôle terminé · ${nowTime()}</p>
    <h1>EPI manquant</h1>
    <p class="muted">${PPE[failKey]} · ${esc(z.name)}</p>
    <div class="pills">
      ${z.ppe.map(k => `<span class="pill${k === failKey ? ' bad' : ''}">${PPE[k]}</span>`).join('')}
    </div>
    <p class="muted small">Non-conformité enregistrée. Le responsable HSE est prévenu.</p>
    <div class="actions">
      <div class="row">
        <button class="btn btn-primary" id="btn-fix">Je corrige</button>
        <button class="btn btn-ghost" id="btn-signal">Signaler</button>
      </div>
      <button class="link" id="btn-quit">Terminer sans points</button>
    </div>`;

  $('#btn-fix').onclick = () => { state.cam = 'ok'; save(); go('scan'); startScan(); };
  $('#btn-signal').onclick = () => go('report');
  $('#btn-quit').onclick = () => go('idle');
}

/* ===================== signalement ===================== */
let pick = { cat:null, sev:'Moyen' };

function renderReport(){
  pick = { cat:null, sev:'Moyen' };
  syncZone();
  $('#report-who').textContent = state.worker ? state.worker.name : 'Visiteur';

  $('#cats').innerHTML = CATS.map(c => `
    <button class="cat" data-cat="${c.id}">${c.n}<span>${c.s}</span></button>`).join('');

  $('#sev').innerHTML = SEV.map(s => `
    <button class="${s.c}${s.id === 'Moyen' ? ' sel' : ''}" data-sev="${s.id}">${s.id}</button>`).join('');
}

function selectCat(id){
  pick.cat = id;
  $$('#cats .cat').forEach(b => b.classList.toggle('sel', b.dataset.cat === id));
}

function selectSev(id){
  pick.sev = id;
  $$('#sev button').forEach(b => b.classList.toggle('sel', b.dataset.sev === id));
}

function sendReport(){
  if(!pick.cat){ toast('Choisissez d’abord un type de risque'); return; }

  const cat = CATS.find(c => c.id === pick.cat).n;
  const z = currentZone();
  const id = 'S-' + String(state.seq++).padStart(3, '0');

  state.reports.unshift({
    id, cat, zone:z.id, sev:pick.sev, at:nowTime(), status:'À traiter',
    by:state.worker ? state.worker.id : null
  });

  if(state.worker) addPoints(state.worker, 30);
  save();

  $('#result').className = 'result pass';
  $('#result').innerHTML = `
    <div class="badge-ico"><svg><use href="#i-check"/></svg></div>
    <p class="eyebrow">Signalement envoyé · ${nowTime()}</p>
    <h1>Merci</h1>
    <p class="muted">${esc(cat)} · ${esc(z.name)} · gravité ${pick.sev.toLowerCase()}</p>
    <p class="ticket-no">Ticket ${id}</p>
    ${state.worker ? '<div class="pts">+30 points</div>' : ''}
    <p class="muted small">Le responsable HSE reçoit l’alerte. Le suivi est visible dans le pilotage.</p>
    <div class="actions">
      <button class="btn btn-primary" id="btn-done">Terminer</button>
    </div>`;
  $('#btn-done').onclick = () => go('idle');

  go('result');
}

/* ===================== pilotage ===================== */
function renderDash(){
  const open = state.reports.filter(r => r.status !== 'Traité').length;

  $('#kpis').innerHTML = [
    { v:state.stats.checks, l:'Contrôles' },
    { v:conformRate() + ' %', l:'Conformité' },
    { v:open, l:'Signalements ouverts' },
    { v:Object.keys(state.scores).length, l:'Participants' }
  ].map(k => `<div class="kpi"><div class="v">${k.v}</div><div class="l">${k.l}</div></div>`).join('');

  const cls = { 'À traiter':'open', 'En cours':'work', 'Traité':'done' };

  $('#tickets').innerHTML = state.reports.slice(0, 8).map(r => {
    const color = r.sev === 'Élevé' ? 'var(--red)' : r.sev === 'Moyen' ? '#F0A93A' : 'var(--green)';
    return `<li class="ticket">
      <span class="sevdot" style="background:${color}"></span>
      <span class="t-main">
        <span class="t-cat">${esc(r.cat)}</span>
        <span class="t-sub">${r.id} · ${esc(zoneName(r.zone))} · ${r.at}</span>
      </span>
      <span class="tag ${cls[r.status] || 'open'}">${r.status}</span>
    </li>`;
  }).join('') || '<li class="t-sub">Aucun signalement.</li>';

  $('#zonebars').innerHTML = ZONES.map(z => {
    const v = state.zoneConf[z.id] || 0;
    const cls2 = v < 80 ? 'low' : v < 90 ? 'mid' : '';
    return `<div>
      <div class="zb-head"><span>${esc(z.name)}</span><b>${v} %</b></div>
      <div class="bar"><i class="${cls2}" style="width:${v}%"></i></div>
    </div>`;
  }).join('');

  const me = state.worker ? state.worker.id : null;
  $('#lb').innerHTML = ranking().slice(0, 5).map((r, i) => `
    <li class="${r.id === me ? 'me' : ''}">
      <span class="pos">${i + 1}</span>
      <span class="nm">${esc(r.name)}</span>
      <span class="pt">${r.pts}</span>
    </li>`).join('');
}

/* ===================== mode démo ===================== */
function renderDemo(){
  $('#demo-zones').innerHTML = ZONES.map(z =>
    `<button data-zone="${z.id}" class="${z.id === state.zone ? 'sel' : ''}">${esc(z.name)}</button>`).join('');
  $$('#demo-cam button').forEach(b =>
    b.classList.toggle('sel', b.dataset.cam === state.cam));
}

function openDemo(){
  renderDemo();
  $('#demo').classList.add('on');
}

function closeDemo(){
  $('#demo').classList.remove('on');
}

/* ===================== ondes Material (ripple) ===================== */
const RIPPLE_TARGETS = '.btn,.action-card,.person,.cat,.sev button,.chip,.icon-btn,.text-btn,.link,.opts button';

function ripple(e){
  const el = e.target.closest(RIPPLE_TARGETS);
  if(!el) return;
  const r = el.getBoundingClientRect();
  const d = Math.max(r.width, r.height) * 1.1;
  const s = document.createElement('span');
  s.className = 'ripple';
  s.style.width = s.style.height = d + 'px';
  s.style.left = (e.clientX - r.left - d / 2) + 'px';
  s.style.top = (e.clientY - r.top - d / 2) + 'px';
  el.appendChild(s);
  setTimeout(() => s.remove(), 600);
}

/* ===================== liens ===================== */
function wire(){
  $('#btn-start').onclick  = () => { go('checkin'); renderPeople(); };
  $('#btn-report').onclick = () => go('report');
  $('#btn-dash').onclick   = () => go('dash');

  $('#btn-zone').onclick = () => {
    const i = ZONES.findIndex(z => z.id === state.zone);
    const next = ZONES[(i + 1) % ZONES.length];
    state.zone = next.id;
    save();
    syncZone();
    renderIdle();
    if(current === 'report') renderReport();
    toast('Zone : ' + next.name);
  };

  $('#people').addEventListener('click', e => {
    const b = e.target.closest('[data-person]');
    if(b) chooseWorker(b.dataset.person);
  });

  $('#cats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if(b) selectCat(b.dataset.cat);
  });

  $('#sev').addEventListener('click', e => {
    const b = e.target.closest('[data-sev]');
    if(b) selectSev(b.dataset.sev);
  });

  $('#btn-send').onclick = sendReport;

  $$('[data-back]').forEach(b => { b.onclick = () => go('idle'); });

  $('#btn-demo').onclick  = openDemo;
  $('#demo-close').onclick = closeDemo;

  $('#demo-zones').addEventListener('click', e => {
    const b = e.target.closest('[data-zone]');
    if(!b) return;
    state.zone = b.dataset.zone;
    save();
    syncZone();
    renderDemo();
    renderIdle();
  });

  $('#demo-cam').addEventListener('click', e => {
    const b = e.target.closest('[data-cam]');
    if(!b) return;
    state.cam = b.dataset.cam;
    save();
    renderDemo();
  });

  $('#demo-reset').onclick = () => {
    try{ localStorage.removeItem(KEY); }catch(e){}
    state = seed();
    save();
    closeDemo();
    go('idle');
    toast('Données de démo réinitialisées');
  };

  $('#demo').addEventListener('click', e => {
    if(e.target.id === 'demo') closeDemo();
  });

  document.addEventListener('keydown', e => {
    if(e.key === 'Escape') closeDemo();
  });

  /* activité = on repousse le retour automatique */
  ['pointerdown','keydown'].forEach(ev =>
    document.addEventListener(ev, resetIdleTimer, { passive:true }));

  document.addEventListener('pointerdown', ripple, { passive:true });
}

/* ===================== écran toujours allumé ===================== */
let wakeLock = null;
async function keepAwake(){
  try{
    if('wakeLock' in navigator && !wakeLock){
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  }catch(e){}
}
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState === 'visible') keepAwake();
});

/* ===================== démarrage ===================== */
wire();
go('idle');
tick();
setInterval(tick, 15000);
keepAwake();
