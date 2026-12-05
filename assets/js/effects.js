/**
 * thibautjulien.be — effets d'ambiance (module ES, sans dépendance).
 *
 *   1. Titre : « code. » tapé lettre par lettre (« dessine » est tracé en CSS)
 *   2. Lumière qui suit la souris sur les cartes
 *   3. Bandeau process : ligne qui se remplit au défilement
 *   4. Fond : grille de points plus vive autour du pointeur
 *   5. Message pour les curieux qui ouvrent la console
 *
 * Tout est décoratif : sans JS ou en mouvement réduit, la page reste complète.
 */

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Regroupe les mises à jour dans la prochaine image (une seule par frame). */
function onFrame(fn) {
  let queued = false;
  return (...args) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn(...args);
    });
  };
}

/* 1. Titre tapé -------------------------------------------------------------- */

/**
 * Le texte complet reste lisible par les lecteurs d'écran (span .sr-only) ;
 * la partie pas encore tapée garde sa place (invisible) : aucun saut de mise en page.
 */
function setupTypedTitle() {
  const target = document.querySelector("[data-typed]");
  if (!target || reducedMotion) return;

  const text = target.textContent;
  const make = (cls, content = "") => {
    const span = document.createElement("span");
    if (cls) span.className = cls;
    span.textContent = content;
    return span;
  };
  const sr = make("sr-only", text);
  const typed = make("");
  const caret = make("hero__caret");
  const rest = make("hero__rest", text);
  for (const span of [typed, caret, rest]) span.setAttribute("aria-hidden", "true");
  target.replaceChildren(sr, typed, caret, rest);

  let i = 0;
  const tick = () => {
    i += 1;
    typed.textContent = text.slice(0, i);
    rest.textContent = text.slice(i);
    if (i < text.length) setTimeout(tick, 80 + Math.random() * 90);
    else caret.classList.add("is-done"); // quelques clignements puis disparaît
  };
  // Après le dessin de « dessine » (chronologie dans style.css, .hero__drawn)
  setTimeout(tick, 2500);
}

/* 2. Lumière sur les cartes -------------------------------------------------- */

function setupSpotlight() {
  if (!finePointer) return;
  const update = onFrame((card, x, y) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${x - r.left}px`);
    card.style.setProperty("--my", `${y - r.top}px`);
  });
  document.addEventListener(
    "pointermove",
    (event) => {
      const card = event.target.closest?.(".project-card, .skill-card, .mini-card");
      if (card) update(card, event.clientX, event.clientY);
    },
    { passive: true }
  );
}

/* 3. Ligne du bandeau process ----------------------------------------------- */

function setupProcessLine() {
  const band = document.querySelector(".process");
  if (!band) return;
  const items = [...band.querySelectorAll("li")];

  const update = () => {
    const top = band.getBoundingClientRect().top;
    const vh = window.innerHeight;
    // 0 quand le bandeau entre par le bas de l'écran, 1 quand il atteint 40 % de la hauteur
    const progress = reducedMotion ? 1 : Math.min(1, Math.max(0, (vh - top) / (vh * 0.6)));
    band.style.setProperty("--progress", progress.toFixed(3));
    items.forEach((li, i) => li.classList.toggle("is-lit", progress >= (i + 0.6) / items.length));
  };

  const queued = onFrame(update);
  window.addEventListener("scroll", queued, { passive: true });
  window.addEventListener("resize", queued);
  update();
}

/* 4. Grille de points ------------------------------------------------------- */

function setupDotGrid() {
  const glow = document.querySelector(".bg-grid__glow");
  if (!glow || reducedMotion || !finePointer) return;

  const SIZE = 440; // taille de .bg-grid__glow (px)
  const CELL = 26; // pas de la grille (background-size)
  const mod = (a, n) => ((a % n) + n) % n;

  const paint = onFrame((x, y) => {
    const left = x - SIZE / 2;
    const top = y - SIZE / 2;
    glow.style.transform = `translate(${left}px, ${top}px)`;
    // On recale les points de la lueur sur ceux de la grille de fond
    glow.style.backgroundPosition = `${-mod(left, CELL)}px ${-mod(top, CELL)}px`;
    glow.classList.add("is-on");
  });

  window.addEventListener("pointermove", (event) => paint(event.clientX, event.clientY), { passive: true });
  document.documentElement.addEventListener("pointerleave", () => glow.classList.remove("is-on"));
}

/* 5. Console ---------------------------------------------------------------- */

function consoleHello(email) {
  const d = [...document.querySelectorAll(".logo-mark > path")].map((p) => p.getAttribute("d")).join("");
  const logo = d
    ? `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 124"><path fill="#f2b544" d="${d}"/></svg>`
      )}`
    : "";
  const mono = "font-family: 'JetBrains Mono', ui-monospace, monospace;";
  console.log(
    `%c %c Thibaut Julien — designer & développeur web`,
    logo ? `background: url("${logo}") center / contain no-repeat; padding: 14px 14px; font-size: 1px;` : "",
    `${mono} font-size: 13px; color: #f2b544; font-weight: 600;`
  );
  console.log(
    `%cTu lis la console ? On devrait parler.\n→ ${email}`,
    `${mono} font-size: 12px; color: #c9c1b4; line-height: 1.6;`
  );
}

/* Initialisation ------------------------------------------------------------ */

export function initEffects({ email }) {
  setupTypedTitle();
  setupSpotlight();
  setupProcessLine();
  setupDotGrid();
  consoleHello(email);
}
