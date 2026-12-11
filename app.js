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

/* seuil de déclenchement de l'auto-formation (écarts cumulés) */
const TRAIN_AT = 3;

const MODULES = {
  casque:{
    title:'Le casque qui sauve',
    video:'Simulation : un outil tombe de 3 m. Sans casque, le choc est direct. Avec casque, la force est répartie.',
    why:'Le casque se met avant d’entrer en zone et la jugulaire se fixe avant de marcher. Un casque choqué se remplace.',
    quiz:[
      { q:'Un outil tombe de 3 mètres. Que fait le casque ?', a:['Il arrête l’objet','Il répartit le choc sur la tête','Il protège seulement du bruit'], ok:1 },
      { q:'Quand fixez-vous la jugulaire ?', a:['Jamais, c’est plus confortable','Toujours, avant d’entrer en zone','Seulement en hauteur'], ok:1 },
      { q:'Votre casque a reçu un choc fort. Vous…', a:['Continuez avec le même casque','Le montrez au HSE et le remplacez','Le rangez pour le prochain poste'], ok:1 }
    ]
  },
  gilet:{
    title:'Voir et être vu',
    video:'Simulation : un chariot recule. Le conducteur ne voit que les silhouettes claires et réfléchissantes.',
    why:'Le gilet réfléchissant rend visible à 100 m. Un gilet déchiré ou sale ne renvoie plus la lumière.',
    quiz:[
      { q:'Le gilet réfléchissant sert à…', a:['Être vu par les conducteurs d’engins','Tenir chaud','Protéger des produits chimiques'], ok:0 },
      { q:'Un gilet déchiré…', a:['Reste conforme','Se remplace tout de suite','Se porte sous la veste'], ok:1 }
    ]
  },
  chaussures:{
    title:'Les pieds d’abord',
    video:'Simulation : une palette glisse du chariot. La coque de sécurité bloque le choc sur les orteils.',
    why:'La coque protège des chutes d’objets et la semelle anti-dérapante protège des sols mouillés.',
    quiz:[
      { q:'Les chaussures de sécurité protègent contre…', a:['La chute d’objets et la glissade','Le froid seulement','La poussière'], ok:0 },
      { q:'La semelle est usée. Vous…', a:['Attendez la fin du mois','Demandez un remplacement','Ajoutez une semelle fine'], ok:1 }
    ]
  },
  lunettes:{
    title:'Protéger les yeux',
    video:'Simulation : une projection part de la ligne. Les lunettes arrêtent les éclats avant l’œil.',
    why:'Les projections vont vite et ne préviennent pas. Les lunettes de zone se portent par-dessus les lunettes de vue.',
    quiz:[
      { q:'Les lunettes de protection servent contre…', a:['Le soleil seulement','Les projections et la poussière','Le bruit'], ok:1 },
      { q:'Vous portez des lunettes de vue. Vous…', a:['Enlevez toute protection','Portez une protection adaptée par-dessus ou sur mesure','Ne portez rien'], ok:1 }
    ]
  },
  gants:{
    title:'La bonne paire',
    video:'Simulation : une tôle coupe. Le gant anti-coupure arrête la lame, la main reste intacte.',
    why:'Le gant se choisit selon le risque : coupure, chaleur ou produit chimique. Un gant troué ne protège plus.',
    quiz:[
      { q:'Avant de choisir des gants, il faut…', a:['Connaître le risque (coupure, chimique)','Prendre la plus grande taille','Prendre n’importe quelle paire'], ok:0 },
      { q:'Un gant troué…', a:['Se garde pour les petites tâches','Se remplace tout de suite','Se répare avec du ruban'], ok:1 }
    ]
  }
};

/* rappels du jour : une phrase par jour, choisie selon la zone */
const TIPS = [
  { theme:'Réflexe EPI', zones:null,
    text:'Casque, gilet, chaussures : trois secondes de contrôle avant de franchir la porte de zone.',
    why:'Un EPI oublié se voit au contrôle. Un EPI mal fixé ne se voit pas : vérifiez la jugulaire et le scratch du gilet avant d’entrer.' },
  { theme:'Signaler', zones:null,
    text:'Un risque signalé vaut mieux qu’un accident évité par chance.',
    why:'Signaler n’est pas dénoncer. Le signalement ferme la boucle : la zone est corrigée et le responsable HSE suit l’action.' },
  { theme:'Sol mouillé', zones:['emb'],
    text:'Une flaque près de la remplisseuse ne se voit pas sous les bacs. Signalez-la avant la prochaine équipe.',
    why:'La chute sur sol mouillé est la première cause d’accident dans l’atelier. Un signalement de 30 secondes évite des semaines d’arrêt.' },
  { theme:'Machine', zones:['emb'],
    text:'Un convoyeur à l’arrêt peut redémarrer à distance. Ne l’enjambez jamais, même pour deux secondes.',
    why:'La ligne repart depuis la salle de commande, sans voir la zone. Le passage se fait par la porte prévue, jamais par-dessus le tapis.' },
  { theme:'Bruit', zones:['emb'],
    text:'Le bruit de la ligne fatigue sans faire mal. Mettez les bouchons avant d’entrer, pas après.',
    why:'Une exposition forte et courte suffit à abîmer l’audition. Les protections auditives se mettent à la porte de la zone.' },
  { theme:'Chariot', zones:['exp'],
    text:'Regardez les yeux du conducteur de chariot. S’il ne vous regarde pas, il ne vous voit pas.',
    why:'Le chariot s’arrête en quelques mètres seulement. Le contact visuel vaut mieux qu’un coup de klaxon.' },
  { theme:'Chute d’objets', zones:['exp'],
    text:'Rien ne se pose au-dessus d’un passage : la palette qui a l’air stable est souvent celle qui tombe.',
    why:'Les charges se rangent au sol ou dans les racks, jamais contre un mur ou sur un transpalette en attente.' },
  { theme:'Visibilité', zones:['exp'],
    text:'Un gilet sale ne renvoie plus la lumière. Échangez-le au magasin dès qu’il est taché.',
    why:'Le gilet réfléchissant rend visible à 100 m. Une fois taché ou déchiré, il ne renvoie plus la lumière des phares.' },
  { theme:'Froid', zones:['fro'],
    text:'Pas plus de 20 minutes d’affilée en chambre négative. Sortez, réchauffez vos mains, puis revenez.',
    why:'Le corps perd de la chaleur plus vite qu’il n’en produit. Les mains engourdies lâchent les charges sans prévenir.' },
  { theme:'Sol gelé', zones:['fro'],
    text:'Au froid, les semelles durcissent et glissent. Pas courts, mains libres, appuis à plat.',
    why:'La glissade est la première cause de chute en chambre froide. On marche en petits pas et on garde une main libre pour l’appui.' },
  { theme:'Gants', zones:['fro'],
    text:'Un gant humide colle au métal froid. Changez-le avant de toucher les chariots.',
    why:'L’humidité dans le gant accélère le froid et provoque des gelures. Une paire de rechange est disponible au sas.' },
  { theme:'Consignation', zones:['mnt'],
    text:'Avant d’ouvrir une armoire : couper, consigner, vérifier l’absence de tension.',
    why:'Une machine peut être réalimentée par un autre poste. Le cadenas personnel est la seule preuve que personne ne la remettra sous tension.' },
  { theme:'Projections', zones:['mnt'],
    text:'Les lunettes se portent avant de nettoyer, pas après la première projection.',
    why:'Les éclats vont vite et ne préviennent pas. Les lunettes de zone se portent par-dessus les lunettes de vue.' },
  { theme:'Câble', zones:['mnt'],
    text:'Un câble dénudé se signale même s’il fonctionne encore.',
    why:'Un câble abîmé chauffe puis lâche. Le signalement est immédiat, la réparation attend le service maintenance.' }
];

/* ===================== état ===================== */
const KEY = 'sotherma-safe-v1';

function seed(){
  return {
    zone:'emb',
    cam:'ok',
    worker:null,
    streak:0,
    tips:{},
    aware:true,
    stats:{ checks:41, conform:36 },
    zoneConf:{ emb:88, exp:94, fro:76, mnt:82 },
    scores:{
      '1077':{ name:'Salma Idrissi',   pts:240 },
      '1042':{ name:'Amine Belhaj',   pts:180 },
      '1093':{ name:'Youssef Amrani', pts:120 },
      '1108':{ name:'Nadia Ouchen',   pts:95  },
      '1121':{ name:'Réda Bakkali',   pts:80  }
    },
    fails:{
      '1042':{ count:3, byPpe:{ casque:2, gilet:1 } },
      '1121':{ count:1, byPpe:{ chaussures:1 } }
    },
    formations:{
      '1077':{ module:'gilet', title:'Voir et être vu', score:2, total:2, at:'08:05' }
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

/* notification en haut à droite : glisse depuis le bord, barre de temps,
   disparaît seule ; un clic la réduit puis la fait sortir vers la droite */
const NOTE_MS = 3800;
/* une phrase de sensibilisation reste plus longtemps à l’écran */
const NOTE_LIFE = { aware: 8000 };
const NOTE_ICON = { info:'i-bell', ok:'i-check', warn:'i-alert', aware:'i-shield' };

function toast(msg, tone = 'info', ms){
  const box = $('#toasts');
  if(!box) return;
  while(box.children.length >= 3) box.lastElementChild.remove();

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'note ' + tone;
  el.innerHTML =
    `<span class="note-ico"><svg><use href="#${NOTE_ICON[tone] || NOTE_ICON.info}"/></svg></span>` +
    `<span class="note-text">${esc(msg)}</span>` +
    `<span class="note-bar"><i></i></span>`;

  const life = ms || NOTE_LIFE[tone] || NOTE_MS;
  el.querySelector('.note-bar i').style.animationDuration = life + 'ms';

  box.prepend(el);
  el._timer = setTimeout(() => dismissNote(el), life);
  el.onclick = () => {
    clearTimeout(el._timer);
    el.classList.add('shrink');
    setTimeout(() => dismissNote(el), 150);
  };
}

function dismissNote(el){
  if(!el.isConnected || el.classList.contains('out')) return;
  clearTimeout(el._timer);
  el.classList.add('out');
  setTimeout(() => el.remove(), 340);
}

/* messages de sensibilisation, tirés au hasard pendant la journée */
const AWARENESS = [
  'Le réflexe qui sauve : regarder avant de franchir une porte de zone.',
  'Une zone propre est une zone sûre. Rangez un outil avant de partir.',
  'Signaler n’est pas dénoncer : c’est protéger la personne qui vient après vous.',
  'Boire de l’eau toutes les heures évite la fatigue de fin de poste.',
  'Mains libres, pas courts : la règle en zone humide.',
  'Un collègue distrait ? Parlez-lui avant qu’il ne se blesse.',
  'Le gilet se vérifie en trois secondes : fermé, propre, réfléchissant.',
  'La précipitation de fin de poste cause plus d’accidents que la machine.',
  'Cinq minutes de rangement évitent une chute.',
  'L’entraide entre collègues est la meilleure des protections.',
  'Un casque choqué se remplace, même s’il paraît intact.',
  'Le dernier contrôle de la journée vaut autant que le premier.',
  'Un bruit fort fatigue sans faire mal : protégez vos oreilles.',
  'Personne ne connaît mieux votre poste que vous. Vos idées comptent.'
];

let awareLast = -1;
function awarenessPing(){
  let i = Math.floor(Math.random() * AWARENESS.length);
  while(AWARENESS.length > 1 && i === awareLast) i = Math.floor(Math.random() * AWARENESS.length);
  awareLast = i;
  toast(AWARENESS[i], 'aware');
}

/* tirage automatique : seulement si l’option est active et sans feuille ouverte */
function maybeAwareness(){
  if(!state.aware) return false;
  if(document.visibilityState !== 'visible' || $('.scrim.on')) return false;
  awarenessPing();
  return true;
}

function scheduleAwareness(){
  setTimeout(() => {
    maybeAwareness();
    scheduleAwareness();
  }, 30000 + Math.random() * 25000);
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
const SCREENS = ['idle','checkin','scan','result','report','form','dash'];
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
  if(id === 'form') renderForm();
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

/* ===================== rappel du jour ===================== */
function dayKey(d = new Date()){
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function tipOfDay(){
  const d = new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const pool = TIPS.filter(t => !t.zones || t.zones.includes(state.zone));
  return pool[day % pool.length];
}

function weekStrip(){
  const out = [];
  for(let i = 6; i >= 0; i--){
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({
      l: d.toLocaleDateString('fr-FR', { weekday:'narrow' }),
      read: !!state.tips[dayKey(d)],
      today: i === 0
    });
  }
  return out;
}

/* jours lus d’affilée, en comptant la veille si aujourd’hui n’est pas encore lu */
function tipStreak(){
  let n = 0;
  const d = new Date();
  if(!state.tips[dayKey(d)]) d.setDate(d.getDate() - 1);
  while(state.tips[dayKey(d)]){
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function renderTip(){
  const t = tipOfDay();
  const read = state.tips[dayKey()];
  $('#tip-kicker').textContent = t.theme;
  $('#tip-line').textContent = t.text;
  const st = $('#tip-state');
  st.textContent = read ? 'Lu' : 'Lire';
  st.classList.toggle('read', !!read);
}

function openTip(){
  const t = tipOfDay();
  const read = state.tips[dayKey()];
  const n = tipStreak();

  $('#tip-date').textContent =
    new Date().toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }) +
    ' · ' + currentZone().name;
  $('#tip-theme').textContent = t.theme;
  $('#tip-text').textContent = t.text;
  $('#tip-why').textContent = t.why;
  $('#tip-streak').textContent = n ? 'Série : ' + n + ' jour' + (n > 1 ? 's' : '') : 'Pas encore de série';
  $('#tip-week').innerHTML = weekStrip().map(d =>
    `<span class="wd${d.read ? ' read' : ''}${d.today ? ' today' : ''}"><i></i><b>${esc(d.l)}</b></span>`).join('');

  const b = $('#tip-read');
  if(read){
    b.textContent = 'Lu aujourd’hui à ' + read;
    b.disabled = true;
  }else{
    b.textContent = 'J’ai lu le rappel';
    b.disabled = false;
  }
  $('#tip').classList.add('on');
}

function closeTip(){
  $('#tip').classList.remove('on');
}

function markTipRead(){
  const k = dayKey();
  if(state.tips[k]) return;
  state.tips[k] = nowTime();
  save();
  renderTip();
  openTip();
  const n = tipStreak();
  toast('Rappel lu · série de ' + n + ' jour' + (n > 1 ? 's' : ''), 'ok');
}

/* ===================== accueil ===================== */
function renderIdle(){
  renderTip();
  syncZone();
  const open = state.reports.filter(r => r.status !== 'Traité').length;
  $('#kpi-inline').textContent =
    `${state.stats.checks} contrôles · ${conformRate()} % conformes`;

  const need = PEOPLE.filter(p => trainingStatus(p).state === 'need').length;

  const feed = [
    `<b>${state.stats.checks}</b> contrôles EPI aujourd’hui · <b>${conformRate()} %</b> conformes`,
    open
      ? `<b>${open}</b> signalement${open > 1 ? 's' : ''} en attente de traitement`
      : 'Aucun signalement en attente',
    need
      ? `<b>${need}</b> ouvrier${need > 1 ? 's' : ''} en attente de formation`
      : 'Aucune formation en attente',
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
    if(w.id && w.id !== '0000'){
      const f = state.fails[w.id] || (state.fails[w.id] = { count:0, byPpe:{} });
      f.count += 1;
      f.byPpe[failKey] = (f.byPpe[failKey] || 0) + 1;
    }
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
  const needTraining = state.worker && state.worker.id !== '0000' &&
    trainingStatus(state.worker).state === 'need';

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
    ${needTraining && state.worker
      ? `<p class="train-hint">${state.fails[state.worker.id].count} écarts ce mois : une formation flash est requise.</p>`
      : ''}
    <div class="actions">
      <div class="row">
        <button class="btn btn-primary" id="btn-fix">Je corrige</button>
        <button class="btn btn-ghost" id="btn-signal">Signaler</button>
      </div>
      ${needTraining && state.worker
        ? `<button class="btn btn-ghost" id="btn-train">Formation flash · ${esc(moduleFor(state.worker).ppe)}</button>`
        : ''}
      <button class="link" id="btn-quit">Terminer sans points</button>
    </div>`;

  $('#btn-fix').onclick = () => { state.cam = 'ok'; save(); go('scan'); startScan(); };
  $('#btn-signal').onclick = () => go('report');
  $('#btn-quit').onclick = () => go('idle');
  if($('#btn-train')) $('#btn-train').onclick = () => openForm(state.worker.id);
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
  if(!pick.cat){ toast('Choisissez d’abord un type de risque', 'warn'); return; }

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

/* ===================== formation flash ===================== */
let formState = null;

function moduleFor(person){
  const f = person && state.fails[person.id];
  let key = null;
  if(f && f.byPpe){
    key = Object.keys(f.byPpe).sort((a, b) => f.byPpe[b] - f.byPpe[a])[0] || null;
  }
  if(!key || !MODULES[key]) key = currentZone().ppe[0];
  return Object.assign({ id:key, ppe:PPE[key] }, MODULES[key] || MODULES.casque);
}

function trainingStatus(person){
  const done = state.formations[person.id];
  if(done) return { state:'done', label:'Formé' };
  const f = state.fails[person.id];
  const n = f ? f.count : 0;
  if(n >= TRAIN_AT) return { state:'need', label:'Formation requise' };
  return { state:'ok', label: n ? n + ' écart' + (n > 1 ? 's' : '') : 'Aucun écart' };
}

function openForm(id){
  const person = PEOPLE.find(p => p.id === id) || state.worker || PEOPLE[0];
  formState = { worker:person, module:moduleFor(person), answers:{} };
  state.worker = person;
  save();
  go('form');
}

function renderForm(){
  if(!formState){
    const p = state.worker || PEOPLE[0];
    formState = { worker:p, module:moduleFor(p), answers:{} };
  }
  const { worker, module } = formState;
  const f = state.fails[worker.id];
  const done = state.formations[worker.id];

  $('#form-title').textContent = module.title;
  $('#form-video-text').textContent = module.video;
  $('#form-why-text').textContent = module.why;
  $('#form-who').textContent = worker.name + ' · ' + worker.id;
  $('#form-why').textContent = done ? 'Déjà formé à ' + done.at
    : f && f.count >= TRAIN_AT ? f.count + ' non-conformités ce mois'
    : f && f.count ? f.count + ' non-conformité' + (f.count > 1 ? 's' : '')
    : 'Prévention';
  $('#form-ppe').textContent = PPE[module.id];
  $('#form-count').textContent = module.quiz.length + ' questions';
  renderQuiz();
}

function renderQuiz(){
  const { module, answers } = formState;
  $('#quiz').innerHTML = module.quiz.map((q, qi) => `
    <div class="q">
      <p class="q-txt"><b>${qi + 1}.</b> ${esc(q.q)}</p>
      <div class="q-opts">
        ${q.a.map((a, oi) => `<button class="q-opt${answers[qi] === oi ? ' sel' : ''}" data-q="${qi}" data-o="${oi}">${esc(a)}</button>`).join('')}
      </div>
    </div>`).join('');
}

function submitQuiz(){
  if(!formState) return;
  const qs = formState.module.quiz;
  if(qs.some((q, i) => formState.answers[i] == null)){ toast('Répondez à toutes les questions', 'warn'); return; }

  const ok = qs.reduce((n, q, i) => n + (formState.answers[i] === q.ok ? 1 : 0), 0);
  const pass = ok >= Math.ceil(qs.length * 0.66);
  const w = formState.worker;

  if(pass){
    state.formations[w.id] = { module:formState.module.id, title:formState.module.title, score:ok, total:qs.length, at:nowTime() };
    addPoints(w, 50);
    save();
  }
  showFormResult(pass, ok, qs.length);
}

function showFormResult(pass, ok, total){
  const { worker, module } = formState;
  $('#result').className = 'result ' + (pass ? 'pass' : 'fail');
  $('#result').innerHTML = `
    <div class="badge-ico"><svg><use href="#${pass ? 'i-check' : 'i-x'}"/></svg></div>
    <p class="eyebrow">${pass ? 'Formation validée' : 'QCM à revoir'} · ${nowTime()}</p>
    <h1>${pass ? 'Module terminé' : 'Pas encore'}</h1>
    <p class="muted">${esc(worker.name)} · ${esc(module.title)}</p>
    <div class="score-ring">${ok}<span>/${total}</span></div>
    ${pass
      ? `<div class="pts">+50 points</div><p class="muted small">La formation est enregistrée. Le responsable HSE la voit dans le pilotage.</p>`
      : `<p class="muted small">Il faut ${Math.ceil(total * 0.66)} bonnes réponses. Relisez le module et réessayez.</p>`}
    <div class="actions">
      ${pass
        ? `<button class="btn btn-primary" id="btn-done">Terminer</button><button class="link" id="btn-dash2">Voir le pilotage HSE</button>`
        : `<button class="btn btn-primary" id="btn-again">Réessayer</button><button class="link" id="btn-quit2">Plus tard</button>`}
    </div>`;
  go('result');
  if(pass){
    $('#btn-done').onclick = () => go('idle');
    $('#btn-dash2').onclick = () => go('dash');
  }else{
    $('#btn-again').onclick = () => { formState.answers = {}; go('form'); };
    $('#btn-quit2').onclick = () => go('idle');
  }
}

/* ===================== pilotage ===================== */
function markDone(id, reopen){
  const r = state.reports.find(x => x.id === id);
  if(!r) return;
  r.status = reopen ? 'À traiter' : 'Traité';
  if(reopen) delete r.doneAt;
  else r.doneAt = nowTime();
  save();
  renderDash();
  renderIdle();
  toast(reopen ? 'Signalement ' + id + ' rouvert' : 'Signalement ' + id + ' traité · boucle fermée', 'ok');
}

function renderDash(){
  const open = state.reports.filter(r => r.status !== 'Traité').length;
  const formed = Object.keys(state.formations).length;

  $('#kpis').innerHTML = [
    { v:state.stats.checks, l:'Contrôles' },
    { v:conformRate() + ' %', l:'Conformité' },
    { v:open, l:'Signalements ouverts' },
    { v:formed + ' / ' + PEOPLE.length, l:'Formations validées' },
    { v:weekStrip().filter(d => d.read).length + ' / 7', l:'Rappels du jour lus' }
  ].map(k => `<div class="kpi"><div class="v">${k.v}</div><div class="l">${k.l}</div></div>`).join('');

  const cls = { 'À traiter':'open', 'En cours':'work', 'Traité':'done' };

  $('#tickets').innerHTML = state.reports.slice(0, 8).map(r => {
    const color = r.sev === 'Élevé' ? 'var(--error)' : r.sev === 'Moyen' ? '#F0A93A' : 'var(--ok)';
    const done = r.status === 'Traité';
    return `<li class="ticket">
      <span class="sevdot" style="background:${color}"></span>
      <span class="t-main">
        <span class="t-cat">${esc(r.cat)}</span>
        <span class="t-sub">${r.id} · ${esc(zoneName(r.zone))} · ${r.at}${done && r.doneAt ? ' → traité à ' + r.doneAt : ''}</span>
      </span>
      <span class="tag ${cls[r.status] || 'open'}">${r.status}</span>
      ${done
        ? `<button class="treat quiet" data-reopen="${r.id}">Rouvrir</button>`
        : `<button class="treat" data-done="${r.id}">Traiter</button>`}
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

  /* formation : écarts par ouvrier et priorité du mois */
  $('#train-list').innerHTML = PEOPLE.map(p => {
    const st = trainingStatus(p);
    const f = state.fails[p.id];
    const done = state.formations[p.id];
    const sub = done
      ? 'Formé à ' + done.at + ' · QCM ' + done.score + '/' + done.total
      : (f && f.count ? f.count + ' écart' + (f.count > 1 ? 's' : '') + ' · module ' + moduleFor(p).ppe : 'Aucun écart ce mois');
    return `<li class="train">
      <span class="avatar sm">${p.name.split(' ').map(x => x[0]).join('')}</span>
      <span class="t-main">
        <span class="t-cat">${esc(p.name)}</span>
        <span class="t-sub">${esc(sub)}</span>
      </span>
      <span class="tag ${st.state === 'need' ? 'open' : st.state === 'done' ? 'done' : 'plain'}">${st.label}</span>
      ${st.state === 'need' ? `<button class="treat" data-form="${p.id}">Lancer</button>` : ''}
    </li>`;
  }).join('');

  const byPpe = {};
  Object.values(state.fails).forEach(f =>
    Object.entries(f.byPpe || {}).forEach(([k, v]) => { byPpe[k] = (byPpe[k] || 0) + v; }));
  const top = Object.entries(byPpe).sort((a, b) => b[1] - a[1])[0];
  $('#train-insight').innerHTML = top
    ? `<b>Priorité du mois : ${PPE[top[0]]}</b><span>${top[1]} non-conformité${top[1] > 1 ? 's' : ''} sur ce thème. Programmez une sensibilisation en début de poste et dans l’auto-formation.</span>`
    : `<b>Aucune priorité</b><span>Les écarts sont faibles ce mois. Continuez les contrôles de zone.</span>`;
}

/* ===================== mode démo ===================== */
function renderDemo(){
  $('#set-aware').setAttribute('aria-checked', state.aware ? 'true' : 'false');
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
const RIPPLE_TARGETS = '.btn,.action-card,.tip-card,.person,.cat,.sev button,.chip,.icon-btn,.text-btn,.link,.opts button';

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
  $('#btn-tip').onclick    = openTip;
  $('#tip-close').onclick  = closeTip;
  $('#tip-read').onclick   = markTipRead;
  $('#tip').addEventListener('click', e => { if(e.target.id === 'tip') closeTip(); });
  $('#btn-dash').onclick   = () => go('dash');
  $('#btn-form').onclick   = () => openForm(state.worker && state.worker.id);

  $('#quiz').addEventListener('click', e => {
    const b = e.target.closest('[data-q]');
    if(!b || !formState) return;
    formState.answers[b.dataset.q] = Number(b.dataset.o);
    $$('#quiz .q').forEach((q, qi) =>
      $$('.q-opt', q).forEach(o => o.classList.toggle('sel', formState.answers[qi] === Number(o.dataset.o))));
  });
  $('#btn-quiz').onclick = submitQuiz;

  $('#tickets').addEventListener('click', e => {
    const done = e.target.closest('[data-done]');
    const again = e.target.closest('[data-reopen]');
    if(done) markDone(done.dataset.done, false);
    if(again) markDone(again.dataset.reopen, true);
  });

  $('#train-list').addEventListener('click', e => {
    const b = e.target.closest('[data-form]');
    if(b) openForm(b.dataset.form);
  });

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

  $('#set-aware').onclick = () => {
    state.aware = !state.aware;
    save();
    renderDemo();
    toast(state.aware
      ? 'Messages de sensibilisation activés'
      : 'Messages de sensibilisation coupés', state.aware ? 'ok' : 'info');
  };

  $('#fire-aware').onclick = () => awarenessPing();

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
    closeTip();
    go('idle');
    toast('Données de démo réinitialisées');
  };

  $('#demo').addEventListener('click', e => {
    if(e.target.id === 'demo') closeDemo();
  });

  document.addEventListener('keydown', e => {
    if(e.key === 'Escape'){ closeDemo(); closeTip(); }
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
scheduleAwareness();
