Détection par modèle AI, tout en local (aucune image ne quitte le navigateur).

ai/ppe.onnx — YOLO11n « Construction PPE » (casque de chantier, personne, sans casque)
Source : https://huggingface.co/haroonx02/construction-ppe-yolo11n
Licence : AGPL-3.0 (modèle Ultralytics affiné). Le fichier n'est pas modifié.
Entrée 1×3×640×640 RGB, sortie 1×14×8400 (boîtes + 10 classes), NMS à faire côté page.

ai/ort.min.js, ai/ort-wasm-simd-threaded.mjs, ai/ort-wasm-simd-threaded.wasm
ONNX Runtime Web 1.20.1 — exécute le modèle en WebAssembly.
Source : https://github.com/microsoft/onnxruntime
Licence : MIT

Les fichiers sont copiés ici pour fonctionner sans internet pendant la démo.
