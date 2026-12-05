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
import { projects, filters, coverColors } from "./projects.js?v=7";
import { initEffects } from "./effects.js?v=3";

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
  media: $(".dialog__media"),
  compare: $("#dialog-compare"),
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
  github: $("#dialog-github"),
  ask: $("#dialog-ask"),
  close: $("#dialog-close"),
  prev: $("#shot-prev"),
  next: $("#shot-next"),
  count: $("#shot-count"),
};

let lastTrigger = null; // carte qui a ouvert la fenêtre (pour y rendre le focus)
let goToContactOnClose = false;
let activeProject = null;
let currentShot = 0; // index de la capture affichée

/** Affiche la capture n° index (ou l'emplacement « Capture à venir »). */
function showShot(index) {
  const images = activeProject.images ?? [];

  if (images.length === 0) {
    // Projet privé : on le dit clairement plutôt que d'annoncer des captures
    const text = activeProject.private ? "Projet privé — démo sur demande" : "Capture à venir";
    const label = activeProject.private
      ? `${activeProject.title} est un projet privé : démonstration possible sur demande`
      : `Capture de ${activeProject.title} à venir`;
    dlg.shot.replaceChildren(
      el("div", { class: "shot-placeholder", role: "img", "aria-label": label }, [
        el("span", { class: "mono-letter", "aria-hidden": "true", text: activeProject.mono }),
        el("span", { class: "shot-placeholder__label", "aria-hidden": "true", text: `[ ${text} ]` }),
      ])
    );
    return;
  }

  currentShot = (index + images.length) % images.length; // boucle : après la dernière, la première
  const image = images[currentShot];
  dlg.shot.replaceChildren(
    el("img", {
      class: "dialog__shot",
      src: image.src,
      alt: image.alt,
      loading: "lazy",
      decoding: "async",
      draggable: "false", // évite le glisser-déposer natif qui gênerait le swipe
      width: image.width ?? "1600",
      height: image.height ?? "900",
    })
  );

  for (const [i, thumb] of [...dlg.thumbs.children].entries()) {
    thumb.setAttribute("aria-current", String(i === currentShot));
  }
  dlg.count.textContent = `${currentShot + 1} / ${images.length}`;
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

/**
 * « Du croquis au code » : curseur avant / après (maquette ↔ site intégré).
 * Le contrôle est un vrai <input type="range"> : souris, doigt et clavier.
 */
function renderCompare(project) {
  const compare = project.compare;
  dlg.compare.hidden = !compare;
  if (!compare) {
    dlg.compare.replaceChildren();
    return;
  }

  const { before, after } = compare;
  const range = el("input", {
    class: "compare__range",
    type: "range",
    min: "0",
    max: "100",
    value: "50",
    "aria-label": `Comparer ${before.label.toLowerCase()} (à gauche) et ${after.label.toLowerCase()} (à droite)`,
  });
  const frame = el("div", { class: "compare__frame" }, [
    el("img", { class: "compare__img", src: after.src, alt: after.alt, loading: "lazy", decoding: "async", width: "1600", height: "900" }),
    el("img", { class: "compare__img compare__img--before", src: before.src, alt: before.alt, loading: "lazy", decoding: "async", width: "1600", height: "900" }),
    el("span", { class: "compare__tag compare__tag--before", "aria-hidden": "true", text: before.label }),
    el("span", { class: "compare__tag compare__tag--after", "aria-hidden": "true", text: after.label }),
    el("span", { class: "compare__handle", "aria-hidden": "true" }),
    range,
  ]);

  const setPos = (value) => frame.style.setProperty("--pos", `${value}%`);
  let hint = 0; // animation d'indice en cours (requestAnimationFrame)
  range.addEventListener("input", () => {
    cancelAnimationFrame(hint);
    setPos(range.value);
  });

  dlg.compare.replaceChildren(
    el("figcaption", { class: "dialog__label", text: "// Du croquis au code" }),
    frame,
    compare.note ? el("p", { class: "compare__note", text: compare.note }) : null
  );

  // Indice : à la première apparition, le curseur fait un aller-retour pour montrer qu'il bouge
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / 1600);
        const value = 50 + Math.sin(t * Math.PI * 2) * 22 * (1 - t); // 50 → 72 → 34 → 50, amorti
        setPos(value.toFixed(2));
        range.value = String(Math.round(value));
        if (t < 1) hint = requestAnimationFrame(step);
      };
      hint = requestAnimationFrame(step);
    },
    { root: dialog, threshold: 0.6 }
  );
  observer.observe(frame);
}

/**
 * Morphing entre la couverture de la carte et le haut de la fenêtre (View Transitions API).
 * `from` porte le nom avant le changement, `to` après. Sans support : changement direct.
 */
function morph(from, to, update) {
  if (!document.startViewTransition || reducedMotion.matches || !from || !to) {
    update();
    return;
  }
  from.style.viewTransitionName = "project-media";
  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    to.style.viewTransitionName = "project-media";
    update();
  });
  transition.finished.finally(() => {
    to.style.viewTransitionName = "";
  });
}

/** Ferme la fenêtre ; elle se « range » dans sa carte si on revient à la grille. */
function closeDialog() {
  if (!dialog.open) return;
  const cover = !goToContactOnClose && lastTrigger?.isConnected ? lastTrigger.querySelector(".project-card__cover") : null;
  morph(cover ? dlg.media : null, cover, () => dialog.close());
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
    // Le lien s'ouvre dans un nouvel onglet pour ne pas quitter le portfolio
    dlg.link.target = "_blank";
    dlg.link.rel = isExternal(project.link) ? "noopener noreferrer" : "noopener";
  } else {
    dlg.link.hidden = true;
    dlg.link.removeAttribute("href");
  }

  // Bouton GitHub : seulement si le dépôt est public
  dlg.github.hidden = !project.github;
  if (project.github) dlg.github.href = project.github;
  else dlg.github.removeAttribute("href");

  const many = (project.images ?? []).length > 1;
  dlg.prev.hidden = dlg.next.hidden = dlg.count.hidden = !many;

  renderThumbs(project.images ?? []);
  showShot(0);
  renderCompare(project);

  const cover = trigger.querySelector(".project-card__cover");
  // Avec le morphing, l'animation d'ouverture habituelle (fondu + montée) est coupée
  if (document.startViewTransition && !reducedMotion.matches) dialog.dataset.morph = "";
  morph(cover, dlg.media, () => {
    dialog.showModal();
    dialog.scrollTop = 0;
    document.documentElement.classList.add("is-locked"); // bloque le défilement de la page
    dlg.close.focus();
  });
}

function setupDialog() {
  dlg.close.addEventListener("click", closeDialog);

  // Carrousel : flèches, clavier (← →) et glissement du doigt
  dlg.prev.addEventListener("click", () => showShot(currentShot - 1));
  dlg.next.addEventListener("click", () => showShot(currentShot + 1));

  dialog.addEventListener("keydown", (event) => {
    if (dlg.prev.hidden || event.target.matches("input, textarea")) return;
    if (event.key === "ArrowLeft") showShot(currentShot - 1);
    if (event.key === "ArrowRight") showShot(currentShot + 1);
  });

  let swipeStartX = null;
  dlg.shot.addEventListener("pointerdown", (event) => {
    swipeStartX = event.clientX;
  });
  dlg.shot.addEventListener("pointerup", (event) => {
    if (swipeStartX === null || dlg.prev.hidden) return;
    const dx = event.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(dx) > 40) showShot(currentShot + (dx < 0 ? 1 : -1));
  });

  // Clic sur le fond : la cible est alors le <dialog> lui-même (son contenu le remplit entièrement)
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  // « Une question sur ce projet ? » : ferme puis descend jusqu'au contact
  dlg.ask.addEventListener("click", (event) => {
    event.preventDefault();
    goToContactOnClose = true;
    closeDialog();
  });

  // Échap : on remplace la fermeture native par la nôtre (pour le morphing)
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog();
  });

  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("is-locked");
    delete dialog.dataset.morph;

    if (goToContactOnClose) {
      $("#contact").scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
      $("#cf-name").focus({ preventScroll: true });
    } else {
      lastTrigger?.focus({ preventScroll: true });
    }
  });
}

/* 5. Navigation : menu burger + lien actif --------------------------------- */

function setupMobileMenu() {
  const toggle = $(".nav__toggle");
  const menu = $("#nav-menu");
  const desktop = window.matchMedia("(min-width: 761px)");

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    menu.classList.toggle("is-open", open);
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));

  // Ferme le menu après un clic sur un lien
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  // Échap ferme le menu et rend le focus au bouton
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  // Repasse en mode bureau : on réinitialise
  desktop.addEventListener("change", () => setOpen(false));
}

/** Met en surbrillance le lien de la nav correspondant à la section visible. */
function setupActiveLink() {
  if (!("IntersectionObserver" in window)) return;

  const links = new Map(
    [...document.querySelectorAll(".nav__link")].map((link) => [link.getAttribute("href").slice(1), link])
  );
  const sections = ["top", "about", "skills", "projects", "contact"].map((id) => document.getElementById(id));

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const [id, link] of links) {
          const active = id === entry.target.id;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }
    },
    // Une section est « active » quand elle traverse le milieu de l'écran
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((section) => section && observer.observe(section));
}

/* 6. Apparition au défilement ---------------------------------------------- */

/*
 * Les éléments .reveal sont masqués en CSS (uniquement si JS est actif),
 * puis reçoivent .is-visible quand ils entrent à l'écran.
 * IntersectionObserver fonctionne sur tous les navigateurs récents, Firefox compris.
 */
const revealObserver =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        },
        { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
      )
    : null;

function observeReveals(root = document) {
  // Décalage progressif entre les enfants d'une même grille [data-stagger]
  const groups = [...root.querySelectorAll("[data-stagger]")];
  if (root instanceof Element && root.matches("[data-stagger]")) groups.push(root);
  for (const group of groups) {
    [...group.children].forEach((child, i) => {
      child.style.setProperty("--reveal-delay", `${Math.min(i * STAGGER_STEP, STAGGER_MAX)}s`);
    });
  }

  const items = root.querySelectorAll(".reveal:not(.is-visible)");
  if (!revealObserver || reducedMotion.matches) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }
  items.forEach((item) => revealObserver.observe(item));
}

/* 7. Formulaire de contact (Formspree) ------------------------------------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Règles de validation : chaque fonction renvoie un message d'erreur, ou "" si c'est valide. */
const VALIDATORS = {
  name: (value) => (value.trim() ? "" : "Indiquez votre nom."),
  email: (value) => {
    if (!value.trim()) return "Indiquez votre adresse e-mail.";
    return EMAIL_PATTERN.test(value.trim()) ? "" : "Cette adresse e-mail ne semble pas valide.";
  },
  message: (value) =>
    value.trim().length >= 10 ? "" : "Écrivez votre message en quelques mots (10 caractères minimum).",
};

function setupContactForm() {
  const form = $("#contact-form");
  const status = $("#form-status");
  const submit = form.querySelector('[type="submit"]');
  const submitLabel = submit.textContent;

  const setStatus = (message, type) => {
    status.textContent = message;
    status.classList.toggle("is-success", type === "success");
    status.classList.toggle("is-error", type === "error");
  };

  /** Valide un champ, affiche ou retire son message d'erreur. */
  const validateField = (input) => {
    const error = VALIDATORS[input.name]?.(input.value) ?? "";
    input.setAttribute("aria-invalid", String(Boolean(error)));
    document.getElementById(`${input.id}-error`).textContent = error;
    return !error;
  };

  const inputs = Object.keys(VALIDATORS).map((name) => form.elements[name]);

  for (const input of inputs) {
    // Valide en quittant le champ (s'il a été rempli), puis en direct une fois en erreur
    input.addEventListener("blur", () => input.value && validateField(input));
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") validateField(input);
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setStatus("", null);

    const invalid = inputs.filter((input) => !validateField(input));
    if (invalid.length) {
      setStatus("Merci de corriger les champs indiqués.", "error");
      invalid[0].focus();
      return;
    }

    if (FORMSPREE_ENDPOINT.includes("VOTRE_ID")) {
      setStatus(
        `Le formulaire n'est pas encore configuré. Écrivez-moi directement à ${CONTACT_EMAIL}.`,
        "error"
      );
      return;
    }

    submit.disabled = true;
    submit.textContent = "Envoi en cours…";

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });

      if (response.ok) {
        form.reset();
        inputs.forEach((input) => input.removeAttribute("aria-invalid"));
        setStatus("Merci ! Votre message est bien parti, je vous réponds au plus vite.", "success");
      } else {
        const data = await response.json().catch(() => ({}));
        const detail = data.errors?.map((e) => e.message).join(" ") || "";
        setStatus(
          `L'envoi a échoué${detail ? ` (${detail})` : ""}. Réessayez ou écrivez-moi à ${CONTACT_EMAIL}.`,
          "error"
        );
      }
    } catch {
      setStatus(`Impossible de joindre le serveur. Vérifiez votre connexion ou écrivez-moi à ${CONTACT_EMAIL}.`, "error");
    } finally {
      submit.disabled = false;
      submit.textContent = submitLabel;
    }
  });
}

/* 8. Initialisation -------------------------------------------------------- */

// Année courante dans le footer
$("#year").textContent = String(new Date().getFullYear());

renderFilters();
renderProjects();
setupDialog();
setupMobileMenu();
setupActiveLink();
observeReveals();
setupContactForm();
initEffects({ email: CONTACT_EMAIL });

// Fiche personnage en 3D (Three.js), chargée à part : en cas d'échec, la fiche HTML reste.
if (!reducedMotion.matches) {
  import("./card3d.js?v=6")
    .then((m) => m.initCard3D())
    .catch((err) => console.warn("Fiche 3D indisponible :", err));
}
