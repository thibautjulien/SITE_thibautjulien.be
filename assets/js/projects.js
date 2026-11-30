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
 *  - images     captures : [{ src, alt }]. Tableau vide => emplacement « Capture à venir ».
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
    images: [
      {
        src: "assets/img/projects/oneway/oneway-1.jpg",
        alt: "Page d'accueil de getoneway.be : logo Oneway doré, slogan « Chaque expédition est un aller simple » et boutons de connexion Discord",
      },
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
    access: "Projet client — code et accès privés",
    link: "",
    linkLabel: "",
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
    long: "Projet de fin d'études en design graphique : imaginer et construire une marque complète à partir d'une page blanche, de la stratégie jusqu'aux supports.",
    features: [
      "Création du nom et du logo",
      "Charte graphique : couleurs, typographies, règles d’usage",
      "Déclinaisons sur supports print et digitaux",
    ],
    stack: ["Identité visuelle", "Logo", "Charte graphique", "Print"],
    role: "Designer graphique",
    access: "Étude de cas disponible",
    // Lien relatif : fonctionne en ligne comme en local
    link: "projects/ouftivalet.html",
    linkLabel: "Voir l'étude de cas",
    images: [
      { src: "assets/img/projects/oufti/oufti-1.jpg", alt: "Oufti Valet : présentation de l'identité visuelle, visuel 1 sur 5" },
      { src: "assets/img/projects/oufti/oufti-2.jpg", alt: "Oufti Valet : présentation de l'identité visuelle, visuel 2 sur 5" },
      { src: "assets/img/projects/oufti/oufti-3.jpg", alt: "Oufti Valet : déclinaison de la marque sur support, visuel 3 sur 5" },
      { src: "assets/img/projects/oufti/oufti-4.jpg", alt: "Oufti Valet : déclinaison de la marque sur support, visuel 4 sur 5" },
      { src: "assets/img/projects/oufti/oufti-5.jpg", alt: "Oufti Valet : déclinaison de la marque sur support, visuel 5 sur 5" },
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
    access: "Projet de formation — démo sur demande",
    link: "",
    linkLabel: "",
    images: [],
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
