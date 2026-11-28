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
        self.assertIn('<script src="starchart.js"></script>', html)
        self.assertLess(html.index('src="starchart.js"'), html.index('src="script.js"'))

    def test_nodes_are_well_formed(self):
        for region, data in self.regions.items():
            names = [node[0] for node in data["nodes"]]
            self.assertEqual(len(names), len(set(names)), f"duplicate node in {region}")
            for name, kind, x, y in data["nodes"]:
                # Une vue système (System, Railjack) montre des planètes, et
                # Railjack aussi un hub (Dry Dock).
                system = region == SYSTEM or data.get("system")
                expected = {"planet"} if region == SYSTEM else {"planet", "hub"} if system else KINDS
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
            for name, kind, _x, _y in data["nodes"]:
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
                for name, kind, _x, _y in data["nodes"]:
                    if kind == "planet":
                        self.assertEqual(children.get(name), region, f"{region}/{name} has no map with this parent")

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
        offchart = {r: v for r, v in self.planets.items() if v.get("offchart")}
        self.assertTrue(offchart, "no offchart region to check")
        for region, data in offchart.items():
            source = data.get("source", region).lower()
            missions = [n[0] for n in data["nodes"] if n[1] == "mission"]
            matched = [n for n in missions if (source, n.lower()) in sources]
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

    def test_gates_lead_to_a_region_that_has_the_return_gate(self):
        for region, data in self.planets.items():
            for name, kind, _x, _y in data["nodes"]:
                if kind != "junction":
                    continue
                self.assertIn(name, self.planets, f"{region}: gate to unknown region {name}")
                back = {n[0] for n in self.planets[name]["nodes"] if n[1] == "junction"}
                self.assertIn(region, back, f"{name} has no gate back to {region}")


if __name__ == "__main__":
    unittest.main()
