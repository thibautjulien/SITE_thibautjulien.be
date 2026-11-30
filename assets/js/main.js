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
