/*
  Détecteur AI local : YOLO11n « PPE » (casque de chantier) en ONNX Runtime Web.
  Tout reste sur la machine : le modèle et le moteur sont dans vendor/ai/.
  Aucune image ne sort du navigateur.
*/
const AI = (() => {
  'use strict';

  const N = 640;
  const PAD = 114;

  /* noms des 10 classes du modèle, dans l'ordre du fichier */
  const NAMES = ['Casque', 'Masque', 'Sans casque', 'Sans masque', 'Sans gilet',
                 'Personne', 'Cône', 'Gilet', 'Engin', 'Véhicule'];

  /* le dossier vendor/ai/ est calculé depuis l'URL de ce script */
  const SELF = (document.currentScript && document.currentScript.src) || document.baseURI;
  const BASE = new URL('vendor/ai/', SELF).href;

  let session = null;
  let busy = false;
  let cv = null, cx = null;
  let input = null;

  function prep(){
    if(!cv){
      cv = document.createElement('canvas');
      cv.width = N; cv.height = N;
      cx = cv.getContext('2d', { willReadFrequently: true });
      input = new Float32Array(3 * N * N);
    }
  }

  async function load(){
    if(session) return session;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = BASE;
    session = await ort.InferenceSession.create(BASE + 'ppe.onnx', {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all'
    });
    prep();
    return session;
  }

  /* image ou vidéo -> tenseur 1x3x640x640 (lettrebox gris 114, comme l'entraînement) */
  function toTensor(src, sw, sh){
    prep();
    const r = Math.min(N / sw, N / sh);
    const w = Math.round(sw * r), h = Math.round(sh * r);
    const dx = (N - w) >> 1, dy = (N - h) >> 1;

    cx.fillStyle = `rgb(${PAD},${PAD},${PAD})`;
    cx.fillRect(0, 0, N, N);
    cx.drawImage(src, 0, 0, sw, sh, dx, dy, w, h);

    const d = cx.getImageData(0, 0, N, N).data;
    const plane = N * N;
    for(let i = 0, p = 0; p < plane; p++, i += 4){
      input[p] = d[i] / 255;
      input[plane + p] = d[i + 1] / 255;
      input[2 * plane + p] = d[i + 2] / 255;
    }
    return { tensor: new ort.Tensor('float32', input, [1, 3, N, N]), r, dx, dy };
  }

  function iou(a, b){
    const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
    const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    if(!i) return 0;
    const u = a.w * a.h + b.w * b.h - i;
    return u > 0 ? i / u : 0;
  }

  /*
    Détecte sur une image ou une vidéo.
    Renvoie [{ i, name, score, x, y, w, h }] avec des coordonnées 0..1
    (relatives à la source), triées par confiance.
  */
  async function detect(src, sw, sh, conf = 0.35){
    if(!session || busy) return null;
    busy = true;
    try{
      const { tensor, r, dx, dy } = toTensor(src, sw, sh);
      const out = await session.run({ images: tensor });
      const data = out.output0.data;
      const n = 8400, nc = 10;

      const cand = [];
      for(let a = 0; a < n; a++){
        let best = 0, bi = 0;
        for(let k = 0; k < nc; k++){
          const s = data[(4 + k) * n + a];
          if(s > best){ best = s; bi = k; }
        }
        if(best < conf) continue;
        const cxp = data[a], cyp = data[n + a], wp = data[2 * n + a], hp = data[3 * n + a];
        cand.push({
          i: bi, score: best,
          x: (cxp - wp / 2 - dx) / r,
          y: (cyp - hp / 2 - dy) / r,
          w: wp / r, h: hp / r
        });
      }

      cand.sort((m, o) => o.score - m.score);
      const keep = [];
      for(const c of cand){
        if(keep.length >= 12) break;
        if(keep.every(k => k.i !== c.i || iou(k, c) < 0.5)) keep.push(c);
      }

      for(const k of keep){
        k.name = NAMES[k.i];
        /* ramène le cadre dans l'image, en 0..1 */
        k.x /= sw; k.y /= sh; k.w /= sw; k.h /= sh;
        k.x = Math.min(1, Math.max(0, k.x));
        k.y = Math.min(1, Math.max(0, k.y));
        k.w = Math.min(1 - k.x, Math.max(0, k.w));
        k.h = Math.min(1 - k.y, Math.max(0, k.h));
      }
      return keep;
    } finally {
      busy = false;
    }
  }

  return { load, detect, NAMES, get ready(){ return !!session; } };
})();
