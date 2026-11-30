/**
 * thibautjulien.be — script principal (module ES, sans dépendance).
 *
 * Sommaire :
 *   1. Configuration
 *   2. Utilitaires DOM
 *   3. Projets : filtres + cartes
 *   4. Fenêtre de détails (<dialog>)
 *   5. Navigation : menu burger + lien actif
 *   6. Apparition au défilement
 *   7. Formulaire de contact (Formspree)
 *   8. Initialisation
 */
import { projects, filters, coverColors } from "./projects.js";

/* 1. Configuration --------------------------------------------------------- */

/**
 * Endpoint Formspree : créez un formulaire sur https://formspree.io,
 * puis remplacez VOTRE_ID par l'identifiant fourni (ex. "https://formspree.io/f/xyzabcd").
 */
const FORMSPREE_ENDPOINT = "https://formspree.io/f/VOTRE_ID";
const CONTACT_EMAIL = "thbtjulien21@gmail.com";

/** Décalage (en secondes) entre deux éléments d'une même grille, et plafond. */
const STAGGER_STEP = 0.08;
const STAGGER_MAX = 0.4;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* 2. Utilitaires DOM ------------------------------------------------------- */

const $ = (selector, root = document) => root.querySelector(selector);

/**
 * Crée un élément sans passer par innerHTML (aucun risque d'injection).
 * el("span", { class: "tag", text: "Angular" })
 */
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...[].concat(children).filter(Boolean));
  return node;
}

/** Icône SVG inline décorative (trait). */
const ICONS = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  external: "M7 17L17 7M8 7h9v9",
};

function icon(name, size = 18) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

const isExternal = (url) => /^https?:\/\//i.test(url);

/* 3. Projets : filtres + cartes -------------------------------------------- */

const grid = $("#project-grid");
const filterBar = $("#project-filters");
let currentFilter = "all";

function renderFilters() {
  const buttons = filters.map((filter) =>
    el("button", {
      class: "chip",
      type: "button",
      "data-filter": filter.id,
      "aria-pressed": String(filter.id === currentFilter),
      text: filter.label,
    })
  );
  filterBar.replaceChildren(...buttons);

  filterBar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button || button.dataset.filter === currentFilter) return;
    currentFilter = button.dataset.filter;
    for (const b of filterBar.querySelectorAll("[data-filter]")) {
      b.setAttribute("aria-pressed", String(b === button));
    }
    renderProjects();
  });
}

/**
 * Carte projet : un vrai <button> (ouvre la fenêtre de détails).
 * Un bouton ne peut contenir que du contenu « phrasing » : on n'utilise que des <span>.
 */
function createProjectCard(project, index) {
  const cover = el("span", { class: "project-card__cover" }, [
    el("span", { class: "mono-letter", "aria-hidden": "true", text: project.mono }),
    el("span", { class: "status", text: project.status }),
  ]);
  cover.style.setProperty("--cover", coverColors[index % coverColors.length]);

  const body = el("span", { class: "project-card__body" }, [
    el("span", { class: "project-card__head" }, [
      el("span", { class: "project-card__title", text: project.title }),
      el("span", { class: "project-card__cat", text: project.catLabel }),
    ]),
    el("span", { class: "project-card__desc", text: project.desc }),
    el(
      "span",
      { class: "tag-list" },
      project.tags.map((tag) => el("span", { class: "tag tag--mono", text: tag }))
    ),
    el("span", { class: "project-card__more" }, ["Voir les détails", icon("arrow", 16)]),
  ]);

  const button = el(
    "button",
    {
      class: "project-card",
      type: "button",
      "aria-haspopup": "dialog",
      "aria-label": `Voir les détails de ${project.title}`,
    },
    [cover, body]
  );
  button.addEventListener("click", () => openProject(project, button));

  return el("li", { class: "reveal" }, button);
}

function renderProjects() {
  const visible = projects.filter((p) => currentFilter === "all" || p.cat === currentFilter);
  const items = visible.map(createProjectCard);
  if (items.length === 0) {
    items.push(el("li", { class: "projects__empty", text: "Aucun projet dans cette catégorie pour l'instant." }));
  }
  grid.replaceChildren(...items);
  observeReveals(grid);
}

/* 4. Fenêtre de détails (<dialog>) ----------------------------------------- */

const dialog = $("#project-dialog");
const dlg = {
  shot: $("#dialog-shot"),
  thumbs: $("#dialog-thumbs"),
  status: $("#dialog-status"),
  title: $("#dialog-title"),
  kind: $("#dialog-kind"),
  long: $("#dialog-long"),
  features: $("#dialog-features"),
  stack: $("#dialog-stack"),
  role: $("#dialog-role"),
  access: $("#dialog-access"),
  link: $("#dialog-link"),
  linkLabel: $("#dialog-link-label"),
  ask: $("#dialog-ask"),
  close: $("#dialog-close"),
};

let lastTrigger = null; // carte qui a ouvert la fenêtre (pour y rendre le focus)
let goToContactOnClose = false;
let activeProject = null;

/** Affiche la capture n° index (ou l'emplacement « Capture à venir »). */
function showShot(index) {
  const images = activeProject.images ?? [];

  if (images.length === 0) {
    dlg.shot.replaceChildren(
      el("div", { class: "shot-placeholder", role: "img", "aria-label": `Capture de ${activeProject.title} à venir` }, [
        el("span", { class: "mono-letter", "aria-hidden": "true", text: activeProject.mono }),
        el("span", { class: "shot-placeholder__label", "aria-hidden": "true", text: "[ Capture à venir ]" }),
      ])
    );
    return;
  }

  const image = images[index];
  dlg.shot.replaceChildren(
    el("img", {
      class: "dialog__shot",
      src: image.src,
      alt: image.alt,
      loading: "lazy",
      decoding: "async",
      width: "1600",
      height: "800",
    })
  );

  for (const [i, thumb] of [...dlg.thumbs.children].entries()) {
    thumb.setAttribute("aria-current", String(i === index));
  }
}

function renderThumbs(images) {
  // Pas de miniatures s'il n'y a qu'une seule capture (ou aucune)
  if (images.length < 2) {
    dlg.thumbs.replaceChildren();
    return;
  }
  const thumbs = images.map((image, i) => {
    const button = el(
      "button",
      {
        class: "thumb",
        type: "button",
        "aria-label": `Afficher la capture ${i + 1} sur ${images.length}`,
        "aria-current": String(i === 0),
      },
      el("img", { src: image.src, alt: "", loading: "lazy", decoding: "async", width: "160", height: "100" })
    );
    button.addEventListener("click", () => showShot(i));
    return button;
  });
  dlg.thumbs.replaceChildren(...thumbs);
}

function openProject(project, trigger) {
  activeProject = project;
  lastTrigger = trigger;
  goToContactOnClose = false;

  dlg.status.textContent = project.status;
  dlg.title.textContent = project.title;
  dlg.kind.textContent = project.kind;
  dlg.long.textContent = project.long;
  dlg.role.textContent = project.role;
  dlg.access.textContent = project.access;
  dlg.features.replaceChildren(...project.features.map((f) => el("li", { text: f })));
  dlg.stack.replaceChildren(...project.stack.map((s) => el("li", { class: "tag", text: s })));

  // Bouton de lien : seulement si le projet en a un
  if (project.link) {
    dlg.link.hidden = false;
    dlg.link.href = project.link;
    dlg.linkLabel.textContent = project.linkLabel || "Voir le projet";
    if (isExternal(project.link)) {
      dlg.link.target = "_blank";
      dlg.link.rel = "noopener noreferrer";
    } else {
      dlg.link.removeAttribute("target");
      dlg.link.removeAttribute("rel");
    }
  } else {
    dlg.link.hidden = true;
    dlg.link.removeAttribute("href");
  }

  renderThumbs(project.images ?? []);
  showShot(0);

  dialog.showModal();
  dialog.scrollTop = 0;
  document.documentElement.classList.add("is-locked"); // bloque le défilement de la page
  dlg.close.focus();
}

function setupDialog() {
  dlg.close.addEventListener("click", () => dialog.close());

  // Clic sur le fond : la cible est alors le <dialog> lui-même (son contenu le remplit entièrement)
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // « Une question sur ce projet ? » : ferme puis descend jusqu'au contact
  dlg.ask.addEventListener("click", (event) => {
    event.preventDefault();
    goToContactOnClose = true;
    dialog.close();
  });

  // Échap est géré nativement par <dialog> et déclenche aussi « close »
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("is-locked");

    if (goToContactOnClose) {
      $("#contact").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
      $("#cf-message").focus({ preventScroll: true });
    } else {
      lastTrigger?.focus({ preventScroll: true });
    }
  });
}
