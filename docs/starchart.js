// Star Chart drawn from in-game screenshots (1920x1080, taken on 2026-11-28).
// Coordinates are screen pixels of each planet view. Node kinds:
//   mission  : a node of the Star Chart, linked to its drop tables by name
//   junction : the gate to another region, named after that region
//   hub      : a relay or settlement without its own drop table, not clickable
//   planet   : an entry of the solar system view
//   body     : a planet drawn in a system view, without name nor map (Tau)
// "planet" (optional) is the sphere drawn behind a planet view: [x, y, radius].
// Links join two names of the same region; a junction is named after its target.
// "offchart": true marks a region drawn here but reached from the "+" menu
// instead of the solar system view (Höllvania, from the NavNow screen).
// "roads" (optional) are polylines drawn behind the nodes, like the orbits
// of the solar system view (the streets of Höllvania).
// "places": true marks nodes named after places rather than drop tables (the
// districts of Höllvania). "tables" gives the drop tables played in each place,
// by their name in the official tables: {"Rhu Manor": ["Exterminate: Techrot"], "Verhvod District": ["Faceoff: Squad VS Squad"], "Lower Verhvod": ["Faceoff: Single Squad"]}.
// "bounties" links an open world to a bounty category of the official tables,
// by its name without the trailing colon: {"Orb Vallis": "Orb Vallis Bounty Rewards"}.
// A place that gets only some bounties of the category gives [category, text]:
// only the bounties whose name holds the text (case ignored) are shown there,
// {"Elder Rustgarden": ["Tau Fornax Bounty Rewards", "Junkyard"]}.
// The node must be a "mission" to be clickable; its settlement stays a "hub".
// "hull" (optional) is the outline of a ship drawn behind the nodes instead of
// a sphere, as a polygon of [x, y] points (the Zariman).
// "upcoming" (a date) marks content not released yet (Tau): its nodes have no
// drop table so far. Unknown names are "???", made unique with " #n", a suffix
// the site hides. "suns" ([x, y, radius] each) replaces the sun of a system
// view; the orbits turn around the first one.
// "ring" (a radius) is a circle centred on the sphere where the missions sit:
// links between two missions follow it as arcs, links to a hub stay straight
// (Perita).
// "cards" replaces the missions of a region with cards, in this order; each
// card lists the prefixes of the sources it gathers, in any category:
// {"The Circuit": ["Duviri/Endless: Tier ", "Duviri/The Circuit"]} (Duviri).
// A mission node may take a 5th field placing its name "left", "above" or
// "below" the diamond instead of on its right (Fornax, where names are long).
// "cardThemes" gives one card its own look: {"Isleweaver": "isleweaver"}
// adds the class map-cardnode--isleweaver (styles.css).
// "noRotation": true hides the Rotation column of the card tables of a region
// whose sources have no rotation (Descendia).
// "progression" (System only) orders each gate link of the solar system view
// as [from, to], from Mercury (the start of the game) outwards, the Void as a
// destination: the view draws an arrow towards "to". Deduced from the gates,
// editable by hand. "twoWay" lists the links, as [a, b], that also go back:
// they get an arrow at both ends.
// "centered": true frames the view symmetrically around its sphere or hull.
// "system": true draws a region like the solar system view (Railjack).
// "parent" is the region the back button returns to (a Proxima -> Railjack).
// "source" is the region of the drop tables when it differs from the name:
// the nodes of "Earth Proxima" are listed as "Earth/Bendar Cluster".
window.STARCHART = {
    "regions": {
        "System": {
            "nodes": [
                ["Sedna", "planet", 960, 140],
                ["Phobos", "planet", 1240, 280],
                ["Ceres", "planet", 778, 315],
                ["Zariman", "planet", 240, 385],
                ["Mars", "planet", 1158, 365],
                ["Eris Mortem", "planet", 1415, 350],
                ["Deimos", "planet", 1035, 405],
                ["Jupiter", "planet", 582, 535],
                ["Void", "planet", 250, 545],
                ["Europa", "planet", 435, 540],
                ["Earth", "planet", 1190, 540],
                ["Lua", "planet", 1335, 540],
                ["Pluto", "planet", 1600, 535],
                ["Mercury", "planet", 848, 638],
                ["Venus", "planet", 1045, 718],
                ["Kuva Fortress", "planet", 545, 350],
                ["Saturn", "planet", 690, 800],
                ["Neptune", "planet", 1395, 840],
                ["Uranus", "planet", 955, 920]
            ],
            "progression": [
                ["Mercury", "Venus"],
                ["Venus", "Earth"],
                ["Earth", "Lua"],
                ["Earth", "Mars"],
                ["Mars", "Ceres"],
                ["Mars", "Deimos"],
                ["Mars", "Phobos"],
                ["Deimos", "Jupiter"],
                ["Phobos", "Void"],
                ["Jupiter", "Europa"],
                ["Jupiter", "Saturn"],
                ["Europa", "Void"],
                ["Saturn", "Uranus"],
                ["Uranus", "Neptune"],
                ["Neptune", "Pluto"],
                ["Neptune", "Void"],
                ["Pluto", "Eris Mortem"],
                ["Eris Mortem", "Sedna"],
                ["Sedna", "Void"]
            ],
            "twoWay": [],
            "links": [

            ]
        },
        "Zariman": {
            "hull": [[821,195], [883,200], [950,235], [1012,295], [1055,360], [1077,425], [1065,490], [1098,515], [1106,600], [1065,640], [1074,690], [1055,760], [1012,825], [950,872], [888,900], [831,905], [783,880], [754,820], [737,720], [728,600], [731,480], [745,360], [772,262], [800,212]],
            "nodes": [
                ["Everview Arc", "mission", 874, 323],
                ["Tuvul Commons", "mission", 758, 439],
                ["Halako Perimeter", "mission", 970, 490],
                ["Chrysalith", "hub", 829, 587],
                ["Dormizone", "hub", 858, 667],
                ["The Greenway", "mission", 763, 722],
                ["Oro Works", "mission", 876, 834]
            ],
            "links": [
                ["Chrysalith", "Everview Arc"],
                ["Chrysalith", "Tuvul Commons"],
                ["Chrysalith", "Halako Perimeter"],
                ["Chrysalith", "The Greenway"],
                ["Chrysalith", "Oro Works"],
                ["Chrysalith", "Dormizone"]
            ]
        },
        "Void": {
            "nodes": [
                ["Aten", "mission", 357, 270],
                ["Sedna", "junction", 537, 318],
                ["Marduk", "mission", 411, 428],
                ["Mithra", "mission", 556, 480],
                ["Mot", "mission", 631, 572],
                ["Belenus", "mission", 525, 643],
                ["Oxomoco", "mission", 397, 728],
                ["Ukko", "mission", 693, 767],
                ["Neptune", "junction", 862, 872],
                ["Taranis", "mission", 760, 428],
                ["Hepit", "mission", 923, 406],
                ["Teshub", "mission", 964, 256],
                ["Phobos", "junction", 1126, 258],
                ["Europa", "junction", 1174, 496],
                ["Tiwaz", "mission", 1145, 614],
                ["Ani", "mission", 858, 677],
                ["Stribog", "mission", 1215, 750]
            ],
            "links": [
                ["Aten", "Sedna"],
                ["Aten", "Marduk"],
                ["Marduk", "Mithra"],
                ["Mithra", "Mot"],
                ["Mot", "Belenus"],
                ["Belenus", "Oxomoco"],
                ["Oxomoco", "Ukko"],
                ["Ukko", "Neptune"],
                ["Taranis", "Hepit"],
                ["Hepit", "Teshub"],
                ["Teshub", "Phobos"],
                ["Europa", "Tiwaz"],
                ["Tiwaz", "Stribog"],
                ["Stribog", "Ani"]
            ]
        },
        "Europa": {
            "planet": [720, 555, 300],
            "nodes": [
                ["Armaros", "mission", 527, 235],
                ["Naamah", "mission", 729, 290],
                ["Kokabiel", "mission", 913, 373],
                ["Cholistan", "mission", 513, 391],
                ["Abaddon", "mission", 754, 394],
                ["Larzac", "mission", 642, 464],
                ["Valac", "mission", 1132, 402],
                ["Baal", "mission", 457, 577],
                ["Void", "junction", 237, 600],
                ["Orias", "mission", 994, 562],
                ["Valefor", "mission", 866, 590],
                ["Jupiter", "junction", 1146, 555],
                ["Paimon", "mission", 580, 648],
                ["Icefields of Riddah", "mission", 751, 638],
                ["Morax", "mission", 914, 734],
                ["Sorath", "mission", 591, 780],
                ["Ose", "mission", 757, 826]
            ],
            "links": [
                ["Armaros", "Naamah"],
                ["Naamah", "Kokabiel"],
                ["Kokabiel", "Abaddon"],
                ["Abaddon", "Larzac"],
                ["Kokabiel", "Valefor"],
                ["Valefor", "Morax"],
                ["Morax", "Jupiter"],
                ["Valac", "Orias"],
                ["Orias", "Morax"],
                ["Cholistan", "Baal"],
                ["Baal", "Ose"],
                ["Ose", "Morax"],
                ["Baal", "Void"],
                ["Paimon", "Sorath"],
                ["Sorath", "Ose"]
            ]
        },
        "Jupiter": {
            "planet": [765, 510, 360],
            "nodes": [
                ["Carme", "mission", 621, 214],
                ["Metis", "mission", 961, 237],
                ["Ananke", "mission", 723, 324],
                ["Deimos", "junction", 1180, 310],
                ["Cameria", "mission", 919, 412],
                ["Callisto", "mission", 794, 450],
                ["Carpo", "mission", 442, 441],
                ["Elara", "mission", 1099, 447],
                ["Europa", "junction", 272, 531],
                ["Amalthea", "mission", 652, 542],
                ["The Ropalolyst", "mission", 914, 568],
                ["Adrastea", "mission", 1214, 607],
                ["Sinai", "mission", 728, 635],
                ["Thebe", "mission", 506, 703],
                ["Ganymede", "mission", 871, 709],
                ["Io", "mission", 966, 782],
                ["Themisto", "mission", 719, 816],
                ["Galilea", "mission", 404, 845],
                ["Saturn", "junction", 807, 958]
            ],
            "links": [
                ["Europa", "Carpo"],
                ["Carpo", "Carme"],
                ["Carme", "Metis"],
                ["Metis", "Elara"],
                ["Elara", "Deimos"],
                ["Elara", "Adrastea"],
                ["Adrastea", "Io"],
                ["Io", "Themisto"],
                ["Themisto", "Saturn"],
                ["Ananke", "Metis"],
                ["Ananke", "Callisto"],
                ["Callisto", "Cameria"],
                ["Ananke", "Amalthea"],
                ["Amalthea", "Sinai"],
                ["Amalthea", "Thebe"],
                ["Thebe", "Galilea"],
                ["Carpo", "Thebe"],
                ["Thebe", "Themisto"],
                ["Themisto", "Ganymede"],
                ["Ganymede", "The Ropalolyst"]
            ]
        },
        "Saturn": {
            "planet": [785, 595, 280],
            "nodes": [
                ["Jupiter", "junction", 511, 293],
                ["Cassini", "mission", 942, 312],
                ["Dione", "mission", 516, 422],
                ["Anthe", "mission", 351, 496],
                ["Numa", "mission", 1105, 478],
                ["Pandora", "mission", 1297, 459],
                ["Caracol", "mission", 1405, 533],
                ["Rhea", "mission", 186, 571],
                ["Enceladus", "mission", 1246, 595],
                ["Titan", "mission", 1411, 637],
                ["Telesto", "mission", 418, 630],
                ["Piscinas", "mission", 149, 672],
                ["Calypso", "mission", 256, 751],
                ["Helene", "mission", 1150, 737],
                ["Keeler", "mission", 504, 797],
                ["Tethys", "mission", 872, 802],
                ["Uranus", "junction", 1117, 930]
            ],
            "links": [
                ["Jupiter", "Cassini"],
                ["Cassini", "Numa"],
                ["Numa", "Enceladus"],
                ["Enceladus", "Titan"],
                ["Numa", "Pandora"],
                ["Enceladus", "Caracol"],
                ["Jupiter", "Dione"],
                ["Dione", "Anthe"],
                ["Anthe", "Rhea"],
                ["Rhea", "Piscinas"],
                ["Piscinas", "Calypso"],
                ["Calypso", "Keeler"],
                ["Keeler", "Tethys"],
                ["Tethys", "Helene"],
                ["Helene", "Enceladus"],
                ["Dione", "Telesto"],
                ["Telesto", "Tethys"],
                ["Tethys", "Uranus"]
            ]
        },
        "Ceres": {
            "planet": [690, 565, 270],
            "nodes": [
                ["Thon", "mission", 857, 275],
                ["Draco", "mission", 361, 335],
                ["Kiste", "mission", 688, 330],
                ["Cinxia", "mission", 865, 397],
                ["Ker", "mission", 490, 425],
                ["Mars", "junction", 1030, 453],
                ["Nuovo", "mission", 732, 506],
                ["Pallas", "mission", 935, 537],
                ["Exta", "mission", 561, 556],
                ["Bode", "mission", 908, 650],
                ["Ludi", "mission", 471, 668],
                ["Seimeni", "mission", 709, 698],
                ["Casta", "mission", 820, 761],
                ["Lex", "mission", 647, 791],
                ["Gabii", "mission", 581, 881]
            ],
            "links": [
                ["Thon", "Kiste"],
                ["Kiste", "Cinxia"],
                ["Cinxia", "Pallas"],
                ["Pallas", "Bode"],
                ["Bode", "Casta"],
                ["Casta", "Lex"],
                ["Lex", "Ludi"],
                ["Ludi", "Ker"],
                ["Ker", "Kiste"],
                ["Draco", "Ker"],
                ["Pallas", "Mars"],
                ["Ludi", "Exta"],
                ["Exta", "Nuovo"],
                ["Nuovo", "Cinxia"],
                ["Nuovo", "Bode"],
                ["Seimeni", "Casta"],
                ["Lex", "Gabii"]
            ]
        },
        "Mercury": {
            "planet": [670, 585, 350],
            "nodes": [
                ["Tolstoj", "mission", 480, 170],
                ["Apollodorus", "mission", 862, 197],
                ["Odin", "mission", 278, 253],
                ["Lares", "mission", 1054, 333],
                ["Suisei", "mission", 282, 405],
                ["Boethius", "mission", 937, 486],
                ["Terminus", "mission", 1101, 550],
                ["Elion", "mission", 428, 593],
                ["M Prime", "mission", 864, 716],
                ["Caloris", "mission", 577, 848],
                ["Pantheon", "mission", 920, 921],
                ["Venus", "junction", 1081, 945]
            ],
            "links": [
                ["Tolstoj", "Suisei"],
                ["Suisei", "Odin"],
                ["Suisei", "Elion"],
                ["Elion", "Caloris"],
                ["Caloris", "Pantheon"],
                ["Pantheon", "Venus"],
                ["Apollodorus", "Boethius"],
                ["Boethius", "M Prime"],
                ["M Prime", "Venus"],
                ["Lares", "Terminus"],
                ["Terminus", "M Prime"]
            ]
        },
        "Sedna": {
            "planet": [995, 650, 290],
            "nodes": [
                ["Amarna", "mission", 1250, 231],
                ["Kappa", "mission", 1403, 275],
                ["Hydron", "mission", 1249, 365],
                ["Merrow", "mission", 1008, 407],
                ["Yam", "mission", 846, 467],
                ["Berehynia", "mission", 1145, 498],
                ["Rusalka", "mission", 1334, 548],
                ["Vodyanoi", "mission", 753, 548],
                ["Nakki", "mission", 908, 590],
                ["Sangeru", "mission", 1071, 666],
                ["Naga", "mission", 1376, 686],
                ["Void", "junction", 513, 691],
                ["Marid", "mission", 864, 742],
                ["Adaro", "mission", 1182, 758],
                ["Eris Mortem", "junction", 1526, 769],
                ["Kelpie", "mission", 679, 782],
                ["Selkie", "mission", 1068, 882],
                ["Charybdis", "mission", 796, 905]
            ],
            "links": [
                ["Amarna", "Hydron"],
                ["Hydron", "Kappa"],
                ["Hydron", "Rusalka"],
                ["Rusalka", "Naga"],
                ["Naga", "Eris Mortem"],
                ["Berehynia", "Rusalka"],
                ["Berehynia", "Sangeru"],
                ["Merrow", "Nakki"],
                ["Nakki", "Yam"],
                ["Yam", "Vodyanoi"],
                ["Nakki", "Marid"],
                ["Marid", "Selkie"],
                ["Selkie", "Adaro"],
                ["Adaro", "Naga"],
                ["Void", "Kelpie"],
                ["Kelpie", "Charybdis"],
                ["Charybdis", "Selkie"]
            ]
        },
        "Uranus": {
            "planet": [810, 615, 330],
            "nodes": [
                ["Saturn", "junction", 274, 588],
                ["Ur", "mission", 878, 169],
                ["Caelus", "mission", 1094, 291],
                ["Ariel", "mission", 657, 344],
                ["Cressida", "mission", 951, 351],
                ["Desdemona", "mission", 716, 429],
                ["Rosalind", "mission", 930, 442],
                ["Brutus", "mission", 843, 529],
                ["Sycorax", "mission", 503, 569],
                ["Titania", "mission", 1126, 583],
                ["Pontis Tower", "mission", 1306, 575],
                ["Umbriel", "mission", 778, 625],
                ["Stephano", "mission", 640, 690],
                ["Neptune", "junction", 1398, 690],
                ["Ophelia", "mission", 902, 735],
                ["Puck", "mission", 1013, 809],
                ["Caliban", "mission", 617, 836],
                ["Assur", "mission", 1159, 856]
            ],
            "links": [
                ["Ur", "Cressida"],
                ["Cressida", "Caelus"],
                ["Cressida", "Titania"],
                ["Titania", "Neptune"],
                ["Saturn", "Sycorax"],
                ["Sycorax", "Ariel"],
                ["Ariel", "Cressida"],
                ["Sycorax", "Desdemona"],
                ["Desdemona", "Brutus"],
                ["Desdemona", "Rosalind"],
                ["Rosalind", "Titania"],
                ["Sycorax", "Caliban"],
                ["Caliban", "Stephano"],
                ["Stephano", "Umbriel"],
                ["Umbriel", "Ophelia"],
                ["Ophelia", "Puck"],
                ["Puck", "Assur"],
                ["Caliban", "Titania"]
            ]
        },
        "Venus": {
            "bounties": {"Orb Vallis": "Orb Vallis Bounty Rewards"},
            "planet": [1060, 620, 350],
            "nodes": [
                ["Montes", "mission", 852, 165],
                ["Malva", "mission", 703, 206],
                ["Ishtar", "mission", 847, 270],
                ["Linea", "mission", 1092, 311],
                ["Venera", "mission", 1038, 403],
                ["Tessera", "mission", 1246, 438],
                ["Mercury", "junction", 222, 492],
                ["Unda", "mission", 820, 501],
                ["Earth", "junction", 1578, 490],
                ["E Gate", "mission", 1369, 567],
                ["Fortuna", "hub", 1143, 602],
                ["Orb Vallis", "mission", 958, 615],
                ["Fossa", "mission", 581, 620],
                ["Romula", "mission", 427, 756],
                ["Kiliken", "mission", 1234, 760],
                ["Aphrodite", "mission", 951, 790],
                ["Cytherean", "mission", 697, 830],
                ["V Prime", "mission", 468, 916]
            ],
            "links": [
                ["Malva", "Ishtar"],
                ["Ishtar", "Montes"],
                ["Ishtar", "Linea"],
                ["Linea", "Tessera"],
                ["Tessera", "E Gate"],
                ["E Gate", "Earth"],
                ["E Gate", "Fortuna"],
                ["Fortuna", "Orb Vallis"],
                ["Orb Vallis", "Fossa"],
                ["Fossa", "Mercury"],
                ["Fossa", "Unda"],
                ["Unda", "Venera"],
                ["Venera", "Tessera"],
                ["Fossa", "Aphrodite"],
                ["Aphrodite", "Kiliken"],
                ["Kiliken", "E Gate"],
                ["Romula", "Cytherean"],
                ["Cytherean", "Aphrodite"],
                ["Cytherean", "V Prime"]
            ]
        },
        "Deimos": {
            "bounties": {"Cambion Drift": "Cambion Drift Bounty Rewards"},
            "planet": [900, 560, 250],
            "nodes": [
                ["Horend", "mission", 814, 310],
                ["Mars", "junction", 1126, 298],
                ["Phlegyas", "mission", 686, 363],
                ["Jupiter", "junction", 349, 365],
                ["Armatus", "mission", 1139, 392],
                ["Effervo", "mission", 1323, 429],
                ["Necralisk", "hub", 947, 429],
                ["Cambion Drift", "mission", 820, 461],
                ["Formido", "mission", 621, 511],
                ["Sanctum Anatomica", "hub", 1219, 507],
                ["Nex", "mission", 957, 530],
                ["Munio", "mission", 1330, 590],
                ["Dirus", "mission", 850, 603],
                ["Persto", "mission", 997, 640],
                ["Hyf", "mission", 712, 653],
                ["Exequias", "mission", 1323, 665],
                ["Cambire", "mission", 1154, 701],
                ["Magnacidium", "mission", 967, 769],
                ["Terrorem", "mission", 1168, 818]
            ],
            "links": [
                ["Jupiter", "Formido"],
                ["Formido", "Horend"],
                ["Horend", "Mars"],
                ["Phlegyas", "Cambion Drift"],
                ["Cambion Drift", "Necralisk"],
                ["Necralisk", "Sanctum Anatomica"],
                ["Formido", "Hyf"],
                ["Hyf", "Magnacidium"],
                ["Magnacidium", "Terrorem"],
                ["Terrorem", "Exequias"],
                ["Exequias", "Sanctum Anatomica"],
                ["Formido", "Dirus"],
                ["Dirus", "Magnacidium"],
                ["Armatus", "Sanctum Anatomica"],
                ["Sanctum Anatomica", "Effervo"],
                ["Nex", "Sanctum Anatomica"],
                ["Sanctum Anatomica", "Munio"],
                ["Persto", "Sanctum Anatomica"],
                ["Sanctum Anatomica", "Cambire"]
            ]
        },
        "Mars": {
            "planet": [965, 530, 325],
            "nodes": [
                ["Wahiba", "mission", 1205, 153],
                ["Phobos", "junction", 1504, 194],
                ["Syrtis", "mission", 718, 206],
                ["Ultor", "mission", 975, 202],
                ["Ceres", "junction", 445, 250],
                ["Alator", "mission", 862, 259],
                ["Kadesh", "mission", 1124, 256],
                ["Gradivus", "mission", 1307, 320],
                ["Ara", "mission", 769, 371],
                ["Tyana Pass", "mission", 915, 369],
                ["Hellas", "mission", 1094, 419],
                ["Spear", "mission", 844, 468],
                ["Olympus", "mission", 1211, 480],
                ["Maroo's Bazaar", "hub", 1376, 555],
                ["Vallis", "mission", 476, 575],
                ["Martialis", "mission", 700, 566],
                ["Arval", "mission", 965, 573],
                ["Tharsis", "mission", 1258, 627],
                ["War", "mission", 799, 699],
                ["Deimos", "junction", 594, 758],
                ["Augustus", "mission", 962, 767],
                ["Ares", "mission", 1140, 777],
                ["Earth", "junction", 1308, 914]
            ],
            "links": [
                ["Ultor", "Wahiba"],
                ["Ultor", "Kadesh"],
                ["Kadesh", "Gradivus"],
                ["Gradivus", "Tharsis"],
                ["Tharsis", "Ares"],
                ["Ares", "Earth"],
                ["Gradivus", "Phobos"],
                ["Ultor", "Alator"],
                ["Alator", "Martialis"],
                ["Martialis", "War"],
                ["War", "Augustus"],
                ["Augustus", "Ares"],
                ["Ceres", "Martialis"],
                ["Martialis", "Vallis"],
                ["Syrtis", "Ara"],
                ["Ara", "Spear"],
                ["Spear", "Arval"],
                ["Arval", "Augustus"],
                ["Tyana Pass", "Spear"],
                ["Arval", "Hellas"],
                ["Hellas", "Gradivus"],
                ["Hellas", "Olympus"],
                ["Tharsis", "Maroo's Bazaar"],
                ["War", "Deimos"]
            ]
        },
        "Phobos": {
            "planet": [1095, 560, 250],
            "nodes": [
                ["Iliad", "mission", 1206, 191],
                ["Monolith", "mission", 983, 208],
                ["Void", "junction", 654, 217],
                ["Stickney", "mission", 808, 281],
                ["Skyresh", "mission", 901, 382],
                ["Memphis", "mission", 1200, 392],
                ["Kepler", "mission", 1438, 438],
                ["Zeugma", "mission", 1266, 479],
                ["Shklovsky", "mission", 927, 631],
                ["Gulliver", "mission", 1429, 656],
                ["Roche", "mission", 1033, 789],
                ["Sharpless", "mission", 1252, 819],
                ["Mars", "junction", 918, 1009]
            ],
            "links": [
                ["Void", "Stickney"],
                ["Stickney", "Skyresh"],
                ["Skyresh", "Monolith"],
                ["Monolith", "Iliad"],
                ["Iliad", "Kepler"],
                ["Skyresh", "Shklovsky"],
                ["Shklovsky", "Roche"],
                ["Roche", "Sharpless"],
                ["Sharpless", "Kepler"],
                ["Memphis", "Kepler"],
                ["Kepler", "Zeugma"],
                ["Sharpless", "Gulliver"],
                ["Roche", "Mars"]
            ]
        },
        "Earth": {
            "bounties": {"Plains of Eidolon": "Cetus Bounty Rewards"},
            "planet": [1115, 580, 330],
            "nodes": [
                ["Mars", "junction", 1135, 131],
                ["Lith", "mission", 1074, 331],
                ["Eurasia", "mission", 1221, 317],
                ["Yuvan Peak", "hub", 1117, 379],
                ["Coba", "mission", 1383, 405],
                ["Mariana", "mission", 922, 409],
                ["Plains of Eidolon", "mission", 1147, 441],
                ["Cetus", "hub", 1034, 467],
                ["Everest", "mission", 1309, 471],
                ["E Prime", "hub", 828, 507],
                ["Cervantes", "mission", 1413, 529],
                ["Lua", "junction", 1626, 539],
                ["Mantle", "mission", 961, 551],
                ["Saya's Visions", "mission", 1105, 543],
                ["Drifter's Camp", "hub", 845, 603],
                ["Erpo", "mission", 1482, 637],
                ["Iron Wake", "hub", 875, 674],
                ["Gaia", "mission", 1039, 679],
                ["Tikal", "mission", 1203, 667],
                ["Oro", "mission", 1365, 700],
                ["Cambria", "mission", 965, 780],
                ["Pacific", "mission", 1358, 880],
                ["Venus", "junction", 1039, 980]
            ],
            "links": [
                ["Mars", "Eurasia"],
                ["Eurasia", "Cervantes"],
                ["Cervantes", "Lua"],
                ["Lith", "Mariana"],
                ["Mariana", "Gaia"],
                ["Gaia", "Cambria"],
                ["Cambria", "Venus"],
                ["Coba", "Everest"],
                ["Everest", "Cervantes"],
                ["Cervantes", "Erpo"],
                ["Erpo", "Oro"],
                ["Oro", "Tikal"],
                ["Cetus", "Plains of Eidolon"],
                ["Plains of Eidolon", "Everest"],
                ["Cetus", "Mantle"],
                ["Mantle", "Gaia"],
                ["Gaia", "Pacific"],
                ["Cetus", "Saya's Visions"],
                ["Lith", "Eurasia"]
            ]
        },
        "Kuva Fortress": {
            "hull": [[983, 71], [1008, 55], [1130, 47], [1222, 55], [1298, 73], [1252, 84], [1130, 94], [1120, 141], [1181, 161], [1222, 190], [1232, 220], [1196, 244], [1151, 283], [1130, 337], [1120, 406], [1100, 474], [1074, 543], [1044, 602], [1018, 661], [993, 695], [973, 661], [947, 621], [907, 651], [871, 621], [846, 572], [896, 558], [947, 548], [942, 494], [917, 425], [891, 367], [881, 298], [884, 239], [886, 185], [927, 159], [988, 146], [993, 102]],
            "nodes": [
                ["Tamu", "mission", 815, 105],
                ["Taveuni", "mission", 1056, 111],
                ["Garus", "mission", 932, 227],
                ["Pago", "mission", 1159, 230],
                ["Nabuk", "mission", 1094, 361],
                ["Rotuma", "mission", 921, 388],
                ["Koro", "mission", 1118, 502],
                ["Dakata", "mission", 846, 558]
            ],
            "links": [
                ["Tamu", "Garus"],
                ["Garus", "Rotuma"],
                ["Rotuma", "Koro"],
                ["Koro", "Dakata"],
                ["Taveuni", "Pago"],
                ["Pago", "Nabuk"],
                ["Nabuk", "Koro"]
            ]
        },
        "Lua": {
            "planet": [1190, 560, 270],
            "nodes": [
                ["Zeipel", "mission", 1228, 322],
                ["Plato", "mission", 1020, 396],
                ["Copernicus", "mission", 1235, 433],
                ["Tycho", "mission", 1413, 460],
                ["Earth", "junction", 670, 537],
                ["Circulus", "mission", 980, 557],
                ["Yuvarium", "mission", 1140, 558],
                ["Grimaldi", "mission", 1289, 558],
                ["Pavlov", "mission", 1404, 643],
                ["Stöfler", "mission", 1222, 681],
                ["Apollo", "mission", 1055, 725]
            ],
            "links": [
                ["Earth", "Plato"],
                ["Plato", "Copernicus"],
                ["Copernicus", "Grimaldi"],
                ["Grimaldi", "Stöfler"],
                ["Stöfler", "Apollo"],
                ["Plato", "Zeipel"],
                ["Zeipel", "Tycho"],
                ["Tycho", "Pavlov"],
                ["Pavlov", "Apollo"],
                ["Circulus", "Yuvarium"],
                ["Yuvarium", "Grimaldi"]
            ]
        },
        "Eris Mortem": {
            "tables": {"Jordas Golem": ["Jordas Golem Assassinate"], "Mutalist Alad V": ["Mutalist Alad V Assassinate"]},
            "nodes": [
                ["Sedna", "junction", 767, 248],
                ["Akkad", "mission", 1155, 257],
                ["Jordas Golem", "mission", 1396, 265],
                ["Mutalist Alad V", "mission", 458, 341],
                ["Nimus", "mission", 1313, 378],
                ["Oestrus", "mission", 1140, 481],
                ["Zabala", "mission", 676, 481],
                ["Solium", "mission", 1420, 563],
                ["Pluto", "junction", 1547, 657],
                ["Saxis", "mission", 805, 661],
                ["Xini", "mission", 670, 668],
                ["Isos", "mission", 1308, 702],
                ["Kala-azar", "mission", 792, 818],
                ["Brugia", "mission", 1001, 838],
                ["Naeglar", "mission", 1255, 842]
            ],
            "links": [
                ["Akkad", "Nimus"],
                ["Nimus", "Solium"],
                ["Solium", "Naeglar"],
                ["Sedna", "Oestrus"],
                ["Oestrus", "Isos"],
                ["Isos", "Naeglar"],
                ["Zabala", "Xini"],
                ["Xini", "Kala-azar"],
                ["Kala-azar", "Brugia"],
                ["Brugia", "Naeglar"],
                ["Naeglar", "Pluto"],
                ["Saxis", "Brugia"]
            ]
        },
        "Neptune": {
            "planet": [1110, 560, 350],
            "nodes": [
                ["Proteus", "mission", 1254, 192],
                ["Kelashin", "mission", 1400, 205],
                ["Pluto", "junction", 1597, 246],
                ["Psamathe", "mission", 1072, 290],
                ["Despina", "mission", 910, 358],
                ["Laomedeia", "mission", 1204, 465],
                ["Sao", "mission", 1400, 517],
                ["Galatea", "mission", 801, 511],
                ["The Index: Endurance", "mission", 978, 542],
                ["Uranus", "junction", 640, 582],
                ["Yursa", "mission", 1532, 688],
                ["Nereid", "mission", 1229, 705],
                ["Triton", "mission", 690, 717],
                ["Neso", "mission", 1000, 798],
                ["Salacia", "mission", 1347, 890],
                ["Larissa", "mission", 775, 922],
                ["Void", "junction", 599, 1038]
            ],
            "links": [
                ["Uranus", "Galatea"],
                ["Galatea", "Despina"],
                ["Despina", "Psamathe"],
                ["Psamathe", "Proteus"],
                ["Proteus", "Kelashin"],
                ["Psamathe", "Pluto"],
                ["Psamathe", "Laomedeia"],
                ["Laomedeia", "Sao"],
                ["Sao", "Pluto"],
                ["Galatea", "Triton"],
                ["Triton", "Neso"],
                ["Neso", "Nereid"],
                ["Nereid", "The Index: Endurance"],
                ["Nereid", "Sao"],
                ["Triton", "Salacia"],
                ["Salacia", "Yursa"],
                ["Triton", "Larissa"],
                ["Larissa", "Void"]
            ]
        },
        "Pluto": {
            "planet": [1230, 560, 285],
            "nodes": [
                ["Eris Mortem", "junction", 863, 236],
                ["Hieracon", "mission", 1193, 311],
                ["Hades", "mission", 1358, 343],
                ["Regna", "mission", 1127, 392],
                ["Acheron", "mission", 1000, 436],
                ["Palus", "mission", 1523, 441],
                ["Sechura", "mission", 1361, 476],
                ["Outer Terminus", "mission", 1273, 558],
                ["Cerberus", "mission", 1467, 567],
                ["Oceanum", "mission", 1124, 600],
                ["Cypress", "mission", 1528, 695],
                ["Minthe", "mission", 1062, 730],
                ["Narcissus", "mission", 1333, 735],
                ["Hydra", "mission", 1237, 865],
                ["Neptune", "junction", 1035, 928]
            ],
            "links": [
                ["Eris Mortem", "Acheron"],
                ["Acheron", "Oceanum"],
                ["Hieracon", "Regna"],
                ["Regna", "Oceanum"],
                ["Oceanum", "Minthe"],
                ["Minthe", "Neptune"],
                ["Oceanum", "Outer Terminus"],
                ["Outer Terminus", "Sechura"],
                ["Outer Terminus", "Narcissus"],
                ["Narcissus", "Hydra"],
                ["Hydra", "Neptune"],
                ["Hades", "Palus"],
                ["Palus", "Cerberus"],
                ["Cerberus", "Cypress"],
                ["Cypress", "Narcissus"]
            ]
        },
        "Duviri": {
            "offchart": true,
            "cards": {
                "Isleweaver": ["Duviri Murmur Invasion Rewards"],
                "The Circuit": ["Duviri/Endless: Tier ", "Duviri/The Circuit"],
                "Full Experience": ["Duviri Full Experience", "Duviri Static Undercroft Portal"]
            },
            "cardThemes": {"Isleweaver": "isleweaver", "The Circuit": "duviri", "Full Experience": "duviri"},
            "nodes": [],
            "links": []
        },
        "Descendia": {
            "offchart": true,
            "noRotation": true,
            "cards": {
                "Rewards": ["The Descendia: Common", "The Descendia: Uncommon", "The Descendia: Rare", "The Descendia: Steel Essence"],
                "Infernum 6 and 13": ["The Descendia: Infernum 6 and 13"],
                "Infernum 20": ["The Descendia: Infernum 20"],
                "Roathe": ["The Descendia: Roathe"]
            },
            "cardThemes": {"Rewards": "descendia", "Infernum 6 and 13": "descendia", "Infernum 20": "descendia", "Roathe": "descendia"},
            "nodes": [],
            "links": []
        },
        "Tau": {
            "offchart": true,
            "system": true,
            "upcoming": "2026-12-09",
            "suns": [[556, 271, 110], [797, 370, 42]],
            "nodes": [
                ["??? #1", "body", 303, 833],
                ["Natahgasa", "hub", 568, 932],
                ["Perita", "planet", 902, 913],
                ["Fornax", "planet", 1229, 802],
                ["??? #2", "body", 1334, 271]
            ],
            "links": []
        },
        "Perita": {
            "centered": true,
            "offchart": true,
            "parent": "Tau",
            "planet": [963, 580, 360],
            "ring": 270,
            "nodes": [
                ["Silica", "mission", 739, 429],
                ["Ooid", "mission", 699, 525],
                ["Olivine", "mission", 695, 609],
                ["World-Seeder Oasis", "hub", 963, 580],
                ["Coral", "mission", 1185, 426],
                ["Basalt", "mission", 1227, 524],
                ["Garnet", "mission", 1231, 609]
            ],
            "links": [
                ["Silica", "Ooid"],
                ["Ooid", "World-Seeder Oasis"],
                ["Olivine", "World-Seeder Oasis"],
                ["Silica", "Coral"],
                ["Coral", "Basalt"],
                ["Basalt", "Garnet"]
            ]
        },
        "Fornax": {
            "centered": true,
            "offchart": true,
            "parent": "Tau",
            "bounties": {"Lastbloom Lounge": ["Tau Fornax Bounty Rewards", "Casino"], "Manifold 90-BF": ["Tau Fornax Bounty Rewards", "Docks"], "Elder Rustgarden": ["Tau Fornax Bounty Rewards", "Junkyard"]},
            "hull": [[624, 290], [1272, 290], [956, 869]],
            "nodes": [
                ["Lastbloom Lounge", "mission", 726, 344],
                ["Manifold 90-BF", "mission", 1186, 344],
                ["Spy", "mission", 856, 452, "left"],
                ["Racket", "mission", 956, 452, "above"],
                ["Assassination", "mission", 1059, 452],
                ["Mayhem", "mission", 905, 527, "left"],
                ["Void Cascade", "mission", 1010, 527],
                ["Survival", "mission", 956, 608, "below"],
                ["Elder Rustgarden", "mission", 956, 775]
            ],
            "links": []
        },
        "Höllvania": {
            "offchart": true,
            "places": true,
            "bounties": {"Höllvania Central Mall": "Hex Bounty Rewards"},
            "tables": {"Old Konderuk": ["Hell-Scrub: Techrot"], "Mischta Ramparts": ["Hell-Scrub: Scaldra"], "Köbinn West": ["Legacyte Harvest"], "Victory Plaza": ["Assassinate: H-09 Tank"], "Mausoleum East": ["Exterminate: Scaldra"], "Rhu Manor": ["Exterminate: Techrot"], "Verhvod District": ["Faceoff: Squad VS Squad"], "Lower Verhvod": ["Faceoff: Single Squad"]},
            "roads": [[[280, 70], [1645, 70], [1645, 735], [280, 735], [280, 70]], [[280, 410], [640, 275], [860, 170], [1110, 70]], [[820, 70], [905, 250], [975, 460], [930, 735]], [[1020, 70], [1130, 350], [1200, 470], [1350, 540], [1500, 620], [1545, 735]], [[1130, 350], [1260, 300], [1560, 70]], [[1130, 350], [1040, 520], [940, 735]], [[280, 450], [420, 560], [520, 735]], [[1645, 480], [1520, 610], [1420, 735]]],
            "nodes": [
                ["Solstice Square", "mission", 420, 195],
                ["Old Konderuk", "mission", 680, 175],
                ["Mischta Ramparts", "mission", 1120, 155],
                ["Köbinn West", "mission", 460, 370],
                ["Victory Plaza", "mission", 770, 410],
                ["Mausoleum East", "mission", 1290, 330],
                ["Rhu Manor", "mission", 1130, 470],
                ["Verhvod District", "mission", 500, 575],
                ["Lower Verhvod", "mission", 665, 665],
                ["Höllvania Central Mall", "mission", 1085, 640],
                ["Backroom", "hub", 1220, 690]
            ],
            "links": []
        },
        "Railjack": {
            "offchart": true,
            "system": true,
            "nodes": [
                ["Veil Proxima", "planet", 610, 330],
                ["Earth Proxima", "planet", 1210, 545],
                ["Pluto Proxima", "planet", 1603, 542],
                ["Venus Proxima", "planet", 1046, 724],
                ["Saturn Proxima", "planet", 690, 800],
                ["Neptune Proxima", "planet", 1395, 845],
                ["Uranus Proxima", "planet", 955, 925],
                ["Dry Dock", "hub", 255, 770]
            ],
            "links": []
        },
        "Veil Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "nodes": [
                ["Erato", "mission", 581, 456],
                ["Sabmir Cloud", "mission", 1041, 485],
                ["NSU Grid", "mission", 1375, 538],
                ["Lu-Yan", "mission", 936, 587],
                ["Arc Silver", "mission", 741, 659],
                ["Flexa", "mission", 1189, 677],
                ["Numina", "mission", 406, 700],
                ["H-2 Cloud", "mission", 1296, 867],
                ["Calabash", "mission", 453, 907],
                ["R-9 Cloud", "mission", 1009, 969]
            ],
            "links": []
        },
        "Earth Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "source": "Earth",
            "planet": [1080, 545, 320],
            "nodes": [
                ["Bendar Cluster", "mission", 1366, 238],
                ["Korm's Belt", "mission", 638, 407],
                ["Free Flight", "hub", 1549, 591],
                ["Ogal Cluster", "mission", 481, 666],
                ["Iota Temple", "mission", 719, 759],
                ["Sover Strait", "mission", 1212, 946]
            ],
            "links": []
        },
        "Venus Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "source": "Venus",
            "planet": [1030, 555, 350],
            "nodes": [
                ["Falling Glory", "mission", 416, 201],
                ["Bifrost Echo", "mission", 1496, 418],
                ["Vesper Strait", "mission", 452, 691],
                ["Beacon Shield Ring", "mission", 1587, 747],
                ["Luckless Expanse", "mission", 596, 858],
                ["Orvin-Haarc", "mission", 1088, 954]
            ],
            "links": []
        },
        "Saturn Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "source": "Saturn",
            "planet": [820, 545, 280],
            "nodes": [
                ["Kronia Relay", "hub", 840, 152],
                ["Vand Cluster", "mission", 1082, 142],
                ["Kasio's Rest", "mission", 395, 305],
                ["Lupal Pass", "mission", 1460, 308],
                ["Mordo Cluster", "mission", 1190, 785],
                ["Nodo Gap", "mission", 600, 845]
            ],
            "links": []
        },
        "Uranus Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "source": "Uranus",
            "planet": [770, 535, 335],
            "nodes": [
                ["The Kuva Wytch", "mission", 1428, 310],
                ["Pontis Tower", "hub", 1262, 481],
                ["Scoria's Angel", "mission", 1428, 741]
            ],
            "links": []
        },
        "Neptune Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "source": "Neptune",
            "planet": [1060, 510, 350],
            "nodes": [
                ["Sovereign Grasp", "mission", 731, 162],
                ["Brom Cluster", "mission", 661, 401],
                ["Mammon's Prospect", "mission", 410, 517],
                ["Arva Vector", "mission", 1543, 523],
                ["Enkidu Ice Drifts", "mission", 576, 738],
                ["Nu-Gua Mines", "mission", 1424, 868]
            ],
            "links": []
        },
        "Pluto Proxima": {
            "offchart": true,
            "parent": "Railjack",
            "source": "Pluto",
            "planet": [1130, 510, 285],
            "nodes": [
                ["Peregrine Axis", "mission", 627, 301],
                ["Khufu Envoy", "mission", 1515, 357],
                ["Orcus Relay", "hub", 796, 623],
                ["Seven Sirens", "mission", 1622, 700],
                ["Profit Margin", "mission", 632, 757],
                ["Obol Crossing", "mission", 1343, 873],
                ["Fenton's Field", "mission", 969, 956]
            ],
            "links": []
        }
    }
};
