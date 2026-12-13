// Warframe Drop Search : recherche, menu des catégories, tri, pagination et
// noms cliquables qui relancent la recherche.
// JavaScript natif, sans dépendance ni étape de build.
(function () {
    'use strict';

    var DATA_URL = 'data/data.json';
    var TIMERS_KEY = 'Timers';
    var VAULTED_KEY = 'Vaulted Relics';
    var HISTORY_DATA_KEY = 'Update History';
    var MIN_QUERY_LENGTH = 3;
    var MAX_CONDITIONS = 5;   // conditions « AND » et « OR » par recherche
    var DEBOUNCE_MS = 300;
    var PAGE_SIZE = 100;
    var EMPTY_VALUE = '—';
    var PLACEHOLDER_VALUES = ['no_rotation', 'no_mission_type'];

    // Recherches sauvegardées : un cookie dédié, limité au chemin du site.
    // Un cookie plafonne à environ 4 Ko, d'où les deux limites ci-dessous.
    var SAVED_COOKIE = 'wds_saved_searches';
    var SAVED_COOKIE_MAX_AGE = 400 * 24 * 60 * 60;   // 400 jours, maximum admis
    var SAVED_COOKIE_MAX_LENGTH = 3800;
    var SAVED_MAX_ENTRIES = 20;
    var SAVED_NAME_MAX_LENGTH = 60;

    // Suivi de quantités : loots et ressources à collecter, dans un cookie dédié.
    var TRACKED_COOKIE = 'wds_tracked_items';
    var SETTINGS_COOKIE = 'wds_settings';
    var TRACKED_MAX_ENTRIES = 30;
    var TRACKED_MAX_QUANTITY = 9999;
    var TRACKED_NAME_MAX_LENGTH = 80;

    // Historique : les dernières recherches validées, dans un second cookie.
    var HISTORY_COOKIE = 'wds_search_history';
    // Date (AAAA-MM-DD HH:MM:SS) du dernier changement déjà vu sur la page Changes.
    var SEEN_CHANGE_COOKIE = 'wds_seen_change';
    var HISTORY_MAX_ENTRIES = 10;

    // Colonnes par famille de tableau. `key` désigne le champ de data.json,
    // `kind` pilote le rendu et le tri. Les colonnes `link` (source et loot)
    // sont cliquables : un clic relance la recherche sur leur valeur. La famille d'une catégorie est
    // déduite des champs de ses lignes (voir detectFamily), si bien qu'une
    // nouvelle catégorie de data.json s'affiche sans modifier ce fichier.
    var FAMILIES = {
        standard: [
            { label: 'Mission', key: 'Source', kind: 'link' },
            { label: 'Mission Type', key: 'Mission Type', kind: 'text' },
            { label: 'Rotation', key: 'Rotation', kind: 'rotation' },
            { label: 'Loot', key: 'Loot', kind: 'link' },
            { label: 'Category', key: 'Rarity', kind: 'rarity' },
            { label: 'Percentage', key: 'Percentage', kind: 'percent' }
        ],
        byDrop: [
            { label: 'Source', key: 'Source', kind: 'link', wiki: true },
            { label: 'Mod Drop Chance', key: 'Mod Drop Chance', kind: 'percent' },
            { label: 'Mod', key: 'Loot', kind: 'link' },
            { label: 'Rarity', key: 'Rarity', kind: 'rarity' },
            { label: 'Percentage', key: 'Percentage', kind: 'percent' },
            { label: 'Actual Chance', key: 'actualChance', kind: 'actual' }
        ],
        bounty: [
            { label: 'Bounty', key: 'Source', kind: 'link' },
            { label: 'Rotation', key: 'Rotation', kind: 'rotation' },
            { label: 'Stage', key: 'Stage', kind: 'text' },
            { label: 'Reward', key: 'Loot', kind: 'link' },
            { label: 'Rarity', key: 'Rarity', kind: 'rarity' },
            { label: 'Percentage', key: 'Percentage', kind: 'percent' }
        ],
        bySource: [
            { label: 'Source', key: 'Source', kind: 'link', wiki: true },
            { label: 'Loot Drop Chance', key: 'Loot Drop Chance', kind: 'percent' },
            { label: 'Loot', key: 'Loot', kind: 'link' },
            { label: 'Rarity', key: 'Rarity', kind: 'rarity' },
            { label: 'Percentage', key: 'Percentage', kind: 'percent' },
            { label: 'Actual Chance', key: 'actualChance', kind: 'actual' }
        ]
    };

    var RARITY_TONES = {
        'Very Common': 'tone-very-common',
        'Common': 'tone-common',
        'Uncommon': 'tone-uncommon',
        'Rare': 'tone-rare',
        'Ultra Rare': 'tone-ultra-rare',
        'Legendary': 'tone-legendary'
    };
    var RARITY_FALLBACK_TONE = 'tone-beyond';
    var ROTATION_TONES = {
        'Rotation A': 'tone-rotation-a',
        'Rotation B': 'tone-rotation-b',
        'Rotation C': 'tone-rotation-c'
    };

    var elements = {
        search: document.getElementById('searchBar'),
        clear: document.getElementById('search-clear'),
        save: document.getElementById('search-save'),
        and: document.getElementById('search-and'),
        or: document.getElementById('search-or'),
        conditions: document.getElementById('search-conditions'),
        searchField: document.getElementById('search-field'),
        history: document.getElementById('search-history'),
        historyList: document.getElementById('search-history-list'),
        historyClear: document.getElementById('search-history-clear'),
        savedButton: document.getElementById('saved-button'),
        savedCount: document.getElementById('saved-count'),
        savedDialog: document.getElementById('saved-dialog'),
        savedClose: document.getElementById('saved-close'),
        savedError: document.getElementById('saved-error'),
        savedEmpty: document.getElementById('saved-empty'),
        trackerButton: document.getElementById('tracker-button'),
        trackerCount: document.getElementById('tracker-count'),
        trackerDialog: document.getElementById('tracker-dialog'),
        trackerClose: document.getElementById('tracker-close'),
        trackerActions: document.getElementById('tracker-actions'),
        trackerZeroNote: document.getElementById('tracker-zero-note'),
        settingsButton: document.getElementById('settings-button'),
        settingsDialog: document.getElementById('settings-dialog'),
        settingsClose: document.getElementById('settings-close'),
        settingsError: document.getElementById('settings-error'),
        settingAutoRemove: document.getElementById('setting-auto-remove'),
        settingClearFocus: document.getElementById('setting-clear-focus'),
        trackerFilter: document.getElementById('tracker-filter'),
        trackerFilterField: document.getElementById('tracker-filter-field'),
        trackerNoMatch: document.getElementById('tracker-no-match'),
        trackerDeleteAll: document.getElementById('tracker-delete-all'),
        trackerError: document.getElementById('tracker-error'),
        trackerEmpty: document.getElementById('tracker-empty'),
        trackerList: document.getElementById('tracker-list'),
        savedFilter: document.getElementById('saved-filter'),
        savedFilterField: document.getElementById('saved-filter-field'),
        savedNoMatch: document.getElementById('saved-no-match'),
        savedList: document.getElementById('saved-list'),
        hint: document.getElementById('search-hint'),
        category: document.getElementById('category-select'),
        loader: document.getElementById('loader'),
        boot: document.getElementById('boot'),
        summary: document.getElementById('summary'),
        results: document.getElementById('results'),
        updateTime: document.getElementById('update-time'),
        changesButton: document.getElementById('changes-button'),
        changesCount: document.getElementById('changes-count'),
        changesAlert: document.getElementById('changes-alert'),
        changesAlertDate: document.getElementById('changes-alert-date'),
        viewChanges: document.getElementById('view-changes'),
        changesEmpty: document.getElementById('changes-empty'),
        changesList: document.getElementById('changes-list'),
        changesDate: document.getElementById('changes-date'),
        changesDateLabel: document.getElementById('changes-date-label'),
        changesCalendar: document.getElementById('changes-calendar'),
        versionButton: document.getElementById('version-button'),
        versionDialog: document.getElementById('version-dialog'),
        versionClose: document.getElementById('version-close'),
        versionSelect: document.getElementById('version-select'),
        versionDate: document.getElementById('version-date'),
        versionCurrent: document.getElementById('version-current'),
        versionDetail: document.getElementById('version-detail'),
        changesLoader: document.getElementById('changes-loader'),
        changesNoMatch: document.getElementById('changes-no-match'),
        themeToggle: document.getElementById('theme-toggle'),
        viewSearchTab: document.getElementById('view-search-tab'),
        viewMapTab: document.getElementById('view-map-tab'),
        viewSearch: document.getElementById('view-search'),
        viewMap: document.getElementById('view-map'),
        mapBack: document.getElementById('map-back'),
        mapBackLabel: document.getElementById('map-back-label'),
        mapTitle: document.getElementById('map-title'),
        mapLegend: document.getElementById('map-legend'),
        mapCanvas: document.getElementById('map-canvas'),
        mapRegions: document.getElementById('map-regions'),
        mapRegionsToggle: document.getElementById('map-regions-toggle'),
        mapRegionsMenu: document.getElementById('map-regions-menu'),
        mapRegionsList: document.getElementById('map-regions-list'),
        viewTitle: document.getElementById('view-title'),
        mapOffchart: document.getElementById('map-offchart'),
        mapDetails: document.getElementById('map-details')
    };

    var DEFAULT_HINT = elements.hint.textContent;

    var state = {
        categories: [],      // [{ name, columns, rows }]
        extra: [],           // conditions : { op: 'and' | 'or', value: texte brut du champ }
        query: '',           // requête en minuscules, espaces de bord retirés
        activeCategory: null,
        views: {},           // nom de catégorie -> { sortIndex, ascending, page }
        vaulted: {},         // nom de relique -> true si elle est vaultée
        saved: [],           // [{ name, query, category }] : recherches sauvegardées
        savedFilter: '',     // filtre de la fenêtre des sauvegardes, en minuscules
        changes: [],         // jours où les données ont changé
        changeIndex: 0,      // entrée affichée dans la fenêtre des changements
        calendarMonth: { year: 0, month: 0 }, // mois affiché par le calendrier
        lastRefresh: null,   // jour de la dernière extraction : { year, month, day }
        settings: { autoRemove: false, clearFocus: true }, // options du site (cookie)
        tracked: [],         // éléments suivis : { name, quantity }
        trackerFilter: '',   // filtre de la fenêtre du tracker, en minuscules
        confirmDeleteAll: false, // premier clic sur « Delete all » effectué
        editingSaved: null,  // index de la sauvegarde en cours de renommage
        history: [],         // dernières recherches validées, la plus récente en tête
        quietFocus: false,   // vrai pendant un focus programmé qui ne doit pas ouvrir l'historique
        view: 'search',      // vue affichée : 'search' ou 'map'
        map: { region: null, node: null } // région (null : système solaire), node choisi
    };

    // --- Utilitaires -------------------------------------------------------

    function createElement(tag, className, text) {
        var element = document.createElement(tag);
        if (className) {
            element.className = className;
        }
        if (text !== undefined) {
            element.textContent = text;
        }
        return element;
    }

    function clear(element) {
        while (element.firstChild) {
            element.removeChild(element.firstChild);
        }
    }

    function formatCount(value) {
        return value.toLocaleString('en-US');
    }

    function debounce(callback, delay) {
        var timer = null;
        return function () {
            window.clearTimeout(timer);
            timer = window.setTimeout(callback, delay);
        };
    }

    // "12.50%" -> 12.5 ; valeur non numérique -> NaN.
    function parsePercent(value) {
        return parseFloat(String(value).replace('%', ''));
    }

    // Chance réelle = chance que la source lâche un objet de la catégorie
    // multipliée par la chance de l'objet dans cette table. Résultat en %.
    function computeActualChance(sourceChance, itemChance) {
        return (parsePercent(sourceChance) / 100) * (parsePercent(itemChance) / 100) * 100;
    }

    // --- Préparation des données -------------------------------------------

    function detectFamily(row) {
        if ('Mission Type' in row) {
            return 'standard';
        }
        if ('Stage' in row) {
            return 'bounty';
        }
        if ('Mod Drop Chance' in row) {
            return 'byDrop';
        }
        if ('Loot Drop Chance' in row) {
            return 'bySource';
        }
        return null;
    }

    // "Axi A1 Relic (Radiant)" -> "Axi A1 Relic"
    function relicBaseName(name) {
        return String(name).replace(/\s*\([^)]*\)$/, '').trim();
    }

    // La liste des reliques vaultées est calculée à l'extraction des données
    // (voir data-retriever.py) ; le site se contente de l'afficher.
    function prepareVaulted(data) {
        var vaulted = Object.create(null);
        var names = data[VAULTED_KEY];
        if (Array.isArray(names)) {
            names.forEach(function (name) {
                if (typeof name === 'string') {
                    vaulted[name] = true;
                }
            });
        }
        return vaulted;
    }

    function prepareCategories(data) {
        var categories = [];
        Object.keys(data).forEach(function (name) {
            var rows = data[name];
            if (name === TIMERS_KEY || name === VAULTED_KEY || name === HISTORY_DATA_KEY || !Array.isArray(rows) || rows.length === 0) {
                return;
            }
            var family = detectFamily(rows[0]);
            if (family === null) {
                return;
            }
            rows.forEach(function (row) {
                // Index de recherche calculé une seule fois au chargement.
                row.searchText = (row.Loot + '\n' + row.Source).toLowerCase();
                if (family === 'byDrop') {
                    row.actualChance = computeActualChance(row['Mod Drop Chance'], row.Percentage);
                } else if (family === 'bySource') {
                    row.actualChance = computeActualChance(row['Loot Drop Chance'], row.Percentage);
                }
            });
            // La colonne Rotation est retirée des catégories où aucune ligne
            // n'a de rotation (reliques, sorties...) : elle n'y afficherait
            // que des tirets.
            var hasRotation = rows.some(function (row) {
                return row.Rotation !== undefined && PLACEHOLDER_VALUES.indexOf(row.Rotation) === -1;
            });
            var columns = FAMILIES[family].filter(function (column) {
                return column.kind !== 'rotation' || hasRotation;
            });
            categories.push({ name: name, columns: columns, rows: rows });
        });
        return categories;
    }

    // --- Filtrage, tri, pagination -----------------------------------------

    function isSearching() {
        return state.query.length >= MIN_QUERY_LENGTH;
    }

    // Groupes de termes de la recherche en cours, recalculés à chaque
    // rendu ; partagés par la vue Search et la carte.
    var queryGroups = [];

    function refreshQueryGroups() {
        queryGroups = isSearching()
            ? termGroups(state.query, activeConditions()).map(function (group) {
                return group.map(function (term) {
                    return term.toLowerCase();
                });
            })
            : [];
    }

    // Chaque groupe doit avoir au moins un terme présent dans le texte.
    function textMatches(text) {
        return queryGroups.every(function (group) {
            return group.some(function (term) {
                return text.indexOf(term) !== -1;
            });
        });
    }

    function filterRows(category) {
        if (!isSearching()) {
            return category.rows;
        }
        return category.rows.filter(function (row) {
            return textMatches(row.searchText);
        });
    }

    function getView(name) {
        if (!state.views[name]) {
            state.views[name] = { sortIndex: null, ascending: true, page: 0 };
        }
        return state.views[name];
    }

    function resetViews() {
        state.views = {};
    }

    function sortRows(rows, column, ascending) {
        var numeric = column.kind === 'percent' || column.kind === 'actual';
        var direction = ascending ? 1 : -1;
        var sorted = rows.slice();
        sorted.sort(function (a, b) {
            if (numeric) {
                var left = column.kind === 'actual' ? a[column.key] : parsePercent(a[column.key]);
                var right = column.kind === 'actual' ? b[column.key] : parsePercent(b[column.key]);
                // Les valeurs non numériques restent en fin de liste dans
                // les deux sens de tri.
                if (isNaN(left) || isNaN(right)) {
                    return (isNaN(left) ? 1 : 0) - (isNaN(right) ? 1 : 0);
                }
                return (left - right) * direction;
            }
            return String(a[column.key]).localeCompare(String(b[column.key]), 'en', { numeric: true }) * direction;
        });
        return sorted;
    }

    // --- Rendu des cellules ------------------------------------------------

    function renderCell(row, column) {
        var cell = document.createElement('td');
        var value = row[column.key];

        if (column.kind === 'actual') {
            cell.className = 'cell--number';
            cell.textContent = isNaN(value) ? EMPTY_VALUE : value.toFixed(3) + '%';
            return cell;
        }
        if (value === undefined || value === '' || PLACEHOLDER_VALUES.indexOf(value) !== -1) {
            cell.className = 'cell--muted';
            cell.textContent = EMPTY_VALUE;
            return cell;
        }
        if (column.kind === 'rarity') {
            cell.appendChild(createElement('span', 'badge badge--tone ' + (RARITY_TONES[value] || RARITY_FALLBACK_TONE), value));
            return cell;
        }
        if (column.kind === 'rotation' && ROTATION_TONES[value]) {
            cell.appendChild(createElement('span', 'badge badge--tone ' + ROTATION_TONES[value], value));
            return cell;
        }
        if (column.kind === 'link') {
            var link = createElement('button', 'cell-link', value);
            link.type = 'button';
            link.title = 'Search for "' + value + '"';
            cell.appendChild(link);
            // Source qui a sa place sur la carte : ouvre son node.
            if (column.key === 'Source' && row.mapLocation) {
                var pin = createElement('button', 'cell-map');
                pin.type = 'button';
                pin.title = 'Show on the Star Chart';
                pin.setAttribute('aria-label', 'Show ' + value + ' on the Star Chart');
                pin.setAttribute('data-show-region', row.mapLocation.region);
                pin.setAttribute('data-show-node', row.mapLocation.node);
                var pinIcon = svgElement('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, 'icon');
                pinIcon.appendChild(svgElement('path', { d: 'M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z' }));
                pinIcon.appendChild(svgElement('circle', { cx: 12, cy: 11, r: 2.25 }));
                pin.appendChild(pinIcon);
                cell.appendChild(pin);
            }
            if (state.vaulted[relicBaseName(value)]) {
                var vault = createElement('span', 'badge badge--vault', 'Vault');
                vault.title = 'Vaulted relic: no longer obtainable as a reward';
                cell.appendChild(vault);
            }
            // Tout loot peut être suivi ; côté source, seulement les reliques,
            // qui sont elles-mêmes une ressource à farmer.
            // Loot ajouté récemment (historique des changements).
            if (column.key === 'Loot' && row.addedOn) {
                var fresh = createElement('span', 'badge badge--tone map-updated-badge loot-new', 'New');
                fresh.title = 'Added to the drop tables on ' + row.addedOn;
                cell.appendChild(fresh);
            }
            var tracked = column.key === 'Loot' || isRelicName(value);
            if (tracked || column.wiki) {
                // Nom à gauche ; lien wiki puis contrôles de suivi à droite.
                var layout = createElement('div', 'loot-cell');
                var label = createElement('span', 'loot-cell__name');
                while (cell.firstChild) {
                    label.appendChild(cell.firstChild);
                }
                layout.appendChild(label);
                var tools = createElement('span', 'loot-cell__tools');
                tools.appendChild(createWikiLink(value));
                if (tracked) {
                    tools.appendChild(createTrackControls(value));
                }
                layout.appendChild(tools);
                cell.appendChild(layout);
            }
            return cell;
        }
        if (column.kind === 'percent') {
            cell.className = 'cell--number';
        }
        cell.textContent = value;
        return cell;
    }

    // --- Rendu d'une catégorie ---------------------------------------------

    // « rerender » reconstruit la zone qui contient le tableau : les
    // résultats de recherche par défaut, le panneau de la carte sinon.
    function renderHeaderCell(category, column, index, view, rerender) {
        var header = document.createElement('th');
        header.scope = 'col';
        var sorted = view.sortIndex === index;
        if (sorted) {
            header.setAttribute('aria-sort', view.ascending ? 'ascending' : 'descending');
        }
        var button = createElement('button', 'sort-button');
        button.type = 'button';
        button.appendChild(createElement('span', null, column.label));
        var icon = createElement('span', 'sort-button__icon', sorted ? (view.ascending ? '↑' : '↓') : '↕');
        icon.setAttribute('aria-hidden', 'true');
        button.appendChild(icon);
        button.addEventListener('click', function () {
            view.ascending = sorted ? !view.ascending : true;
            view.sortIndex = index;
            view.page = 0;
            rerender();
            // Le tableau est reconstruit : on rend le focus au même en-tête.
            var replacement = document.querySelector(
                '[data-category="' + cssEscape(category.name) + '"] th:nth-child(' + (index + 1) + ') .sort-button'
            );
            if (replacement) {
                replacement.focus();
            }
        });
        header.appendChild(button);
        return header;
    }

    function cssEscape(value) {
        if (window.CSS && window.CSS.escape) {
            return window.CSS.escape(value);
        }
        return String(value).replace(/["\\]/g, '\\$&');
    }

    function renderPager(view, total, pageCount, rerender) {
        var pager = createElement('div', 'pager');
        var first = view.page * PAGE_SIZE + 1;
        var last = Math.min(total, (view.page + 1) * PAGE_SIZE);
        pager.appendChild(createElement('span', null,
            'Rows ' + formatCount(first) + '–' + formatCount(last) + ' of ' + formatCount(total)));

        var controls = createElement('div', 'pager__controls');
        var previous = createElement('button', 'button button--outline', 'Previous');
        previous.type = 'button';
        previous.disabled = view.page === 0;
        previous.addEventListener('click', function () {
            view.page -= 1;
            rerender();
        });
        var next = createElement('button', 'button button--outline', 'Next');
        next.type = 'button';
        next.disabled = view.page >= pageCount - 1;
        next.addEventListener('click', function () {
            view.page += 1;
            rerender();
        });
        controls.appendChild(previous);
        controls.appendChild(createElement('span', null, 'Page ' + formatCount(view.page + 1) + ' / ' + formatCount(pageCount)));
        controls.appendChild(next);
        pager.appendChild(controls);
        return pager;
    }

    function renderCategory(category, rows, rerender) {
        rerender = rerender || renderResults;
        var view = getView(category.name);
        var pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
        view.page = Math.min(Math.max(view.page, 0), pageCount - 1);

        var ordered = view.sortIndex === null
            ? rows
            : sortRows(rows, category.columns[view.sortIndex], view.ascending);
        var visible = ordered.slice(view.page * PAGE_SIZE, (view.page + 1) * PAGE_SIZE);

        var card = createElement('section', 'card result-card');
        card.dataset.category = category.name;

        var header = createElement('div', 'result-card__header');
        header.appendChild(createElement('h2', null, categoryLabel(category.name)));
        header.appendChild(createElement('span', 'badge badge--outline',
            formatCount(rows.length) + (rows.length === 1 ? ' result' : ' results')));
        card.appendChild(header);

        var scroll = createElement('div', 'table-scroll');
        var table = createElement('table', 'table');
        var head = document.createElement('thead');
        var headRow = document.createElement('tr');
        category.columns.forEach(function (column, index) {
            headRow.appendChild(renderHeaderCell(category, column, index, view, rerender));
        });
        head.appendChild(headRow);
        table.appendChild(head);

        var body = document.createElement('tbody');
        visible.forEach(function (row) {
            var line = document.createElement('tr');
            category.columns.forEach(function (column) {
                line.appendChild(renderCell(row, column));
            });
            body.appendChild(line);
        });
        table.appendChild(body);
        scroll.appendChild(table);
        card.appendChild(scroll);

        if (pageCount > 1) {
            card.appendChild(renderPager(view, rows.length, pageCount, rerender));
        }
        return card;
    }

    // --- Rendu des états ---------------------------------------------------

    function renderState(title, text, modifier) {
        var box = createElement('div', 'state' + (modifier ? ' ' + modifier : ''));
        box.appendChild(createElement('p', 'state__title', title));
        if (text) {
            box.appendChild(createElement('p', 'state__text', text));
        }
        return box;
    }

    function renderLoading() {
        elements.category.disabled = true;
        clear(elements.results);
        var index;
        var card = createElement('div', 'card');
        card.setAttribute('aria-hidden', 'true');
        for (index = 0; index < 10; index += 1) {
            card.appendChild(createElement('div', 'skeleton skeleton--row'));
        }
        elements.results.appendChild(card);
        elements.summary.textContent = 'Loading drop tables…';
    }

    function renderLoadError() {
        clear(elements.results);
        elements.summary.textContent = '';
        var box = renderState('The drop tables could not be loaded.',
            'Check your connection, then try again.', 'state--error');
        var retry = createElement('button', 'button button--primary', 'Try again');
        retry.type = 'button';
        retry.addEventListener('click', load);
        box.appendChild(retry);
        elements.results.appendChild(box);
    }

    // --- Rendu des filtres et des résultats --------------------------------

    function categoryLabel(name) {
        return name.replace(/:$/, '');
    }

    function renderCategoryOptions(counts) {
        var select = elements.category;
        var searching = isSearching();
        var total = 0;
        clear(select);

        var all = createElement('option', null, 'All categories');
        all.value = '';
        select.appendChild(all);

        state.categories.forEach(function (category) {
            var count = counts[category.name];
            var active = state.activeCategory === category.name;
            total += count;
            // Une catégorie sans résultat est retirée du menu, sauf si elle
            // est sélectionnée : elle doit rester affichée comme choix actif.
            if (count === 0 && !active) {
                return;
            }
            var option = createElement('option', null,
                categoryLabel(category.name) + ' (' + formatCount(count) + ')');
            option.value = category.name;
            select.appendChild(option);
        });

        if (searching) {
            all.textContent = 'All categories (' + formatCount(total) + ')';
        }
        select.value = state.activeCategory === null ? '' : state.activeCategory;
        select.disabled = false;
    }

    // Pendant la saisie : les résultats précédents sont retirés et le spinner
    // tourne jusqu'au prochain rendu (fin de la temporisation).
    function showSearching() {
        if (state.categories.length === 0) {
            return;
        }
        clear(elements.results);
        elements.summary.textContent = '';
        elements.loader.hidden = false;
    }

    // La croix n'apparaît que lorsqu'il y a quelque chose à effacer.
    function syncClearButton() {
        elements.clear.hidden = elements.search.value === '';
    }

    // Recherche lancée par un clic sur un nom de source ou de loot : la
    // barre est remplie et la vue affichée (Search, Map ou Changes) se met
    // à jour sur place, sans changer de page.
    function searchFor(value) {
        elements.search.value = value;
        state.query = value.trim().toLowerCase();
        state.activeCategory = null;
        // Nouvelle recherche : les conditions de la précédente ne s'appliquent plus.
        setConditions([]);
        resetViews();
        render();
        recordSearch(value);
        window.scrollTo(0, 0);
        focusSearchQuietly();
    }

    var filtered = {};   // nom de catégorie -> lignes correspondant à la requête

    function renderResults() {
        clear(elements.results);
        var searching = isSearching();

        if (!searching && state.activeCategory === null) {
            elements.summary.textContent = '';
            elements.results.appendChild(renderState('Start with a search or a category',
                'Type at least ' + MIN_QUERY_LENGTH + ' characters of a loot or source name, or pick a category in the menu to browse it entirely.'));
            return;
        }

        var shown = state.categories.filter(function (category) {
            if (state.activeCategory !== null && category.name !== state.activeCategory) {
                return false;
            }
            return filtered[category.name].length > 0;
        });

        if (shown.length === 0) {
            elements.summary.textContent = 'No result';
            var scope = state.activeCategory === null
                ? ''
                : ' in ' + categoryLabel(state.activeCategory);
            elements.results.appendChild(renderState('No result found for your search' + scope + '.',
                state.activeCategory === null
                    ? 'Check the spelling or try a shorter name.'
                    : 'Switch the menu back to "All categories" to search every drop table.'));
            return;
        }

        var total = 0;
        shown.forEach(function (category) {
            total += filtered[category.name].length;
            elements.results.appendChild(renderCategory(category, filtered[category.name]));
        });
        elements.summary.textContent = formatCount(total) + (total === 1 ? ' result' : ' results')
            + ' in ' + shown.length + (shown.length === 1 ? ' category' : ' categories');
    }

    function render() {
        elements.loader.hidden = true;
        refreshQueryGroups();
        var counts = {};
        filtered = {};
        state.categories.forEach(function (category) {
            filtered[category.name] = filterRows(category);
            counts[category.name] = filtered[category.name].length;
        });

        var tooShort = state.query.length > 0 && !isSearching();
        elements.hint.textContent = tooShort
            ? 'Please type at least ' + MIN_QUERY_LENGTH + ' characters.'
            : DEFAULT_HINT;
        elements.hint.classList.toggle('field-hint--error', tooShort);

        syncClearButton();
        syncSaveButton();
        renderCategoryOptions(counts);
        renderResults();
        if (state.view === 'map') {
            renderMap();
        } else if (state.view === 'changes') {
            renderChanges();
        }
        syncUrl();
    }

    // --- Conditions « AND » et « OR » ---------------------------------------
    //
    // Chaque condition est un champ supplémentaire sous la barre de recherche,
    // précédé de son opérateur. « OR » lie plus fort que « AND » : une
    // condition « OR » est une alternative au terme qui la précède.
    //
    //   A AND B OR C   se lit   A AND (B OR C)
    //   A OR B AND C   se lit   (A OR B) AND C
    //
    // La recherche est donc une suite de groupes reliés par « AND », chaque
    // groupe étant une liste d'alternatives reliées par « OR ». Une ligne est
    // gardée si, dans chaque groupe, au moins un terme figure dans sa source
    // ou son loot.

    // Normalise des conditions venues de l'état, de l'URL ou d'un cookie.
    // Formes acceptées : "texte" (AND, format des sauvegardes d'origine),
    // ["or", "texte"] (cookie) et { op, value } (état).
    function sanitizeExtra(values) {
        var kept = [];
        (Array.isArray(values) ? values : []).forEach(function (item) {
            var op = 'and';
            var value = item;
            if (Array.isArray(item)) {
                op = item[0];
                value = item[1];
            } else if (item && typeof item === 'object') {
                op = item.op;
                value = item.value;
            }
            if (typeof value === 'string' && value.trim() !== '' && kept.length < MAX_CONDITIONS) {
                kept.push({ op: op === 'or' ? 'or' : 'and', value: value.trim() });
            }
        });
        return kept;
    }

    // Conditions réellement appliquées : les champs laissés vides sont ignorés.
    function activeConditions() {
        return sanitizeExtra(state.extra);
    }

    // Découpe une recherche en groupes d'alternatives (voir en-tête).
    function termGroups(query, conditions) {
        var groups = query ? [[query]] : [];
        conditions.forEach(function (condition) {
            if (condition.op === 'or' && groups.length > 0) {
                groups[groups.length - 1].push(condition.value);
            } else {
                groups.push([condition.value]);
            }
        });
        return groups;
    }

    // Écriture lisible d'une recherche, parenthèses comprises quand elles
    // lèvent une ambiguïté : "A" AND ("B" OR "C").
    function formatExpression(query, conditions, quote) {
        var groups = termGroups(query, conditions);
        return groups.map(function (group) {
            var text = group.map(function (term) {
                return quote + term + quote;
            }).join(' OR ');
            return group.length > 1 && groups.length > 1 ? '(' + text + ')' : text;
        }).join(' AND ');
    }

    // Empreinte des conditions, pour comparer deux recherches sans tenir
    // compte de la casse.
    function conditionsKey(conditions) {
        return conditions.map(function (condition) {
            return condition.op + '\t' + condition.value.toLowerCase();
        }).join('\n');
    }

    function syncConditionButtons() {
        var full = state.extra.length >= MAX_CONDITIONS;
        [[elements.and, 'AND', 'narrow the results'], [elements.or, 'OR', 'add an alternative to the previous term']]
            .forEach(function (item) {
                item[0].disabled = full;
                item[0].title = full
                    ? 'A search can have up to ' + MAX_CONDITIONS + ' conditions'
                    : 'Add an ' + item[1] + ' condition: ' + item[2];
            });
    }

    var scheduleRender = debounce(function () {
        if (state.categories.length === 0) {
            return;
        }
        resetViews();
        render();
    }, DEBOUNCE_MS);

    function applyConditions() {
        syncSaveButton();
        if (state.categories.length > 0) {
            resetViews();
            render();
        }
    }

    // Reconstruit les champs à partir de state.extra. `focusIndex` et
    // `focusPart` ('input' ou 'operator') désignent l'élément qui doit
    // recevoir le focus après reconstruction.
    function renderConditions(focusIndex, focusPart) {
        clear(elements.conditions);
        elements.conditions.hidden = state.extra.length === 0;
        var focusTarget = null;

        state.extra.forEach(function (condition, index) {
            var isOr = condition.op === 'or';
            var row = createElement('div', 'condition' + (isOr ? ' condition--or' : ''));

            // L'étiquette est un bouton : un clic bascule entre AND et OR.
            var operator = createElement('button', 'condition__label', isOr ? 'OR' : 'AND');
            operator.type = 'button';
            operator.title = 'Switch to ' + (isOr ? 'AND' : 'OR');
            operator.setAttribute('aria-label',
                'Condition ' + (index + 1) + ' is ' + (isOr ? 'OR' : 'AND') + ', switch to ' + (isOr ? 'AND' : 'OR'));
            operator.addEventListener('click', function () {
                condition.op = isOr ? 'and' : 'or';
                renderConditions(index, 'operator');
                applyConditions();
            });

            var input = createElement('input', 'input condition__input');
            input.type = 'search';
            input.value = condition.value;
            input.placeholder = isOr
                ? 'Alternative to the previous term'
                : 'Refine the results: loot or source name';
            input.autocomplete = 'off';
            input.spellcheck = false;
            input.setAttribute('aria-label', (isOr ? 'OR' : 'AND') + ' condition ' + (index + 1));
            input.addEventListener('input', function () {
                condition.value = input.value;
                syncSaveButton();
                showSearching();
                scheduleRender();
            });

            var remove = iconButton('Remove this condition', 'M6 6l12 12M18 6 6 18');
            remove.className = 'condition__remove';
            remove.addEventListener('click', function () {
                state.extra.splice(index, 1);
                renderConditions();
                // Le bouton cliqué vient de disparaître : le focus va sur
                // « AND » (toujours actif après un retrait) plutôt que dans
                // la barre, pour ne pas y placer le curseur ni ouvrir
                // l'historique.
                elements.and.focus();
                applyConditions();
            });

            row.appendChild(operator);
            row.appendChild(input);
            row.appendChild(remove);
            elements.conditions.appendChild(row);
            if (index === focusIndex) {
                focusTarget = focusPart === 'operator' ? operator : input;
            }
        });

        syncConditionButtons();
        if (focusTarget !== null) {
            focusTarget.focus();
        }
    }

    function addCondition(op) {
        if (state.extra.length >= MAX_CONDITIONS) {
            return;
        }
        state.extra.push({ op: op, value: '' });
        renderConditions(state.extra.length - 1, 'input');
    }

    function setConditions(values) {
        state.extra = sanitizeExtra(values);
        renderConditions();
    }

    // --- Adresse partageable -----------------------------------------------

    function readUrl() {
        var params = new URLSearchParams(window.location.search);
        var query = (params.get('q') || '').trim();
        var category = params.get('category');
        elements.search.value = query;
        state.query = query.toLowerCase();
        // Les paramètres « and » et « or » sont lus dans l'ordre de l'adresse.
        var conditions = [];
        params.forEach(function (value, key) {
            if (key === 'and' || key === 'or') {
                conditions.push({ op: key, value: value });
            }
        });
        setConditions(conditions);
        state.activeCategory = state.categories.some(function (item) {
            return item.name === category;
        }) ? category : null;
        readMapUrl(params);
    }

    // Lu une première fois avant le chargement des données, pour dessiner
    // la carte sans attendre, puis à nouveau une fois les missions connues
    // (une région sans carte n'existe qu'à travers elles).
    function readMapUrl(params) {
        if (params.get('view') === 'changes') {
            state.view = 'changes';
            return;
        }
        if (params.get('view') !== 'map') {
            return;
        }
        state.view = 'map';
        var region = params.get('region');
        state.map.region = region !== null && mapRegion(region) ? region : null;
        var node = params.get('node');
        state.map.node = state.map.region !== null && node !== null ? node : null;
    }

    function syncUrl() {
        var params = new URLSearchParams();
        if (state.view === 'map') {
            // La vue carte a sa propre adresse : région et node choisis.
            params.set('view', 'map');
            if (state.map.region !== null) {
                params.set('region', state.map.region);
            }
            if (state.map.node !== null) {
                params.set('node', state.map.node);
            }
            writeUrl(params);
            return;
        }
        if (state.view === 'changes') {
            // Page des changements : la recherche en cours la filtre aussi.
            params.set('view', 'changes');
        }
        var query = elements.search.value.trim();
        if (query) {
            params.set('q', query);
        }
        activeConditions().forEach(function (condition) {
            params.append(condition.op, condition.value);
        });
        if (state.activeCategory !== null) {
            params.set('category', state.activeCategory);
        }
        writeUrl(params);
    }

    function writeUrl(params) {
        var search = params.toString();
        try {
            window.history.replaceState(null, '', window.location.pathname + (search ? '?' + search : ''));
        } catch (error) {
            // Certains contextes (fichier local) refusent replaceState :
            // l'adresse n'est alors simplement pas mise à jour.
        }
    }

    // --- Recherches sauvegardées (cookie) -----------------------------------

    function cookiePath() {
        var path = window.location.pathname;
        return path.slice(0, path.lastIndexOf('/') + 1) || '/';
    }

    // Lit un cookie contenant un tableau JSON ; retourne [] s'il est absent
    // ou illisible.
    function readCookieArray(name) {
        var prefix = name + '=';
        var parts = document.cookie ? document.cookie.split('; ') : [];
        var raw = null;
        parts.forEach(function (part) {
            if (part.indexOf(prefix) === 0) {
                raw = part.slice(prefix.length);
            }
        });
        if (raw === null) {
            return [];
        }
        var parsed;
        try {
            parsed = JSON.parse(decodeURIComponent(raw));
        } catch (error) {
            return [];
        }
        return Array.isArray(parsed) ? parsed : [];
    }

    // Écrit un cookie limité au chemin du site ; un tableau vide le supprime.
    // Retourne false si la valeur dépasse la taille admise.
    function writeCookieArray(name, values) {
        var value = encodeURIComponent(JSON.stringify(values));
        if (value.length > SAVED_COOKIE_MAX_LENGTH) {
            return false;
        }
        document.cookie = name + '=' + value
            + '; path=' + cookiePath()
            + '; max-age=' + (values.length === 0 ? 0 : SAVED_COOKIE_MAX_AGE)
            + '; SameSite=Lax'
            + (window.location.protocol === 'https:' ? '; Secure' : '');
        return true;
    }

    function readSavedCookie() {
        var parsed = readCookieArray(SAVED_COOKIE);
        // Le cookie est modifiable par l'utilisateur : chaque entrée est
        // revalidée avant usage.
        var entries = [];
        parsed.forEach(function (item) {
            if (item && typeof item.n === 'string' && typeof item.q === 'string'
                && (item.c === null || typeof item.c === 'string')) {
                entries.push({
                    name: item.n.slice(0, SAVED_NAME_MAX_LENGTH),
                    query: item.q,
                    category: item.c,
                    extra: sanitizeExtra(item.a)
                });
            }
        });
        return entries.slice(0, SAVED_MAX_ENTRIES);
    }

    // Retourne false si le cookie n'a pas pu être écrit (taille dépassée ou
    // cookies refusés par le navigateur).
    function writeSavedCookie(entries) {
        var written = writeCookieArray(SAVED_COOKIE, entries.map(function (entry) {
            var stored = { n: entry.name, q: entry.query, c: entry.category };
            // Champ omis sans condition : le cookie reste court et les
            // sauvegardes antérieures gardent leur format.
            if (entry.extra.length > 0) {
                // AND : simple texte ; OR : ["or", texte].
                stored.a = entry.extra.map(function (condition) {
                    return condition.op === 'or' ? ['or', condition.value] : condition.value;
                });
            }
            return stored;
        }));
        return written && readSavedCookie().length === entries.length;
    }

    function currentSearch() {
        return {
            query: elements.search.value.trim(),
            category: state.activeCategory,
            extra: activeConditions()
        };
    }

    function findSaved(search) {
        var wanted = search.query.toLowerCase();
        var wantedExtra = conditionsKey(search.extra);
        var found = -1;
        state.saved.forEach(function (entry, index) {
            if (found === -1 && entry.query.toLowerCase() === wanted && entry.category === search.category
                && conditionsKey(entry.extra) === wantedExtra) {
                found = index;
            }
        });
        return found;
    }

    function describeSearch(entry) {
        var parts = [];
        var expression = formatExpression(entry.query, entry.extra, '"');
        if (expression) {
            parts.push(expression);
        }
        parts.push(entry.category === null ? 'All categories' : categoryLabel(entry.category));
        return parts.join(' · ');
    }

    function showSavedError(message) {
        elements.savedError.textContent = message || '';
        elements.savedError.hidden = !message;
    }

    // Remplace la liste sauvegardée ; en cas d'échec d'écriture, l'état en
    // mémoire n'est pas modifié et un message est affiché.
    function commitSaved(entries, failureMessage) {
        if (!writeSavedCookie(entries)) {
            showSavedError(failureMessage);
            return false;
        }
        state.saved = entries;
        showSavedError('');
        return true;
    }

    function syncSaveButton() {
        var search = currentSearch();
        var savable = search.query.length >= MIN_QUERY_LENGTH || search.category !== null;
        var saved = savable && findSaved(search) !== -1;
        elements.save.disabled = !savable;
        elements.save.classList.toggle('is-saved', saved);
        var label = saved ? 'Search already saved, show saved searches' : 'Save this search';
        elements.save.title = label;
        elements.save.setAttribute('aria-label', label);
        elements.savedCount.textContent = String(state.saved.length);
    }

    function applySaved(entry) {
        if (state.categories.length === 0) {
            return;
        }
        elements.savedDialog.close();
        elements.search.value = entry.query;
        state.query = entry.query.trim().toLowerCase();
        setConditions(entry.extra);
        state.activeCategory = state.categories.some(function (category) {
            return category.name === entry.category;
        }) ? entry.category : null;
        resetViews();
        render();
        recordSearch(entry.query);
        window.scrollTo(0, 0);
    }

    function iconButton(label, pathData) {
        var button = createElement('button', 'button button--ghost button--icon');
        button.type = 'button';
        button.title = label;
        button.setAttribute('aria-label', label);
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'icon');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        svg.appendChild(path);
        button.appendChild(svg);
        return button;
    }

    function renderSavedRename(item, entry, index) {
        var form = createElement('form', 'saved-item__form');
        var input = createElement('input', 'input');
        input.type = 'text';
        input.value = entry.name;
        input.maxLength = SAVED_NAME_MAX_LENGTH;
        input.required = true;
        input.setAttribute('aria-label', 'Name of the saved search');
        var confirm = createElement('button', 'button button--primary', 'Rename');
        confirm.type = 'submit';
        var cancel = createElement('button', 'button button--outline', 'Cancel');
        cancel.type = 'button';
        cancel.addEventListener('click', function () {
            state.editingSaved = null;
            showSavedError('');
            renderSaved();
        });
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            var name = input.value.trim();
            if (name === '') {
                showSavedError('The name cannot be empty.');
                return;
            }
            var entries = state.saved.slice();
            entries[index] = { name: name, query: entry.query, category: entry.category, extra: entry.extra };
            if (commitSaved(entries, 'This name is too long to be stored. Use a shorter one.')) {
                state.editingSaved = null;
                renderSaved();
            }
        });
        form.appendChild(input);
        form.appendChild(confirm);
        form.appendChild(cancel);
        item.appendChild(form);
        return input;
    }

    // Le filtre porte sur le nom, le texte recherché et la catégorie.
    function savedMatchesFilter(entry) {
        if (state.savedFilter === '') {
            return true;
        }
        var haystack = (entry.name + ' ' + describeSearch(entry)).toLowerCase();
        return haystack.indexOf(state.savedFilter) !== -1;
    }

    function renderSaved() {
        clear(elements.savedList);
        elements.savedEmpty.hidden = state.saved.length > 0;
        elements.savedFilterField.hidden = state.saved.length === 0;
        var current = findSaved(currentSearch());
        var focusTarget = null;
        var shown = 0;

        state.saved.forEach(function (entry, index) {
            // L'index reste celui de state.saved : renommer et supprimer
            // visent la bonne entrée même quand la liste est filtrée.
            if (!savedMatchesFilter(entry) && state.editingSaved !== index) {
                return;
            }
            shown += 1;
            var item = createElement('li', 'saved-item' + (index === current ? ' saved-item--current' : ''));
            if (state.editingSaved === index) {
                focusTarget = renderSavedRename(item, entry, index);
                elements.savedList.appendChild(item);
                return;
            }
            var apply = createElement('button', 'saved-item__apply');
            apply.type = 'button';
            apply.title = 'Run this search';
            apply.appendChild(createElement('span', 'saved-item__name', entry.name));
            apply.appendChild(createElement('span', 'saved-item__detail', describeSearch(entry)));
            apply.addEventListener('click', function () {
                applySaved(entry);
            });

            var rename = iconButton('Rename "' + entry.name + '"', 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4');
            rename.addEventListener('click', function () {
                state.editingSaved = index;
                showSavedError('');
                renderSaved();
            });

            var remove = iconButton('Delete "' + entry.name + '"', 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5');
            remove.addEventListener('click', function () {
                var entries = state.saved.slice();
                entries.splice(index, 1);
                if (commitSaved(entries, 'The saved search could not be deleted.')) {
                    state.editingSaved = null;
                    renderSaved();
                }
            });

            item.appendChild(apply);
            item.appendChild(rename);
            item.appendChild(remove);
            elements.savedList.appendChild(item);
        });

        elements.savedNoMatch.hidden = state.saved.length === 0 || shown > 0;
        syncSaveButton();
        if (focusTarget !== null) {
            focusTarget.focus();
            focusTarget.select();
        }
    }

    function openSavedDialog() {
        if (!elements.savedDialog.open) {
            // Un filtre resté d'une ouverture précédente masquerait la
            // sauvegarde que l'on vient de créer.
            state.savedFilter = '';
            elements.savedFilter.value = '';
        }
        showTabDialog(elements.savedButton, elements.savedDialog);
        renderSaved();
    }

    // Bouton marque-page de la barre de recherche.
    function saveCurrentSearch() {
        var search = currentSearch();
        showSavedError('');
        state.editingSaved = null;
        if (findSaved(search) === -1) {
            if (state.saved.length >= SAVED_MAX_ENTRIES) {
                showSavedError('You can keep up to ' + SAVED_MAX_ENTRIES + ' saved searches. Delete one to save a new one.');
            } else {
                var name = (formatExpression(search.query, search.extra, '') || categoryLabel(search.category))
                    .slice(0, SAVED_NAME_MAX_LENGTH);
                var entries = state.saved.concat([{
                    name: name, query: search.query, category: search.category, extra: search.extra
                }]);
                if (commitSaved(entries, 'The search could not be saved: cookies are blocked or the storage limit is reached.')) {
                    // La nouvelle entrée s'ouvre en renommage.
                    state.editingSaved = entries.length - 1;
                }
            }
        }
        openSavedDialog();
    }

    function setupDialogDismiss(dialog, closeButton) {
        closeButton.addEventListener('click', function () {
            dialog.close();
        });
        // Un clic sur le fond (l'élément <dialog> lui-même, hors contenu)
        // ferme la fenêtre.
        dialog.addEventListener('click', function (event) {
            if (event.target === dialog) {
                dialog.close();
            }
        });
    }

    function setupSaved() {
        state.saved = readSavedCookie();
        syncSaveButton();
        elements.save.addEventListener('click', saveCurrentSearch);
        elements.savedButton.addEventListener('click', function () {
            state.editingSaved = null;
            showSavedError('');
            openSavedDialog();
        });
        elements.savedFilter.addEventListener('input', function () {
            state.savedFilter = elements.savedFilter.value.trim().toLowerCase();
            // Sinon le champ de renommage reprendrait le focus à chaque frappe.
            state.editingSaved = null;
            renderSaved();
        });
        bindTabToDialog(elements.savedButton, elements.savedDialog);
        setupDialogDismiss(elements.savedDialog, elements.savedClose);
    }

    // --- Suivi de quantités (cookie) ----------------------------------------
    //
    // Un élément suivi est toujours un loot présent dans les données : on ne
    // l'ajoute que depuis une ligne de résultat. Le préfixe de quantité de la
    // page officielle est retiré, si bien que « 100X Oxium » et « 200X Oxium »
    // partagent le même compteur « Oxium ».

    var ICON_TARGET = 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM12 2v2M12 20v2M2 12h2M20 12h2';
    var ICON_MINUS = 'M5 12h14';
    var ICON_PLUS = 'M12 5v14M5 12h14';
    var ICON_TRASH = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5';

    // Nom de relique : un ou deux mots (« Axi A22 », « Requiem ») puis
    // « Relic », avec ou sans raffinement entre parenthèses. La forme stricte
    // écarte une mission comme « Help Clem Retrieve The Relic ».
    var RELIC_NAME = /^\S+( \S+)? Relic(\s*\((Intact|Exceptional|Flawless|Radiant)\))?$/;

    function isRelicName(name) {
        return RELIC_NAME.test(String(name));
    }

    // Nom canonique d'un élément suivi. Le préfixe de quantité est retiré, et
    // « (Intact) » aussi : une relique sans raffinement indiqué est intacte,
    // donc « Axi A22 Relic (Intact) » et « Axi A22 Relic » sont le même
    // élément. Les autres raffinements restent des éléments distincts.
    function trackName(loot) {
        return String(loot)
            .replace(/^[\d,.]+X\s+/i, '')
            .replace(/\s*\(Intact\)$/, '')
            .trim();
    }

    function findTracked(name) {
        var wanted = name.toLowerCase();
        for (var index = 0; index < state.tracked.length; index += 1) {
            if (state.tracked[index].name.toLowerCase() === wanted) {
                return index;
            }
        }
        return -1;
    }

    function clampQuantity(value) {
        return Math.min(TRACKED_MAX_QUANTITY, Math.max(0, Math.floor(value)));
    }

    function readTrackedCookie() {
        var entries = [];
        readCookieArray(TRACKED_COOKIE).forEach(function (item) {
            // Cookie modifiable par l'utilisateur : nom et quantité revalidés.
            if (item && typeof item.n === 'string' && item.n.trim() !== ''
                && typeof item.q === 'number' && isFinite(item.q)) {
                entries.push({
                    name: item.n.trim().slice(0, TRACKED_NAME_MAX_LENGTH),
                    quantity: clampQuantity(item.q)
                });
            }
        });
        return entries.slice(0, TRACKED_MAX_ENTRIES);
    }

    function showTrackerError(message) {
        elements.trackerError.textContent = message || '';
        elements.trackerError.hidden = !message;
    }

    function copyTracked() {
        return state.tracked.map(function (entry) {
            return { name: entry.name, quantity: entry.quantity };
        });
    }

    // Écrit le cookie puis met à jour l'état, la fenêtre et les tableaux.
    // En cas d'échec (taille dépassée, cookies refusés) rien n'est modifié et
    // la fenêtre du tracker s'ouvre pour afficher l'erreur.
    function commitTracked(entries, failureMessage) {
        var written = writeCookieArray(TRACKED_COOKIE, entries.map(function (entry) {
            return { n: entry.name, q: entry.quantity };
        }));
        if (!written || readTrackedCookie().length !== entries.length) {
            openTracker();
            showTrackerError(failureMessage);
            return false;
        }
        state.tracked = entries;
        state.confirmDeleteAll = false;
        showTrackerError('');
        return true;
    }

    function trackLoot(name) {
        if (findTracked(name) !== -1) {
            return true;
        }
        if (state.tracked.length >= TRACKED_MAX_ENTRIES) {
            openTracker();
            showTrackerError('You can track up to ' + TRACKED_MAX_ENTRIES + ' items. Delete one first.');
            return false;
        }
        var entries = copyTracked();
        entries.unshift({ name: name, quantity: 1 });
        return commitTracked(entries, 'The item could not be tracked: the cookie is full or cookies are blocked.');
    }

    function changeTrackedQuantity(name, delta) {
        var index = findTracked(name);
        if (index === -1) {
            return false;
        }
        var entries = copyTracked();
        entries[index].quantity = clampQuantity(entries[index].quantity + delta);
        // Option « Remove tracked items at 0 » : le décompte jusqu'à 0 retire
        // l'élément au lieu de le garder marqué comme terminé.
        if (entries[index].quantity === 0 && state.settings.autoRemove) {
            entries.splice(index, 1);
        }
        return commitTracked(entries, 'The quantity could not be saved.');
    }

    function smallIconButton(action, label, pathData) {
        var button = iconButton(label, pathData);
        button.className = 'track__button';
        button.setAttribute('data-track-action', action);
        return button;
    }

    // Remplit le conteneur de suivi d'une cellule de loot : bouton « suivre »
    // si le loot n'est pas suivi, sinon « − quantité + ». Pas de suppression
    // ici : elle n'est possible que depuis la fenêtre du tracker.
    function fillTrackControls(container) {
        var name = container.getAttribute('data-track-name');
        var index = findTracked(name);
        clear(container);
        container.classList.toggle('track--on', index !== -1);
        if (index === -1) {
            container.appendChild(smallIconButton('add', 'Track "' + name + '"', ICON_TARGET));
            return;
        }
        var quantity = state.tracked[index].quantity;
        var minus = smallIconButton('minus', 'One less "' + name + '"', ICON_MINUS);
        minus.disabled = quantity === 0;
        var plus = smallIconButton('plus', 'One more "' + name + '"', ICON_PLUS);
        plus.disabled = quantity >= TRACKED_MAX_QUANTITY;
        var value = createElement('span', 'track__quantity' + (quantity === 0 ? ' track__quantity--done' : ''), String(quantity));
        value.title = quantity + ' "' + name + '" left to collect';
        container.appendChild(minus);
        container.appendChild(value);
        container.appendChild(plus);
    }

    // --- Lien vers le wiki ---------------------------------------------------

    // Page du wiki d'un objet ou d'un ennemi. La recherche du wiki avec
    // « go » ouvre directement la page dont le titre correspond (Caustic
    // Trigger, Arcane Transposition, Demolisher Bailiff) et retombe sur ses
    // résultats de recherche sinon. Le nom est d'abord ramené à celui de la
    // page : sans quantité (« 2X », « 1500 Endo »), sans raffinement de
    // relique, sans « Relic » (page « Axi C12 ») ni « Blueprint » (page de
    // l'objet fabriqué).
    var WIKI_SEARCH = 'https://wiki.warframe.com/w/Special:Search?go=Go&search=';

    // Pièce d'arme : « Panthera Prime Receiver » renvoie à la page de
    // l'arme, Panthera Prime. Les pièces d'armure (« Mortuus Shoulder
    // Guard ») et les mods au nom de pièce (« Electrified Barrel », « Ammo
    // Stock ») gardent leur propre page.
    var WEAPON_PART = /^(.+?)\s+(?:Left\s+|Right\s+)?(Barrel|Receiver|Stock|Blades?|Handle|Link|Gauntlet|Upper Limb|Lower Limb|String|Guard|Grip|Hilt|Head|Ornament|Pouch|Stars|Disc|Chain|Boot)$/i;
    var ARMOR_PART = /\b(Shoulder|Chest|Leg|Arm)\s+Guard$/i;
    // Noms en forme de pièce qui ont leur propre page : mods qu'aucun ennemi
    // ne lâche (absents de « Mod Drops by Mod ») et pièces de Necramech.
    var NOT_WEAPON_PARTS = /^(Hydraulic Barrel|Narrow Barrel|Damaged Necramech Weapon .+)$/i;
    var modNames = null;

    function isModName(name) {
        if (modNames === null) {
            modNames = {};
            state.categories.forEach(function (category) {
                if (/^Mod Drops by Mod/i.test(category.name)) {
                    category.rows.forEach(function (row) {
                        modNames[mapKey(row.Loot)] = true;
                    });
                }
            });
        }
        return modNames[mapKey(name)] === true;
    }

    function wikiName(name) {
        var clean = trackName(name)
            .replace(/^[\d,.]+\s+(?=\D)/, '')
            .replace(/\s*\((Intact|Exceptional|Flawless|Radiant)\)$/i, '')
            .replace(/\s+Relic$/i, '')
            .replace(/\s+Blueprint$/i, '')
            .trim();
        var part = WEAPON_PART.exec(clean);
        if (part && !ARMOR_PART.test(clean) && !NOT_WEAPON_PARTS.test(clean) && !isModName(clean)) {
            return part[1];
        }
        return clean;
    }

    function wikiUrl(name) {
        return WIKI_SEARCH + encodeURIComponent(wikiName(name));
    }

    function createWikiLink(name) {
        var link = createElement('a', 'wiki-link');
        link.href = wikiUrl(name);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = 'Open "' + wikiName(name) + '" on the Warframe wiki';
        link.setAttribute('aria-label', link.title + ' (new tab)');
        var icon = svgElement('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, 'icon');
        // « i » dans un rond : en savoir plus sur l'objet.
        icon.appendChild(svgElement('circle', { cx: 12, cy: 12, r: 10 }));
        icon.appendChild(svgElement('path', { d: 'M12 11v6' }));
        icon.appendChild(svgElement('path', { d: 'M12 7.5v.01' }));
        link.appendChild(icon);
        return link;
    }

    function createTrackControls(loot) {
        var container = createElement('span', 'track');
        container.setAttribute('data-track-name', trackName(loot));
        fillTrackControls(container);
        return container;
    }

    // Un même loot apparaît sur plusieurs lignes : tous ses compteurs affichés
    // sont rafraîchis ensemble.
    function refreshTrackControls() {
        // Résultats et fenêtre des changements : tout compteur affiché.
        var containers = document.querySelectorAll('.track');
        for (var index = 0; index < containers.length; index += 1) {
            fillTrackControls(containers[index]);
        }
    }

    // Clic sur un contrôle de suivi dans un tableau de résultats.
    function handleTrackClick(button) {
        var container = button.parentNode;
        var name = container.getAttribute('data-track-name');
        var action = button.getAttribute('data-track-action');
        var done = action === 'add'
            ? trackLoot(name)
            : changeTrackedQuantity(name, action === 'minus' ? -1 : 1);
        if (!done) {
            return;
        }
        renderTracked();
        refreshTrackControls();
        // Les boutons ont été recréés : le focus revient sur le même contrôle,
        // sur « + » si celui-ci est désactivé, ou sur la cible si l'élément
        // vient d'être retiré automatiquement à 0.
        var next = container.querySelector('[data-track-action="' + action + '"]:not(:disabled)')
            || container.querySelector('[data-track-action="plus"]:not(:disabled)')
            || container.querySelector('[data-track-action="add"]');
        if (next) {
            next.focus();
        }
    }

    // `focusName` et `focusAction` rendent le focus au bouton qui vient
    // d'être utilisé dans la fenêtre : la liste est reconstruite à chaque fois.
    function renderTracked(focusName, focusAction) {
        clear(elements.trackerList);
        elements.trackerEmpty.hidden = state.tracked.length > 0;
        elements.trackerActions.hidden = state.tracked.length === 0;
        elements.trackerCount.textContent = String(state.tracked.length);
        elements.trackerDeleteAll.textContent = state.confirmDeleteAll
            ? 'Click again to delete all ' + state.tracked.length + ' items'
            : 'Delete all';
        elements.trackerFilterField.hidden = state.tracked.length === 0;
        var focusTarget = null;
        var shown = 0;

        state.tracked.forEach(function (entry) {
            if (state.trackerFilter !== '' && entry.name.toLowerCase().indexOf(state.trackerFilter) === -1) {
                return;
            }
            shown += 1;
            var done = entry.quantity === 0;
            var item = createElement('li', 'saved-item tracker-item' + (done ? ' tracker-item--done' : ''));

            var open = createElement('button', 'saved-item__apply');
            open.type = 'button';
            open.title = 'Search where it drops';
            open.appendChild(createElement('span', 'saved-item__name', entry.name));
            open.appendChild(createElement('span', 'saved-item__detail', done ? 'Done' : entry.quantity + ' left'));
            open.addEventListener('click', function () {
                elements.trackerDialog.close();
                // Pour une relique raffinée, on cherche le nom sans le
                // raffinement : c'est sous ce nom que ses sources sont listées.
                searchFor(isRelicName(entry.name) ? relicBaseName(entry.name) : entry.name);
            });

            function step(delta) {
                if (changeTrackedQuantity(entry.name, delta)) {
                    renderTracked(entry.name, delta < 0 ? 'minus' : 'plus');
                    refreshTrackControls();
                    if (findTracked(entry.name) === -1) {
                        // Élément retiré automatiquement : sa ligne n'existe
                        // plus, le focus reste dans la fenêtre.
                        elements.trackerClose.focus();
                    }
                }
            }

            var minus = iconButton('One less "' + entry.name + '"', ICON_MINUS);
            minus.disabled = done;
            minus.addEventListener('click', function () {
                step(-1);
            });

            var quantity = createElement('span', 'tracker-item__quantity', String(entry.quantity));

            var plus = iconButton('One more "' + entry.name + '"', ICON_PLUS);
            plus.disabled = entry.quantity >= TRACKED_MAX_QUANTITY;
            plus.addEventListener('click', function () {
                step(1);
            });

            var remove = iconButton('Delete "' + entry.name + '"', ICON_TRASH);
            remove.classList.add('tracker-item__delete');
            remove.addEventListener('click', function () {
                var entries = copyTracked();
                entries.splice(findTracked(entry.name), 1);
                if (commitTracked(entries, 'The item could not be deleted.')) {
                    renderTracked();
                    refreshTrackControls();
                }
            });

            item.appendChild(open);
            item.appendChild(minus);
            item.appendChild(quantity);
            item.appendChild(plus);
            item.appendChild(remove);
            elements.trackerList.appendChild(item);

            if (entry.name === focusName) {
                var wanted = focusAction === 'minus' ? minus : plus;
                // Arrivé à 0, « − » est désactivé : le focus passe à « + ».
                focusTarget = wanted.disabled ? (wanted === minus ? plus : minus) : wanted;
            }
        });

        elements.trackerNoMatch.hidden = state.tracked.length === 0 || shown > 0;
        if (focusTarget !== null) {
            focusTarget.focus();
        }
    }

    // Suppression totale en deux clics : pas de boîte de confirmation native.
    function deleteAllTracked() {
        if (!state.confirmDeleteAll) {
            state.confirmDeleteAll = true;
            renderTracked();
            elements.trackerDeleteAll.focus();
            return;
        }
        if (commitTracked([], 'The tracked items could not be deleted.')) {
            renderTracked();
            refreshTrackControls();
            elements.trackerClose.focus();
        }
    }

    // Garde l'onglet du header à l'état actif tant que sa fenêtre est ouverte.
    function bindTabToDialog(button, dialog) {
        dialog.addEventListener('close', function () {
            button.classList.remove('is-active');
        });
    }

    function showTabDialog(button, dialog) {
        if (!dialog.open) {
            dialog.showModal();
        }
        button.classList.add('is-active');
    }

    function openTracker() {
        state.confirmDeleteAll = false;
        if (!elements.trackerDialog.open) {
            state.trackerFilter = '';
            elements.trackerFilter.value = '';
        }
        showTrackerError('');
        showTabDialog(elements.trackerButton, elements.trackerDialog);
        renderTracked();
    }

    function setupTracker() {
        state.tracked = readTrackedCookie();
        renderTracked();
        elements.trackerButton.addEventListener('click', openTracker);
        elements.trackerDeleteAll.addEventListener('click', deleteAllTracked);
        elements.trackerFilter.addEventListener('input', function () {
            state.trackerFilter = elements.trackerFilter.value.trim().toLowerCase();
            state.confirmDeleteAll = false;
            renderTracked();
        });
        bindTabToDialog(elements.trackerButton, elements.trackerDialog);
        setupDialogDismiss(elements.trackerDialog, elements.trackerClose);
    }

    // --- Options du site (cookie) -------------------------------------------
    //
    // Le cookie ne contient que les options qui diffèrent de leur valeur par
    // défaut ; sans option modifiée il est supprimé.

    // Options et valeur par défaut. clearFocus : la croix de la barre de
    // recherche remet le curseur dans la barre (comportement d'origine).
    var SETTINGS_DEFAULTS = { autoRemove: false, clearFocus: true };

    function readSettingsCookie() {
        var stored = readCookieArray(SETTINGS_COOKIE)[0];
        var settings = {};
        Object.keys(SETTINGS_DEFAULTS).forEach(function (key) {
            // Valeur revalidée : seul un vrai booléen remplace le défaut.
            settings[key] = stored && typeof stored[key] === 'boolean' ? stored[key] : SETTINGS_DEFAULTS[key];
        });
        return settings;
    }

    function writeSettingsCookie(settings) {
        var changed = {};
        var any = false;
        Object.keys(SETTINGS_DEFAULTS).forEach(function (key) {
            if (settings[key] !== SETTINGS_DEFAULTS[key]) {
                changed[key] = settings[key];
                any = true;
            }
        });
        if (!writeCookieArray(SETTINGS_COOKIE, any ? [changed] : [])) {
            return false;
        }
        var read = readSettingsCookie();
        return Object.keys(SETTINGS_DEFAULTS).every(function (key) {
            return read[key] === settings[key];
        });
    }

    function renderSwitch(button, on) {
        button.setAttribute('aria-checked', on ? 'true' : 'false');
        button.querySelector('.switch__state').textContent = on ? 'On' : 'Off';
    }

    function renderSettings() {
        var on = state.settings.autoRemove;
        renderSwitch(elements.settingAutoRemove, on);
        renderSwitch(elements.settingClearFocus, state.settings.clearFocus);
        elements.trackerZeroNote.textContent = on
            ? 'An item is removed as soon as it reaches 0 (see Settings).'
            : 'An item at 0 stays in the list until you delete it here (see Settings).';
    }

    function showSettingsError(message) {
        elements.settingsError.textContent = message || '';
        elements.settingsError.hidden = !message;
    }

    function toggleClearFocus() {
        var settings = { autoRemove: state.settings.autoRemove, clearFocus: !state.settings.clearFocus };
        if (!writeSettingsCookie(settings)) {
            showSettingsError('The setting could not be saved: cookies are blocked.');
            return;
        }
        showSettingsError('');
        state.settings = settings;
        renderSettings();
    }

    function toggleAutoRemove() {
        var settings = { autoRemove: !state.settings.autoRemove, clearFocus: state.settings.clearFocus };
        if (!writeSettingsCookie(settings)) {
            showSettingsError('The setting could not be saved: cookies are blocked.');
            return;
        }
        showSettingsError('');
        state.settings = settings;
        renderSettings();
        if (!settings.autoRemove) {
            return;
        }
        // Activation : les éléments déjà à 0 sont retirés tout de suite,
        // sinon ils resteraient en contradiction avec l'option.
        var remaining = state.tracked.filter(function (entry) {
            return entry.quantity > 0;
        });
        if (remaining.length !== state.tracked.length) {
            var writtenTracked = writeCookieArray(TRACKED_COOKIE, remaining.map(function (entry) {
                return { n: entry.name, q: entry.quantity };
            }));
            if (writtenTracked) {
                state.tracked = remaining;
                renderTracked();
                refreshTrackControls();
            }
        }
    }

    function setupSettings() {
        state.settings = readSettingsCookie();
        renderSettings();
        elements.settingsButton.addEventListener('click', function () {
            showSettingsError('');
            elements.settingsDialog.showModal();
        });
        elements.settingAutoRemove.addEventListener('click', toggleAutoRemove);
        elements.settingClearFocus.addEventListener('click', toggleClearFocus);
        setupDialogDismiss(elements.settingsDialog, elements.settingsClose);
    }

    // --- Historique de recherche (cookie) -----------------------------------

    function readHistoryCookie() {
        var entries = [];
        readCookieArray(HISTORY_COOKIE).forEach(function (item) {
            if (typeof item === 'string' && item.trim().length >= MIN_QUERY_LENGTH) {
                entries.push(item.trim());
            }
        });
        return entries.slice(0, HISTORY_MAX_ENTRIES);
    }

    function writeHistoryCookie() {
        // Si la liste dépasse la taille d'un cookie, les plus anciennes
        // recherches sont abandonnées.
        while (!writeCookieArray(HISTORY_COOKIE, state.history) && state.history.length > 0) {
            state.history.pop();
        }
    }

    // Ajoute une recherche validée en tête de l'historique, sans doublon.
    function recordSearch(query) {
        var value = String(query).trim();
        if (value.length < MIN_QUERY_LENGTH) {
            return;
        }
        var lowered = value.toLowerCase();
        state.history = state.history.filter(function (entry) {
            return entry.toLowerCase() !== lowered;
        });
        state.history.unshift(value);
        state.history = state.history.slice(0, HISTORY_MAX_ENTRIES);
        writeHistoryCookie();
    }

    function closeHistory() {
        elements.history.hidden = true;
        elements.search.setAttribute('aria-expanded', 'false');
    }

    function focusSearchQuietly() {
        state.quietFocus = true;
        elements.search.focus({ preventScroll: true });
        state.quietFocus = false;
    }

    function runHistoryEntry(entry) {
        closeHistory();
        elements.search.value = entry;
        recordSearch(entry);
        if (state.categories.length > 0) {
            state.query = entry.trim().toLowerCase();
            resetViews();
            render();
        }
        focusSearchQuietly();
    }

    function openHistory() {
        if (state.history.length === 0) {
            closeHistory();
            return;
        }
        clear(elements.historyList);
        state.history.forEach(function (entry) {
            var item = document.createElement('li');
            var row = createElement('button', 'history__row');
            row.type = 'button';
            var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'icon');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('aria-hidden', 'true');
            var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', 'M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7M3 4v4h4');
            svg.appendChild(path);
            row.appendChild(svg);
            row.appendChild(createElement('span', 'history__text', entry));
            row.addEventListener('click', function () {
                runHistoryEntry(entry);
            });
            item.appendChild(row);
            elements.historyList.appendChild(item);
        });
        elements.history.hidden = false;
        elements.search.setAttribute('aria-expanded', 'true');
    }

    function historyRows() {
        return Array.prototype.slice.call(elements.history.querySelectorAll('.history__row'));
    }

    function setupHistory() {
        state.history = readHistoryCookie();

        elements.search.addEventListener('focus', function () {
            if (!state.quietFocus) {
                openHistory();
            }
        });
        // Un clic dans le champ déjà sélectionné rouvre le panneau.
        elements.search.addEventListener('click', openHistory);
        elements.search.addEventListener('input', closeHistory);
        // "change" : la saisie est validée (Entrée ou sortie du champ).
        elements.search.addEventListener('change', function () {
            recordSearch(elements.search.value);
        });
        elements.search.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                closeHistory();
            } else if (event.key === 'Enter') {
                recordSearch(elements.search.value);
                closeHistory();
            } else if (event.key === 'ArrowDown') {
                if (elements.history.hidden) {
                    openHistory();
                }
                var rows = historyRows();
                if (!elements.history.hidden && rows.length > 0) {
                    event.preventDefault();
                    rows[0].focus();
                }
            }
        });

        elements.history.addEventListener('keydown', function (event) {
            var rows = historyRows();
            var position = rows.indexOf(document.activeElement);
            if (event.key === 'ArrowDown' && position < rows.length - 1) {
                event.preventDefault();
                rows[position + 1].focus();
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                if (position > 0) {
                    rows[position - 1].focus();
                } else {
                    focusSearchQuietly();
                }
            } else if (event.key === 'Escape') {
                closeHistory();
                focusSearchQuietly();
            }
        });
        // Le clic sur une ligne ne doit pas retirer le focus du champ avant
        // d'être traité (sinon le panneau se ferme sous le curseur).
        elements.history.addEventListener('mousedown', function (event) {
            event.preventDefault();
        });
        // Le panneau se ferme quand le focus quitte le champ et sa liste.
        elements.searchField.addEventListener('focusout', function (event) {
            if (!(event.relatedTarget instanceof Node) || !elements.searchField.contains(event.relatedTarget)) {
                closeHistory();
            }
        });

        elements.historyClear.addEventListener('click', function () {
            state.history = [];
            writeHistoryCookie();
            closeHistory();
            focusSearchQuietly();
        });
    }

    // --- Date de mise à jour, version, thème -------------------------------

    // --- Historique des changements de données ------------------------------
    //
    // Calculé à l'extraction (voir update_history dans data-retriever.py) :
    // une entrée par jour où les tables officielles ont changé, avec les
    // lignes ajoutées et retirées de chaque catégorie.

    function prepareChanges(data) {
        var stored = data[HISTORY_DATA_KEY];
        if (!Array.isArray(stored)) {
            return [];
        }
        return stored.filter(function (entry) {
            return entry && typeof entry.Date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(entry.Date)
                && Array.isArray(entry.Categories);
        });
    }

    // La barre de recherche filtre la page des changements comme les
    // résultats de Search : mêmes termes, conditions AND / OR, sur le loot
    // et la source de chaque ligne.
    function changesFiltered() {
        return isSearching();
    }

    // Lignes ajoutées ou retirées d'une catégorie, réduites à la recherche.
    function changeRows(change, key) {
        var rows = Array.isArray(change[key]) ? change[key] : [];
        if (!changesFiltered()) {
            return rows;
        }
        return rows.filter(function (row) {
            return textMatches((String(row.Loot) + '\n' + String(row.Source)).toLowerCase());
        });
    }

    function changeCount(className, sign, count) {
        return createElement('span', 'change-count ' + className, sign + formatCount(Number(count) || 0));
    }

    // Tableau d'une catégorie modifiée : les colonnes du tableau de recherche,
    // précédées d'une colonne « + » (ligne ajoutée) ou « − » (ligne retirée).
    // Une catégorie de changements se replie : <details> natif, le titre et
    // ses totaux restent visibles, le tableau s'ouvre au clic ou au clavier.
    function renderChangeCategory(change, open) {
        var section = createElement('details', 'change-category');
        section.open = open === true;
        var title = createElement('summary', 'change-category__title');
        title.appendChild(createElement('h3', 'change-category__name', categoryLabel(String(change.Name))));
        // Filtre actif : les totaux ne comptent que les lignes trouvées.
        var filtered = changesFiltered();
        title.appendChild(changeCount('change-count--added', '+',
            filtered ? changeRows(change, 'Added Rows').length : change.Added));
        title.appendChild(changeCount('change-count--removed', '−',
            filtered ? changeRows(change, 'Removed Rows').length : change.Removed));
        section.appendChild(title);

        // Le tableau n'est construit qu'à la première ouverture : une
        // grosse mise à jour (Tau : 827 lignes) figeait l'ouverture de la
        // fenêtre, spinner compris, alors que tout est replié.
        var built = false;
        function build() {
            if (!built) {
                built = true;
                fillChangeCategory(section, change);
            }
        }
        if (section.open) {
            build();
        }
        // À chaque ouverture (pas seulement la première) : un spinner
        // remplace le chevron, puis la catégorie s'ouvre deux images plus
        // tard. Afficher un grand tableau déjà construit prend aussi du
        // temps ; l'ouverture native se ferait avant que le spinner ne soit
        // peint. La fermeture reste immédiate.
        title.addEventListener('click', function (event) {
            if (section.open) {
                return;
            }
            event.preventDefault();
            if (section.classList.contains('change-category--loading')) {
                return;
            }
            section.classList.add('change-category--loading');
            section.setAttribute('aria-busy', 'true');
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    build();
                    section.open = true;
                    // Retiré après l'image où le tableau est peint.
                    requestAnimationFrame(function () {
                        section.classList.remove('change-category--loading');
                        section.removeAttribute('aria-busy');
                    });
                });
            });
        });
        return section;
    }

    function fillChangeCategory(section, change) {
        var added = changeRows(change, 'Added Rows');
        var removed = changeRows(change, 'Removed Rows');
        var rows = removed.concat(added);
        var family = rows.length > 0 ? detectFamily(rows[0]) : null;
        if (family === null) {
            return;
        }
        rows.forEach(function (row) {
            if (family === 'byDrop') {
                row.actualChance = computeActualChance(row['Mod Drop Chance'], row.Percentage);
            } else if (family === 'bySource') {
                row.actualChance = computeActualChance(row['Loot Drop Chance'], row.Percentage);
            }
        });
        var hasRotation = rows.some(function (row) {
            return row.Rotation !== undefined && PLACEHOLDER_VALUES.indexOf(row.Rotation) === -1;
        });
        var columns = FAMILIES[family].filter(function (column) {
            return column.kind !== 'rotation' || hasRotation;
        });

        var scroll = createElement('div', 'table-scroll');
        var table = createElement('table', 'table');
        var head = document.createElement('thead');
        var headRow = document.createElement('tr');
        var signHead = createElement('th', 'cell--sign');
        signHead.scope = 'col';
        signHead.appendChild(createElement('span', 'visually-hidden', 'Change'));
        headRow.appendChild(signHead);
        columns.forEach(function (column) {
            var cell = createElement('th', column.kind === 'percent' || column.kind === 'actual' ? 'cell--number' : null, column.label);
            cell.scope = 'col';
            headRow.appendChild(cell);
        });
        head.appendChild(headRow);
        table.appendChild(head);

        var body = document.createElement('tbody');
        rows.forEach(function (row, index) {
            var isAdded = index >= removed.length;
            var line = createElement('tr', isAdded ? 'row--added' : 'row--removed');
            var sign = createElement('td', 'cell--sign', isAdded ? '+' : '−');
            sign.title = isAdded ? 'Added' : 'Removed';
            sign.setAttribute('aria-label', isAdded ? 'Added' : 'Removed');
            line.appendChild(sign);
            columns.forEach(function (column) {
                line.appendChild(renderCell(row, column));
            });
            body.appendChild(line);
        });
        table.appendChild(body);
        scroll.appendChild(table);
        section.appendChild(scroll);

        var total = (Number(change.Added) || 0) + (Number(change.Removed) || 0);
        if (!changesFiltered() && rows.length < total) {
            section.appendChild(createElement('p', 'change-category__note',
                'Showing ' + formatCount(rows.length) + ' of ' + formatCount(total) + ' changed rows.'));
        }
    }

    var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
        'August', 'September', 'October', 'November', 'December'];
    var WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    // "2026-11-14 01:00:07" -> { year: 2026, month: 10, day: 14 } (mois de 0 à 11).
    // Lu par découpage et non par Date.parse, dont le résultat sur ce format
    // dépend du navigateur.
    function entryDay(entry) {
        var parts = entry.Date.slice(0, 10).split('-');
        return { year: Number(parts[0]), month: Number(parts[1]) - 1, day: Number(parts[2]) };
    }

    function monthRank(year, month) {
        return year * 12 + month;
    }

    function closeCalendar() {
        elements.changesCalendar.hidden = true;
        elements.changesDate.setAttribute('aria-expanded', 'false');
    }

    function selectChange(index) {
        state.changeIndex = index;
        closeCalendar();
        renderChanges();
        elements.changesDate.focus();
    }

    // Mois que le calendrier peut afficher, du plus ancien au plus récent :
    // ceux qui ont au moins un changement, plus celui de la dernière
    // extraction. Chaque élément est un rang (année * 12 + mois).
    function calendarMonths() {
        var seen = {};
        var ranks = [];
        function add(day) {
            var rank = monthRank(day.year, day.month);
            if (!seen[rank]) {
                seen[rank] = true;
                ranks.push(rank);
            }
        }
        state.changes.forEach(function (entry) {
            add(entryDay(entry));
        });
        if (state.lastRefresh !== null) {
            add(state.lastRefresh);
        }
        return ranks.sort(function (left, right) {
            return left - right;
        });
    }

    function showCalendarMonth(rank) {
        state.calendarMonth = { year: Math.floor(rank / 12), month: rank % 12 };
        renderCalendar();
    }

    // Calendrier du mois state.calendarMonth. Seuls les jours ayant une
    // entrée sont cliquables. Les flèches sautent au mois précédent ou
    // suivant qui a des données et sont désactivées s'il n'y en a pas.
    function renderCalendar() {
        var calendar = elements.changesCalendar;
        clear(calendar);
        var year = state.calendarMonth.year;
        var month = state.calendarMonth.month;
        var current = monthRank(year, month);
        var months = calendarMonths();

        // Jour du mois -> index de l'entrée. L'historique va du plus récent
        // au plus ancien : pour deux entrées le même jour, la plus récente gagne.
        var byDay = {};
        state.changes.forEach(function (entry, index) {
            var day = entryDay(entry);
            if (day.year === year && day.month === month && byDay[day.day] === undefined) {
                byDay[day.day] = index;
            }
        });

        var earlier = months.filter(function (rank) {
            return rank < current;
        });
        var later = months.filter(function (rank) {
            return rank > current;
        });

        var head = createElement('div', 'calendar__head');
        var previous = iconButton('Previous month with data', 'm15 6-6 6 6 6');
        previous.className = 'calendar__nav';
        previous.disabled = earlier.length === 0;
        previous.addEventListener('click', function () {
            showCalendarMonth(earlier[earlier.length - 1]);
            focusCalendarControl('.calendar__nav', 0);
        });
        var next = iconButton('Next month with data', 'm9 6 6 6-6 6');
        next.className = 'calendar__nav';
        next.disabled = later.length === 0;
        next.addEventListener('click', function () {
            showCalendarMonth(later[0]);
            focusCalendarControl('.calendar__nav', 1);
        });

        var title = createElement('div', 'calendar__title');
        var monthLabel = createElement('span', 'calendar__month', MONTH_NAMES[month]);
        monthLabel.setAttribute('aria-live', 'polite');
        title.appendChild(monthLabel);

        // Années ayant des données ; en choisir une affiche son mois le plus
        // récent qui en a.
        var yearSelect = createElement('select', 'calendar__year');
        yearSelect.setAttribute('aria-label', 'Year');
        var years = [];
        months.forEach(function (rank) {
            var value = Math.floor(rank / 12);
            if (years.indexOf(value) === -1) {
                years.push(value);
            }
        });
        years.forEach(function (value) {
            var option = createElement('option', null, String(value));
            option.value = String(value);
            yearSelect.appendChild(option);
        });
        yearSelect.value = String(year);
        yearSelect.disabled = years.length < 2;
        yearSelect.addEventListener('change', function () {
            var wanted = Number(yearSelect.value);
            var inYear = months.filter(function (rank) {
                return Math.floor(rank / 12) === wanted;
            });
            if (inYear.length > 0) {
                showCalendarMonth(inYear[inYear.length - 1]);
                focusCalendarControl('.calendar__year', 0);
            }
        });
        title.appendChild(yearSelect);

        head.appendChild(previous);
        head.appendChild(title);
        head.appendChild(next);
        calendar.appendChild(head);

        var grid = createElement('div', 'calendar__grid');
        WEEKDAY_NAMES.forEach(function (name) {
            grid.appendChild(createElement('span', 'calendar__weekday', name));
        });
        // getDay() : 0 = dimanche. La grille commence le lundi.
        var offset = (new Date(year, month, 1).getDay() + 6) % 7;
        var dayCount = new Date(year, month + 1, 0).getDate();
        var refresh = state.lastRefresh;
        var blank;
        for (blank = 0; blank < offset; blank += 1) {
            grid.appendChild(createElement('span', 'calendar__blank'));
        }
        var day;
        for (day = 1; day <= dayCount; day += 1) {
            var button = createElement('button', 'calendar__day');
            button.type = 'button';
            button.appendChild(createElement('span', 'calendar__number', String(day)));
            var isRefresh = refresh !== null && refresh.year === year && refresh.month === month && refresh.day === day;
            if (isRefresh) {
                button.classList.add('calendar__day--refresh');
            }
            var index = byDay[day];
            var label = MONTH_NAMES[month] + ' ' + day + ', ' + year;
            if (index === undefined) {
                button.disabled = true;
                label += isRefresh ? ': last data refresh, no change' : ': no change';
            } else {
                var entry = state.changes[index];
                var added = formatCount(Number(entry.Added) || 0);
                var removed = formatCount(Number(entry.Removed) || 0);
                button.classList.add('calendar__day--change');
                // Totaux du jour, visibles avant de cliquer.
                button.appendChild(createElement('span', 'calendar__delta calendar__delta--added', '+' + added));
                button.appendChild(createElement('span', 'calendar__delta calendar__delta--removed', '−' + removed));
                label += ': ' + added + ' rows added, ' + removed + ' removed' + (isRefresh ? ', last data refresh' : '');
                button.setAttribute('aria-pressed', index === state.changeIndex ? 'true' : 'false');
                button.setAttribute('data-change-index', String(index));
            }
            button.title = label;
            button.setAttribute('aria-label', label);
            grid.appendChild(button);
        }
        calendar.appendChild(grid);

        var legend = createElement('p', 'calendar__legend');
        [['calendar__key--change', 'Changes'], ['calendar__key--selected', 'Shown'], ['calendar__key--refresh', 'Last refresh']]
            .forEach(function (item) {
                var key = createElement('span', 'calendar__legend-item');
                key.appendChild(createElement('span', 'calendar__key ' + item[0]));
                key.appendChild(document.createTextNode(item[1]));
                legend.appendChild(key);
            });
        calendar.appendChild(legend);
    }

    // Après un changement de mois le calendrier est reconstruit : le focus
    // revient sur le contrôle équivalent, s'il est encore utilisable.
    function focusCalendarControl(selector, position) {
        var control = elements.changesCalendar.querySelectorAll(selector)[position];
        if (control && !control.disabled) {
            control.focus();
        } else {
            elements.changesCalendar.querySelector('.calendar__year').focus();
        }
    }

    function toggleCalendar() {
        if (!elements.changesCalendar.hidden) {
            closeCalendar();
            return;
        }
        // S'ouvre sur le mois de la date affichée.
        var day = entryDay(state.changes[state.changeIndex]);
        state.calendarMonth = { year: day.year, month: day.month };
        renderCalendar();
        elements.changesCalendar.hidden = false;
        elements.changesDate.setAttribute('aria-expanded', 'true');
        var selected = elements.changesCalendar.querySelector('[aria-pressed="true"]');
        if (selected) {
            selected.focus();
        }
    }

    // Affiche les changements de la date choisie (state.changeIndex).
    function renderChanges() {
        clear(elements.changesList);
        var empty = state.changes.length === 0;
        elements.changesEmpty.hidden = !empty;
        elements.changesDate.hidden = empty;
        elements.changesNoMatch.hidden = true;
        if (empty) {
            return;
        }
        state.changeIndex = Math.min(Math.max(state.changeIndex, 0), state.changes.length - 1);
        var entry = state.changes[state.changeIndex];
        elements.changesDateLabel.textContent = entry.Date.slice(0, 10);

        var block = createElement('section', 'change');
        var summary = createElement('div', 'change__summary');
        summary.appendChild(createElement('span', 'change__date', entry.Date.slice(0, 16)));
        summary.appendChild(changeCount('change-count--added', '+', entry.Added));
        summary.appendChild(changeCount('change-count--removed', '−', entry.Removed));
        summary.appendChild(createElement('span', 'change__detail',
            entry.Categories.length + (entry.Categories.length === 1 ? ' category' : ' categories')));
        block.appendChild(summary);
        // Repliées par défaut ; une catégorie seule s'ouvre directement.
        // Filtre actif : seules les catégories qui ont une ligne trouvée.
        // Catégorie choisie dans la liste : seulement ses changements.
        var categories = entry.Categories.filter(function (change) {
            if (!change || typeof change !== 'object') {
                return false;
            }
            if (state.activeCategory !== null && String(change.Name) !== state.activeCategory) {
                return false;
            }
            return !changesFiltered()
                || changeRows(change, 'Added Rows').length + changeRows(change, 'Removed Rows').length > 0;
        });
        elements.changesNoMatch.hidden = categories.length > 0;
        if (categories.length === 0) {
            return;
        }
        categories.forEach(function (change) {
            block.appendChild(renderChangeCategory(change, categories.length === 1));
        });
        elements.changesList.appendChild(block);
    }

    function setupChanges() {
        elements.changesButton.addEventListener('click', function () {
            // Chaque ouverture repart de la date la plus récente.
            state.changeIndex = 0;
            showView('changes');
            window.scrollTo(0, 0);
        });
        elements.changesDate.addEventListener('click', toggleCalendar);
        elements.changesCalendar.addEventListener('click', function (event) {
            // Un clic dans le calendrier ne remonte pas jusqu'à l'écouteur
            // « clic ailleurs » de la fenêtre. Sans cela, changer de mois
            // fermait le calendrier : il est reconstruit au clic, donc le
            // bouton cliqué n'est plus dans la page quand cet écouteur
            // vérifie où le clic a eu lieu.
            event.stopPropagation();
            var target = event.target;
            // Le clic peut tomber sur le numéro ou les totaux du jour.
            var dayButton = target instanceof Element ? target.closest('[data-change-index]') : null;
            if (dayButton) {
                selectChange(Number(dayButton.getAttribute('data-change-index')));
            }
        });
        // Échap referme le calendrier.
        elements.viewChanges.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !elements.changesCalendar.hidden) {
                event.preventDefault();
                closeCalendar();
                elements.changesDate.focus();
            }
        });
        // Un clic ailleurs dans la page referme le calendrier.
        document.addEventListener('click', function (event) {
            var target = event.target;
            if (elements.changesCalendar.hidden || !(target instanceof Node)) {
                return;
            }
            if (!elements.changesCalendar.contains(target) && !elements.changesDate.contains(target)) {
                closeCalendar();
            }
        });
        // Mêmes interactions que dans les résultats : un nom lance la
        // recherche, la cible suit le loot.
        elements.changesList.addEventListener('click', function (event) {
            var target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            var trackButton = target.closest('[data-track-action]');
            if (trackButton) {
                handleTrackClick(trackButton);
                return;
            }
            if (target.classList.contains('cell-link')) {
                searchFor(target.textContent);
            }
        });
    }

    // Affiche la page des changements : spinner d'abord, puis la liste,
    // construite deux images plus tard pour que le spinner soit peint.
    var changesRenderPending = false;

    function showChangesPage() {
        clear(elements.changesList);
        elements.changesEmpty.hidden = true;
        elements.changesNoMatch.hidden = true;
        elements.changesLoader.hidden = false;
        if (changesRenderPending) {
            return;
        }
        changesRenderPending = true;
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                changesRenderPending = false;
                if (state.view === 'changes') {
                    renderChanges();
                }
                elements.changesLoader.hidden = true;
            });
        });
    }

    // --- Vues et carte (Star Chart) -----------------------------------------
    //
    // La carte vient de docs/starchart.js : positions relevées sur des
    // captures du jeu, figées dans le code. Les tables de loot viennent de
    // la catégorie des missions, dont chaque source s'écrit
    // « Planète/Node (Type) ». Le lien entre les deux se fait par le nom,
    // sans tenir compte de la casse (la page officielle écrit « StöFler »).

    var SVG_NS = 'http://www.w3.org/2000/svg';
    var SYSTEM_REGION = 'System';
    var EVENTS_REGION = 'Events';
    var OTHER_REGION = 'Other';   // missions sans planète (« Recall: Ten-Zero... »)
    var MAP_LABEL_ROOM = 340;   // place à droite des nodes pour leur nom
    var MAP_PADDING = 60;
    // Régions sans carte affichées en rangée de cartes verticales, comme
    // l'écran de sélection du jeu (Recall du Dark Refractory, Onslaught,
    // modes de Duviri).
    var MAP_CARD_REGIONS = ['sanctuary', 'dark refractory, deimos'];
    // Thème des cartes d'une région : la Dark Refractory (The Perita
    // Rebellion) reprend les couleurs et le double soleil de Tau.
    // Sanctuary : cartes à la teinte de son titre.
    var MAP_CARD_THEMES = { 'dark refractory, deimos': 'tau', 'sanctuary': 'sanctuary' };
    var MAP_MIN_WIDTH = 1400;   // cadrage minimal : une région de quelques nodes
                                // (Höllvania) garde l'échelle des autres planètes
    var MAP_SUN = [960, 530];   // centre du système sur la capture du jeu
    var MAP_SUN_RADIUS = 24;
    var MAP_ORBIT_MERGE = 40;
    var MAP_PLANET_BODY = 26;   // rayon d'une planète dans la vue système
    var MAP_DEFAULT_SPHERE = 300; // zoom d'une vue sans sphère (Void, Zariman)

    var mapIndex = null;        // index des missions par région puis par node

    function starchart() {
        var chart = window.STARCHART;
        return chart && chart.regions && typeof chart.regions === 'object' ? chart.regions : {};
    }

    function chartRegion(name) {
        return name !== SYSTEM_REGION && Object.prototype.hasOwnProperty.call(starchart(), name)
            ? starchart()[name] : null;
    }

    function mapKey(value) {
        return String(value).trim().toLowerCase();
    }

    // "Lua/Circulus (Survival) Extra" -> { region: 'Lua', node: 'Circulus' }
    // "Event: Sedna/X (Defense)"      -> { region: 'Events', node: 'Sedna/X' }
    // "Recall: Ten-Zero Week 1"       -> { region: 'Other', node: 'Recall: Ten-Zero Week 1' }
    function parseMissionSource(source) {
        var text = String(source).trim();
        var match = /^([^/]+)\/(.+)$/.exec(text);
        if (!match) {
            var name = text.replace(/\s*\([^()]*\)(\s+Extra)?\s*$/, '').trim();
            return name ? { region: OTHER_REGION, node: name, search: name } : null;
        }
        var region = match[1].trim();
        var node = match[2].replace(/\s*\([^()]*\)(\s+Extra)?\s*$/, '').trim();
        // Texte qui retrouve toutes les variantes du node dans la recherche.
        var search = region + '/' + node;
        if (/^Event:/.test(region)) {
            node = region.replace(/^Event:\s*/, '') + '/' + node;
            region = EVENTS_REGION;
        }
        return { region: region, node: node, search: search };
    }

    function missionCategory() {
        for (var i = 0; i < state.categories.length; i += 1) {
            if (/^Missions:?$/.test(state.categories[i].name)) {
                return state.categories[i];
            }
        }
        return null;
    }

    function buildMapIndex() {
        var index = {};
        var category = missionCategory();
        if (category === null) {
            return index;
        }
        category.rows.forEach(function (row) {
            var parsed = parseMissionSource(row.Source);
            if (parsed === null) {
                return;
            }
            var regionKey = mapKey(parsed.region);
            var region = index[regionKey] || (index[regionKey] = { name: parsed.region, nodes: {} });
            var nodeKey = mapKey(parsed.node);
            var node = region.nodes[nodeKey]
                || (region.nodes[nodeKey] = { name: parsed.node, search: parsed.search, sources: {}, order: [] });
            if (!node.sources[row.Source]) {
                node.sources[row.Source] = [];
                node.order.push(row.Source);
            }
            node.sources[row.Source].push(row);
        });
        moveSourcedNodes(index);
        attachPlaceTables(index);
        attachBountyTables(index);
        attachEventTables(index);
        attachCardGroups(index);
        locateSources(index);
        return index;
    }

    // Emplacement sur la carte de chaque source indexée, après tous les
    // rattachements (Proxima, lieux, primes, cartes) : sert au lien « voir
    // sur la carte » de la vue Search et au repère des nodes mis à jour.
    var mapSourceLocations = {};

    function locateSources(index) {
        mapSourceLocations = {};
        Object.keys(index).forEach(function (regionKey) {
            var region = index[regionKey];
            Object.keys(region.nodes).forEach(function (nodeKey) {
                var entry = region.nodes[nodeKey];
                var location = { region: region.name, node: entry.name };
                entry.order.forEach(function (source) {
                    mapSourceLocations[source] = location;
                    entry.sources[source].forEach(function (row) {
                        row.mapLocation = location;
                    });
                });
            });
        });
    }

    // --- Repère des nodes mis à jour ---
    // Lignes ajoutées ou retirées lors du DERNIER changement détecté
    // (historique « Update History ») : leur node, et les régions qui le
    // contiennent. Les changements précédents ne comptent plus, même récents.
    // Au-delà de MAP_UPDATED_DAYS jours sans nouveau changement, plus rien
    // n'est marqué.
    var MAP_UPDATED_DAYS = 7;
    var updatedNodes = {};      // région + node -> date de la mise à jour
    var updatedRegions = {};    // région (et ses parents) -> true

    function updatedKey(region, node) {
        return mapKey(region) + '\n' + mapKey(node);
    }

    // Dernier changement détecté (date la plus récente), ou null s'il date
    // de plus de MAP_UPDATED_DAYS jours. Seul repère des badges « New » et
    // « Updated ».
    function latestChange() {
        var latest = null;
        state.changes.forEach(function (change) {
            if (latest === null || change.Date > latest.Date) {
                latest = change;
            }
        });
        if (latest === null) {
            return null;
        }
        var time = Date.parse(latest.Date.slice(0, 10) + 'T00:00:00');
        return isNaN(time) || time < Date.now() - MAP_UPDATED_DAYS * 86400000 ? null : latest;
    }

    function computeUpdatedNodes() {
        updatedNodes = {};
        updatedRegions = {};
        var change = latestChange();
        if (change === null) {
            return;
        }
        var day = change.Date.slice(0, 10);
        change.Categories.forEach(function (category) {
            if (!category) {
                return;
            }
            var missions = /^Missions:?$/.test(String(category.Name));
            changeRows(category, 'Added Rows').concat(changeRows(category, 'Removed Rows')).forEach(function (row) {
                var location = row && mapSourceLocations[row.Source];
                // Ligne retirée : sa source n'est plus indexée, le nom
                // « Planète/Node (Type) » retrouve encore son node.
                if (!location && missions && row) {
                    var parsed = parseMissionSource(row.Source);
                    location = parsed && indexedRegion(parsed.region) ? { region: parsed.region, node: parsed.node } : null;
                }
                if (!location) {
                    return;
                }
                var key = updatedKey(location.region, location.node);
                updatedNodes[key] = day;
                var seen = 0;
                for (var walk = location.region; walk !== null && seen < 10; walk = parentRegion(walk), seen += 1) {
                    updatedRegions[mapKey(walk)] = true;
                }
            });
        });
    }

    // Empreinte d'une ligne : sa catégorie et ses champs d'origine (texte),
    // sans les champs calculés au chargement.
    function rowSignature(categoryName, row) {
        var keys = Object.keys(row).filter(function (key) {
            return key !== 'searchText' && typeof row[key] === 'string';
        }).sort();
        return String(categoryName) + '\n' + JSON.stringify(keys.map(function (key) {
            return [key, row[key]];
        }));
    }

    // Lignes ajoutées lors du dernier changement détecté (latestChange) :
    // badge « New » à côté du loot, dans la vue Search comme dans les tables
    // de la carte. Les ajouts des changements précédents ne sont plus marqués.
    function markNewRows() {
        var added = {};
        var change = latestChange();
        if (change !== null) {
            var day = change.Date.slice(0, 10);
            change.Categories.forEach(function (category) {
                if (!category) {
                    return;
                }
                changeRows(category, 'Added Rows').forEach(function (row) {
                    if (row && typeof row === 'object') {
                        added[rowSignature(category.Name, row)] = day;
                    }
                });
            });
        }
        if (Object.keys(added).length === 0) {
            return;
        }
        state.categories.forEach(function (category) {
            category.rows.forEach(function (row) {
                var day = added[rowSignature(category.name, row)];
                if (day) {
                    row.addedOn = day;
                }
            });
        });
    }

    function nodeUpdatedOn(region, node) {
        return region === null || node === null ? null : updatedNodes[updatedKey(region, node)] || null;
    }

    function updatedBadge(day) {
        var badge = createElement('span', 'badge badge--tone map-updated-badge', 'Updated');
        badge.title = 'Drop table changed on ' + day;
        return badge;
    }

    // "cards" (Duviri) : les missions de la région sont remplacées par des
    // cartes qui regroupent les sources dont le nom commence par l'un des
    // préfixes, dans toutes les catégories. Les lignes restent intactes.
    function attachCardGroups(index) {
        var chart = starchart();
        Object.keys(chart).forEach(function (name) {
            var cards = chart[name].cards;
            if (!cards || typeof cards !== 'object') {
                return;
            }
            var nodes = {};
            Object.keys(cards).forEach(function (card) {
                var prefixes = (Array.isArray(cards[card]) ? cards[card] : []).map(function (prefix) {
                    return String(prefix).toLowerCase();
                });
                var entry = { name: card, search: name + '/' + card, sources: {}, order: [] };
                // Sans rotation (Descendia) : colonnes des missions sans Rotation.
                if (chart[name].noRotation === true && missionCategory()) {
                    entry.columns = missionCategory().columns.filter(function (column) {
                        return column.key !== 'Source' && column.kind !== 'rotation';
                    });
                }
                state.categories.forEach(function (category) {
                    category.rows.forEach(function (row) {
                        var source = String(row.Source).toLowerCase();
                        var wanted = prefixes.some(function (prefix) {
                            return source.indexOf(prefix) === 0;
                        });
                        if (!wanted) {
                            return;
                        }
                        if (!entry.sources[row.Source]) {
                            entry.sources[row.Source] = [];
                            entry.order.push(row.Source);
                        }
                        entry.sources[row.Source].push(row);
                    });
                });
                if (entry.order.length > 0) {
                    nodes[mapKey(card)] = entry;
                }
            });
            index[mapKey(name)] = { name: name, nodes: nodes };
        });
    }

    // Un monde ouvert (Plains of Eidolon) reçoit toute une catégorie de
    // primes (Cetus Bounty Rewards), une table par niveau de prime. Les
    // lignes restent intactes : la vue Search les affiche telles quelles.
    // Tables d'événement d'une région dont les missions portent le nom de
    // leur type (Fornax) : « Event: Fornax/Lastbloom Lounge To Manifold 90-Bf
    // (Assassination) » reste dans Events et s'affiche aussi sur la mission
    // Assassination de Fornax. Les autres événements (Sedna/Tikoloshe…) ne
    // sont pas concernés : aucune mission n'y porte le nom d'un type.
    function attachEventTables(index) {
        var events = index[mapKey(EVENTS_REGION)];
        if (!events) {
            return;
        }
        Object.keys(events.nodes).forEach(function (key) {
            var entry = events.nodes[key];
            var slash = entry.name.indexOf('/');
            if (slash === -1) {
                return;
            }
            var regionName = entry.name.slice(0, slash);
            var chart = chartRegion(regionName);
            var region = index[mapKey(regionName)];
            if (chart === null || !region || !Array.isArray(chart.nodes)) {
                return;
            }
            entry.order.forEach(function (source) {
                var rows = entry.sources[source];
                var type = rows.length ? mapKey(rows[0]['Mission Type'] || '') : '';
                var target = null;
                chart.nodes.forEach(function (node) {
                    if (node[1] === 'mission' && mapKey(node[0]) === type) {
                        target = region.nodes[type];
                    }
                });
                if (!target || target.sources[source]) {
                    return;
                }
                target.sources[source] = rows;
                target.order.push(source);
            });
        });
    }

    function attachBountyTables(index) {
        var chart = starchart();
        Object.keys(chart).forEach(function (name) {
            var bounties = chart[name].bounties;
            if (!bounties || typeof bounties !== 'object') {
                return;
            }
            Object.keys(bounties).forEach(function (place) {
                // "Catégorie" ou ["Catégorie", "texte"] : seules les primes
                // dont le nom contient le texte (Fornax : Docks, Junkyard,
                // Casino) vont à ce lieu.
                var link = bounties[place];
                var filter = Array.isArray(link) && link.length > 1 ? mapKey(link[1]) : null;
                var wanted = mapKey(String(Array.isArray(link) ? link[0] : link).replace(/:$/, ''));
                var category = null;
                state.categories.forEach(function (candidate) {
                    if (mapKey(candidate.name.replace(/:$/, '')) === wanted) {
                        category = candidate;
                    }
                });
                if (category === null) {
                    return;
                }
                var entry = { name: place, search: name + '/' + place, sources: {}, order: [],
                    // Colonnes de la famille Primes, sans Bounty : redondante
                    // avec le titre de chaque table.
                    columns: category.columns.filter(function (column) {
                        return column.key !== 'Source';
                    }) };
                category.rows.forEach(function (row) {
                    if (filter !== null && mapKey(row.Source).indexOf(filter) === -1) {
                        return;
                    }
                    if (!entry.sources[row.Source]) {
                        entry.sources[row.Source] = [];
                        entry.order.push(row.Source);
                    }
                    entry.sources[row.Source].push(row);
                });
                if (entry.order.length === 0) {
                    return;
                }
                var region = index[mapKey(name)] || (index[mapKey(name)] = { name: name, nodes: {} });
                region.nodes[mapKey(place)] = entry;
            });
        });
    }

    // Une région dessinée avec "source" (Earth Proxima, source Earth) prend
    // dans la région source les nodes qu'elle dessine : Bendar Cluster quitte
    // la liste hors carte d'Earth pour la carte d'Earth Proxima.
    function moveSourcedNodes(index) {
        var chart = starchart();
        Object.keys(chart).forEach(function (name) {
            var region = chart[name];
            if (!region || typeof region.source !== 'string' || !Array.isArray(region.nodes)) {
                return;
            }
            var from = index[mapKey(region.source)];
            if (!from) {
                return;
            }
            region.nodes.forEach(function (node) {
                var key = mapKey(node[0]);
                if (node[1] !== 'mission' || !from.nodes[key]) {
                    return;
                }
                var to = index[mapKey(name)] || (index[mapKey(name)] = { name: name, nodes: {} });
                to.nodes[key] = from.nodes[key];
                delete from.nodes[key];
            });
        });
    }

    // Une région à lieux (Höllvania) rattache à chaque lieu les tables des
    // missions qui s'y jouent : Rhu Manor reçoit « Exterminate: Techrot ».
    function attachPlaceTables(index) {
        var chart = starchart();
        Object.keys(chart).forEach(function (name) {
            var tables = chart[name].tables;
            var region = index[mapKey(name)];
            if (!tables || typeof tables !== 'object' || !region) {
                return;
            }
            Object.keys(tables).forEach(function (place) {
                var entry = region.nodes[mapKey(place)]
                    || { name: place, search: name + '/' + place, sources: {}, order: [] };
                var extra = '\n' + (name + '/' + place).toLowerCase();
                function attach(source, rows) {
                    if (entry.sources[source]) {
                        return;
                    }
                    entry.sources[source] = rows;
                    entry.order.push(source);
                    // La vue Search trouve aussi ces lignes par le lieu :
                    // « old konderuk » remonte Hell-Scrub: Techrot.
                    rows.forEach(function (row) {
                        if (row.searchText.indexOf(extra) === -1) {
                            row.searchText += extra;
                        }
                    });
                }
                (Array.isArray(tables[place]) ? tables[place] : []).forEach(function (table) {
                    var from = region.nodes[mapKey(table)];
                    if (from && from !== entry) {
                        from.order.forEach(function (source) {
                            attach(source, from.sources[source]);
                        });
                        delete region.nodes[mapKey(table)];
                        return;
                    }
                    // Table hors de la catégorie Missions (Faceoff dans
                    // Dynamic Location Rewards) : la source et ses variantes.
                    var prefix = mapKey(table);
                    state.categories.forEach(function (category) {
                        var found = {};
                        var order = [];
                        category.rows.forEach(function (row) {
                            var key = mapKey(row.Source);
                            if (key === prefix || key.indexOf(prefix + ' (') === 0) {
                                if (!found[row.Source]) {
                                    found[row.Source] = [];
                                    order.push(row.Source);
                                }
                                found[row.Source].push(row);
                            }
                        });
                        order.forEach(function (source) {
                            // Les données ne donnent pas le nom de la mission :
                            // no_mission_type, ou la seule variante (« Steel
                            // Path », « Winner »). Le nom de la source le donne.
                            var variant = /\(([^)]*)\)\s*$/.exec(source);
                            found[source].forEach(function (row) {
                                var type = row['Mission Type'];
                                if (type === undefined || PLACEHOLDER_VALUES.indexOf(type) !== -1
                                    || (variant && type === variant[1])) {
                                    row['Mission Type'] = source;
                                }
                                // Colonne Mission de la vue Search : le lieu,
                                // au format des missions (« Höllvania/Lower
                                // Verhvod (Steel Path) »). Fait après le
                                // classement : les tables gardent leur nom.
                                row.Source = name + '/' + place + (variant ? ' (' + variant[1] + ')' : '');
                            });
                            attach(source, found[source]);
                        });
                    });
                });
                if (entry.order.length > 0) {
                    region.nodes[mapKey(place)] = entry;
                }
            });
        });
    }

    // Région dessinée comme le système solaire (null : le système solaire).
    function isSystemView(name) {
        if (name === null) {
            return true;
        }
        var region = chartRegion(name);
        return !!region && region.system === true;
    }

    // Région où ramène le bouton retour : null pour le système solaire.
    function parentRegion(name) {
        var region = name === null ? null : chartRegion(name);
        return region && typeof region.parent === 'string' ? region.parent : null;
    }

    function indexedRegion(name) {
        return mapIndex && name !== null ? mapIndex[mapKey(name)] || null : null;
    }

    function indexedNode(region, node) {
        var entry = indexedRegion(region);
        return entry ? entry.nodes[mapKey(node)] || null : null;
    }

    // Une région existe si elle a une carte ou des missions dans les données.
    function mapRegion(name) {
        return chartRegion(name) !== null || indexedRegion(name) !== null;
    }

    // Planètes de la vue système dans l'ordre de la carte, puis les régions
    // sans carte (Duviri, Veil Proxima, événements...) par ordre alphabétique.
    function mapRegionList() {
        var system = starchart()[SYSTEM_REGION];
        var names = system && Array.isArray(system.nodes) ? system.nodes.map(function (node) {
            return node[0];
        }).filter(function (name) {
            return chartRegion(name) !== null;
        }) : [];
        var known = {};
        names.forEach(function (name) {
            known[mapKey(name)] = true;
        });
        // Une région rattachée à un parent (Veil Proxima) s'ouvre depuis
        // celui-ci ; une région dessinée hors système (Railjack) s'ajoute.
        var chart = starchart();
        Object.keys(chart).forEach(function (name) {
            if (typeof chart[name].parent === 'string') {
                known[mapKey(name)] = true;
            }
        });
        var extra = [];
        Object.keys(mapIndex || {}).forEach(function (key) {
            if (!known[key]) {
                known[key] = true;
                extra.push(mapIndex[key].name);
            }
        });
        Object.keys(chart).forEach(function (name) {
            if (name !== SYSTEM_REGION && chart[name].offchart === true && !known[mapKey(name)]) {
                known[mapKey(name)] = true;
                extra.push(name);
            }
        });
        extra.sort(function (a, b) {
            return a.localeCompare(b);
        });
        return { charted: names, extra: extra };
    }

    // Classe de teinte d'une planète : « Kuva Fortress » -> « planet-kuva-fortress ».
    // Une région sans teinte définie garde la teinte neutre.
    function planetToneClass(name) {
        // Accents retirés : « Höllvania » donne planet-hollvania.
        return 'planet-' + String(name).replace(/ Proxima$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    // --- Recherche dans la carte ---
    // Une planète ou une région correspond si son nom contient le texte
    // cherché, ou si l'un de ses nodes correspond (voir nodeEntryMatches).

    // La carte suit la barre commune, avec les règles de la vue Search :
    // 3 caractères minimum et conditions AND / OR.
    function mapSearching() {
        return isSearching();
    }

    function nameMatches(name) {
        return textMatches(mapKey(name));
    }

    // Un node correspond comme une ligne de la vue Search : le texte doit
    // figurer dans le nom de la source (node et type de mission, « Planète/
    // Node (Interception) ») ou dans un loot de ses tables.
    function nodeEntryMatches(entry) {
        if (nameMatches(entry.name)) {
            return true;
        }
        return entry.order.some(function (source) {
            return entry.sources[source].some(function (row) {
                return textMatches(row.searchText);
            });
        });
    }

    function nodeMatches(regionName, name) {
        if (nameMatches(name)) {
            return true;
        }
        var entry = indexedNode(regionName, name);
        return !!entry && nodeEntryMatches(entry);
    }

    // Nombre de missions indexées d'une région (celles qui ont une table)
    // qui répondent à la recherche : même base que le total hors recherche.
    function matchingMissionCount(name) {
        var entry = indexedRegion(name);
        return entry ? Object.keys(entry.nodes).filter(function (key) {
            return nodeEntryMatches(entry.nodes[key]);
        }).length : 0;
    }

    // Pendant une recherche, seul le nombre de missions qui correspondent.
    function missionCountLabel(name, total) {
        var count = mapSearching() ? matchingMissionCount(name) : total;
        return count + (count === 1 ? ' mission' : ' missions');
    }

    function regionMatches(name) {
        if (nameMatches(name)) {
            return true;
        }
        var region = chartRegion(name);
        var charted = region && Array.isArray(region.nodes) && region.nodes.some(function (node) {
            if (node[1] === 'planet' && region.system === true) {
                return regionMatches(node[0]);
            }
            return node[1] === 'mission' && nameMatches(node[0]);
        });
        if (charted) {
            return true;
        }
        var entry = indexedRegion(name);
        return !!entry && Object.keys(entry.nodes).some(function (key) {
            return nodeEntryMatches(entry.nodes[key]);
        });
    }

    // Classe de surlignage : vide hors recherche, sinon correspondance ou grisé.
    function matchClass(matched) {
        if (!mapSearching()) {
            return '';
        }
        return matched ? ' is-match' : ' is-dimmed';
    }

    function svgElement(tag, attributes, className) {
        var element = document.createElementNS(SVG_NS, tag);
        Object.keys(attributes || {}).forEach(function (name) {
            element.setAttribute(name, String(attributes[name]));
        });
        if (className) {
            element.setAttribute('class', className);
        }
        return element;
    }

    // « ??? #2 » -> « ??? » : le suffixe ne sert qu'à rendre unique un nom
    // inconnu d'une région pas encore sortie (Tau).
    function displayName(name) {
        return String(name).replace(/\s+#\d+$/, '');
    }

    // Texte centré : le letter-spacing s'ajoute aussi après la dernière
    // lettre et décale le mot vers la gauche. dx le compense (moitié de
    // l'espacement de styles.css : 0.12em pour les planètes, 0.06em sinon).
    var CENTERED_LABEL_SHIFT = { 'map-label--planet': '0.06em', 'map-label--centered': '0.03em' };

    // Nom d'une mission, à droite du losange par défaut. Le 5e champ
    // facultatif d'un node de starchart.js le place ailleurs quand les
    // nodes sont trop proches pour des noms longs (Fornax) : "left",
    // "above" ou "below".
    function missionLabel(name, x, y, side) {
        if (side === 'left') {
            return svgLabel(name, x - 20, y + 8, 'map-label map-label--end');
        }
        if (side === 'above') {
            return svgLabel(name, x, y - 28, 'map-label map-label--centered');
        }
        if (side === 'below') {
            return svgLabel(name, x, y + 44, 'map-label map-label--centered');
        }
        return svgLabel(name, x + 20, y + 8);
    }

    function svgLabel(text, x, y, className) {
        var label = svgElement('text', { x: x, y: y }, className || 'map-label');
        Object.keys(CENTERED_LABEL_SHIFT).some(function (name) {
            if ((' ' + (className || '') + ' ').indexOf(' ' + name + ' ') !== -1) {
                label.setAttribute('dx', CENTERED_LABEL_SHIFT[name]);
                return true;
            }
            return false;
        });
        label.textContent = displayName(text);
        return label;
    }

    // Groupe cliquable : bouton accessible au clavier.
    function svgButton(className, label, data) {
        var group = svgElement('g', { tabindex: 0, role: 'button', 'aria-label': label }, className);
        Object.keys(data).forEach(function (name) {
            group.setAttribute('data-' + name, data[name]);
        });
        return group;
    }

    function diamond(x, y, size, className) {
        return svgElement('rect', {
            x: x - size / 2,
            y: y - size / 2,
            width: size,
            height: size,
            transform: 'rotate(45 ' + x + ' ' + y + ')'
        }, className);
    }

    // Vue système : une liaison entre deux planètes reliées par une porte
    // « To … ». Elle se déduit des portes, sans être saisie une seconde fois.
    // Liaisons de la vue système dans le sens de "progression" (Mercury vers
    // l'extérieur) : la flèche pointe vers la planète débloquée.
    function systemLinks() {
        var system = starchart()[SYSTEM_REGION];
        var order = {};
        (system && Array.isArray(system.progression) ? system.progression : []).forEach(function (pair) {
            order[pair[0] + '\n' + pair[1]] = true;
        });
        return unorderedSystemLinks().map(function (link) {
            return order[link[1] + '\n' + link[0]] ? [link[1], link[0]] : link;
        });
    }

    function unorderedSystemLinks() {
        var links = [];
        var seen = {};
        Object.keys(starchart()).forEach(function (name) {
            var region = chartRegion(name);
            (region && Array.isArray(region.nodes) ? region.nodes : []).forEach(function (node) {
                if (node[1] !== 'junction' || chartRegion(node[0]) === null) {
                    return;
                }
                var key = [name, node[0]].sort().join('\n');
                if (!seen[key]) {
                    seen[key] = true;
                    links.push([name, node[0]]);
                }
            });
        });
        return links;
    }

    // Liaisons à double sens de la vue système ("twoWay"), sans ordre.
    function systemTwoWay() {
        var system = starchart()[SYSTEM_REGION];
        var pairs = {};
        (system && Array.isArray(system.twoWay) ? system.twoWay : []).forEach(function (pair) {
            pairs[[pair[0], pair[1]].sort().join('\n')] = true;
        });
        return pairs;
    }

    // Arc de la vue système entre deux planètes : courbe bombée à l'opposé du
    // soleil, coupée au bord des deux disques pour que les flèches restent
    // visibles. La portion gardée est la même courbe (découpe de Bézier).
    var MAP_SYSTEM_BEND = 0.16;

    function systemArcPath(from, to, sun, gap) {
        var dx = to.x - from.x;
        var dy = to.y - from.y;
        var length = Math.sqrt(dx * dx + dy * dy);
        if (length <= gap * 2) {
            return null;
        }
        var mx = (from.x + to.x) / 2;
        var my = (from.y + to.y) / 2;
        var nx = -dy / length;
        var ny = dx / length;
        if (nx * (mx - sun[0]) + ny * (my - sun[1]) < 0) {
            nx = -nx;
            ny = -ny;
        }
        var cx = mx + nx * length * MAP_SYSTEM_BEND;
        var cy = my + ny * length * MAP_SYSTEM_BEND;
        function point(t) {
            var a = (1 - t) * (1 - t);
            var b = 2 * (1 - t) * t;
            var c = t * t;
            return { x: a * from.x + b * cx + c * to.x, y: a * from.y + b * cy + c * to.y };
        }
        function away(p, q) {
            return Math.sqrt(Math.pow(p.x - q.x, 2) + Math.pow(p.y - q.y, 2));
        }
        var t0 = 0;
        while (t0 < 0.5 && away(point(t0), from) < gap) {
            t0 += 0.005;
        }
        var t1 = 1;
        while (t1 > 0.5 && away(point(t1), to) < gap) {
            t1 -= 0.005;
        }
        var start = point(t0);
        var end = point(t1);
        // Point de contrôle de la portion [t0, t1] de la même courbe.
        var k0 = (1 - t0) * (1 - t1);
        var k1 = (1 - t0) * t1 + t0 * (1 - t1);
        var k2 = t0 * t1;
        var control = { x: k0 * from.x + k1 * cx + k2 * to.x, y: k0 * from.y + k1 * cy + k2 * to.y };
        return 'M' + Math.round(start.x) + ',' + Math.round(start.y)
            + ' Q' + Math.round(control.x) + ',' + Math.round(control.y)
            + ' ' + Math.round(end.x) + ',' + Math.round(end.y);
    }

    var MAP_ARC_BEND = 0.18;          // bombement des liaisons, en part de leur longueur
    var MAP_ARC_OUTSIDE = 0.4;        // facteur hors de la sphère (liaisons vers les portes)

    // Courbe de Bézier quadratique de from à to, bombée à l'opposé du centre.
    function arcPath(from, to, center) {
        var mx = (from.x + to.x) / 2;
        var my = (from.y + to.y) / 2;
        var length = Math.sqrt(Math.pow(to.x - from.x, 2) + Math.pow(to.y - from.y, 2));
        var dx = mx - center.x;
        var dy = my - center.y;
        var distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 1 || length < 1) {
            return 'M' + from.x + ',' + from.y + ' L' + to.x + ',' + to.y;
        }
        var bend = length * MAP_ARC_BEND * (distance > center.r ? MAP_ARC_OUTSIDE : 1);
        var cx = Math.round(mx + dx / distance * bend);
        var cy = Math.round(my + dy / distance * bend);
        return 'M' + from.x + ',' + from.y + ' Q' + cx + ',' + cy + ' ' + to.x + ',' + to.y;
    }

    // Arc du cercle "ring" (rayon, centré sur la sphère) entre deux missions
    // posées dessus (Perita) : chemin le plus court autour du centre.
    function ringPath(from, to, center, radius) {
        // Sens horaire (repère SVG, y vers le bas) si le produit vectoriel est positif.
        var cross = (from.x - center.x) * (to.y - center.y) - (from.y - center.y) * (to.x - center.x);
        return 'M' + from.x + ',' + from.y + ' A' + radius + ',' + radius
            + ' 0 0 ' + (cross > 0 ? 1 : 0) + ' ' + to.x + ',' + to.y;
    }

    function renderMapCanvas(regionName) {
        var canvas = elements.mapCanvas;
        while (canvas.firstChild) {
            canvas.removeChild(canvas.firstChild);
        }
        var region = regionName === null ? starchart()[SYSTEM_REGION] : chartRegion(regionName);
        var nodes = region && Array.isArray(region.nodes) ? region.nodes : [];
        elements.mapCanvas.parentNode.hidden = nodes.length === 0;
        if (nodes.length === 0) {
            return 0;
        }

        var positions = {};
        var minX = Infinity;
        var minY = Infinity;
        var maxX = -Infinity;
        var maxY = -Infinity;
        var kinds = {};
        nodes.forEach(function (node) {
            positions[node[0]] = { x: node[2], y: node[3] };
            kinds[node[0]] = node[1];
            minX = Math.min(minX, node[2]);
            minY = Math.min(minY, node[3]);
            maxX = Math.max(maxX, node[2]);
            maxY = Math.max(maxY, node[3]);
        });
        var system = isSystemView(regionName);
        var sphere = !system && Array.isArray(region.planet) && region.planet.length === 3 ? region.planet : null;
        // Vue système : noms centrés au-dessus des planètes, donc marges
        // égales à gauche et à droite. Vue planète : noms à droite des nodes.
        var left = minX - (system ? MAP_PADDING * 2 : MAP_PADDING);
        var right = maxX + (system ? MAP_PADDING * 2 : MAP_LABEL_ROOM);
        var top = minY - MAP_PADDING - (system ? 40 : 0);
        var bottom = maxY + MAP_PADDING;
        if (sphere) {
            // La sphère entière reste visible.
            left = Math.min(left, sphere[0] - sphere[2] - MAP_PADDING / 2);
            right = Math.max(right, sphere[0] + sphere[2] + MAP_PADDING / 2);
            top = Math.min(top, sphere[1] - sphere[2] - MAP_PADDING / 2);
            bottom = Math.max(bottom, sphere[1] + sphere[2] + MAP_PADDING / 2);
        }
        var hull = !system && Array.isArray(region.hull) && region.hull.length >= 3 ? region.hull : null;
        if (hull) {
            hull.forEach(function (point) {
                left = Math.min(left, point[0] - 10);
                right = Math.max(right, point[0] + 10);
                top = Math.min(top, point[1] - 10);
                bottom = Math.max(bottom, point[1] + 10);
            });
        }
        if (!system && Array.isArray(region.roads)) {
            region.roads.forEach(function (road) {
                road.forEach(function (point) {
                    // Petite marge : le trait du bord reste entier.
                    left = Math.min(left, point[0] - 10);
                    right = Math.max(right, point[0] + 10);
                    top = Math.min(top, point[1] - 10);
                    bottom = Math.max(bottom, point[1] + 10);
                });
            });
        }
        // "centered" : cadre symétrique autour de la sphère ou de la coque,
        // malgré la place réservée aux noms à droite des nodes.
        if (region.centered === true && (sphere || hull)) {
            var middleX = sphere ? sphere[0] : 0;
            var middleY = sphere ? sphere[1] : 0;
            if (!sphere) {
                var xs = hull.map(function (point) { return point[0]; });
                var ys = hull.map(function (point) { return point[1]; });
                middleX = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
                middleY = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
            }
            var halfWidth = Math.max(middleX - left, right - middleX);
            var halfHeight = Math.max(middleY - top, bottom - middleY);
            left = middleX - halfWidth;
            right = middleX + halfWidth;
            top = middleY - halfHeight;
            bottom = middleY + halfHeight;
        }
        if (right - left < MAP_MIN_WIDTH) {
            var extra = (MAP_MIN_WIDTH - (right - left)) / 2;
            left -= extra;
            right += extra;
        }
        canvas.setAttribute('viewBox', left + ' ' + top + ' ' + (right - left) + ' ' + (bottom - top));
        canvas.setAttribute('class', 'map-canvas' + (system ? '' : ' ' + planetToneClass(regionName))
            + (mapSearching() ? ' map-canvas--searching' : ''));

        // Vue système : une orbite en pointillés par planète autour du
        // soleil, comme en fond de la carte du jeu. Deux planètes à moins
        // de MAP_ORBIT_MERGE du centre l'une de l'autre partagent l'orbite.
        if (system) {
            // Soleils propres à la vue (Tau), sinon celui du système solaire.
            // Les orbites tournent autour du premier.
            var suns = region && Array.isArray(region.suns) && region.suns.length > 0
                ? region.suns : [[MAP_SUN[0], MAP_SUN[1], MAP_SUN_RADIUS]];
            var sun = suns[0];
            var orbits = svgElement('g', {}, 'map-orbits');
            var radii = nodes.map(function (node) {
                return Math.round(Math.sqrt(Math.pow(node[2] - sun[0], 2) + Math.pow(node[3] - sun[1], 2)));
            }).sort(function (a, b) {
                return a - b;
            });
            var last = -Infinity;
            radii.forEach(function (radius) {
                if (radius - last >= MAP_ORBIT_MERGE) {
                    orbits.appendChild(svgElement('circle', { cx: sun[0], cy: sun[1], r: radius }, 'map-orbit'));
                    last = radius;
                }
            });
            // Soleils dessinés d'après la capture (Tau) : blanc bleuté et halo
            // cyan ; les autres gardent la teinte dorée, avec le même halo.
            var starClass = region && suns === region.suns ? 'map-sun map-sun--star' : 'map-sun';
            suns.forEach(function (star) {
                orbits.appendChild(svgElement('circle', { cx: star[0], cy: star[1], r: star[2] }, starClass));
            });
            canvas.appendChild(orbits);
        }

        // Vue planète : les orbites de la vue système, vues comme par un zoom
        // sur la planète. Le facteur est le rapport entre la sphère et le
        // disque de la planète dans la vue système ; le soleil et les rayons
        // sont projetés avec lui, ce qui garde la vraie courbure des orbites.
        // Sans sphère (Void, Zariman, Kuva Fortress, Eris) : centre moyen des
        // nodes et sphère de taille courante.
        if (!system && nodes.length > 0) {
            var systemNodes = (starchart()[SYSTEM_REGION] || {}).nodes || [];
            var here = null;
            systemNodes.forEach(function (node) {
                if (node[1] === 'planet' && node[0] === regionName) {
                    here = node;
                }
            });
            if (here !== null) {
                var anchor = sphere ? [sphere[0], sphere[1], sphere[2]] : [0, 0, MAP_DEFAULT_SPHERE];
                if (!sphere) {
                    nodes.forEach(function (node) {
                        anchor[0] += node[2] / nodes.length;
                        anchor[1] += node[3] / nodes.length;
                    });
                }
                var zoom = anchor[2] / MAP_PLANET_BODY;
                var sunX = anchor[0] + (MAP_SUN[0] - here[2]) * zoom;
                var sunY = anchor[1] + (MAP_SUN[1] - here[3]) * zoom;
                var distance = function (node) {
                    return Math.sqrt(Math.pow(node[2] - MAP_SUN[0], 2) + Math.pow(node[3] - MAP_SUN[1], 2));
                };
                // L'orbite de la planète passe par son centre ; les autres
                // suivent la fusion de la vue système, sans doublon proche.
                var own = distance(here);
                var planetOrbits = svgElement('g', {}, 'map-orbits');
                planetOrbits.appendChild(svgElement('circle', { cx: sunX, cy: sunY, r: own * zoom }, 'map-orbit'));
                var previous = -Infinity;
                systemNodes.filter(function (node) {
                    return node[1] === 'planet';
                }).map(distance).sort(function (a, b) {
                    return a - b;
                }).forEach(function (radius) {
                    if (radius - previous >= MAP_ORBIT_MERGE && Math.abs(radius - own) >= MAP_ORBIT_MERGE) {
                        planetOrbits.appendChild(svgElement('circle', { cx: sunX, cy: sunY, r: radius * zoom }, 'map-orbit'));
                        previous = radius;
                    }
                });
                canvas.appendChild(planetOrbits);
            }
        }

        // Rues de la ville (Höllvania), au style des orbites de la vue système.
        if (!system && Array.isArray(region.roads)) {
            var roads = svgElement('g', {}, 'map-orbits');
            region.roads.forEach(function (road) {
                roads.appendChild(svgElement('polyline', {
                    points: road.map(function (point) {
                        return point[0] + ',' + point[1];
                    }).join(' ')
                }, 'map-orbit'));
            });
            canvas.appendChild(roads);
        }

        // Coque du vaisseau en fond (Zariman), au style des sphères.
        if (hull) {
            canvas.appendChild(svgElement('polygon', {
                points: hull.map(function (point) {
                    return point[0] + ',' + point[1];
                }).join(' ')
            }, 'map-sphere map-hull'));
        }

        // Sphère de la planète en fond, comme sur la carte du jeu.
        if (sphere) {
            canvas.appendChild(svgElement('circle', { cx: sphere[0], cy: sphere[1], r: sphere[2] }, 'map-sphere'));
        }

        // Vue planète : liaisons en arcs comme dans le jeu. Le milieu de chaque
        // liaison est repoussé loin du centre de la sphère (ou de la moyenne
        // des nodes sans sphère), comme un cercle tracé sur la planète ; hors
        // de la sphère, vers une porte, l'arc est presque droit.
        var center = sphere ? { x: sphere[0], y: sphere[1], r: sphere[2] } : null;
        if (!center && !system) {
            center = { x: 0, y: 0, r: Infinity };
            nodes.forEach(function (node) {
                center.x += node[2] / nodes.length;
                center.y += node[3] / nodes.length;
            });
        }
        var links = svgElement('g', {}, 'map-links');
        var twoWay = regionName === null ? systemTwoWay() : {};
        if (regionName === null) {
            // Pointe de flèche des liaisons de la vue système.
            var defs = svgElement('defs');
            var marker = svgElement('marker', {
                id: 'map-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5,
                markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'
            });
            marker.appendChild(svgElement('path', { d: 'M0,0 L10,5 L0,10 z' }, 'map-link__arrow'));
            defs.appendChild(marker);
            canvas.appendChild(defs);
        }
        (regionName === null ? systemLinks() : Array.isArray(region.links) ? region.links : []).forEach(function (link) {
            var from = positions[link[0]];
            var to = positions[link[1]];
            if (!from || !to) {
                return;
            }
            if (system) {
                if (regionName !== null) {
                    links.appendChild(svgElement('line', { x1: from.x, y1: from.y, x2: to.x, y2: to.y }, 'map-link'));
                    return;
                }
                // Système solaire : arc courbe, fléché dans le sens de la
                // progression, aux deux bouts pour une liaison à double sens.
                var arc = systemArcPath(from, to, MAP_SUN, MAP_PLANET_BODY + 4);
                if (arc === null) {
                    return;
                }
                var attributes = { d: arc, 'marker-end': 'url(#map-arrow)' };
                if (twoWay[[link[0], link[1]].sort().join('\n')]) {
                    attributes['marker-start'] = 'url(#map-arrow)';
                }
                links.appendChild(svgElement('path', attributes, 'map-link map-link--directed'));
                return;
            }
            var d;
            if (typeof region.ring === 'number' && sphere) {
                // Vers un hub : trait droit ; entre missions : arc de l'anneau.
                d = kinds[link[0]] === 'hub' || kinds[link[1]] === 'hub'
                    ? 'M' + from.x + ',' + from.y + ' L' + to.x + ',' + to.y
                    : ringPath(from, to, center, region.ring);
            } else {
                d = arcPath(from, to, center);
            }
            links.appendChild(svgElement('path', { d: d }, 'map-link'));
        });
        canvas.appendChild(links);

        var withLoot = 0;
        nodes.forEach(function (node) {
            var name = node[0];
            var kind = node[1];
            var x = node[2];
            var y = node[3];
            var group;
            if (kind === 'planet') {
                var count = indexedRegion(name) ? Object.keys(indexedRegion(name).nodes).length : 0;
                group = svgButton('map-planet ' + planetToneClass(name) + matchClass(regionMatches(name)),
                    name + ', open the planet', { 'map-region': name });
                group.appendChild(svgElement('circle', { cx: x, cy: y, r: MAP_PLANET_BODY }, 'map-planet__body'));
                if (updatedRegions[mapKey(name)]) {
                    group.appendChild(svgElement('circle', { cx: x + 20, cy: y - 20, r: 7 }, 'map-updated-dot'));
                    group.setAttribute('aria-label', name + ', open the planet, drop tables updated recently');
                }
                // Comme dans le jeu : nom au-dessus de la planète, centré.
                group.appendChild(svgLabel(name, x, y - 40, 'map-label map-label--planet'));
                if (count > 0) {
                    group.appendChild(svgLabel(missionCountLabel(name, count), x, y + 52, 'map-label map-label--muted map-label--centered'));
                }
            } else if (kind === 'junction') {
                group = svgButton('map-junction' + matchClass(regionMatches(name)), 'Go to ' + name, { 'map-region': name });
                group.appendChild(diamond(x, y, 30, 'map-junction__outer'));
                group.appendChild(diamond(x, y, 14, 'map-junction__inner'));
                group.appendChild(svgLabel('To ' + name, x + 30, y + 8, 'map-label map-label--junction'));
            } else if (kind === 'body') {
                // Planète sans nom ni carte (Tau) : dessinée, pas cliquable.
                group = svgElement('g', {}, 'map-body');
                group.appendChild(svgElement('circle', { cx: x, cy: y, r: MAP_PLANET_BODY }, 'map-planet__body'));
            } else if (kind === 'hub') {
                group = svgElement('g', {}, 'map-hub' + matchClass(nameMatches(name)));
                group.appendChild(svgElement('circle', { cx: x, cy: y, r: 6 }, 'map-hub__dot'));
                group.appendChild(svgLabel(name, x + 18, y + 7, 'map-label map-label--muted'));
            } else {
                var entry = indexedNode(regionName, name);
                if (entry) {
                    withLoot += 1;
                }
                var selected = state.map.node !== null && mapKey(state.map.node) === mapKey(name);
                group = svgButton('map-node' + (entry ? '' : ' map-node--empty') + (selected ? ' is-selected' : '')
                    + matchClass(nodeMatches(regionName, name)),
                    displayName(name) + (entry ? ', show its drop tables' : ', no drop table'), { 'map-node': name });
                group.appendChild(svgElement('circle', { cx: x, cy: y, r: 22 }, 'map-node__halo'));
                group.appendChild(diamond(x, y, 16, 'map-node__shape'));
                if (nodeUpdatedOn(regionName, name)) {
                    group.appendChild(svgElement('circle', { cx: x + 13, cy: y - 13, r: 6 }, 'map-updated-dot'));
                    group.setAttribute('aria-label', group.getAttribute('aria-label') + ', updated recently');
                }
                group.appendChild(missionLabel(name, x, y, node[4]));
            }
            canvas.appendChild(group);
        });
        return withLoot;
    }

    // Liste déroulante des régions sans carte, sur la vue système
    // seulement : les planètes s'ouvrent depuis la carte.
    // Bouton « + » en haut à droite de la vue système : il ouvre la liste des
    // régions sans carte. Chaque ligne porte data-map-region, comme les
    // planètes, et passe donc par handleMapAction.
    var menuRegion = null;      // région affichée au dernier rendu du menu

    function renderMapRegions() {
        var extra = mapRegionList().extra;
        // Toujours affiché ; le menu se ferme quand on change de région.
        elements.mapRegions.hidden = extra.length === 0;
        if (elements.mapRegions.hidden || state.map.region !== menuRegion) {
            setMapRegionsMenu(false);
        }
        menuRegion = state.map.region;
        clear(elements.mapRegionsList);
        var searching = mapSearching();
        // Région affichée, ou son ancêtre présent dans le menu (Perita -> Tau,
        // Earth Proxima -> Railjack) : marquée dans la liste.
        var current = {};
        var seen = 0;
        for (var walk = state.map.region; walk !== null && seen < 10; walk = parentRegion(walk), seen += 1) {
            current[mapKey(walk)] = true;
        }
        extra.forEach(function (name) {
            var item = createElement('li');
            var isCurrent = !!current[mapKey(name)];
            var row = createElement('button', 'history__row map-regions__row'
                + (isCurrent ? ' is-current' : '')
                + (searching ? (regionMatches(name) ? ' is-match' : ' is-dimmed') : ''));
            row.type = 'button';
            row.setAttribute('data-map-region', name);
            if (isCurrent) {
                row.setAttribute('aria-current', 'true');
            }
            row.appendChild(createElement('span', 'history__text', name));
            if (isCurrent) {
                var check = svgElement('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, 'icon map-regions__check');
                check.appendChild(svgElement('path', { d: 'M5 12l5 5L20 7' }));
                row.appendChild(check);
            }
            item.appendChild(row);
            elements.mapRegionsList.appendChild(item);
        });
    }

    function setMapRegionsMenu(open) {
        elements.mapRegionsMenu.hidden = !open;
        elements.mapRegionsToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        elements.mapRegionsToggle.classList.toggle('is-active', open);
    }

    // Missions de la région absentes de la carte : Railjack, Conclave,
    // modes de Duviri, événements... Elles restent accessibles ici.
    function renderMapOffchart() {
        clear(elements.mapOffchart);
        var entry = indexedRegion(state.map.region);
        var region = state.map.region === null ? null : chartRegion(state.map.region);
        var charted = {};
        if (region && Array.isArray(region.nodes)) {
            region.nodes.forEach(function (node) {
                if (node[1] === 'mission') {
                    charted[mapKey(node[0])] = true;
                }
            });
        }
        var names = entry ? Object.keys(entry.nodes).filter(function (key) {
            return !charted[key];
        }).map(function (key) {
            return entry.nodes[key].name;
        }).sort(function (a, b) {
            return a.localeCompare(b);
        }) : [];
        elements.mapOffchart.hidden = names.length === 0;
        if (names.length === 0) {
            return;
        }
        var grouped = region && region.cards && typeof region.cards === 'object';
        var cards = grouped || (!region && MAP_CARD_REGIONS.indexOf(mapKey(state.map.region || '')) !== -1);
        elements.mapOffchart.classList.toggle('map-offchart--cards', !!cards);
        if (cards) {
            // Cartes définies dans starchart.js : dans leur ordre.
            renderMapCards(grouped ? Object.keys(region.cards).filter(function (card) {
                return !!entry && !!entry.nodes[mapKey(card)];
            }) : names);
            return;
        }
        elements.mapOffchart.appendChild(createElement('p', 'map-offchart__title',
            region && region.places === true
                ? 'Missions of ' + state.map.region + ' by type, played in rotating districts'
                : region ? 'Other missions of ' + state.map.region + ', not drawn on the Star Chart' : 'Missions'));
        var list = createElement('div', 'map-offchart__list');
        names.forEach(function (name) {
            var selected = state.map.node !== null && mapKey(state.map.node) === mapKey(name);
            var button = createElement('button', 'map-offchart__node' + (selected ? ' is-selected' : '') + matchClass(nodeMatches(state.map.region, name)));
            button.type = 'button';
            button.setAttribute('data-map-node', name);
            button.appendChild(createElement('span', 'map-offchart__mark'));
            button.appendChild(createElement('span', null, name));
            var offchartUpdated = nodeUpdatedOn(state.map.region, name);
            if (offchartUpdated) {
                button.appendChild(updatedBadge(offchartUpdated));
            }
            list.appendChild(button);
        });
        elements.mapOffchart.appendChild(list);
    }

    function renderMapDetails() {
        clear(elements.mapDetails);
        if (state.map.region === null || state.map.node === null) {
            return;
        }
        var entry = indexedNode(state.map.region, state.map.node);
        var card = createElement('section', 'card map-node-card');
        var header = createElement('div', 'map-node-card__header');
        var title = createElement('h2', null, state.map.region === EVENTS_REGION
            ? 'Event: ' + state.map.node
            : state.map.region === OTHER_REGION ? state.map.node : state.map.region + '/' + displayName(state.map.node));
        header.appendChild(title);
        var headerTools = createElement('div', 'map-node-card__tools');
        var nodeUpdated = nodeUpdatedOn(state.map.region, state.map.node);
        if (nodeUpdated) {
            headerTools.appendChild(updatedBadge(nodeUpdated));
        }
        var share = createElement('button', 'button button--outline button--sm map-share');
        share.type = 'button';
        share.setAttribute('data-map-share', '');
        share.appendChild(createElement('span', 'map-share__label', 'Copy link'));
        headerTools.appendChild(share);
        header.appendChild(headerTools);
        card.appendChild(header);
        if (mapIndex === null) {
            card.appendChild(renderState('Loading drop tables…', null));
            elements.mapDetails.appendChild(card);
            return;
        }
        if (!entry) {
            var places = chartRegion(state.map.region);
            if (places && typeof places.upcoming === 'string') {
                card.appendChild(renderState('Not released yet',
                    'This region arrives on ' + places.upcoming + '. Its drop tables will appear once they are published.'));
                elements.mapDetails.appendChild(card);
                return;
            }
            card.appendChild(places && places.places === true
                ? renderState('No drop table for this place',
                    'The official drop tables list no reward for the mission played here.')
                : renderState('No drop table for this node',
                    'The official drop tables list no reward for this mission, which is usual for Capture, Exterminate or Assassination nodes.'));
            elements.mapDetails.appendChild(card);
            return;
        }
        // Pas de carte de titre ici : l'en-tête de chaque table porte déjà le
        // nom complet du node (« Mars/Martialis (Defense) »).
        var category = missionCategory();
        // Une table par variante du node : la colonne Mission y serait redondante.
        // Un monde ouvert porte ses propres colonnes (Stage, Reward...).
        var columns = entry.columns || category.columns.filter(function (column) {
            return column.key !== 'Source';
        });
        entry.order.forEach(function (source) {
            elements.mapDetails.appendChild(renderCategory({ name: source, columns: columns },
                entry.sources[source], renderMapDetails));
        });
    }

    function renderMap() {
        var region = state.map.region;
        // Retour à la vue système, affiché seulement hors de celle-ci.
        // Retour au parent : Railjack pour une région Proxima.
        elements.mapBack.hidden = region === null;
        elements.mapBackLabel.textContent = parentRegion(region) || 'Solar system';
        elements.mapTitle.textContent = region === null ? 'Solar system' : region;
        // Badge à la teinte de la planète ; neutre pour une région sans teinte.
        // Vue système : badge à la couleur du soleil (doré, Railjack compris ;
        // cyan pour Tau). « Other » reste neutre (pas de teinte définie).
        elements.mapTitle.className = 'map-heading__title badge badge--tone '
            + (region === null || mapKey(region) === 'railjack' ? 'sun-tone' : planetToneClass(region));
        var withLoot = renderMapCanvas(region);
        var entry = indexedRegion(region);
        if (mapIndex === null) {
            elements.mapLegend.textContent = 'Loading drop tables…';
        } else if (isSystemView(region)) {
            elements.mapLegend.textContent = '';
        } else {
            var total = entry ? Object.keys(entry.nodes).length : 0;
            elements.mapLegend.textContent = mapSearching()
                ? missionCountLabel(region, total)
                : chartRegion(region) && !chartRegion(region).cards
                    ? withLoot + ' nodes with drop tables on the chart, ' + total + ' in total'
                    : total + (total === 1 ? ' mission' : ' missions');
        }
        renderMapRegions();
        renderMapOffchart();
        renderMapDetails();
    }

    function selectMapRegion(name) {
        state.map.region = name;
        state.map.node = null;
        renderMap();
        syncUrl();
    }

    // Une carte par mission : cadre doré et nom sur deux lignes sous le
    // cadre (« RECALL: » puis « HUNHULLUS »), comme dans le jeu.
    function renderMapCards(names) {
        var theme = MAP_CARD_THEMES[mapKey(state.map.region || '')] || null;
        // Thème d'une carte précise (Isleweaver), défini dans starchart.js.
        var chartEntry = chartRegion(state.map.region);
        var cardThemes = chartEntry && chartEntry.cardThemes && typeof chartEntry.cardThemes === 'object'
            ? chartEntry.cardThemes : {};
        var row = createElement('div', 'map-cards' + (theme ? ' map-cards--' + theme : ''));
        names.forEach(function (name) {
            var selected = state.map.node !== null && mapKey(state.map.node) === mapKey(name);
            var cardTheme = typeof cardThemes[name] === 'string' && /^[a-z0-9-]+$/.test(cardThemes[name])
                ? ' map-cardnode--' + cardThemes[name] : '';
            var button = createElement('button', 'map-cardnode' + cardTheme + (selected ? ' is-selected' : '')
                + matchClass(nodeMatches(state.map.region, name)));
            button.type = 'button';
            button.setAttribute('data-map-node', name);
            var frame = createElement('span', 'map-cardnode__frame');
            if (theme === 'tau') {
                // Grand et petit soleil, comme dans le ciel de Tau.
                frame.appendChild(createElement('span', 'map-cardnode__sun'));
                frame.appendChild(createElement('span', 'map-cardnode__sun map-cardnode__sun--small'));
            } else {
                frame.appendChild(createElement('span', 'map-cardnode__mark'));
            }
            button.appendChild(frame);
            var label = createElement('span', 'map-cardnode__label');
            var split = name.indexOf(': ');
            if (split !== -1) {
                label.appendChild(createElement('span', 'map-cardnode__kicker', name.slice(0, split + 1)));
                label.appendChild(createElement('span', null, name.slice(split + 2)));
            } else {
                label.appendChild(createElement('span', null, name));
            }
            button.appendChild(label);
            var cardUpdated = nodeUpdatedOn(state.map.region, name);
            if (cardUpdated) {
                button.appendChild(updatedBadge(cardUpdated));
            }
            row.appendChild(button);
        });
        elements.mapOffchart.appendChild(row);
    }

    function selectMapNode(name) {
        // La page garde sa position : la reconstruction de la carte ne doit
        // pas la faire défiler, ni vers la table de loot ni ailleurs.
        var scrollX = window.pageXOffset;
        var scrollY = window.pageYOffset;
        state.map.node = name;
        renderMap();
        syncUrl();
        // Le focus reste sur le node choisi, reconstruit avec la carte.
        var replacement = document.querySelector('#view-map [data-map-node="' + cssEscape(name) + '"]');
        if (replacement) {
            replacement.focus({ preventScroll: true });
        }
        window.scrollTo(scrollX, scrollY);
    }

    // Trois vues : Search et Map (onglets), Changes (bouton de l'en-tête,
    // marqué comme un onglet sélectionné quand sa page est affichée).
    var VIEW_TITLES = { search: 'Find where it drops', map: 'Star Chart', changes: 'What changed' };

    // --- Bulle « dernier changement » du bouton Changes ---
    // Le cookie retient la date du dernier changement vu sur la page Changes.
    // Un changement plus récent dans les données affiche la bulle jaune ;
    // ouvrir la page Changes le marque comme vu et la masque.
    function newestChangeDate() {
        var newest = null;
        state.changes.forEach(function (change) {
            if (newest === null || change.Date > newest) {
                newest = change.Date;
            }
        });
        return newest;
    }

    function renderChangesAlert() {
        var newest = newestChangeDate();
        var seen = readCookieArray(SEEN_CHANGE_COOKIE)[0];
        var unseen = newest !== null && (typeof seen !== 'string' || newest > seen);
        elements.changesAlert.hidden = !unseen;
        elements.changesButton.classList.toggle('has-alert', unseen);
        elements.changesAlertDate.textContent = unseen ? newest.slice(0, 10) : '';
    }

    function markChangesSeen() {
        var newest = newestChangeDate();
        if (newest !== null) {
            writeCookieArray(SEEN_CHANGE_COOKIE, [newest]);
        }
        renderChangesAlert();
    }

    function showView(view, initial) {
        state.view = VIEW_TITLES[view] ? view : 'search';
        var tabs = [
            ['search', elements.viewSearch, elements.viewSearchTab],
            ['map', elements.viewMap, elements.viewMapTab],
            ['changes', elements.viewChanges, elements.changesButton]
        ];
        tabs.forEach(function (tab) {
            var active = tab[0] === state.view;
            tab[1].hidden = !active;
            tab[2].classList.toggle('is-active', active);
            if (active) {
                tab[2].setAttribute('aria-current', 'page');
            } else {
                tab[2].removeAttribute('aria-current');
            }
        });
        elements.viewTitle.textContent = VIEW_TITLES[state.view];
        if (state.view === 'map') {
            renderMap();
        } else if (state.view === 'changes') {
            closeCalendar();
            showChangesPage();
            markChangesSeen();
        }
        if (!initial) {
            syncUrl();
        }
    }

    // Clic ou touche Entrée / Espace sur un élément de la carte.
    function handleMapAction(target) {
        var regionTarget = target.closest('[data-map-region]');
        if (regionTarget) {
            selectMapRegion(regionTarget.getAttribute('data-map-region'));
            return true;
        }
        var nodeTarget = target.closest('[data-map-node]');
        if (nodeTarget) {
            selectMapNode(nodeTarget.getAttribute('data-map-node'));
            return true;
        }
        return false;
    }

    function setupMap() {
        elements.viewSearchTab.addEventListener('click', function () {
            showView('search');
        });
        elements.viewMapTab.addEventListener('click', function () {
            showView('map');
        });
        elements.mapRegionsToggle.addEventListener('click', function () {
            var open = elements.mapRegionsMenu.hidden;
            setMapRegionsMenu(open);
            if (open && elements.mapRegionsList.firstChild) {
                elements.mapRegionsList.querySelector('button').focus();
            }
        });
        // Fermeture par un clic hors du menu ou par Échap.
        document.addEventListener('click', function (event) {
            if (!elements.mapRegionsMenu.hidden && !elements.mapRegions.contains(event.target)) {
                setMapRegionsMenu(false);
            }
        });
        elements.mapRegions.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !elements.mapRegionsMenu.hidden) {
                // Traité ici : la touche ne fait pas aussi reculer la carte.
                event.preventDefault();
                setMapRegionsMenu(false);
                elements.mapRegionsToggle.focus();
            }
        });
        elements.mapBack.addEventListener('click', function () {
            selectMapRegion(parentRegion(state.map.region));
        });
        elements.viewMap.addEventListener('click', function (event) {
            var target = event.target;
            if (!(target instanceof Element) || elements.mapDetails.contains(target)) {
                return;
            }
            handleMapAction(target);
        });
        elements.mapCanvas.addEventListener('keydown', function (event) {
            if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element
                && handleMapAction(event.target)) {
                event.preventDefault();
            }
        });
        // Tables du node : mêmes interactions que dans les résultats.
        elements.mapDetails.addEventListener('click', function (event) {
            var target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            var trackButton = target.closest('[data-track-action]');
            if (trackButton) {
                handleTrackClick(trackButton);
                return;
            }
            var share = target.closest('[data-map-share]');
            if (share) {
                copyMapLink(share);
                return;
            }
            if (target.classList.contains('cell-link')) {
                searchFor(target.textContent);
            }
        });
    }

    // Vue Search -> carte, sur le node de la ligne cliquée.
    function showOnMap(region, node) {
        if (!region || !node || !mapRegion(region)) {
            return;
        }
        state.map.region = region;
        state.map.node = null;
        showView('map');
        selectMapNode(node);
    }

    // Copie l'adresse de la vue (région et node) ; sans presse-papiers, le
    // lien s'affiche sélectionné pour une copie à la main.
    function copyMapLink(button) {
        var url = window.location.href;
        var label = button.querySelector('.map-share__label');
        function flash(text) {
            label.textContent = text;
            window.setTimeout(function () {
                label.textContent = 'Copy link';
            }, 2000);
        }
        function manual() {
            var field = button.parentNode.querySelector('.map-share__field');
            if (!field) {
                field = createElement('input', 'input map-share__field');
                field.type = 'text';
                field.readOnly = true;
                field.setAttribute('aria-label', 'Link to this view');
                button.parentNode.insertBefore(field, button);
            }
            field.value = url;
            field.focus();
            field.select();
            flash('Copy it');
        }
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(function () {
                flash('Link copied');
            }, manual);
        } else {
            manual();
        }
    }

    function renderUpdateTime(data) {
        var timers = data[TIMERS_KEY];
        var value = Array.isArray(timers) && timers[0] ? timers[0]['Update Data Set Date'] : null;
        if (!value) {
            return;
        }
        // "2026-11-15 07:18:50.810543" -> "2026-11-15 07:18"
        if (/^\d{4}-\d{2}-\d{2}/.test(String(value))) {
            state.lastRefresh = entryDay({ Date: String(value) });
        }
        elements.updateTime.textContent = 'Last update: ' + String(value).slice(0, 16);
        elements.updateTime.title = 'Generation time of the dataset: ' + value;
        elements.updateTime.hidden = false;
    }

    function setupVersion() {
        var versions = Array.isArray(window.APP_VERSIONS) ? window.APP_VERSIONS : [];
        if (versions.length === 0) {
            elements.versionButton.hidden = true;
            return;
        }
        elements.versionButton.textContent = 'v' + versions[0].version;
        elements.versionButton.setAttribute('aria-label',
            'Version ' + versions[0].version + ', show version history');

        // Une version à la fois, choisie dans la liste déroulante de
        // l'en-tête, comme la date de la fenêtre des changements.
        var SECTIONS = [
            ['added', 'Added', 'version-section--added'],
            ['changed', 'Changed', 'version-section--changed'],
            ['removed', 'Removed', 'version-section--removed'],
            ['fixed', 'Fixed', 'version-section--fixed']
        ];

        function renderVersion(index) {
            var entry = versions[index];
            clear(elements.versionDetail);
            // Date (et badge de la version courante) à droite de la liste.
            elements.versionDate.textContent = entry.date;
            elements.versionCurrent.hidden = index !== 0;
            if (entry.summary) {
                elements.versionDetail.appendChild(createElement('p', 'version-detail__summary', entry.summary));
            }
            var shown = 0;
            SECTIONS.forEach(function (section) {
                var items = Array.isArray(entry[section[0]]) ? entry[section[0]] : [];
                if (items.length === 0) {
                    return;
                }
                shown += 1;
                var block = createElement('section', 'version-section ' + section[2]);
                block.appendChild(createElement('h3', 'version-section__title', section[1]));
                var list = createElement('ul', 'version-section__list');
                items.forEach(function (text) {
                    list.appendChild(createElement('li', null, text));
                });
                block.appendChild(list);
                elements.versionDetail.appendChild(block);
            });
            if (shown === 0) {
                elements.versionDetail.appendChild(createElement('p', 'dialog__empty', 'No detailed change list for this version.'));
            }
        }

        versions.forEach(function (entry, index) {
            var option = createElement('option', null, 'v' + entry.version);
            option.value = String(index);
            elements.versionSelect.appendChild(option);
        });
        elements.versionSelect.addEventListener('change', function () {
            renderVersion(Number(elements.versionSelect.value));
        });

        elements.versionButton.addEventListener('click', function () {
            // Chaque ouverture repart de la version courante.
            elements.versionSelect.value = '0';
            renderVersion(0);
            elements.versionDialog.showModal();
        });
        setupDialogDismiss(elements.versionDialog, elements.versionClose);
    }

    function setupTheme() {
        elements.themeToggle.addEventListener('click', function () {
            var root = document.documentElement;
            var next = root.dataset.theme === 'light' ? 'dark' : 'light';
            root.dataset.theme = next;
            try {
                window.localStorage.setItem('theme', next);
            } catch (error) {
                // Stockage indisponible : le choix vaut pour cette page.
            }
        });
    }

    // --- Chargement --------------------------------------------------------

    // Voile du premier chargement : toute la page est inerte (ni clic ni
    // clavier) tant que les données ne sont pas arrivées.
    function setBooting(booting) {
        elements.boot.hidden = !booting;
        document.body.setAttribute('aria-busy', booting ? 'true' : 'false');
        ['.skip-link', '.site-header', 'main'].forEach(function (selector) {
            var element = document.querySelector(selector);
            if (element) {
                element.inert = booting;
            }
        });
    }

    function load() {
        setBooting(true);
        renderLoading();
        window.fetch(DATA_URL)
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                return response.json();
            })
            .then(function (data) {
                state.vaulted = prepareVaulted(data);
                state.categories = prepareCategories(data);
                if (state.categories.length === 0) {
                    throw new Error('empty dataset');
                }
                state.changes = prepareChanges(data);
                elements.changesCount.textContent = String(state.changes.length);
                elements.changesButton.hidden = false;
                renderChangesAlert();
                renderUpdateTime(data);
                // Avant l'index de la carte, qui réécrit Source sur certaines lignes.
                markNewRows();
                mapIndex = buildMapIndex();
                computeUpdatedNodes();
                readUrl();
                render();
                showView(state.view, true);
                setBooting(false);
            })
            .catch(function (error) {
                console.error('Error while loading data:', error);
                setBooting(false);
                renderLoadError();
            });
    }

    function init() {
        setupVersion();
        setupTheme();
        setupSaved();
        setupSettings();
        setupTracker();
        setupChanges();
        setupHistory();
        setupMap();
        readMapUrl(new URLSearchParams(window.location.search));
        if (state.view === 'map') {
            showView('map', true);
        }

        elements.search.addEventListener('input', debounce(function () {
            if (state.categories.length === 0) {
                return;
            }
            state.query = elements.search.value.trim().toLowerCase();
            resetViews();
            render();
        }, DEBOUNCE_MS));

        // Hors temporisation : la croix suit la saisie sans délai.
        elements.search.addEventListener('input', syncClearButton);
        elements.search.addEventListener('input', showSearching);
        elements.search.addEventListener('input', syncSaveButton);

        // Efface le texte de recherche et ses conditions « AND » ; la
        // catégorie choisie est conservée.
        elements.clear.addEventListener('click', function () {
            elements.search.value = '';
            setConditions([]);
            // Option « Focus the search bar after clearing it ».
            if (state.settings.clearFocus) {
                elements.search.focus();
            } else {
                // La croix disparaît avec le texte : le focus ne doit pas
                // rester sur un bouton masqué.
                elements.clear.blur();
            }
            if (state.categories.length === 0) {
                syncClearButton();
                return;
            }
            state.query = '';
            resetViews();
            render();
        });

        elements.and.addEventListener('click', function () {
            addCondition('and');
        });
        elements.or.addEventListener('click', function () {
            addCondition('or');
        });
        syncConditionButtons();

        elements.category.addEventListener('change', function () {
            state.activeCategory = elements.category.value || null;
            resetViews();
            render();
        });

        // Délégation : un seul écouteur pour tous les noms cliquables.
        elements.results.addEventListener('click', function (event) {
            var target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            // Le clic peut tomber sur le <svg> du bouton : on remonte au bouton.
            var trackButton = target.closest('[data-track-action]');
            if (trackButton) {
                handleTrackClick(trackButton);
                return;
            }
            var pin = target.closest('.cell-map');
            if (pin) {
                showOnMap(pin.getAttribute('data-show-region'), pin.getAttribute('data-show-node'));
                return;
            }
            if (target.classList.contains('cell-link')) {
                searchFor(target.textContent);
            }
        });

        // Raccourci "/" : place le curseur dans la recherche.
        document.addEventListener('keydown', function (event) {
            var target = event.target;
            var typing = target instanceof HTMLElement
                && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
            if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey
                && !elements.versionDialog.open && !elements.savedDialog.open && !elements.trackerDialog.open && !elements.settingsDialog.open) {
                event.preventDefault();
                // La page des changements garde la barre : elle la filtre.
                if (state.view !== 'changes') {
                    showView('search');
                }
                elements.search.focus();
            }
            // Échap ou Retour arrière sur la carte : comme le bouton retour
            // (Perita -> Tau -> Solar system). Pas pendant une saisie, un
            // dialogue ou avec le menu des régions ouvert.
            if ((event.key === 'Escape' || event.key === 'Backspace') && !typing && !event.defaultPrevented
                && !event.ctrlKey && !event.metaKey && !event.altKey
                && state.view === 'map' && state.map.region !== null && elements.mapRegionsMenu.hidden
                && !elements.versionDialog.open && !elements.savedDialog.open && !elements.trackerDialog.open && !elements.settingsDialog.open) {
                event.preventDefault();
                selectMapRegion(parentRegion(state.map.region));
            }
        });

        load();
    }

    init();
})();
