// Historique des versions affiché dans l'interface (bouton de version de
// l'en-tête). La première entrée est la version courante.
//
// Source de vérité : memory/CONTENT_SUMMARY.md. Ce fichier doit être mis à
// jour à chaque montée de version ; tests/test_version_consistency.py échoue
// si les deux divergent.
window.APP_VERSIONS = [
    {
        version: '0.8.0',
        date: '2026-12-10',
        summary: 'The Tau system is out: Perita and Fornax show their missions and drop tables, and the three Fornax hubs show the Tau Fornax bounty rewards. Eris becomes Eris Mortem and finds its tables again. All Tau loot is marked New, while the Eris rename alone is no longer counted as a change. The Changes button shows only its icon and count, and its categories fold.'
    },
    {
        version: '0.7.0',
        date: '2026-12-04',
        summary: 'Map: copy a link to the node you are viewing, recently updated nodes and newly added loot are marked, and a pin in Search results opens the mission on the map. Arrows on the solar system links show the Star Chart progression. The Other regions menu highlights the region you are on, and each of those regions has its own title colour (Railjack matches the solar system); Sanctuary cards and the Duviri Circuit and Full Experience cards use their region colour. Earth and Lua are spaced a little further apart so their mission counts no longer overlap.'
    },
    {
        version: '0.6.0',
        date: '2026-11-30',
        summary: 'Map: Plains of Eidolon, Orb Vallis and Cambion Drift show their bounty reward tables. Planet views show the dotted solar system orbits behind them, curved as if zoomed in. The Zariman and Kuva Fortress maps show the ship outline; the Kuva Fortress moves to the top left of the solar system, as in the game. Duviri shows three cards: Isleweaver (fully pink), The Circuit and Full Experience. New Descendia region with four red cards: Rewards, Infernum 6 and 13, Infernum 20 and Roathe. Dark Refractory cards take the Tau colours and twin suns. Preview of the Tau system (due 9 December) from Other regions, with its two suns, the Natahgasa relay and Perita (World-Seeder Oasis at its centre) and Fornax maps; unknown missions show as ???. Settlements (Cetus, Fortuna, Necralisk, Sanctum Anatomica, Iron Wake, E Prime, Yuvan Peak) are no longer clickable, Chrysalith is a hub too. Jordas Golem and Mutalist Alad V (Eris) show their assassination tables, and the back button stands out more.'
    },
    {
        version: '0.5.0',
        date: '2026-11-28',
        summary: 'Map view: the Star Chart redrawn from the game, with Search and Map tabs sharing one search bar that highlights matching planets and missions. Click a node to see its drop tables. Railjack, Höllvania, Sanctuary, the Dark Refractory and Duviri have their own maps.'
    },
    {
        version: '0.4.0',
        date: '2026-11-15',
        summary: 'OR conditions next to AND: an OR is an alternative to the previous term, and the label of a condition switches between the two.'
    },
    {
        version: '0.3.0',
        date: '2026-11-15',
        summary: 'AND conditions to refine a search, loot and relic tracker with quantities, history of the days when the drop tables changed with a calendar, settings window, and rotations for Dynamic Location Rewards.'
    },
    {
        version: '0.2.0',
        date: '2026-11-15',
        summary: 'Full redesign. Every official drop category is searchable, vaulted relics are flagged, searches can be saved, and the last searches are kept in a history.'
    },
    {
        version: '0.1.0',
        date: '2026-11-15',
        summary: 'Initial site: search by loot or source, category filters and sortable tables.'
    }
];
