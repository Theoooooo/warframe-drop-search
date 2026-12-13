// Historique des versions affiché dans l'interface (bouton de version de
// l'en-tête). La première entrée est la version courante.
//
// Source de vérité : memory/CONTENT_SUMMARY.md. Ce fichier doit être mis à
// jour à chaque montée de version ; tests/test_version_consistency.py échoue
// si les deux divergent.
//
// Chaque entrée : summary (une phrase), puis les listes à puces affichées
// added, changed, removed et fixed (facultatives, vides si rien).
window.APP_VERSIONS = [
    {
        version: '0.8.3',
        date: '2026-12-12',
        summary: 'A yellow bubble on the Changes button shows the date of a change you have not seen yet, and New badges only come from the latest change.',
        added: [
            'When the drop tables change, a yellow bubble under the Changes button shows the date of the change until you open the Changes page.'
        ],
        changed: [
            'New loot and Updated missions only come from the latest detected change, not from every change of the last 7 days.',
            'Perita: Silica and Coral swap places, as in the game.'
        ],
        removed: [],
        fixed: []
    },
    {
        version: '0.8.2',
        date: '2026-12-10',
        summary: 'Changes becomes a page filtered by the search bar, Höllvania shows the Hex bounties and the last update date moves to the footer.',
        added: [
            'Höllvania: click Höllvania Central Mall to see the Hex bounty rewards.',
            'New setting: choose whether the clear button of the search bar puts the cursor back in it.'
        ],
        changed: [
            'Changes is now a full page instead of a window. The Changes button opens it and is highlighted like a selected tab while it is shown.',
            'The search bar and the category filter the Changes page like the Search results.',
            'Clicking a source or loot name fills the search bar and keeps you on the current page (Search, Map or Changes).',
            'The date of the last data update is shown in the middle of the footer instead of the header.'
        ],
        removed: [],
        fixed: [
            'After a site update, the page no longer stays stuck on Loading drop tables: the browser now loads the new files instead of an old cached copy.',
            'The last update date is visible on every screen size; in the header it was hidden on screens narrower than 1280 px.',
            'Choosing a mission on the Star Chart no longer scrolls the page down to its drop table: the page stays where it was.'
        ]
    },
    {
        version: '0.8.1',
        date: '2026-12-10',
        summary: 'Fornax hubs show their own bounties, duplicated drop tables are gone and every item links to the Warframe wiki.',
        added: [
            'An info icon next to each item and enemy opens its Warframe wiki page in a new tab. Weapon parts open the weapon page (Panthera Prime Receiver opens Panthera Prime).',
            'The Fornax event tables (Event: Fornax/… To …) also show on the Fornax mission they belong to, and still show in Events.'
        ],
        changed: [
            'Each Fornax hub shows only its own bounties: Docks at Manifold 90-BF, Junkyard at Elder Rustgarden, Casino at Lastbloom Lounge.',
            'The Manifold 90-8F hub is renamed Manifold 90-BF, its name in the game.',
            'The version history is as large as the Changes window, shows one version at a time picked from a list next to its title, and lists what was added, changed, removed and fixed.',
            'The Changes and version windows keep a fixed size and scroll inside, without scrolling the page behind them.',
            'The Changes window opens at once with a spinner, and each category builds its table only when you open it, with a spinner in place of its arrow.'
        ],
        removed: [
            'Drop tables published several times with exactly the same name and content now appear only once (Fornax missions, Cryotic Front, some keys, enemies and containers).'
        ],
        fixed: [
            'Loading spinners keep turning, including when the system asks for reduced motion.'
        ]
    },
    {
        version: '0.8.0',
        date: '2026-12-10',
        summary: 'The Tau system is out: Perita and Fornax show their drop tables and Eris becomes Eris Mortem.',
        added: [
            'Drop tables of the 9 December 2026 update (Tau): Perita and Fornax missions, Fornax alerts and the Tau Fornax bounty rewards.',
            'Perita: its six missions (Olivine, Ooid, Silica, Coral, Basalt, Garnet) show their tables.',
            'Fornax: its six missions (Spy, Racket, Assassination, Mayhem, Void Cascade, Survival) show their tables, and its three hubs show the Tau Fornax bounties.'
        ],
        changed: [
            'Eris becomes Eris Mortem, as in the official tables and the Star Chart.',
            'The Changes button shows only its icon and count.',
            'Each category of the Changes window is folded: click its title to open its table. A single category opens directly.',
            'All Tau loot is marked New (up to 5,000 added or removed rows per category are now kept in the history).'
        ],
        removed: [],
        fixed: [
            'Eris Mortem missions find their drop tables again.',
            'A region rename alone is no longer counted as removed and added loot.'
        ]
    },
    {
        version: '0.7.0',
        date: '2026-12-04',
        summary: 'Map links, update markers and Star Chart progression arrows.',
        added: [
            'A Copy link button copies the address of the map node you are viewing.',
            'Recently updated nodes get a green dot on the map and an Updated badge; newly added loot gets a New badge.',
            'A pin in Search results opens the mission on the map.',
            'Curved links between planets show the Star Chart progression from Mercury outwards.',
            'The Other regions menu highlights the region you are on.'
        ],
        changed: [
            'Each Other region has its own title colour; Railjack matches the solar system.',
            'Sanctuary cards and the Duviri Circuit and Full Experience cards use their region colour.'
        ],
        removed: [],
        fixed: [
            'Earth and Lua are spaced further apart so their mission counts no longer overlap.'
        ]
    },
    {
        version: '0.6.0',
        date: '2026-11-30',
        summary: 'Open-world bounties on the map and a preview of the Tau system.',
        added: [
            'Plains of Eidolon, Orb Vallis and Cambion Drift show their bounty reward tables.',
            'Planet views show the dotted solar system orbits behind them.',
            'Duviri shows three cards: Isleweaver (pink), The Circuit and Full Experience.',
            'New Descendia region with four red cards: Rewards, Infernum 6 and 13, Infernum 20 and Roathe.',
            'Dark Refractory cards take the Tau colours and twin suns.',
            'The Zariman and Kuva Fortress maps show the ship outline.',
            'Preview of the Tau system from Other regions, with Perita and Fornax.'
        ],
        changed: [
            'The map back button moves next to Other regions and stands out more.',
            'Settlements (Cetus, Fortuna, Necralisk, Sanctum Anatomica, Iron Wake, E Prime, Yuvan Peak) are no longer clickable.'
        ],
        removed: [],
        fixed: [
            'Jordas Golem and Mutalist Alad V show their assassination tables.',
            'Chrysalith is a hub, not a mission.',
            'The Kuva Fortress sits at the top left of the solar system, as in the game.'
        ]
    },
    {
        version: '0.5.0',
        date: '2026-11-28',
        summary: 'A Map view: the Star Chart redrawn from the game.',
        added: [
            'Search and Map tabs, each with its own address.',
            'The Star Chart redrawn from the game: click a node to see its drop tables.',
            'Railjack, Höllvania, Sanctuary, the Dark Refractory and Duviri have their own maps.',
            'Each planet has its own colour.'
        ],
        changed: [
            'One search bar is shared by Search and Map; on the map it highlights matching planets and missions.',
            'Clicking a name in a table, or pressing /, goes back to Search.'
        ],
        removed: [
            'The description under the Search title.'
        ],
        fixed: []
    },
    {
        version: '0.4.0',
        date: '2026-11-15',
        summary: 'OR conditions in the search.',
        added: [
            'A search accepts OR conditions as well as AND, up to 5 in total.',
            'Click a condition label to switch between AND and OR.',
            'OR conditions are kept in the shareable address and in saved searches.'
        ],
        changed: [
            'Older saved searches still work; their conditions are read as AND.'
        ],
        removed: [
            'The outdated animated preview of the old interface in the README.'
        ],
        fixed: []
    },
    {
        version: '0.3.0',
        date: '2026-11-15',
        summary: 'AND conditions, loot tracker, data change history and settings.',
        added: [
            'Narrow a search with up to 5 AND conditions.',
            'Track loot with a quantity to count down, from the tables or the Tracker tab.',
            'Track relics, one counter per refinement.',
            'The Changes button shows the days when the official drop tables changed, with a calendar.',
            'A settings window can remove tracked items automatically when they reach 0.',
            'Filter fields in the Saved and Tracker windows.',
            'Dynamic Location Rewards show their A, B and C rotations.'
        ],
        changed: [
            'Saved and Tracker are full-height tabs of the header.',
            'The saved searches window is larger.',
            'The search clear button also clears the AND conditions.'
        ],
        removed: [],
        fixed: [
            'Conclave (Variant) and The Index missions no longer show a wrong mission type.'
        ]
    },
    {
        version: '0.2.0',
        date: '2026-11-15',
        summary: 'Complete redesign of the site.',
        added: [
            'Every category of the official page can be browsed.',
            'Vaulted relics show a Vault badge.',
            'Click a source or loot name to search for it.',
            'Search clear button, loading indicator and history of the last 10 searches.',
            'Saved searches, which can be renamed and deleted.',
            'Version history from the version number in the header.',
            'Dark and light themes and a shareable address that follows the search.'
        ],
        changed: [
            'Fully redesigned interface with compact tables.',
            'Categories are picked from a drop-down menu.',
            'Tables are paged by 100 rows, so browsing a whole category no longer freezes the browser.',
            'Rarity and rotations show as coloured badges.',
            'The Rotation column is hidden in categories without rotations.'
        ],
        removed: [],
        fixed: [
            'A rarity with parentheses (Beyond Legendary (Under Review)) is no longer read as the percentage.',
            'Bounty and by-source table headers match their cells.'
        ]
    },
    {
        version: '0.1.0',
        date: '2026-11-15',
        summary: 'Initial site: search by loot or source, category filters and sortable tables.',
        added: [],
        changed: [],
        removed: [],
        fixed: []
    }
];
