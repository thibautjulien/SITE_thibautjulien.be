/**
 * Données des projets affichés dans la section « Projets ».
 *
 * Pour ajouter un projet : copiez un objet ci-dessous et adaptez-le.
 *
 * Champs :
 *  - id         identifiant unique (sert aussi de nom de dossier : assets/img/projects/<id>/)
 *  - cat        catégorie utilisée par les filtres : "web" | "game" | "design"
 *  - catLabel   libellé de la catégorie sur la carte
 *  - kind       type de projet affiché dans la fenêtre de détails
 *  - title      nom du projet
 *  - mono       grande lettre affichée sur la carte
 *  - status     statut (ex. « ● En production »)
 *  - desc       description courte (carte)
 *  - tags       tags de la carte
 *  - long       description longue (fenêtre de détails)
 *  - features   liste des fonctionnalités
 *  - stack      technologies utilisées
 *  - role       mon rôle
 *  - access     accès / visibilité
 *  - link       lien du projet ("" si aucun — le bouton est alors masqué)
 *  - linkLabel  texte du bouton de lien
 *  - github     lien du dépôt GitHub public ("" si privé — le bouton est alors masqué)
 *  - private    true pour un projet privé : sans captures, la fenêtre affiche
 *               « Projet privé — démo sur demande » au lieu de « Capture à venir »
 *  - images     captures : [{ src, alt, width?, height? }]. Tableau vide => emplacement « Capture à venir ».
 *  - compare    (facultatif) curseur « Du croquis au code » dans la fenêtre de détails :
 *               { before: { src, alt, label }, after: { src, alt, label }, note? }
 *               ex. before = maquette, label « Maquette » ; after = capture du site, label « Site intégré ».
 *               Les deux images doivent avoir le même cadrage (idéalement 1600 × 900).
 *               Sans ce champ, rien ne s'affiche.
 */
export const projects = [
  {
    id: "oneway",
    cat: "game",
    catLabel: "Jeu",
    kind: "Jeu RPG · Discord + Web",
    title: "Oneway",
    mono: "O",
    status: "● Bêta en ligne",
    desc: "Jeu RPG de donjons jouable sur Discord et sur le web : expéditions, monstres, équipement et panel staff complet.",
    tags: ["TypeScript", "Node.js", "Angular", "discord.js"],
    long: "Oneway est un jeu de rôle orienté donjons, jouable à la fois via un bot Discord et sur un site web. Pensé pour être invité sur n'importe quel serveur, tout se joue par commandes depuis un seul salon, sans spammer les joueurs. Une bêta fermée est ouverte avec un groupe de testeurs.",
    features: [
      "Donjons sur mesure, avec des salles aléatoires et des récompenses fixes",
      "Monstres, équipement et progression orientés milieu de jeu",
      "Version web et bot Discord partageant la même API",
      "Panel staff dédié, permissions gérées par rôles Discord",
      "Serveur Discord officiel : règlement, tickets, patch-notes automatiques",
    ],
    stack: ["TypeScript", "Node.js", "discord.js", "Angular", "Nginx", "PM2", "VPS OVH"],
    role: "Conception, direction artistique et développement",
    access: "En ligne — bêta fermée",
    link: "https://getoneway.be",
    linkLabel: "Visiter getoneway.be",
    github: "",
    images: [
      { src: "assets/img/projects/oneway/oneway-1.jpg", alt: "Page d'accueil de getoneway.be : logo Oneway doré, slogan « Chaque expédition est un aller simple » et boutons de connexion Discord", width: 1600, height: 800 },
      { src: "assets/img/projects/oneway/oneway-2.jpg", alt: "Sections « Comment jouer » et « Ce qui t'attend » de getoneway.be, en cartes dorées sur fond sombre", width: 1600, height: 900 },
      { src: "assets/img/projects/oneway/oneway-3.jpg", alt: "Écran de connexion du panel staff d'Oneway, avec connexion par Discord", width: 1600, height: 900 },
      { src: "assets/img/projects/oneway/oneway-4.jpg", alt: "Page d'accueil de getoneway.be sur mobile", width: 390, height: 844 },
    ],
  },
  {
    id: "miroir",
    cat: "web",
    catLabel: "Web",
    kind: "Application web full-stack",
    title: "Miroir Maudit",
    mono: "M",
    status: "● En production",
    desc: "Application web full-stack pour un escape game : interface des maîtres du jeu et tablette joueur, déployée sur trois sites.",
    tags: ["React", "Express", "PostgreSQL"],
    long: "Application sur mesure pour un escape game réparti sur trois sites physiques. Les maîtres du jeu pilotent les parties depuis leur interface, pendant que les joueurs interagissent sur une tablette dédiée. Le projet est utilisé en conditions réelles.",
    features: [
      "Interface de pilotage pour les maîtres du jeu",
      "Tablette joueur synchronisée avec la partie",
      "Déploiement pensé pour trois sites",
      "Audit de sécurité avant la livraison au client",
    ],
    stack: ["React", "Vite", "Node.js", "Express", "PostgreSQL"],
    role: "Développement full-stack et livraison",
    access: "Projet client privé — démonstration possible sur demande",
    link: "",
    linkLabel: "",
    github: "",
    // Projet client privé : pas de captures publiques, démonstration possible sur demande
    private: true,
    images: [],
  },
  {
    id: "oufti",
    cat: "design",
    catLabel: "Design",
    kind: "Identité de marque",
    title: "Oufti Valet",
    mono: "V",
    status: "Fin d'études",
    desc: "Projet de fin d'études en design graphique : création d'une marque complète, de zéro.",
    tags: ["Identité visuelle", "Logo", "Print"],
    long: "Projet de fin d'études de ma formation en design graphique : créer l'identité complète d'une marque imposée, « Oufti Valet », un stand de frites haut de gamme. J'ai choisi le noir et blanc pour le côté luxe, avec une touche de jaune qui rappelle la frite. Deux mois de travail, du logo jusqu'au site web, avec trois propositions pour la plupart des supports.",
    features: [
      "Logo et pictogrammes personnalisés",
      "Affiche et carte de visite",
      "Dépliant de présentation",
      "Sac et supports print",
      "Maquette web puis intégration du site en HTML / CSS",
    ],
    stack: ["Identité visuelle", "Logo", "Print", "Web design", "HTML / CSS"],
    role: "Designer graphique, de la conception à l'intégration web",
    access: "Visuels ci-dessus — site de démonstration en ligne",
    link: "projects/site_ouftivalet/index.html",
    linkLabel: "Voir le site réalisé",
    github: "",
    images: [
      { src: "assets/img/projects/oufti/oufti-1.jpg", alt: "Logo Oufti Valet : « Valet! » en lettres noires avec une couronne de frites jaune", width: 1600, height: 914 },
      { src: "assets/img/projects/oufti/oufti-2.jpg", alt: "Pictogrammes personnalisés de la marque : fourchette, burger et chope de bière", width: 1600, height: 914 },
      { src: "assets/img/projects/oufti/oufti-3.jpg", alt: "Affiche « Original » noire et jaune, et carte de visite recto verso", width: 1600, height: 914 },
      { src: "assets/img/projects/oufti/oufti-4.jpg", alt: "Dépliant de présentation en quatre volets, noir avec accents jaunes", width: 1600, height: 914 },
      { src: "assets/img/projects/oufti/oufti-5.jpg", alt: "Maquette web : quatre pages du site Oufti Valet", width: 1600, height: 914 },
      { src: "assets/img/projects/oufti/oufti-site-1.jpg", alt: "Site Oufti Valet, page d'accueil : « Nos spécialités s'invitent » sur une photo de burger et frites", width: 1600, height: 900 },
      { src: "assets/img/projects/oufti/oufti-site-2.jpg", alt: "Site Oufti Valet, page tarifs : « Louer notre food truck »", width: 1600, height: 900 },
      { src: "assets/img/projects/oufti/oufti-site-3.jpg", alt: "Site Oufti Valet, page contact : « Prenez contact pour une location »", width: 1600, height: 900 },
    ],
  },
  {
    id: "pokedex",
    cat: "web",
    catLabel: "Web",
    kind: "Application Angular",
    title: "Pokédex",
    mono: "P",
    status: "Projet de cours",
    desc: "Pokédex moderne branché sur la PokeAPI : recherche, fiches détaillées et interface responsive.",
    tags: ["Angular", "Tailwind", "API REST"],
    long: "Projet réalisé en formation pour apprendre Angular : un Pokédex qui consomme la PokeAPI, avec une interface moderne et responsive.",
    features: [
      "Liste et recherche de Pokémon",
      "Fiches détaillées alimentées par la PokeAPI",
      "Interface responsive en Tailwind CSS",
    ],
    stack: ["Angular", "TypeScript", "Tailwind CSS", "PokeAPI"],
    role: "Développement front-end",
    access: "Projet de formation — code public sur GitHub",
    link: "",
    linkLabel: "",
    github: "https://github.com/thibautjulien/ANGULAR_Pokedex",
    images: [
      { src: "assets/img/projects/pokedex/pokedex-1.jpg", alt: "Pokédex : liste des Pokémon en cartes, barre de recherche et pagination", width: 1600, height: 900 },
      { src: "assets/img/projects/pokedex/pokedex-2.jpg", alt: "Pokédex : résultats de recherche pour « saur »", width: 1600, height: 900 },
      { src: "assets/img/projects/pokedex/pokedex-3.jpg", alt: "Pokédex : fiche détaillée de Charizard avec types, taille, poids et statistiques", width: 1600, height: 900 },
      { src: "assets/img/projects/pokedex/pokedex-4.jpg", alt: "Pokédex sur mobile", width: 390, height: 844 },
    ],
  },
];

/** Filtres affichés au-dessus de la grille (l'id doit correspondre au champ `cat`). */
export const filters = [
  { id: "all", label: "Tous" },
  { id: "web", label: "Web" },
  { id: "game", label: "Jeux" },
  { id: "design", label: "Design" },
];

/** Couleurs de fond des couvertures de cartes, utilisées en boucle. */
export const coverColors = ["#1F1A12", "#14191A", "#1C1418", "#171A12"];
