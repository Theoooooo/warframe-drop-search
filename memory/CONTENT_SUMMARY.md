# CONTENT_SUMMARY — Warframe Drop Search

**Version courante : 0.8.3**

## Objet du projet

Site statique de recherche dans les tables de drop officielles de Warframe. Les données proviennent de la page publiée par Digital Extremes :
`https://warframe-web-assets.nyc3.cdn.digitaloceanspaces.com/uploads/cms/hnfvc0o3jnfvc873njb03enrf56.html`

Le site est publié via GitHub Pages à l'adresse `https://theoooooo.github.io/warframe-drop-search/`. Cette adresse doit rester le point d'accès du site.

## Contraintes structurantes

- **Aucune étape de build, aucune dépendance** : ni pour le site (HTML, CSS, JavaScript natifs), ni pour l'extraction (bibliothèque standard Python), ni pour les tests (`unittest`). La partie « stack » de `ai-rules/WORKFLOW_SHADCN.md` (Next.js, shadcn/ui, npm) n'est donc pas applicable ; le site reprend seulement le langage visuel de shadcn (tokens de thème, cartes, badges, dialogues).
- Pas de script externe, pas de `innerHTML` : tout le rendu passe par `createElement` et `textContent`.
- Pas de `alert()`, `confirm()` ni `prompt()` : les confirmations sont intégrées à l'interface (exemple : « Delete all » en deux clics).

## Arborescence utile

```
.github/workflows/daily-data-update.yml   # CI : rafraîchissement quotidien des données
data-retriever.py                         # Extraction de la page officielle vers JSON
tests/
├── test_data_retriever.py                # Tests du parseur et de l'historique des données
├── test_starchart.py                     # Cohérence de la carte relevée (liaisons, portes, planètes)
└── test_version_consistency.py           # Cohérence docs/version.js <-> cette mémoire
docs/                                     # Racine servie telle quelle par GitHub Pages
├── index.html                            # Page unique
├── script.js                             # Recherche, tableaux, sauvegardes, tracker, historiques
├── styles.css                            # Tokens de thème et styles
├── theme.js                              # Applique le thème avant le premier rendu
├── version.js                            # Historique des versions affiché dans l'interface
├── starchart.js                          # Carte du jeu (positions, liaisons), saisie à la main
├── favicon.svg
└── data/data.json                        # Jeu de données généré (~12,8 Mo, ~53 000 lignes)
memory/CONTENT_SUMMARY.md                 # Mémoire et historique des versions
ai-rules/                                 # Règles de travail (ignoré par Git)
README.md, requirements.md
```

## Stack

- **Extraction** : Python 3.10 ou plus, bibliothèque standard uniquement (`html.parser`, `urllib`, `argparse`).
- **Tests** : `unittest`, lancés par `python3 -m unittest discover -s tests`. Le script étant nommé avec un tiret, les tests le chargent via `importlib`.
- **Site** : HTML, CSS et JavaScript natifs (style ES5, une IIFE dans `script.js`).
- **Hébergement** : GitHub Pages servant le dossier `docs/` de la branche `master`.

## Points d'entrée

- `python3 data-retriever.py` : télécharge la page officielle et écrit `docs/data/data.json`. Options `--input <fichier.html>` et `--output <fichier.json>`.
- `docs/index.html` : charge `data/data.json` côté navigateur puis filtre en mémoire.
- `python3 -m http.server 8000 --directory docs --bind 127.0.0.1` : service local du site.

## Fonctionnement des données

`data.json` est un objet. Trois clés de métadonnées précèdent les catégories :

| Clé | Contenu |
|---|---|
| `Timers` | Horodatage de la dernière extraction. |
| `Vaulted Relics` | Noms des reliques vaultées. |
| `Update History` | Jours où les données ont changé, le plus récent en premier. |

Viennent ensuite une clé par catégorie de la page officielle (titre `<h3>`, deux-points inclus), chacune avec sa liste de lignes. Les 20 catégories de la page sont prises en charge.

Le parseur reconnaît une table par sa **structure** et non par son nom. Quatre familles existent :

| Famille | Catégories | Colonnes affichées |
|---|---|---|
| Standard | Missions, Relics, Keys, Dynamic Location Rewards, Sorties | Mission, Mission Type, Rotation, Loot, Category, Percentage |
| Primes | Cetus, Orb Vallis, Cambion Drift, Zariman, Albrecht's Laboratories, Hex | Bounty, Rotation, Stage, Reward, Rarity, Percentage |
| Par objet | Mod Drops by Mod, Blueprint/Item Drops by Blueprint/Item, Resource Drops by Resource | Source, Mod Drop Chance, Mod, Rarity, Percentage, Actual Chance |
| Par source | Mod, Blueprint/Item, Resource, Sigil, Additional Item et Relic Drops by Source | Source, Loot Drop Chance, Loot, Rarity, Percentage, Actual Chance |

Une table de structure inconnue est ignorée et signalée par une annotation `::warning::` dans le job quotidien. Une catégorie reconnue mais vide fait échouer l'extraction, sans écraser le fichier existant.

Règles d'extraction à connaître :

- **Rotation** : la page l'écrit soit dans une cellule d'en-tête sur deux colonnes (Missions), soit dans une cellule d'en-tête suivie d'une cellule vide (Dynamic Location Rewards). Les deux formes sont lues.
- **Type de mission** : dernière parenthèse du nom de la source (`Saturn/(Variant) Annihilation (Conclave)` donne `Conclave`).
- **Rareté et pourcentage** : découpe sur la dernière parenthèse ouvrante (`Beyond Legendary (Under Review) (0.00%)`).
- **Relique vaultée** : relique présente dans `Relics:` mais jamais listée comme loot dans une autre catégorie. Limité aux tiers Lith, Meso, Neo et Axi, car la page ne liste pas les sources des Requiem sous leur nom exact.
- **Historique des données** : à chaque extraction, le script relit le `data.json` précédent et compare les lignes de chaque catégorie, sans tenir compte de leur ordre. Une entrée n'est ajoutée que s'il y a une différence. Elle contient la date, les nombres exacts de lignes ajoutées et retirées, et les lignes elles-mêmes (500 au plus par catégorie et par sens). L'historique garde 30 entrées. Une ligne modifiée compte pour une retirée et une ajoutée. Une correction du parseur apparaît aussi comme un changement de données.

« Actual Chance » est le produit de la chance de drop de la source par la chance de l'objet dans la table.

## Fonctionnement de l'interface

- **Recherche** : sur le nom du loot ou de la source, à partir de 3 caractères, avec temporisation de 300 ms et indicateur de chargement. Menu déroulant des catégories avec compteurs ; choisir une catégorie sans recherche la parcourt entièrement. Bouton d'effacement dans la barre. L'URL suit la recherche (`?q=&and=&or=&category=`).
- **Conditions « AND » et « OR »** : les boutons « AND » et « OR » de la barre ajoutent jusqu'à 5 champs supplémentaires au total. « OR » lie plus fort que « AND » : une condition « OR » est une alternative au terme qui la précède (`A AND B OR C` se lit `A AND (B OR C)`). La recherche est donc une suite de groupes reliés par « AND » ; une ligne est gardée si, dans chaque groupe, au moins un terme figure dans sa source ou son loot. L'étiquette d'une condition est cliquable et bascule entre les deux opérateurs. Les conditions ne s'appliquent que si la recherche principale est active (3 caractères).
- **Tableaux** : compacts, triables, paginés par 100 lignes. Badges de couleur pour la rareté et les rotations A, B, C. La colonne Rotation est masquée dans une catégorie où aucune ligne n'a de rotation. Un clic sur un nom de source ou de loot relance la recherche sur ce nom, toutes catégories confondues. Badge « Vault » à droite des reliques vaultées.
- **Historique de recherche** : les 10 dernières recherches validées, affichées sous la barre au focus.
- **Recherches sauvegardées** : onglet « Saved » du header. Sauvegarde du texte, des conditions « AND » et « OR » et de la catégorie, renommage, suppression, champ de filtre. 20 au plus.
- **Tracker** : onglet « Tracker » du header. Un loot se suit depuis le bouton cible à droite de son nom dans un tableau ; il affiche alors « − quantité + » sur toutes ses lignes. À 0 il reste suivi par défaut ; l'option « Remove tracked items at 0 » le retire automatiquement. Hors de cette option, la suppression n'est possible que dans la fenêtre du tracker (une par une ou « Delete all »), qui a aussi un champ de filtre. Le préfixe de quantité est retiré du nom (`100X Oxium` et `200X Oxium` partagent le compteur `Oxium`). Les reliques se suivent aussi depuis la colonne source du tableau Relics, un compteur par raffinement ; `(Intact)` et l'absence de raffinement désignent le même élément. 30 au plus.
- **Changements de données** : bouton « Changes » à gauche de la date de mise à jour. Affiche les changements d'une date à la fois, la plus récente par défaut, en tableaux au format des résultats précédés d'une colonne `+` (ligne ajoutée) ou `−` (ligne retirée). Un bouton à côté du titre ouvre un calendrier où seuls les jours ayant des changements sont sélectionnables.
- **Options** : bouton à gauche de la bascule de thème. Une option à ce jour, sous forme d'interrupteur : retrait automatique des éléments suivis arrivés à 0 (désactivé par défaut).
- **Vues Search et Map** : deux onglets en tête du header, « Search » puis « Map ». L'adresse suit la vue (`?view=map&region=&node=`).
- **Carte (Map)** : vue système avec les planètes, puis une vue par planète avec ses nodes en losanges, ses liaisons et ses portes « To … » vers les planètes voisines. Un clic sur un node affiche ses tables de loot sous la carte (une par variante, triables, avec le tracker). Chaque planète est dessinée sur une sphère à sa teinte, et la vue système colore chaque planète de la même teinte. Les missions absentes de la carte (Conclave, événements, « Recall: Ten-Zero ») sont listées sous la carte de leur région ; les régions hors Star Chart s'ouvrent par le bouton « + Other regions » (rempli à la couleur principale) en haut à droite de la vue système, qui déplie une liste en dessous. Höllvania a sa carte, relevée sur l'écran NavNow : rues en pointillés au style des orbites (`"roads"`), 9 lieux en losanges et 2 hubs (Höllvania Central Mall, Backroom), sans liaison. Les nodes sont des lieux (`"places": true`) ; les tables officielles étant nommées par type de mission, le champ `"tables"` (donné par l'utilisateur d'après le jeu) rattache chaque type à son lieu au chargement (`attachPlaceTables`) : Old Konderuk = Hell-Scrub: Techrot, Mischta Ramparts = Hell-Scrub: Scaldra, Köbinn West = Legacyte Harvest, Victory Plaza = Assassinate: H-09 Tank, Mausoleum East = Exterminate: Scaldra, Rhu Manor = Exterminate: Techrot. Le nom du lieu est aussi ajouté au texte de recherche de ces lignes : « old konderuk » trouve Hell-Scrub: Techrot dans la vue Search comme sur la carte. Verhvod District = Faceoff: Squad VS Squad et Lower Verhvod = Faceoff: Single Squad : ces tables sont dans la catégorie Dynamic Location Rewards, donc un nom de `"tables"` absent des missions de la région est cherché dans toutes les catégories, variantes comprises (Steel Path, Winner). Pour ces lignes hors Missions, la colonne Mission de la vue Search affiche le lieu (« Höllvania/Lower Verhvod (Steel Path) », `row.Source` réécrit après le classement de la carte) et Mission Type le nom de la table (« Faceoff: Single Squad (Steel Path) »), les données n'en donnant pas. Solstice Square a sa propre table. Railjack (entrée de « + Other regions », à la place de Veil Proxima) est une vue système à part : orbites, Dry Dock et 7 planètes Proxima, chacune avec sa carte relevée sur les captures du jeu (sphère, nodes, hubs Kronia Relay, Orcus Relay, Pontis Tower, Free Flight ; pas de liaison). Les tables des missions Railjack sont rangées sous la planète d'origine (« Earth/Bendar Cluster ») : le champ `"source"` d'une région Proxima fait passer ces nodes de la région source à la région Proxima lors de la construction de l'index (`moveSourcedNodes`), et `"parent"` règle le bouton retour (Proxima → Railjack → Solar system). Sanctuary, Dark Refractory et Duviri s'affichent en rangée de cartes verticales de largeur fixe (cadre doré, nom sous le cadre, inspiré de l'écran Recall du jeu, sans image du jeu), construites depuis les missions des données (`MAP_CARD_REGIONS` dans `docs/script.js`). Les régions de quelques nodes sont cadrées sur 1400 px minimum pour garder l'échelle des autres. La barre de recherche est commune aux vues Search et Map : même élément, même position, même requête, mêmes règles (3 caractères minimum, conditions AND / OR) ; seul le titre change (« Find where it drops » / « Star Chart »), la catégorie reste visible. La carte n'a pas de barre propre : le bouton « ← Solar system » est en haut à gauche de la carte, le nom de la région au centre, le bouton « + Other regions » en haut à droite. Sur la carte, elle met en évidence les planètes, régions, portes et missions qui correspondent comme dans la vue Search : texte présent dans le nom de la source (node, type de mission comme Interception) ou dans un loot de ses tables ; une planète ou une région ressort si l'un de ses nodes correspond. Elle grise les autres, reste active d’une région à l’autre et remplace les compteurs de missions (sous chaque planète et dans la légende) par le nombre de missions qui correspondent. Le nom de la région est affiché au-dessus de la carte, sans rien recouvrir ; un bouton « ← Solar system » n'apparaît que hors de la vue système. Toutes les lignes de la catégorie Missions sont ainsi atteignables.
- **Header** : onglets « Saved » et « Tracker » sur toute la hauteur, actifs tant que leur fenêtre est ouverte ; bouton « Changes », date de dernière mise à jour, version (cliquable, ouvre l'historique des versions), bascule de thème sombre ou clair.

Stockage côté navigateur, sans aucun envoi à un tiers :

| Nom | Type | Contenu |
|---|---|---|
| `wds_saved_searches` | cookie | Recherches sauvegardées |
| `wds_search_history` | cookie | Historique de recherche |
| `wds_tracked_items` | cookie | Éléments suivis et quantités |
| `wds_settings` | cookie | Options du site (absent tant qu'aucune option n'est modifiée) |
| `theme` | localStorage | Thème choisi |

Les cookies sont limités au chemin du site, durent 400 jours, sont en `SameSite=Lax` (et `Secure` en https) et plafonnés à environ 3 800 octets chacun. Leur contenu est revalidé à chaque lecture.

## Carte du jeu (`docs/starchart.js`)

Les positions ont été relevées à l'œil sur 21 captures d'écran du jeu en 1920×1080 (2026-11-28), une par planète plus la vue système ; les coordonnées sont les pixels de ces captures. Aucune source publique ne fournit ces positions (recherche faite : wiki officiel, `warframe-worldstate-data`, Public Export). Chaque région liste ses nodes `[nom, type, x, y]` (types `mission`, `junction`, `hub`, `planet`) et ses liaisons par nom. Une porte porte le nom de la région visée.

Le lien avec les tables se fait par le nom, sans tenir compte de la casse : la source `Planète/Node (Type)` est découpée en retirant la dernière parenthèse et le suffixe ` Extra`. Les sources `Event: X/...` sont regroupées dans la région `Events`, les sources sans planète dans `Other`. Un node de la carte sans table (Capture, Exterminate...) est affiché en gris.

Un monde ouvert reçoit une catégorie entière de primes via la clé `bounties` de sa région : `{"Plains of Eidolon": "Cetus Bounty Rewards"}` (Earth), Orb Vallis (Venus) et Cambion Drift (Deimos). Le node doit être de type `mission` pour être cliquable ; il affiche une table par niveau de prime, avec les colonnes des primes. Les lieux de vie (Cetus, Fortuna, Necralisk, Sanctum Anatomica, Iron Wake, E Prime, Yuvan Peak) sont des `hub`, non cliquables.

Une région avec `cards` (Duviri) remplace ses missions par des cartes : chaque carte liste les préfixes des sources qu'elle regroupe, toutes catégories confondues.

Tau est un aperçu d'une extension pas encore sortie, relevé sur un build de développement montré en Devstream : clé `upcoming` (date de sortie) sur Tau et ses planètes, noms inconnus `??? #n` (le suffixe est masqué à l'affichage). À la sortie : remplacer les `???` par les vrais noms, ajuster les positions sur des captures du jeu, nommer ou retirer les planètes `body` (sans nom ni carte) puis retirer `upcoming`, ce qui réactive le contrôle des tables dans les tests.

Pour mettre la carte à jour (nouveau node, refonte d'une planète) : modifier `docs/starchart.js` à la main puis lancer les tests. Un node absent du fichier reste accessible dans la liste sous la carte.

## Déploiement et automatisation

- Le workflow `Daily Data Update` s'exécute chaque jour à 01:00 UTC (et à la demande), lance `data-retriever.py`, puis committe et pousse `docs/data/data.json` directement sur `master` sous le message `Daily Update <date>`. Le fichier change chaque jour (horodatage), même sans changement de données.
- Aucune étape de build : toute modification poussée dans `docs/` sur `master` est en ligne.

## Points d'attention connus

- L'interface n'a pas de tests automatisés et n'a été vérifiée qu'à la main dans un navigateur.
- Le workflow quotidien installe encore `bs4` et `requests`, devenus inutiles, et ne lance pas les tests avant de publier.
- Le robot quotidien pousse directement sur `master`, ce qui déroge à la règle de branche protégée du workflow Git.
- Le README n'a plus d'aperçu animé du site : l'ancien `readme_gif.gif` montrait l'interface d'avant la refonte et a été supprimé.
- Le parseur ignore en silence une ligne dont il ne reconnaît pas la forme à l'intérieur d'une table reconnue ; c'est ainsi que les rotations de « Dynamic Location Rewards » ont été perdues avant correction.
- Dans « Dynamic Location Rewards », la parenthèse du nom n'est pas toujours un type de mission (`Void Storm (Earth)` donne `Earth`).
- Le favicon est un SVG seul : Safari ne l'affiche pas.
- La carte est approximative (relevé à l'œil ; liaisons des vues planète en arcs calculés — Bézier bombée à l'opposé du centre de la sphère, `arcPath` — et non relevées une à une) et ne suit pas les mises à jour du jeu : un nouveau node n'y apparaît qu'après modification manuelle de `docs/starchart.js`. Quelques liaisons peu visibles sur les captures ont pu être mal lues.
- La carte n'a ni zoom ni déplacement : elle s'adapte à la largeur et défile horizontalement sous 720 px.

---

# Historique des versions

## Version 0.8.3 — 2026-12-12 21:25

### Ajouté
- Bulle jaune « Last changes detected: AAAA-MM-DD » sous le bouton Changes de l'en-tête quand l'historique contient un changement plus récent que le dernier vu ; le bouton passe aussi en jaune (contour, halo pulsé, icône). La date vue est retenue dans le cookie `wds_seen_change` ; ouvrir la page Changes (bouton ou `?view=changes`) la met à jour et masque la bulle jusqu'au changement suivant. Couleurs par tokens de thème (`--change-alert*`), animation coupée par la règle globale de mouvement réduit.

### Modifié
- Les badges « New » des loots et les marqueurs « Updated » des missions ne viennent plus que du dernier changement détecté (`latestChange()`, toujours limité à 7 jours), et non plus de tous les changements des 7 derniers jours : les ajouts de Tau ne sont plus marqués après la mise à jour quotidienne suivante.
- Perita : Silica et Coral échangent leur position (Coral en haut à gauche de l'arc, Silica en haut à droite), liaisons Coral–Ooid et Silica–Basalt.

### Supprimé

### Corrigé

## Version 0.8.2 — 2026-12-10 17:05

### Ajouté
- Settings : nouvelle option « Focus the search bar after clearing it » (activée par défaut, comportement d'origine). Désactivée, la croix de la barre de recherche la vide sans y remettre le curseur. Le cookie d'options ne garde que les options différentes de leur valeur par défaut.
- Höllvania : un clic sur Höllvania Central Mall affiche les tables « Hex Bounty Rewards » (primes des Hex). Le centre commercial devient un node cliquable au lieu d'un hub.

### Modifié
- Un clic sur un nom de source ou de loot remplit la barre de recherche sans changer de page : la vue affichée (Search, Map ou Changes) se met à jour sur place, au lieu de basculer sur Search.
- « Changes » devient une page à part entière au lieu d'une fenêtre : le bouton Changes de l'en-tête (toujours sans onglet) l'ouvre et prend les couleurs d'un onglet sélectionné tant qu'elle est affichée (fond teinté, soulignement doré). La page a sa propre adresse (`?view=changes`), garde le calendrier de choix de la date et les catégories repliables, et défile avec la page.
- La barre de recherche commune (termes, conditions AND / OR, catégorie) filtre la page des changements comme les résultats de Search : seules les lignes de la date affichée dont le loot ou la source correspond sont gardées, les catégories sans ligne trouvée sont masquées et leurs totaux ne comptent que les lignes trouvées. Le raccourci « / » y place le curseur dans la barre sans quitter la page.
- La date de la dernière mise à jour des données (« Last update: AAAA-MM-DD HH:MM ») passe de l'en-tête au pied de page, au centre, dans une pastille à la couleur principale comme le titre des zones de la carte, entre la source des données à gauche et les crédits à droite (empilés et centrés sur petit écran).

### Supprimé
- La date de mise à jour n'est plus dans l'en-tête.

### Corrigé
- La page ne reste plus bloquée sur « Loading drop tables… » après une mise à jour du site : `docs/index.html` charge ses fichiers avec la version courante dans l'adresse (`script.js?v=0.8.2`…), ce qui oblige le navigateur à recharger les nouveaux fichiers au lieu de garder un ancien `script.js` incompatible avec la nouvelle page. Un test vérifie que cette version suit la version courante : elle doit être changée à chaque montée de version.
- La date de mise à jour reste visible quelle que soit la largeur de l'écran : dans l'en-tête, elle était masquée sous 1280 px de large.
- Choisir une mission sur la Star Chart ne fait plus défiler la page jusqu'à sa table de loot : `selectMapNode` mémorise la position de défilement avant de reconstruire la carte et la rétablit ensuite (suppression du `scrollIntoView`).

## Version 0.8.1 — 2026-12-10 11:58

### Ajouté
- Fornax : les six tables d'événement « Event: Fornax/A To B (Type) » restent dans Events et s'affichent aussi sur la mission Fornax du type indiqué entre parenthèses (Assassination, Mayhem, Racket, Spy, Survival, Void Cascade).
- Lien vers le wiki : une icône à côté du bouton de suivi de chaque loot (mods, ressources, arcanes, reliques…) et à côté de chaque ennemi ou conteneur des tables « by Source » / « by Mod » ouvre sa page sur wiki.warframe.com dans un nouvel onglet. Le lien passe par la recherche du wiki (`Special:Search` avec `go`), qui ouvre la page exacte quand elle existe et sa recherche sinon ; le nom est nettoyé avant (quantité, raffinement, « Relic », « Blueprint »). Une pièce d'arme renvoie à la page de l'arme (« Panthera Prime Receiver » → Panthera Prime), sauf les mods au nom de pièce (« Electrified Barrel », « Hydraulic Barrel »), les pièces d'armure et de Necramech.
- `docs/starchart.js` : une entrée de « bounties » peut prendre la forme `[catégorie, texte]` pour ne garder sur un lieu que les primes dont le nom contient ce texte.

### Modifié
- Fornax : chaque hub n'affiche plus que ses propres primes : Docks sur Manifold 90-BF, Junkyard sur Elder Rustgarden, Casino sur Lastbloom Lounge.
- Le hub Manifold 90-8F est renommé Manifold 90-BF, son nom dans le jeu.
- La fenêtre de l'historique des versions prend la taille de la fenêtre « Changes » et n'affiche qu'une version à la fois, choisie dans une liste déroulante à côté du titre (version courante à l'ouverture). Chaque version y présente des listes à puces Added / Changed / Removed / Fixed, repérées par une barre de couleur ; `docs/version.js` porte ces listes (`added`, `changed`, `removed`, `fixed`) en plus de `summary`, réécrites pour toutes les versions depuis cette mémoire.
- La fenêtre « Changes » s'ouvre tout de suite avec un spinner, le temps de construire ses tableaux.
- Les tableaux de la fenêtre « Changes » ne sont construits qu'à l'ouverture de leur catégorie : la fenêtre s'ouvre sans figer le navigateur, et son spinner est centré. À chaque ouverture d'une catégorie, un petit spinner remplace son chevron, dans la même place (rien ne se décale), jusqu'à l'affichage de son tableau.
- Les fenêtres « Changes » et des versions ont une hauteur fixe : seul leur contenu défile, et la page derrière une fenêtre ouverte ne défile plus.

### Supprimé
- Les tables publiées plusieurs fois à l'identique par la page officielle (même nom, même contenu) ne sont plus gardées qu'une fois, dans toutes les catégories : missions de Fornax, Cryotic Front, clés Help Clem, Mutalist Alad V et Orphix Venom, palier 270000X Chips des primes de Fornax, Mod/Resource/Sigil/Additional Item Drops by Source… (505 lignes en double retirées de `docs/data/data.json`). `data-retriever.py` les retire à chaque mise à jour (`drop_repeated_blocks`) ; deux tables de même nom qui diffèrent d'une seule cellule sont toutes deux gardées.

### Corrigé
- Les spinners de chargement (premier chargement, fenêtre « Changes ») ne tournaient pas quand le système demande de réduire les animations : ils tournent désormais, plus lentement, et sur leur propre couche pour ne pas se figer pendant la construction des tableaux.

## Version 0.8.0 — 2026-12-10 00:40

Le système Tau est sorti : Perita et Fornax affichent leurs tables, Eris devient Eris Mortem, et les nouveautés d'une grosse mise à jour sont toutes marquées « New ».

### Ajouté
- Données de la mise à jour du 9 décembre 2026 (Tau) : missions de Perita et de Fornax, alertes de Fornax et nouvelle catégorie « Tau Fornax Bounty Rewards ».
- Perita : les six missions portent leur nom le long de l'arc, de gauche à droite Olivine, Ooid, Silica, Coral, Basalt et Garnet, et affichent leurs tables. La région n'est plus marquée « à venir ».
- Fornax : les six missions portent leur nom (Spy, Racket et Assassination en haut, Mayhem et Void Cascade au milieu, Survival en bas) et le hub du bas s'appelle Elder Rustgarden. Les trois hubs (Lastbloom Lounge, Manifold 90-BF, Elder Rustgarden) affichent les tables « Tau Fornax Bounty Rewards ». La région n'est plus marquée « à venir ».
- Un node de mission accepte un 5e champ facultatif dans `docs/starchart.js` pour placer son nom à gauche, au-dessus ou en dessous du losange (`"left"`, `"above"`, `"below"`), utilisé sur Fornax où les noms longs se chevauchaient.
- Des tests vérifient que chaque région de la carte à missions existe sous son nom dans les tables officielles (un renommage comme celui d'Eris est détecté), et qu'un renommage de région seul n'est pas compté comme un changement de loot.

### Modifié
- Eris devient Eris Mortem, comme dans les tables officielles et sur le Star Chart : vue système, carte, jonctions de Sedna et Pluto, et teinte de la planète.
- Le bouton « Changes » de l'en-tête n'affiche plus que son icône et le nombre de changements (le mot reste lu par les lecteurs d'écran) ; le nombre reste visible sur petit écran.
- Le menu « Changes » replie chaque catégorie de changements : seul son titre et ses totaux s'affichent, un clic ou Entrée ouvre son tableau. Une catégorie seule s'ouvre directement.
- `data-retriever.py` conserve jusqu'à 5 000 lignes ajoutées ou retirées par catégorie dans l'historique (500 auparavant) : les 827 lignes de Tau étaient coupées et n'étaient pas marquées « New ».

### Supprimé
[Aucun]

### Corrigé
- Les missions d'Eris Mortem retrouvent leurs tables, perdues quand les tables officielles ont renommé la région.
- Un renommage de région n'est plus compté comme des lignes retirées et ajoutées : les lignes d'Eris ne sont plus marquées « New » pour ce seul changement de nom (les reliques modifiées le restent, comme sur les autres planètes).

## Version 0.7.0 — 2026-12-04 15:13

Le menu « Other regions » indique la région affichée, et les compteurs de missions d'Earth et de Lua ne se chevauchent plus.

### Ajouté
- En rouvrant le menu « Other regions », la région affichée est mise en évidence (fond teinté, barre à gauche, coche) ; depuis une région enfant, c'est son parent qui est marqué (Tau pour Perita, Railjack pour une région Proxima).
- Un bouton « Copy link » dans l'en-tête des tables d'un node copie l'adresse de la vue (région et node), qui rouvre la carte sur ce node ; sans presse-papiers, le lien s'affiche sélectionné.
- Les nodes dont les tables ont changé depuis 7 jours (historique « Update History ») portent un point vert sur la carte, leur planète aussi, et un badge « Updated » dans les listes, les cartes et l'en-tête de leurs tables. Tant que l'historique est vide, rien ne s'affiche.
- Un loot ajouté depuis 7 jours porte un badge « New » à côté de son nom, dans la vue Search comme dans les tables de la carte (ligne retrouvée par sa catégorie et tous ses champs d'origine).
- Vue Search : une épingle à côté d'une mission qui a sa place sur la carte ouvre la carte sur son node (essai).
- Vue système : chaque liaison entre planètes est un arc courbe (bombé à l'opposé du soleil) qui porte une flèche dans le sens de la progression du Star Chart (de Mercury vers l'extérieur, le Void en destination), donné par la clé `progression` de `docs/starchart.js`, déduite des portes et corrigeable à la main. Les liaisons listées dans la clé `twoWay` portent une flèche aux deux bouts (liste vide pour l'instant). Deimos → Jupiter et Eris → Sedna restent à confirmer dans le jeu.
- Un test vérifie que deux planètes alignées de la vue système laissent assez de place pour afficher leurs compteurs de missions côte à côte.

### Modifié
- Le titre de chaque région du menu « Other regions » prend sa propre teinte une fois la région ouverte (Duviri turquoise, Descendia orange, Höllvania violet, Sanctuary bleu, Events vert, Dark Refractory cyan comme Tau) ; Railjack prend la teinte dorée du système solaire et « Other » reste neutre. Le menu lui-même reste sans couleur par région.
- Les cartes de Sanctuary prennent la même teinte bleu-violet que son titre, et les cartes The Circuit et Full Experience de Duviri la teinte turquoise de Duviri (Isleweaver garde son thème rose).

### Supprimé
[Aucun]

### Corrigé
- Earth et Lua sont un peu plus espacées sur la vue système, pour que leurs textes « xx missions » ne s'affichent plus l'un sur l'autre.

## Version 0.6.0 — 2026-11-30 16:25

Les mondes ouverts de la carte affichent leurs tables de primes, et le retour à la vue système est plus visible.

### Ajouté
- Un clic sur Plains of Eidolon (Earth) affiche les tables de primes de Cetus, une par niveau de prime.
- Un clic sur Orb Vallis (Venus) affiche les tables de primes d'Orb Vallis.
- Un clic sur Cambion Drift (Deimos) affiche les tables de primes de Cambion Drift.
- Les vues planète affichent en fond les orbites en pointillés de la vue système, avec la courbure qu'elles auraient si l'on zoomait sur la planète ; l'orbite de la planète passe par son centre.
- La vue Duviri affiche trois cartes : Isleweaver (Duviri Murmur Invasion Rewards), The Circuit (tous les tiers Duviri/Endless et Duviri/The Circuit) et Full Experience (Duviri Full Experience et Duviri Static Undercroft Portal). Les récompenses répétées du Circuit et la source « Duviri Circuit » n'y figurent pas et restent trouvables dans la vue Search.
- La carte Isleweaver de Duviri prend entièrement le thème rose du jeu : intérieur, cadre, titre et état sélectionné (clé `cardThemes` de `docs/starchart.js`).
- Nouvelle région Descendia (menu « Other regions ») : quatre cartes au thème rouge regroupent les tables « The Descendia: … » de Dynamic Location Rewards, de gauche à droite Rewards (récompenses communes à rares et Steel Essence), Infernum 6 and 13, Infernum 20 et Roathe. Un test vérifie que chaque table tombe dans une seule carte.
- Les cartes de la Dark Refractory (missions de The Perita Rebellion) prennent les couleurs du système Tau et affichent son double soleil.
- La carte de Zariman dessine en fond la silhouette du vaisseau, relevée sur une capture du jeu.
- La carte de la Kuva Fortress dessine aussi en fond la silhouette de la forteresse, relevée sur une capture du jeu.
- Aperçu du système Tau (extension annoncée pour le 9 décembre 2026), ouvert depuis « Other regions » : vue système avec ses deux soleils, le relais Natahgasa, Perita, Fornax et deux planètes sans nom pas encore accessibles, carte de Perita (hub World-Seeder Oasis au centre de la planète) et de Fornax (triangle, hubs Lastbloom Lounge et Manifold 90-8F), relevées sur les images du Devstream 199. Les missions encore inconnues s'affichent « ??? » et un clic indique que la région n'est pas encore sortie.
- Des tests vérifient que chaque monde ouvert pointe vers une catégorie de primes existante et que les lieux de vie restent non cliquables.

### Modifié
- Le bouton de retour de la carte passe en haut à droite, juste à gauche de « Other regions », et prend la couleur principale du site au lieu d'un contour gris, pour être repéré plus facilement.
- Cetus, Iron Wake, E Prime et Yuvan Peak (Earth) ainsi que Sanctum Anatomica (Deimos) sont désormais des lieux non cliquables, comme Fortuna et Necralisk, puisqu'ils n'ont pas de table de loot propre.

### Supprimé
[Aucun]

### Corrigé
- Les nodes Jordas Golem et Mutalist Alad V (Eris) affichent leurs tables d'assassinat, rangées dans la catégorie Keys des données officielles (clé `tables` de `docs/starchart.js`).
- Chrysalith (Zariman) est un hub, et non une mission.
- La Kuva Fortress est placée en haut à gauche de la vue système, entre Zariman et Ceres, comme dans le jeu.
- Un test vérifie que chaque thème de carte déclaré dans `docs/starchart.js` a sa règle dans `docs/styles.css`.

## Version 0.5.0 — 2026-11-28 19:10

Vue carte du jeu, séparée de la recherche.

### Ajouté
- Onglets « Search » et « Map » en tête du header ; chaque vue a sa propre adresse.
- Vue « Map » : Star Chart redessinée d'après des captures du jeu (19 planètes et la vue système), nodes en losanges, liaisons en arcs comme dans le jeu et portes vers les planètes voisines.
- Un clic sur un node affiche ses tables de loot sous la carte, avec tri, pagination et tracker.
- Teinte propre à chaque planète : badge du nom de la région, planètes de la vue système et sphère de fond des vues planète (`"planet": [x, y, rayon]` dans `docs/starchart.js`).
- Bouton « + Other regions » en haut à droite de la vue système : régions hors Star Chart.
- Railjack : vue système à part avec les 7 régions Proxima et leurs cartes ; les missions Railjack quittent leur planète d'origine pour leur région Proxima.
- Höllvania : plan de la ville (rues en pointillés), 9 lieux et 2 hubs ; chaque lieu reçoit la table de la mission qui s'y joue, Faceoff compris (catégorie Dynamic Location Rewards), et la recherche trouve ces tables par le nom du lieu.
- Sanctuary, Dark Refractory et Duviri : missions en rangée de cartes verticales.
- Liste des missions hors carte de chaque région.
- `docs/starchart.js` : la carte, saisie à la main.
- `tests/test_starchart.py` : cohérence de la carte (nodes bien formés, liaisons valides, portes de retour, vue système, régions Proxima rattachées à Railjack, tables des lieux et des régions hors carte présentes dans les données).

### Modifié
- La barre de recherche est commune aux vues Search et Map, à la même place : sur la carte, elle met en évidence planètes, régions et missions (loot, nom, type de mission, conditions AND / OR), grise le reste et ramène les compteurs de missions aux seules correspondances.
- La description sous le titre de la vue Search est retirée.
- Le tri et la pagination d'un tableau reconstruisent la zone qui le contient (résultats ou panneau de la carte).
- Un clic sur un nom dans un tableau, ou le raccourci « / », ramène à la vue Search.

## Version 0.4.0 — 2026-11-15 19:20

Condition « OR » dans la recherche et remise à jour des fichiers d'accompagnement.

### Ajouté
- Une recherche accepte des conditions « OR » en plus des « AND », 5 au total. Une condition « OR » est une alternative au terme qui la précède : une mission ET « Relic » OU « Endo » liste les reliques et l'Endo de cette mission.
- L'étiquette d'une condition est cliquable et bascule entre « AND » et « OR ».
- Les conditions « OR » figurent dans l'adresse partageable et dans les recherches sauvegardées, dont la liste affiche l'expression avec ses parenthèses.

### Modifié
- `requirements.md` décrit les prérequis réels : aucune dépendance, Python 3.10 pour le service local, l'extraction et les tests.
- Les sauvegardes antérieures restent lisibles ; leurs conditions sont traitées comme des « AND ».

### Supprimé
- `readme_gif.gif`, qui montrait l'interface d'avant la refonte, et son affichage dans le README.

### Corrigé
[Aucun]

## Version 0.3.0 — 2026-11-15 18:35

Outils de suivi autour de la recherche : conditions « AND », tracker de loots, historique des changements de données et options.

### Ajouté
- Une recherche peut être affinée par 5 conditions « AND » au plus (exemple : une mission ET « Relic »). Les conditions figurent dans l'adresse partageable et dans les recherches sauvegardées.
- Un loot peut être suivi avec une quantité à décompter, depuis le bouton cible des tableaux et depuis l'onglet « Tracker ». Les lots d'une même ressource partagent un compteur.
- Les reliques peuvent être suivies depuis le tableau Relics, un compteur par raffinement.
- Le bouton « Changes » montre les jours où les tables officielles ont changé, avec les lignes ajoutées (`+`) et retirées (`−`) au format des tableaux de résultats. La date se choisit dans un calendrier qui affiche les totaux de chaque jour et repère la dernière extraction.
- Une fenêtre d'options, ouverte par un bouton à gauche de la bascule de thème, permet de retirer automatiquement du tracker un élément arrivé à 0.
- Les fenêtres « Saved » et « Tracker » ont un champ de filtre.
- Les sources de « Dynamic Location Rewards » (Arbitrations, Nightmare Mode, Granum Void, Faceoff, Nokko…) affichent leurs rotations A, B et C.
- L'historique des données et la cohérence des numéros de version sont couverts par des tests.

### Modifié
- Les accès « Saved » et « Tracker » sont des onglets sur toute la hauteur du header, actifs tant que leur fenêtre est ouverte.
- Le bouton de version a la taille de l'indicateur de dernière mise à jour.
- La fenêtre des recherches sauvegardées est plus grande.
- La croix de la barre de recherche efface aussi les conditions « AND ».
- `data.json` contient une clé `Update History`.

### Supprimé
[Aucun]

### Corrigé
- Le type de mission est lu dans la dernière parenthèse du nom : les missions Conclave « (Variant) » et The Index ne sont plus classées « Variant » ou « Low Risk ».

## Version 0.2.0 — 2026-11-15 18:00

Refonte complète du site et de l'extraction, sans étape de build ni dépendance.

### Ajouté
- Toutes les catégories de la page officielle sont consultables : `Mod Drops by Source`, `Blueprint/Item Drops by Source` et `Resource Drops by Source` s'ajoutent aux 17 précédentes.
- Les reliques vaultées portent un badge « Vault » à droite de leur nom.
- Un clic sur un nom de source ou de loot lance la recherche sur ce nom.
- La barre de recherche a un bouton d'effacement, un indicateur de chargement et un historique des 10 dernières recherches.
- Les recherches peuvent être sauvegardées, renommées et supprimées depuis le bouton « Saved ».
- Le numéro de version est affiché dans le header et ouvre l'historique des versions.
- Thèmes sombre et clair, favicon, adresse partageable qui suit la recherche.
- Le parseur est couvert par des tests.

### Modifié
- L'interface est entièrement redessinée : header, carte de recherche, tableaux compacts.
- Les catégories se choisissent dans un menu déroulant au lieu de boutons.
- Les tableaux sont paginés par 100 lignes ; parcourir une catégorie entière ne fige plus le navigateur.
- La rareté et les rotations sont signalées par des badges de couleur au lieu d'un fond de ligne.
- La colonne Rotation est masquée dans les catégories sans rotation (Relics, Sorties…).
- L'extraction n'utilise plus `requests` ni `beautifulsoup4`.
- Le README est réécrit.

### Supprimé
[Aucun]

### Corrigé
- Une rareté contenant elle-même des parenthèses (`Beyond Legendary (Under Review)`) n'est plus prise pour le pourcentage.
- Les en-têtes des tableaux de primes et « par source » correspondent aux cellules affichées.

## Version 0.1.0 — 2026-11-15 11:35

Création de la mémoire du projet. Cette entrée décrit l'état existant du site avant sa refonte ; elle n'apporte aucun changement fonctionnel.

### Ajouté
- Le projet dispose d'une mémoire décrivant son objet, son arborescence, sa stack, ses points d'entrée, son déploiement et ses points d'attention.

### Modifié
[Aucun]

### Supprimé
[Aucun]

### Corrigé
[Aucun]
