"""Cohérence de docs/starchart.js, la carte relevée sur les captures du jeu.

Le fichier est saisi à la main : ces tests attrapent les erreurs de relevé
(liaison vers un node inexistant, porte sans retour, planète oubliée) avant
qu'elles ne cassent la carte du site.
"""

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STARCHART = ROOT / "docs" / "starchart.js"
INDEX = ROOT / "docs" / "index.html"
DATA = ROOT / "docs" / "data" / "data.json"

SYSTEM = "System"
KINDS = {"mission", "junction", "hub"}
SCREEN = (1920, 1080)   # taille des captures dont viennent les coordonnées


def load_regions(text):
    match = re.search(r"window\.STARCHART\s*=\s*(\{.*\});\s*$", text, re.S)
    if not match:
        raise ValueError("window.STARCHART assignment not found")
    return json.loads(match.group(1))["regions"]


class StarchartFileTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.regions = load_regions(STARCHART.read_text(encoding="utf-8"))
        cls.planets = {r: v for r, v in cls.regions.items() if r != SYSTEM}

    def test_loader_rejects_a_file_without_assignment(self):
        with self.assertRaises(ValueError):
            load_regions("var other = {};")

    def test_script_is_loaded_before_the_main_script(self):
        html = INDEX.read_text(encoding="utf-8")
        # Adresses suivies de « ?v=<version> » (voir test_version_consistency).
        self.assertRegex(html, r'<script src="starchart\.js(\?v=[\d.]+)?"></script>')
        self.assertLess(html.index('src="starchart.js'), html.index('src="script.js'))

    def test_nodes_are_well_formed(self):
        for region, data in self.regions.items():
            names = [node[0] for node in data["nodes"]]
            self.assertEqual(len(names), len(set(names)), f"duplicate node in {region}")
            for node in data["nodes"]:
                # 5e champ facultatif : côté du nom d'une mission.
                self.assertIn(len(node), (4, 5), f"{region}: bad node {node}")
                name, kind, x, y = node[:4]
                if len(node) == 5:
                    self.assertEqual(kind, "mission", f"{region}/{name}: label side on a {kind}")
                    self.assertIn(node[4], ("left", "above", "below"), f"{region}/{name}: bad label side")
                # Une vue système (System, Railjack) montre des planètes, et
                # Railjack aussi un hub (Dry Dock).
                system = region == SYSTEM or data.get("system")
                expected = {"planet"} if region == SYSTEM else {"planet", "hub", "body"} if system else KINDS
                self.assertIn(kind, expected, f"{region}/{name}")
                self.assertTrue(name.strip() == name and name, f"{region}: bad name {name!r}")
                self.assertTrue(0 <= x <= SCREEN[0] and 0 <= y <= SCREEN[1], f"{region}/{name} off screen")

    def test_links_join_two_distinct_nodes_of_the_region(self):
        for region, data in self.regions.items():
            names = {node[0] for node in data["nodes"]}
            seen = set()
            for a, b in data["links"]:
                self.assertIn(a, names, f"{region}: link to unknown {a}")
                self.assertIn(b, names, f"{region}: link to unknown {b}")
                self.assertNotEqual(a, b, f"{region}: self link on {a}")
                pair = frozenset((a, b))
                self.assertNotIn(pair, seen, f"{region}: duplicate link {a} - {b}")
                seen.add(pair)

    def test_every_gate_is_linked(self):
        # Une porte sans liaison est inutilisable sur la carte du jeu.
        for region, data in self.planets.items():
            linked = {name for link in data["links"] for name in link}
            for name, kind, _x, _y, *_ in data["nodes"]:
                if kind == "junction":
                    self.assertIn(name, linked, f"{region}: gate to {name} is not linked")

    def test_roads_are_polylines_on_screen(self):
        found = False
        for region, data in self.planets.items():
            for road in data.get("roads", []):
                found = True
                self.assertGreaterEqual(len(road), 2, f"{region}: road with one point")
                for x, y in road:
                    self.assertTrue(0 <= x <= SCREEN[0] and 0 <= y <= SCREEN[1], f"{region}: road off screen")
        self.assertTrue(found, "no road to check")

    def test_hulls_are_polygons_on_screen(self):
        hulls = {r: v["hull"] for r, v in self.planets.items() if "hull" in v}
        self.assertIn("Zariman", hulls, "no hull to check")
        for region, hull in hulls.items():
            self.assertGreaterEqual(len(hull), 3, f"{region}: hull is not a polygon")
            for x, y in hull:
                self.assertTrue(0 <= x <= SCREEN[0] and 0 <= y <= SCREEN[1], f"{region}: hull off screen")

    def test_ring_missions_sit_on_the_ring_inside_the_sphere(self):
        # « ring » : les arcs entre missions suivent ce cercle ; une mission
        # hors du cercle casserait le tracé.
        rings = {r: v for r, v in self.planets.items() if "ring" in v}
        self.assertIn("Perita", rings, "no ring to check")
        for region, data in rings.items():
            x0, y0, radius = data["planet"]
            self.assertLess(data["ring"], radius, f"{region}: ring outside the sphere")
            for name, kind, x, y, *_ in data["nodes"]:
                if kind == "mission":
                    distance = ((x - x0) ** 2 + (y - y0) ** 2) ** 0.5
                    self.assertAlmostEqual(distance, data["ring"], delta=1.5, msg=f"{region}/{name} off the ring")

    def test_cards_gather_existing_sources(self):
        # « cards » : chaque préfixe doit retrouver au moins une source des
        # données, sinon la carte s'afficherait vide.
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        sources = {str(r.get("Source", "")).lower() for c in data_file.values()
                   if isinstance(c, list) for r in c if isinstance(r, dict)}
        cards = {r: v["cards"] for r, v in self.planets.items() if "cards" in v}
        self.assertEqual(list(cards.get("Duviri", {})), ["Isleweaver", "The Circuit", "Full Experience"])
        self.assertEqual(list(cards.get("Descendia", {})), ["Rewards", "Infernum 6 and 13", "Infernum 20", "Roathe"])
        # « cardThemes » : chaque thème vise une carte existante, avec un nom
        # de classe CSS valide.
        css = (Path(__file__).resolve().parent.parent / "docs" / "styles.css").read_text(encoding="utf-8")
        for region, data in self.planets.items():
            for card, theme in data.get("cardThemes", {}).items():
                self.assertIn(card, data.get("cards", {}), f"{region}: theme for unknown card {card}")
                self.assertRegex(theme, r"^[a-z0-9-]+$", f"{region}/{card}: bad theme {theme}")
                # Un thème sans règle CSS laisserait la carte sans thème.
                self.assertIn(f".map-cardnode--{theme} ", css, f"{region}/{card}: no CSS for theme {theme}")
        self.assertEqual(self.planets["Duviri"].get("cardThemes"),
                         {"Isleweaver": "isleweaver", "The Circuit": "duviri", "Full Experience": "duviri"})
        self.assertEqual(set(self.planets["Descendia"].get("cardThemes", {}).values()), {"descendia"})
        self.assertEqual(set(self.planets["Descendia"]["cardThemes"]), set(cards["Descendia"]))
        # « noRotation » ne doit masquer aucune rotation réelle.
        for region, data in self.planets.items():
            if not data.get("noRotation"):
                continue
            prefixes = [p.lower() for group in data.get("cards", {}).values() for p in group]
            rotations = {str(r.get("Rotation")) for c in data_file.values() if isinstance(c, list)
                         for r in c if isinstance(r, dict)
                         and any(str(r.get("Source", "")).lower().startswith(p) for p in prefixes)}
            self.assertTrue(rotations, f"{region}: no row to check")
            self.assertEqual(rotations, {"no_rotation"}, f"{region}: hides real rotations")
        for region, groups in cards.items():
            self.assertEqual(self.planets[region]["nodes"], [], f"{region}: cards and nodes together")
            for card, prefixes in groups.items():
                self.assertTrue(prefixes, f"{region}/{card}: no source")
                for prefix in prefixes:
                    self.assertTrue(any(s.startswith(prefix.lower()) for s in sources),
                                    f"{region}/{card}: no source starts with {prefix!r}")

    def test_system_planet_labels_do_not_overlap(self):
        # Le compteur « 13 MISSIONS » (≈ 130 px) est centré sous chaque
        # planète : deux planètes sur la même ligne doivent laisser la place
        # à deux compteurs côte à côte (Earth et Lua se chevauchaient).
        for region, data in self.regions.items():
            planets = [n for n in data["nodes"] if n[1] == "planet"]
            for i, (a, _k, ax, ay) in enumerate(planets):
                for b, _k2, bx, by in planets[i + 1:]:
                    if abs(ay - by) < 24:
                        self.assertGreaterEqual(abs(ax - bx), 140, f"{region}: {a} and {b} labels overlap")

    def test_progression_orders_every_system_link_once(self):
        # « progression » donne le sens des flèches de la vue système : une
        # entrée par liaison tracée (paire de portes), dans un seul sens.
        pairs = set()
        for region, data in self.planets.items():
            for name, kind, _x, _y, *_ in data["nodes"]:
                if kind == "junction" and name in self.planets:
                    pairs.add(frozenset((region, name)))
        progression = self.regions[SYSTEM].get("progression", [])
        ordered = [frozenset(pair) for pair in progression]
        self.assertEqual(len(ordered), len(set(ordered)), "a link is ordered twice")
        self.assertEqual(set(ordered), pairs)
        for source, target in progression:
            self.assertNotEqual(source, "Void", "the Void is a destination")
        # Le jeu commence sur Mercury.
        self.assertIn(["Mercury", "Venus"], progression)
        self.assertIn(["Venus", "Earth"], progression)
        # « twoWay » : chaque liaison à double sens existe, une seule fois.
        two_way = [frozenset(pair) for pair in self.regions[SYSTEM].get("twoWay", [])]
        self.assertEqual(len(two_way), len(set(two_way)), "a two-way link is listed twice")
        for pair in two_way:
            self.assertIn(pair, pairs, f"two-way link {sorted(pair)} does not exist")

    def test_planet_spheres_are_on_screen(self):
        for region, data in self.planets.items():
            if "planet" not in data:
                continue
            x, y, radius = data["planet"]
            self.assertTrue(0 <= x <= SCREEN[0] and 0 <= y <= SCREEN[1], f"{region}: sphere off screen")
            self.assertTrue(50 <= radius <= SCREEN[1] / 2, f"{region}: odd sphere radius {radius}")

    def test_solar_system_lists_exactly_the_charted_regions(self):
        # Les régions marquées « offchart » s'ouvrent par le menu « + ».
        system = {node[0] for node in self.regions[SYSTEM]["nodes"]}
        onchart = {r for r, v in self.planets.items() if not v.get("offchart")}
        self.assertEqual(system, onchart)

    def test_parent_lists_its_child_as_a_planet(self):
        # Le bouton retour d'une région Proxima ramène à Railjack : le parent
        # doit exister et dessiner la région parmi ses planètes.
        children = {r: v["parent"] for r, v in self.planets.items() if "parent" in v}
        self.assertTrue(children, "no region with a parent to check")
        for region, parent in children.items():
            self.assertTrue(parent in self.planets, f"{region}: unknown parent {parent}")
            self.assertTrue(self.planets[parent].get("system"), f"{parent} is not a system view")
            listed = {n[0] for n in self.planets[parent]["nodes"] if n[1] == "planet"}
            self.assertIn(region, listed, f"{parent} does not show {region}")
        # Et chaque planète d'une vue système hors System a sa carte.
        for region, data in self.planets.items():
            if data.get("system"):
                for name, kind, _x, _y, *_ in data["nodes"]:
                    if kind == "planet":
                        self.assertEqual(children.get(name), region, f"{region}/{name} has no map with this parent")

    def test_descendia_cards_split_every_table_exactly_once(self):
        # Une carte par catégorie de loot : chaque table « The Descendia: »
        # des données tombe dans une carte et une seule (ni perdue, ni en
        # double), et chaque carte reçoit au moins une table.
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        sources = {str(r.get("Source", "")) for c in data_file.values()
                   if isinstance(c, list) for r in c if isinstance(r, dict)}
        tables = sorted(s for s in sources if s.lower().startswith("the descendia:"))
        self.assertGreater(len(tables), 1, "no Descendia table to check")
        cards = self.planets["Descendia"]["cards"]
        used = {card: 0 for card in cards}
        for table in tables:
            hits = [card for card, prefixes in cards.items()
                    if any(table.lower().startswith(p.lower()) for p in prefixes)]
            self.assertEqual(len(hits), 1, f"{table} lands in {hits}")
            used[hits[0]] += 1
        for card, count in used.items():
            self.assertGreater(count, 0, f"Descendia/{card} gets no table")

    def test_every_region_with_missions_exists_in_the_drop_tables(self):
        # Les tables officielles peuvent renommer une région (Eris est
        # devenue « Eris Mortem » le 2026-12-09) : tous les nodes de la
        # région perdent alors leurs tables sans qu'aucun autre test échoue.
        # Chaque région à missions doit exister dans Missions sous son nom
        # ou celui de sa « source ».
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        known = {re.sub(r"^Event: ", "", str(r.get("Source", ""))).partition("/")[0].lower()
                 for r in data_file["Missions:"]}
        checked = 0
        for region, data in self.planets.items():
            if data.get("upcoming") or data.get("system") or data.get("cards") or data.get("places"):
                continue
            missions = [n for n in data["nodes"] if n[1] == "mission"]
            if not missions or all(n[0] in data.get("tables", {}) or n[0] in data.get("bounties", {}) for n in missions):
                continue
            checked += 1
            name = data.get("source", region).lower()
            self.assertIn(name, known, f"{region}: no « {name}/… » source in Missions")
        self.assertGreater(checked, 10, "too few regions checked")

    def test_offchart_missions_match_a_drop_table(self):
        # Une région hors carte n'a que ses noms pour retrouver ses tables :
        # chaque mission doit correspondre à une source « Région/Nom (Type) ».
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        rows = data_file["Missions:"]
        # Toutes les sources de toutes les catégories, pour les tables hors
        # Missions (Faceoff, dans Dynamic Location Rewards).
        all_sources = {str(r.get("Source", "")).lower() for c in data_file.values()
                       if isinstance(c, list) for r in c if isinstance(r, dict)}
        sources = set()
        for row in rows:
            region, _, rest = row["Source"].partition("/")
            node = re.sub(r"\s*\([^)]*\)\s*$", "", re.sub(r" Extra$", "", rest))
            sources.add((region.lower(), node.lower()))
        # Une région pas encore sortie (Tau) n'a pas de table : voir
        # test_upcoming_regions_are_dated_and_unknown_names_are_placeholders.
        offchart = {r: v for r, v in self.planets.items() if v.get("offchart") and "upcoming" not in v}
        self.assertTrue(offchart, "no offchart region to check")
        for region, data in offchart.items():
            source = data.get("source", region).lower()
            missions = [n[0] for n in data["nodes"] if n[1] == "mission"]
            matched = [n for n in missions if (source, n.lower()) in sources]
            # "bounties" : la catégorie est vérifiée par
            # test_bounties_link_a_clickable_node_to_an_existing_category.
            matched += [n for n in missions if n in data.get("bounties", {})]
            # "tables" : chaque lieu existe sur la carte et chaque table citée
            # existe dans les données de la région.
            for place, tables in data.get("tables", {}).items():
                self.assertIn(place, missions, f"{region}: tables for unknown place {place}")
                for table in tables:
                    key = table.lower()
                    known = (source, key) in sources or any(
                        src == key or src.startswith(key + " (") for src in all_sources)
                    self.assertTrue(known, f"{region}/{place}: unknown table {table}")
                    matched.append(place)
            if data.get("places"):
                # Nodes nommés d'après des lieux (Höllvania) : les missions y
                # tournent, seul un lieu porte sa propre table.
                self.assertTrue(matched, f"{region}: no place matches a drop table")
            else:
                for name in missions:
                    self.assertTrue(name in matched, f"{region}/{name} has no drop table")

    def test_bounties_link_a_clickable_node_to_an_existing_category(self):
        # « bounties » : le monde ouvert doit être un node cliquable de sa
        # région et la catégorie doit exister dans les données, sinon le node
        # s'afficherait sans table.
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        categories = {name.rstrip(":") for name in data_file}
        expected = {
            ("Earth", "Plains of Eidolon"): "Cetus Bounty Rewards",
            ("Venus", "Orb Vallis"): "Orb Vallis Bounty Rewards",
            ("Deimos", "Cambion Drift"): "Cambion Drift Bounty Rewards",
            # Primes des Hex, données au centre commercial de Höllvania.
            ("Höllvania", "Höllvania Central Mall"): "Hex Bounty Rewards",
            # Les trois hubs de Fornax se partagent les primes de Tau Fornax.
            ("Fornax", "Lastbloom Lounge"): "Tau Fornax Bounty Rewards",
            ("Fornax", "Manifold 90-BF"): "Tau Fornax Bounty Rewards",
            ("Fornax", "Elder Rustgarden"): "Tau Fornax Bounty Rewards",
        }
        found = {}
        for region, data in self.planets.items():
            kinds = {n[0]: n[1] for n in data["nodes"]}
            for place, link in data.get("bounties", {}).items():
                category = link[0] if isinstance(link, list) else link
                self.assertEqual(kinds.get(place), "mission", f"{region}/{place} is not clickable")
                self.assertIn(category, categories, f"{region}/{place}: unknown category {category}")
                self.assertTrue(data_file[category + ":"], f"{category} has no row")
                found[(region, place)] = category
        self.assertEqual(found, expected)
        # Une catégorie n'est rattachée qu'à une seule région (plusieurs de
        # ses lieux peuvent la partager : les hubs de Fornax).
        regions_of = {}
        for (region, _place), category in found.items():
            regions_of.setdefault(category, set()).add(region)
        for category, regions in regions_of.items():
            self.assertEqual(len(regions), 1, f"{category} linked from {sorted(regions)}")

    def test_fornax_bounties_go_to_their_own_hub(self):
        # Chaque prime de Tau Fornax va à un seul hub, celui de son lieu :
        # Docks à Manifold 90-BF, Junkyard à Elder Rustgarden, Casino à
        # Lastbloom Lounge. Une prime sans hub ou dans deux hubs échoue.
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        sources = {row["Source"] for row in data_file["Tau Fornax Bounty Rewards:"]}
        bounties = self.planets["Fornax"]["bounties"]
        expected = {"Manifold 90-BF": "docks", "Elder Rustgarden": "junkyard", "Lastbloom Lounge": "casino"}
        owner = {}
        for place, link in bounties.items():
            self.assertIsInstance(link, list, f"Fornax/{place} must filter its bounties")
            self.assertEqual(link[1].lower(), expected[place])
            matched = {s for s in sources if link[1].lower() in s.lower()}
            self.assertTrue(matched, f"Fornax/{place} gets no bounty")
            for source in matched:
                self.assertNotIn(source, owner, f"{source} shown in two hubs")
                owner[source] = place
        self.assertEqual(set(owner), sources, "a Fornax bounty has no hub")

    def test_fornax_event_tables_find_their_mission(self):
        # Les missions de Fornax portent le nom de leur type : chaque table
        # « Event: Fornax/A To B (Type) » s'affiche aussi sur la mission
        # Type de Fornax (en plus d'Events). Un type sans mission la perdrait.
        data_file = json.loads(DATA.read_text(encoding="utf-8"))
        missions = {n[0] for n in self.planets["Fornax"]["nodes"] if n[1] == "mission"}
        events = {}
        for row in data_file["Missions:"]:
            if row["Source"].startswith("Event: Fornax/"):
                events[row["Source"]] = row["Mission Type"]
        self.assertTrue(events, "no Fornax event table in the data")
        for source, mission_type in events.items():
            self.assertTrue(source.endswith(f"({mission_type})"), source)
            self.assertIn(mission_type, missions, f"{source}: no Fornax mission {mission_type}")

    def test_settlements_are_not_clickable(self):
        # Hubs et lieux sans table propre : un clic n'y montrerait rien.
        settlements = {
            "Earth": ["Cetus", "Iron Wake", "E Prime", "Yuvan Peak"],
            "Venus": ["Fortuna"],
            "Deimos": ["Necralisk", "Sanctum Anatomica"],
        }
        for region, names in settlements.items():
            kinds = {n[0]: n[1] for n in self.planets[region]["nodes"]}
            for name in names:
                self.assertEqual(kinds.get(name), "hub", f"{region}/{name} should be a hub")

    def test_upcoming_regions_are_dated_and_unknown_names_are_placeholders(self):
        # « upcoming » exempte une région du contrôle des tables : il doit
        # rester une vraie date, et les noms inconnus « ??? » n'existent que
        # dans ces régions (sinon un node sans table passerait inaperçu).
        upcoming = {r: v for r, v in self.planets.items() if "upcoming" in v}
        self.assertEqual(set(upcoming), {"Tau"})
        for region, data in upcoming.items():
            self.assertRegex(data["upcoming"], r"^\d{4}-\d{2}-\d{2}$", f"{region}: bad date")
            parent = data.get("parent")
            if parent is not None:
                self.assertIn("upcoming", self.planets[parent], f"{region}: released parent {parent}")
        for region, data in self.planets.items():
            for name, *_rest in data["nodes"]:
                if name.startswith("???"):
                    self.assertIn("upcoming", data, f"{region}/{name}: placeholder outside an upcoming region")
                    self.assertRegex(name, r"^\?\?\?( #\d+)?$", f"{region}: bad placeholder {name}")

    def test_system_suns_are_on_screen(self):
        found = False
        for region, data in self.regions.items():
            for x, y, radius in data.get("suns", []):
                found = True
                self.assertTrue(data.get("system"), f"{region}: sun outside a system view")
                self.assertTrue(0 <= x <= SCREEN[0] and 0 <= y <= SCREEN[1], f"{region}: sun off screen")
                self.assertGreater(radius, 0, f"{region}: sun without size")
        self.assertTrue(found, "no sun to check")

    def test_bodies_are_unnamed_and_only_in_system_views(self):
        # Une planète décorative n'a ni carte ni nom : « ??? #n », dans une
        # vue système.
        for region, data in self.planets.items():
            for name, kind, _x, _y, *_ in data["nodes"]:
                if kind == "body":
                    self.assertTrue(data.get("system"), f"{region}/{name}: body outside a system view")
                    self.assertNotIn(name, self.planets, f"{region}/{name}: body with a map")
                    self.assertTrue(name.startswith("???"), f"{region}/{name}: named body")

    def test_gates_lead_to_a_region_that_has_the_return_gate(self):
        for region, data in self.planets.items():
            for name, kind, _x, _y, *_ in data["nodes"]:
                if kind != "junction":
                    continue
                self.assertIn(name, self.planets, f"{region}: gate to unknown region {name}")
                back = {n[0] for n in self.planets[name]["nodes"] if n[1] == "junction"}
                self.assertIn(region, back, f"{name} has no gate back to {region}")


if __name__ == "__main__":
    unittest.main()
