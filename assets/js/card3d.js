/**
 * thibautjulien.be — fiche personnage en 3D (Three.js).
 *
 * Amélioration progressive : la fiche HTML reste dans la page (lecteurs d'écran, SEO,
 * repli sans WebGL). Ce module la « photographie » dans un canvas 2D (fonds, bordures,
 * photo, textes, à leurs positions réelles) puis plaque cette texture sur une carte 3D.
 * La fiche HTML devient transparente mais reste au-dessus du canvas pour recevoir
 * la souris / le doigt.
 *
 * Interactions :
 *   - au repos : flottement (comme l'ancienne animation CSS) ;
 *   - survol : la carte s'incline vers le pointeur, un reflet suit la souris ;
 *   - glisser : on attrape la carte et on la fait pivoter (inertie, ressort) ;
 *     lâchée, elle termine son tour et revient de face en oscillant ;
 *   - clic : la carte fait un tour complet, avec des étincelles.
 *
 * Three.js (assets/vendor) n'est chargé que si la 3D est possible.
 */

// Copie locale (r170, licence MIT : assets/vendor/three.LICENSE) : respecte la CSP script-src 'self'.
const THREE_URL = new URL("../vendor/three.module.min.js", import.meta.url).href;

/** Marge (px) du canvas autour de la fiche, pour que la carte puisse tourner sans être coupée. */
const MARGIN = 90;
/** Épaisseur de la carte (px). */
const DEPTH = 6;
/** Champ de vision vertical de la caméra (degrés). */
const FOV = 30;

const TAU = Math.PI * 2;

/** Logo TJ : tracé de assets/img/logo-tj.svg (viewBox 0 0 120 124). */
const LOGO_W = 120;
const LOGO_H = 124;
const LOGO_PATH =
  "M0 9Q0 0 9 0L111 0Q120 0 120 9L120 41Q120 44 117.32 45.34L100.68 53.66Q98 55 98 52L98 25Q98 22 95 22L25 22Q22 22 22 25L22 33Q22 36 25 36L63 36Q66 36 66 39L66 90Q66 98 58 98L52 98Q44 98 44 90L44 61Q44 58 41 58L7 58Q0 58 0 51Z" +
  "M70 44Q70 36 78 36L84 36Q92 36 92 44L92 115Q92 124 83 124L27 124Q18 124 18 115L18 81Q18 78 20.68 79.34L37.32 87.66Q40 89 40 92L40 99Q40 102 43 102L67 102Q70 102 70 99Z";

/* Utilitaires ---------------------------------------------------------------- */

/** "#f2b544" → [r, g, b] en 0..1, sans conversion d'espace colorimétrique. */
function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", "").trim(), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function cssVar(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function isVisibleColor(color) {
  if (!color || color === "transparent") return false;
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (!m) return true;
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  return parts.length < 4 || parseFloat(parts[3]) > 0;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rr);
}

/* Rendu de la fiche HTML dans un canvas 2D ---------------------------------- */

/**
 * Dessine la fiche telle qu'elle apparaît à l'écran : on lit la mise en page réelle
 * (getBoundingClientRect, styles calculés) pour rester fidèle au design CSS,
 * y compris en responsive.
 */
function rasterizeCard(card, scale) {
  const cardRect = card.getBoundingClientRect();
  const w = cardRect.width;
  const h = cardRect.height;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  const rel = (r) => ({ x: r.left - cardRect.left, y: r.top - cardRect.top, w: r.width, h: r.height });

  // Rayon de bordure en px (gère les pourcentages, ex. 50 % pour un cercle).
  const radiusOf = (cs, r) => {
    const v = cs.borderTopLeftRadius;
    return v.endsWith("%") ? (parseFloat(v) / 100) * Math.min(r.w, r.h) : parseFloat(v) || 0;
  };

  // Parents (dans la fiche) qui coupent leur contenu : overflow hidden/clip.
  const clipsOf = (node) => {
    const clips = [];
    for (let p = node.parentElement; p && p !== card.parentElement; p = p.parentElement) {
      const pcs = getComputedStyle(p);
      if (pcs.overflow !== "visible") {
        const pr = rel(p.getBoundingClientRect());
        clips.push([pr, radiusOf(pcs, pr)]);
      }
    }
    return clips;
  };

  // 1. Boîtes : ombres, fonds, bordures et images, dans l'ordre du document (parents d'abord).
  for (const node of [card, ...card.querySelectorAll("*")]) {
    const cs = getComputedStyle(node);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    // getBoundingClientRect inclut les transform (ex. scale du fond flouté)
    const r = rel(node.getBoundingClientRect());
    const radius = radiusOf(cs, r);

    ctx.save();
    for (const [cr, crad] of clipsOf(node)) {
      roundRectPath(ctx, cr.x, cr.y, cr.w, cr.h, crad);
      ctx.clip();
    }

    // box-shadow (extérieures) : la forme est dessinée hors champ, seule son ombre tombe en place
    if (cs.boxShadow && cs.boxShadow !== "none") {
      const shadows = cs.boxShadow.split(/,(?![^(]*\))/).reverse();
      for (const sh of shadows) {
        if (/inset/.test(sh)) continue;
        const color = sh.match(/rgba?\([^)]+\)|#[0-9a-f]+/i)?.[0];
        const [ox = 0, oy = 0, blur = 0, spread = 0] = (sh.replace(/rgba?\([^)]+\)/, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
        if (!color) continue;
        const FAR = 10000;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = blur * scale;
        ctx.shadowOffsetX = (ox + FAR) * scale;
        ctx.shadowOffsetY = oy * scale;
        ctx.fillStyle = "#000";
        roundRectPath(ctx, r.x - spread - FAR, r.y - spread, r.w + spread * 2, r.h + spread * 2, radius + spread);
        ctx.fill();
        ctx.restore();
      }
    }

    if (isVisibleColor(cs.backgroundColor)) {
      ctx.fillStyle = cs.backgroundColor;
      roundRectPath(ctx, r.x, r.y, r.w, r.h, radius);
      ctx.fill();
    }

    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (bw > 0 && cs.borderTopStyle !== "none" && isVisibleColor(cs.borderTopColor)) {
      ctx.strokeStyle = cs.borderTopColor;
      ctx.lineWidth = bw;
      roundRectPath(ctx, r.x + bw / 2, r.y + bw / 2, r.w - bw, r.h - bw, radius - bw / 2);
      ctx.stroke();
    }

    if (node instanceof HTMLImageElement && node.complete && node.naturalWidth) {
      // object-fit (contain / cover) dans la boîte de contenu (padding retiré)
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;
      const pt = parseFloat(cs.paddingTop) || 0;
      const pb = parseFloat(cs.paddingBottom) || 0;
      const bx = r.x + pl;
      const by = r.y + pt;
      const bwid = r.w - pl - pr;
      const bhei = r.h - pt - pb;
      const fit = cs.objectFit === "cover" ? Math.max : Math.min;
      const ratio = fit(bwid / node.naturalWidth, bhei / node.naturalHeight);
      const iw = node.naturalWidth * ratio;
      const ih = node.naturalHeight * ratio;
      roundRectPath(ctx, r.x, r.y, r.w, r.h, radius);
      ctx.clip();
      // filter CSS (ex. blur + brightness du fond) : même syntaxe dans le canvas
      if (cs.filter && cs.filter !== "none" && "filter" in ctx) {
        ctx.filter = cs.filter.replace(/blur\(([\d.]+)px\)/, (_, b) => `blur(${b * scale}px)`);
      }
      ctx.drawImage(node, bx + (bwid - iw) / 2, by + (bhei - ih) / 2, iw, ih);
    }
    ctx.restore();
  }

  // 2. Textes : mot par mot, à la position exacte calculée par le navigateur
  //    (gère les retours à la ligne en responsive).
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const content = text.textContent;
    if (!content.trim()) continue;
    const cs = getComputedStyle(text.parentElement);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = "alphabetic";
    if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;

    const transform = (s) =>
      cs.textTransform === "uppercase" ? s.toUpperCase() : cs.textTransform === "lowercase" ? s.toLowerCase() : s;

    const re = /\S+/g;
    let match;
    while ((match = re.exec(content))) {
      range.setStart(text, match.index);
      range.setEnd(text, match.index + match[0].length);
      const rects = range.getClientRects();
      if (!rects.length) continue;
      const r = rel(rects[0]);
      const word = transform(match[0]);
      const m = ctx.measureText(word);
      const ascent = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
      const descent = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
      const baseline = r.y + (r.h - (ascent + descent)) / 2 + ascent;
      ctx.fillText(word, r.x, baseline);
    }
  }
  range.detach?.();

  return { canvas, width: w, height: h };
}

/** Dos de la carte : monogramme, grille de points, nom de domaine. */
function drawCardBack(width, height, scale, colors, radius) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // Fond + bordure
  ctx.fillStyle = colors.surface;
  roundRectPath(ctx, 0, 0, width, height, radius);
  ctx.fill();

  // Grille de points
  ctx.save();
  roundRectPath(ctx, 0, 0, width, height, radius);
  ctx.clip();
  ctx.fillStyle = colors.border;
  for (let y = 14; y < height; y += 18) {
    for (let x = 14; x < width; x += 18) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, TAU);
      ctx.fill();
    }
  }
  // Halo central
  const cx = width / 2;
  const cy = height / 2 - 10;
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, width * 0.55);
  halo.addColorStop(0, "rgba(242, 181, 68, 0.22)");
  halo.addColorStop(1, "rgba(242, 181, 68, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 1;
  roundRectPath(ctx, 0.5, 0.5, width - 1, height - 1, radius - 0.5);
  ctx.stroke();

  // Anneau pointillé autour du monogramme
  const ring = Math.min(width, height) * 0.27;
  ctx.save();
  ctx.setLineDash([2, 7]);
  ctx.strokeStyle = colors.accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, ring, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Logo TJ (même tracé que assets/img/logo-tj.svg), dégradé ambré
  const k = (ring * 1.12) / LOGO_H;
  ctx.save();
  ctx.translate(cx - (LOGO_W * k) / 2, cy - (LOGO_H * k) / 2);
  ctx.scale(k, k);
  const grad = ctx.createLinearGradient(0, 0, LOGO_W, LOGO_H);
  grad.addColorStop(0, colors.accent);
  grad.addColorStop(0.5, colors.accentLight);
  grad.addColorStop(1, colors.accent);
  ctx.fillStyle = grad;
  ctx.shadowColor = "rgba(242, 181, 68, 0.35)";
  ctx.shadowBlur = 18;
  ctx.fill(new Path2D(LOGO_PATH));
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Textes haut / bas
  if ("letterSpacing" in ctx) ctx.letterSpacing = "1px";
  ctx.font = `500 12px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = colors.muted;
  ctx.fillText("// DESIGNER · DÉVELOPPEUR", cx, 34);
  ctx.fillStyle = colors.text;
  ctx.font = `500 13px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillText("thibautjulien.be", cx, height - 34);

  return canvas;
}

/* Shaders --------------------------------------------------------------------- */

const FACE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Couleurs en sortie brute (pas de conversion sRGB) : la face au repos est identique au CSS.
const FACE_FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 uPointer;
  uniform float uHover;
  uniform float uAspect;
  uniform vec3 uAccent;
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vec4 tex = texture2D(map, vUv);
    vec3 col = tex.rgb;
    vec3 n = normalize(vNormal);
    float tilt = clamp(1.0 - n.z, 0.0, 1.0);

    // Reflet doux qui suit le pointeur
    vec2 d = (vUv - uPointer) * vec2(uAspect, 1.0);
    float glare = exp(-dot(d, d) * 5.0) * uHover;
    col += vec3(1.0, 0.9, 0.75) * glare * 0.16;

    // Bande de lumière ambrée qui balaie la carte quand elle s'incline
    float band = sin((vUv.x * 0.8 + vUv.y) * 4.0 + n.x * 7.0 - n.y * 5.0);
    float sheen = smoothstep(0.82, 1.0, band) * min(tilt * 6.0, 1.0);
    col += uAccent * sheen * 0.13;

    // Légère ombre quand la carte se détourne
    col *= mix(0.72, 1.0, clamp(n.z, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const EDGE_FRAGMENT = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uAccent;
  varying vec3 vNormal;
  void main() {
    vec3 n = normalize(vNormal);
    float light = max(dot(n, normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
    float warm = max(dot(n, normalize(vec3(0.7, -0.2, 0.5))), 0.0);
    vec3 col = uBase * (0.7 + 0.8 * light) + uAccent * warm * 0.45;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const SPARK_VERTEX = /* glsl */ `
  attribute float aLife;
  attribute float aSize;
  uniform float uScale;
  varying float vLife;
  void main() {
    vLife = aLife;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const SPARK_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vLife;
    vec3 col = mix(uColor, vec3(1.0, 0.95, 0.8), smoothstep(0.25, 0.0, d));
    gl_FragColor = vec4(col * a, a);
  }
`;

/* Ressort amorti (une dimension) ---------------------------------------------- */

function spring(value, velocity, target, stiffness, damping, dt) {
  const acc = stiffness * (target - value) - damping * velocity;
  velocity += acc * dt;
  value += velocity * dt;
  return [value, velocity];
}

/* Initialisation -------------------------------------------------------------- */

export async function initCard3D() {
  const profile = document.querySelector(".profile");
  const card = profile?.querySelector(".profile__card");
  const photo = card?.querySelector("img");
  const orb = profile?.querySelector(".profile__orb");
  if (!profile || !card) return;

  // WebGL disponible ?
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;

  const [THREE] = await Promise.all([
    import(THREE_URL),
    document.fonts?.ready,
    // decode() peut traîner si l'onglet est en arrière-plan : on n'attend pas plus d'1,5 s
    Promise.race([photo?.decode?.().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]),
  ]);

  const colors = {
    surface: cssVar("--c-surface", "#191714"),
    border: cssVar("--c-border", "#2a2620"),
    accent: cssVar("--c-accent", "#f2b544"),
    accentLight: cssVar("--c-accent-light", "#ffe3a3"),
    text: cssVar("--c-text", "#f2ede4"),
    muted: cssVar("--c-text-muted", "#a39b8e"),
  };
  const accent = new THREE.Vector3(...hexToRgb(colors.accent));

  /* Scène */
  const canvas = document.createElement("canvas");
  canvas.className = "profile__canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.left = canvas.style.top = `-${MARGIN}px`;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return; // pas de WebGL : on garde la fiche HTML
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);

  // Pivot : position de base (centre de la fiche) ; carte : mouvements autour de ce pivot.
  const pivot = new THREE.Group();
  const cardGroup = new THREE.Group();
  pivot.add(cardGroup);
  scene.add(pivot);

  const frontMat = new THREE.ShaderMaterial({
    vertexShader: FACE_VERTEX,
    fragmentShader: FACE_FRAGMENT,
    uniforms: {
      map: { value: null },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uHover: { value: 0 },
      uAspect: { value: 1 },
      uAccent: { value: accent },
    },
  });
  const backMat = frontMat.clone();
  backMat.uniforms.uAccent.value = accent;
  const edgeMat = new THREE.ShaderMaterial({
    vertexShader: FACE_VERTEX,
    fragmentShader: EDGE_FRAGMENT,
    uniforms: {
      uBase: { value: new THREE.Vector3(...hexToRgb(colors.border)) },
      uAccent: { value: accent },
    },
  });

  const hiddenMat = new THREE.MeshBasicMaterial({ visible: false });
  let front, back, edge, cardW = 0, cardH = 0;

  function buildCard() {
    // Mesure sans l'animation de flottement CSS (synchrone : rien n'est affiché entre-temps).
    const prevAnim = card.style.animation;
    card.style.animation = "none";
    const scale = Math.min((window.devicePixelRatio || 1) * 1.5, 3);
    const raster = rasterizeCard(card, scale);
    card.style.animation = prevAnim;

    cardW = raster.width;
    cardH = raster.height;
    const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 24;

    // Nettoyage de la version précédente
    for (const mesh of [front, back, edge]) {
      if (!mesh) continue;
      cardGroup.remove(mesh);
      mesh.geometry.dispose();
    }
    frontMat.uniforms.map.value?.dispose();
    backMat.uniforms.map.value?.dispose();

    const makeTexture = (source) => {
      const tex = new THREE.CanvasTexture(source);
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      return tex;
    };
    frontMat.uniforms.map.value = makeTexture(raster.canvas);
    backMat.uniforms.map.value = makeTexture(drawCardBack(cardW, cardH, scale, colors, radius));
    frontMat.uniforms.uAspect.value = backMat.uniforms.uAspect.value = cardW / cardH;

    // Rectangle arrondi centré
    const x = -cardW / 2;
    const y = -cardH / 2;
    const r = Math.min(radius, cardW / 2, cardH / 2);
    const shape = new THREE.Shape();
    shape.moveTo(x + r, y);
    shape.lineTo(x + cardW - r, y);
    shape.absarc(x + cardW - r, y + r, r, -Math.PI / 2, 0, false);
    shape.lineTo(x + cardW, y + cardH - r);
    shape.absarc(x + cardW - r, y + cardH - r, r, 0, Math.PI / 2, false);
    shape.lineTo(x + r, y + cardH);
    shape.absarc(x + r, y + cardH - r, r, Math.PI / 2, Math.PI, false);
    shape.lineTo(x, y + r);
    shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);

    const faceGeometry = () => {
      const g = new THREE.ShapeGeometry(shape, 16);
      const pos = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) - x) / cardW, (pos.getY(i) - y) / cardH);
      }
      return g;
    };

    const frontGeo = faceGeometry();
    frontGeo.translate(0, 0, DEPTH / 2 + 0.3);
    const backGeo = faceGeometry();
    backGeo.rotateY(Math.PI);
    backGeo.translate(0, 0, -DEPTH / 2 - 0.3);
    const edgeGeo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 16 });
    edgeGeo.translate(0, 0, -DEPTH / 2);

    front = new THREE.Mesh(frontGeo, frontMat);
    back = new THREE.Mesh(backGeo, backMat);
    // Groupe 0 = couvercles (cachés derrière les faces texturées), groupe 1 = tranche
    edge = new THREE.Mesh(edgeGeo, [hiddenMat, edgeMat]);
    cardGroup.add(edge, front, back);
  }

  function layout() {
    const pr = profile.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    const w = pr.width + MARGIN * 2;
    const h = pr.height + MARGIN * 2;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.set(0, 0, h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    // Plans proches/lointains serrés autour de la carte : meilleure précision de profondeur
    camera.near = camera.position.z * 0.4;
    camera.far = camera.position.z * 1.8;
    camera.updateProjectionMatrix();
    // Centre de la fiche par rapport au centre du canvas (repère 3D : y vers le haut)
    pivot.position.set(
      cr.left + cr.width / 2 - (pr.left + pr.width / 2),
      -(cr.top + cr.height / 2 - (pr.top + pr.height / 2)),
      0
    );
    sparkMat.uniforms.uScale.value = camera.position.z * renderer.getPixelRatio();
  }

  /* Étincelles */
  const SPARKS = 140;
  const sparkGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(SPARKS * 3);
  const sLife = new Float32Array(SPARKS);
  const sSize = new Float32Array(SPARKS);
  const sVel = new Float32Array(SPARKS * 3);
  const sMax = new Float32Array(SPARKS);
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  sparkGeo.setAttribute("aLife", new THREE.BufferAttribute(sLife, 1));
  sparkGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
  const sparkMat = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    uniforms: { uColor: { value: accent }, uScale: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  scene.add(sparks);
  let sparkCursor = 0;
  const tmp = new THREE.Vector3();

  function emitSparks(count, speed = 1) {
    cardGroup.updateMatrixWorld(true);
    for (let k = 0; k < count; k++) {
      const i = sparkCursor;
      sparkCursor = (sparkCursor + 1) % SPARKS;
      // Point au hasard sur le pourtour de la carte
      const t = Math.random() * 2 * (cardW + cardH);
      let px, py;
      if (t < cardW) [px, py] = [t - cardW / 2, -cardH / 2];
      else if (t < cardW + cardH) [px, py] = [cardW / 2, t - cardW - cardH / 2];
      else if (t < 2 * cardW + cardH) [px, py] = [t - cardW - cardH - cardW / 2, cardH / 2];
      else [px, py] = [-cardW / 2, t - 2 * cardW - cardH - cardH / 2];
      tmp.set(px, py, 0).applyMatrix4(cardGroup.matrixWorld);
      sPos.set([tmp.x, tmp.y, tmp.z], i * 3);
      const out = new THREE.Vector2(px, py).normalize();
      const v = (60 + Math.random() * 140) * speed;
      sVel.set([out.x * v, out.y * v + 40 * speed, (Math.random() - 0.3) * v], i * 3);
      sMax[i] = 0.6 + Math.random() * 0.8;
      sLife[i] = 1;
      sSize[i] = 3 + Math.random() * 5;
    }
  }

  function updateSparks(dt) {
    for (let i = 0; i < SPARKS; i++) {
      if (sLife[i] <= 0) continue;
      sLife[i] = Math.max(0, sLife[i] - dt / sMax[i]);
      const j = i * 3;
      sVel[j + 1] += 70 * dt; // les braises montent
      sVel[j] *= 1 - 1.5 * dt;
      sVel[j + 2] *= 1 - 1.5 * dt;
      sPos[j] += sVel[j] * dt;
      sPos[j + 1] += sVel[j + 1] * dt;
      sPos[j + 2] += sVel[j + 2] * dt;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.aLife.needsUpdate = true;
    sparkGeo.attributes.aSize.needsUpdate = true;
  }

  /* État physique */
  const s = {
    rx: 0, vrx: 0, ry: 0, vry: 0,
    x: 0, vx: 0, y: 0, vy: 0, z: 0, vz: 0,
    scale: 1, vscale: 0,
    hover: 0,
    turn: 0, // tour cible (multiple de 2π) pour revenir de face
  };
  const pointer = { nx: 0, ny: 0, inside: false };
  const drag = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0, rx0: 0, ry0: 0, t0: 0, moved: false };

  function pointerToCard(e) {
    const r = card.getBoundingClientRect();
    return {
      nx: ((e.clientX - r.left) / r.width) * 2 - 1,
      ny: ((e.clientY - r.top) / r.height) * 2 - 1,
    };
  }

  const onMove = (e) => {
    if (e.pointerType === "mouse" || drag.active) {
      const p = pointerToCard(e);
      pointer.nx = p.nx;
      pointer.ny = p.ny;
      pointer.inside = Math.abs(p.nx) < 1.25 && Math.abs(p.ny) < 1.15;
    }
    if (drag.active && e.pointerId === drag.id) {
      drag.dx = e.clientX - drag.startX;
      drag.dy = e.clientY - drag.startY;
      if (Math.hypot(drag.dx, drag.dy) > 6) drag.moved = true;
    }
  };

  const onDown = (e) => {
    if (e.button !== 0) return;
    const p = pointerToCard(e);
    pointer.nx = p.nx;
    pointer.ny = p.ny;
    drag.active = true;
    drag.id = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.dx = drag.dy = 0;
    drag.rx0 = s.rx;
    drag.ry0 = s.ry;
    drag.t0 = performance.now();
    drag.moved = false;
    try {
      card.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché */
    }
    card.classList.add("is-grabbing");
    profile.classList.add("is-engaged");
    s.vscale -= 1.2; // petit « enfoncement » au contact
  };

  const onUp = (e) => {
    if (!drag.active || e.pointerId !== drag.id) return;
    drag.active = false;
    card.classList.remove("is-grabbing");
    if (e.pointerType !== "mouse") pointer.inside = false;

    const quick = performance.now() - drag.t0 < 450;
    if (!drag.moved && quick && e.type === "pointerup") {
      // Clic : un tour complet, dans le sens du côté cliqué
      const dir = pointer.nx >= 0 ? 1 : -1;
      s.vry += dir * 15;
      s.vz += 500;
      emitSparks(36, 1.2);
    } else if (Math.abs(s.vry) > 5) {
      emitSparks(Math.min(50, Math.abs(s.vry) * 3), 1);
    }
    // Tour vers lequel la carte va revenir de face (avec un peu d'élan)
    s.turn = Math.round((s.ry + s.vry * 0.3) / TAU) * TAU;
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  card.addEventListener("pointerdown", onDown);
  card.addEventListener("pointerup", onUp);
  card.addEventListener("pointercancel", onUp);
  card.addEventListener("lostpointercapture", onUp);
  card.addEventListener("dragstart", (e) => e.preventDefault());
  document.documentElement.addEventListener("pointerleave", () => (pointer.inside = false));

  /* Boucle d'animation */
  const clock = new THREE.Clock();
  let elapsed = 0;
  let running = false;
  let rafId = 0;
  let sparkCarry = 0;

  function frame() {
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 30);
    elapsed += dt;

    // Flottement (reprend l'ancienne animation CSS : 6 s, -12 px, -1°)
    const wave = (1 - Math.cos((elapsed / 6) * TAU)) / 2;
    const floatY = 12 * wave;
    const floatRot = THREE.MathUtils.degToRad(-1) * wave;

    const engaged = drag.active || pointer.inside;
    s.hover += ((engaged ? 1 : 0) - s.hover) * Math.min(1, dt * 6);
    profile.classList.toggle("is-engaged", engaged);

    const tiltX = pointer.ny * 0.22 * s.hover;
    const tiltY = pointer.nx * 0.3 * s.hover;

    if (drag.active) {
      const ry = drag.ry0 + drag.dx * 0.012;
      const rx = THREE.MathUtils.clamp(drag.rx0 + drag.dy * 0.008, -0.9, 0.9);
      [s.ry, s.vry] = spring(s.ry, s.vry, ry, 320, 32, dt);
      [s.rx, s.vrx] = spring(s.rx, s.vrx, rx, 320, 32, dt);
      [s.x, s.vx] = spring(s.x, s.vx, drag.dx * 0.15, 200, 24, dt);
      [s.y, s.vy] = spring(s.y, s.vy, -drag.dy * 0.15, 200, 24, dt);
      [s.z, s.vz] = spring(s.z, s.vz, 70, 160, 18, dt);
      [s.scale, s.vscale] = spring(s.scale, s.vscale, 1.02, 220, 16, dt);
    } else {
      // Ressort peu amorti : la carte finit son tour puis oscille avant de se poser
      [s.ry, s.vry] = spring(s.ry, s.vry, s.turn + tiltY, 55, 7.5, dt);
      [s.rx, s.vrx] = spring(s.rx, s.vrx, tiltX, 90, 10, dt);
      [s.x, s.vx] = spring(s.x, s.vx, 0, 120, 14, dt);
      [s.y, s.vy] = spring(s.y, s.vy, floatY, 120, 14, dt);
      [s.z, s.vz] = spring(s.z, s.vz, s.hover * 24, 120, 12, dt);
      [s.scale, s.vscale] = spring(s.scale, s.vscale, 1, 220, 14, dt);

      // Remise à zéro des tours complets une fois au repos
      if (s.turn !== 0 && Math.abs(s.ry - s.turn) < 0.002 && Math.abs(s.vry) < 0.01) {
        s.ry -= s.turn;
        s.turn = 0;
      }
    }

    // Braises quand la carte tourne vite
    const spin = Math.abs(s.vry);
    if (spin > 7) {
      sparkCarry += (spin - 7) * dt * 6;
      const n = Math.floor(sparkCarry);
      if (n > 0) {
        emitSparks(n, 0.8);
        sparkCarry -= n;
      }
    }

    cardGroup.rotation.set(s.rx, s.ry, floatRot);
    cardGroup.position.set(s.x, s.y, s.z);
    cardGroup.scale.setScalar(s.scale);

    // Le halo orange suit (un peu) la carte
    if (orb) orb.style.translate = `${(s.x * 0.5).toFixed(1)}px ${(-s.y * 0.5).toFixed(1)}px`;

    const pu = (pointer.nx + 1) / 2;
    const pv = 1 - (pointer.ny + 1) / 2;
    frontMat.uniforms.uPointer.value.set(pu, pv);
    backMat.uniforms.uPointer.value.set(1 - pu, pv);
    frontMat.uniforms.uHover.value = backMat.uniforms.uHover.value = s.hover;

    updateSparks(dt);
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  // Mise en place : première image, puis on remplace visuellement la fiche HTML.
  buildCard();
  profile.insertBefore(canvas, card);
  layout();
  renderer.render(scene, camera);
  profile.classList.add("is-3d");

  // Recalcul au redimensionnement (fiche responsive)
  let resizeQueued = false;
  new ResizeObserver(() => {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      buildCard();
      layout();
    });
  }).observe(profile);

  // On n'anime que lorsque la fiche est visible
  let inView = true;
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    inView && !document.hidden ? start() : stop();
  }).observe(profile);
  document.addEventListener("visibilitychange", () => (inView && !document.hidden ? start() : stop()));
}
