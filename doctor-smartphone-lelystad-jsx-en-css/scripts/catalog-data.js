// Toestelcatalogus 2013–2026, per merk van nieuw naar oud. Namen gescheiden door "|".
// `models` hebben het type van het merk; `tablets` zijn tablets van een merk dat ook telefoons heeft.
// Een nieuw model toevoegen: zet de naam vooraan en draai `node scripts/seed-catalog.js --write`.
const list = (prefix, names) => names.split("|").map((n) => prefix + n.trim())

module.exports = [
  { id: "apple", name: "iPhone", type: "phone", section: "Telefoon", logo: "/logos/apple.png", image: "apple",
    models: list("iPhone ", "Duo|18 Pro Max|18 Pro|17e|17 Pro Max|17 Pro|17 Air|17|16E|16 Pro Max|16 Pro|16 Plus|16|15 Pro Max|15 Pro|15 Plus|15|14 Pro Max|14 Pro|14 Plus|14|SE (2022)|13 Pro Max|13 Pro|13 Mini|13|12 Pro Max|12 Pro|12 Mini|12|SE (2020)|11 Pro Max|11 Pro|11|XS Max|XS|XR|X|8 Plus|8|7 Plus|7|SE (2016)|6s Plus|6s|6 Plus|6|5S|5C") },

  { id: "samsung-s-serie", name: "Samsung S Serie", type: "phone", section: "Telefoon", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy ", "S26 Ultra|S26 Plus|S26|S25 Ultra|S25 Edge|S25 Plus|S25|S25 FE|S24 Ultra|S24 Plus|S24|S24 FE|S23 Ultra|S23 Plus|S23|S23 FE|S22 Ultra|S22 Plus|S22|S21 Ultra|S21 Plus|S21|S21 FE|S20 Ultra|S20 Plus|S20|S20 FE|S10 5G|S10 Plus|S10|S10e|S10 Lite|S9 Plus|S9|S8 Plus|S8 Active|S8|S7 Edge|S7 Active|S7|S6 Edge Plus|S6 Edge|S6 Active|S6|S5 Neo|S5 Active|S5|S5 Mini|S4 Active|S4 Zoom|S4|S4 Mini") },

  { id: "samsung-a-serie", name: "Samsung A Serie", type: "phone", section: "Telefoon", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy ", "A57|A37|A07|A56|A36|A26|A17|A06|A55|A35|A25|A16|A15|A05s|A05|A54|A34|A24|A14|A04s|A04|A04e|A73|A53|A33|A23|A13|A03s|A03|A72|A52s|A52|A42|A32|A22|A12|A02s|A02|A71|A51|A41|A31|A21s|A21|A11|A01|A90 5G|A80|A70s|A70|A60|A50s|A50|A40|A30s|A30|A20s|A20e|A20|A10s|A10e|A10|A9 (2018)|A8s|A8 Star|A8 Plus (2018)|A8 (2018)|A7 (2018)|A6s|A6 Plus (2018)|A6 (2018)|A7 (2017)|A5 (2017)|A3 (2017)|A9 (2016)|A8 (2016)|A7 (2016)|A5 (2016)|A3 (2016)|A8 (2015)|A7 (2015)|A5 (2015)|A3 (2015)") },

  { id: "samsung-z-serie", name: "Samsung Z Fold & Flip", type: "phone", section: "Telefoon", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy ", "Z Fold8 Ultra|Z Fold8|Z Flip8|Z TriFold|Z Fold7|Z Flip7|Z Flip7 FE|Z Fold6|Z Flip6|Z Fold5|Z Flip5|Z Fold4|Z Flip4|Z Fold3|Z Flip3|Z Fold2|Z Flip 5G|Z Flip|Fold") },

  { id: "samsung-note-serie", name: "Samsung Note Serie", type: "phone", section: "Telefoon", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy ", "Note 20 Ultra|Note 20|Note 10 Plus|Note 10|Note 10 Lite|Note 9|Note 8|Note FE|Note 7|Note 5|Note Edge|Note 4|Note 3 Neo|Note 3") },

  { id: "samsung-overig", name: "Samsung J, M & Xcover", type: "phone", section: "Telefoon", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy ", "M56|M36|M16|M06|M55|M35|M15|M05|M54|M34|M14|M53|M33|M23|M13|M52 5G|M32|M22|M12|M62|M51|M31s|M31|M21|M11|M01|M40|M30s|M30|M20|M10|J8|J6 Plus|J6|J4 Plus|J4|J2 Core|J2 (2018)|J7 (2017)|J5 (2017)|J3 (2017)|J7 Prime|J5 Prime|J7 (2016)|J5 (2016)|J3 (2016)|J1 (2016)|J7 (2015)|J5 (2015)|J1 (2015)|Xcover 7|Xcover 6 Pro|Xcover 5|Xcover Pro|Xcover 4s|Xcover 4|Xcover 3|Alpha") },

  { id: "google", name: "Google Pixel", type: "phone", section: "Telefoon", logo: "/logos/google.svg", image: "google",
    models: [...list("Pixel ", "11 Pro XL|11 Pro|11 Pro Fold|11|10a|10 Pro XL|10 Pro|10 Pro Fold|10|9a|9 Pro XL|9 Pro|9 Pro Fold|9|8a|8 Pro|8|Fold|7a|7 Pro|7|6a|6 Pro|6|5a|5|4a 5G|4a|4 XL|4|3a XL|3a|3 XL|3|2 XL|2|XL"), "Pixel", ...list("Nexus ", "6P|5X|6|5")],
    tablets: ["Pixel Tablet", "Pixel C", "Nexus 9", "Nexus 7 (2013)"] },

  { id: "xiaomi", name: "Xiaomi", type: "phone", section: "Telefoon", logo: "/logos/xiaomi.png", image: "xiaomi",
    models: [
      ...list("Xiaomi ", "17 Ultra|17 Pro Max|17 Pro|17|15T Pro|15T|15 Ultra|15 Pro|15|14T Pro|14T|14 Ultra|14 Pro|14|13T Pro|13T|13 Ultra|13 Pro|13|13 Lite|12T Pro|12T|12S Ultra|12 Pro|12|12X|12 Lite|11T Pro|11T|11 Lite 5G NE|Mi 11 Ultra|Mi 11 Pro|Mi 11|Mi 11i|Mi 11 Lite|Mi 10T Pro|Mi 10T|Mi 10T Lite|Mi 10 Pro|Mi 10|Mi 10 Lite|Mi Note 10 Pro|Mi Note 10|Mi 9T Pro|Mi 9T|Mi 9|Mi 9 SE|Mi 9 Lite|Mi 8 Pro|Mi 8|Mi 8 Lite|Mi 8 SE|Mi 6|Mi 5s Plus|Mi 5s|Mi 5|Mi 4i|Mi 4c|Mi 4|Mi 3|Mi Mix Fold 3|Mi Mix 4|Mi Mix 3|Mi Mix 2S|Mi Mix 2|Mi Mix|Mi Max 3|Mi Max 2|Mi Max|Mi A3|Mi A2 Lite|Mi A2|Mi A1"),
      ...list("Redmi Note ", "15 Pro Plus|15 Pro|15|14 Pro Plus|14 Pro|14|13 Pro Plus|13 Pro|13|13 5G|12 Pro Plus|12 Pro|12|12S|11 Pro Plus|11 Pro|11|11S|10 Pro|10|10S|9 Pro|9|9S|8 Pro|8|8T|7|6 Pro|5|4|3|2"),
      "Redmi Note",
      ...list("Redmi ", "15C|15|14C|13|13C|12|12C|A5|A3|A2|A1|10|10C|10A|9|9A|9C|8|8A|7|7A|6|6A|5|5 Plus|5A|4|4A|4X|3|3S|2|1S"),
      ...list("Poco ", "F8 Ultra|F8 Pro|F7 Ultra|F7 Pro|F7|F6 Pro|F6|F5 Pro|F5|F4 GT|F4|F3|F2 Pro|F1|X7 Pro|X7|X6 Pro|X6|X5 Pro|X5|X4 Pro|X4 GT|X3 Pro|X3 GT|X3 NFC|X2|M7 Pro|M6 Pro|M6|M5s|M5|M4 Pro|M3 Pro|M3|C75|C65|C55|C40|C3"),
    ],
    tablets: list("Xiaomi ", "Pad 8 Pro|Pad 8|Pad 7 Pro|Pad 7|Pad 6S Pro|Pad 6 Pro|Pad 6|Pad 5 Pro|Pad 5|Redmi Pad Pro|Redmi Pad SE|Redmi Pad 2|Redmi Pad|Mi Pad 4 Plus|Mi Pad 4|Mi Pad 3|Mi Pad 2|Mi Pad") },

  { id: "oneplus", name: "OnePlus", type: "phone", section: "Telefoon", logo: "/logos/oneplus.png", image: "oneplus",
    models: list("OnePlus ", "15|15R|13|13s|13R|12|12R|Open|11|11R|10 Pro|10T|10R|9 Pro|9|9R|9RT|8T|8 Pro|8|7T Pro|7T|7 Pro|7|6T|6|5T|5|3T|3|X|2|One|Nord 5|Nord CE5|Nord 4|Nord CE4|Nord CE4 Lite|Nord 3|Nord CE 3 Lite|Nord 2T|Nord CE 2|Nord CE 2 Lite|Nord 2|Nord CE|Nord N30|Nord N20|Nord N200|Nord N10|Nord N100|Nord"),
    tablets: list("OnePlus ", "Pad 3|Pad 2|Pad Go 2|Pad Go|Pad") },

  { id: "oppo", name: "Oppo", type: "phone", section: "Telefoon", logo: "/logos/oppo.png", image: "oppo",
    models: list("Oppo ", "Find X9 Pro|Find X9|Find N5|Find X8 Ultra|Find X8 Pro|Find X8|Find N3|Find N3 Flip|Find N2|Find N2 Flip|Find X6 Pro|Find N|Find X5 Pro|Find X5|Find X5 Lite|Find X3 Pro|Find X3 Neo|Find X3 Lite|Find X2 Pro|Find X2|Find X2 Neo|Find X2 Lite|Find X|Find 7a|Find 7|Find 5|Reno14 Pro|Reno14|Reno14 F|Reno13 Pro|Reno13|Reno13 F|Reno12 Pro|Reno12|Reno12 F|Reno11 Pro|Reno11|Reno11 F|Reno10 Pro Plus|Reno10 Pro|Reno10|Reno8 Pro|Reno8 T|Reno8|Reno8 Lite|Reno7 Pro|Reno7|Reno6 Pro|Reno6|Reno5|Reno5 Lite|Reno4 Pro|Reno4|Reno4 Z|Reno3 Pro|Reno3|Reno2|Reno2 Z|Reno Z|Reno 10x Zoom|Reno|R17 Pro|R17|RX17 Neo|R15 Pro|R15|R11s|R11|R9s|R9|R7 Plus|R7|R5|N3|N1|A98|A96|A94|A91|A80|A79|A78|A77|A76|A74|A73|A72|A60|A58|A57s|A57|A54s|A54|A53s|A53|A52|A40|A38|A33|A32|A31|A18|A17|A16s|A16|A15|A12|A9 (2020)|A9|A5 Pro|A5 (2020)|A5|A3|A1k"),
    tablets: list("Oppo ", "Pad 5|Pad SE|Pad 3|Pad 2|Pad Neo|Pad Air") },

  { id: "huawei", name: "Huawei", type: "phone", section: "Telefoon", logo: "/logos/huawei.png", image: "huawei",
    models: list("Huawei ", "Mate XT|Mate 70 Pro|Mate X6|Mate X5|Mate X3|Mate X2|Mate Xs 2|Mate Xs|Mate X|Mate 60 Pro|Mate 50 Pro|Mate 40 Pro|Mate 30 Pro|Mate 30|Mate 20 Pro|Mate 20|Mate 20 Lite|Mate 20 X|Mate 10 Pro|Mate 10|Mate 10 Lite|Mate 9 Pro|Mate 9|Mate 8|Mate S|Mate 7|Mate 2|Pura 80 Ultra|Pura 80 Pro|Pura 80|Pura 70 Ultra|Pura 70 Pro|Pura 70|P60 Pro|P50 Pro|P50 Pocket|P40 Pro Plus|P40 Pro|P40|P40 Lite|P40 Lite E|P30 Pro|P30|P30 Lite|P20 Pro|P20|P20 Lite|P10 Plus|P10|P10 Lite|P9 Plus|P9|P9 Lite|P8 Max|P8|P8 Lite|P7|P6|P Smart 2021|P Smart Pro|P Smart Z|P Smart Plus|P Smart (2020)|P Smart (2019)|P Smart|Nova 13|Nova 12i|Nova 12 SE|Nova 11i|Nova 11|Nova 10 SE|Nova 10|Nova 9 SE|Nova 9|Nova 8i|Nova 5T|Nova 3i|Nova 3|Nova 2|Nova|Y9a|Y7a|Y6p|Y5p|Y9 (2019)|Y7 (2019)|Y6 (2019)|Y5 (2019)|Y9 (2018)|Y7 (2018)|Y6 (2018)|Y5 (2018)|Y7 (2017)|Y6 (2017)|Y3 (2017)|Y6|Y5"),
    tablets: list("Huawei ", "MatePad Pro 13.2|MatePad Pro 11|MatePad Pro 12.6|MatePad Pro 10.8|MatePad 11.5|MatePad 11|MatePad SE|MatePad 10.4|MatePad T10s|MatePad T10|MatePad T8|MediaPad M6|MediaPad M5 Lite|MediaPad M5|MediaPad T5|MediaPad M3 Lite|MediaPad T3 10|MediaPad M3|MediaPad M2|MediaPad T1") },

  { id: "sony", name: "Sony Xperia", type: "phone", section: "Telefoon", logo: "/brands/sony.svg", image: "sony",
    models: list("Sony Xperia ", "1 VII|10 VII|1 VI|10 VI|5 V|1 V|10 V|5 IV|1 IV|10 IV|Pro-I|5 III|1 III|10 III|5 II|1 II|10 II|L4|8|5|1|10 Plus|10|L3|XZ3|XZ2 Premium|XZ2 Compact|XZ2|XA2 Plus|XA2 Ultra|XA2|L2|XZ1 Compact|XZ1|XA1 Plus|XA1 Ultra|XA1|L1|XZ Premium|XZs|XZ|X Compact|X Performance|X|XA Ultra|XA|E5|Z5 Premium|Z5 Compact|Z5|M5|C5 Ultra|Z3 Plus|M4 Aqua|C4|E4g|E4|E3|C3|Z3 Compact|Z3|T3|M2 Aqua|T2 Ultra|Z2|M2|E1|Z1 Compact|Z1|Z Ultra|C|M|SP|L|ZL|Z"),
    tablets: list("Sony Xperia ", "Z4 Tablet|Z3 Tablet Compact|Z2 Tablet|Tablet Z") },

  { id: "motorola", name: "Motorola", type: "phone", section: "Telefoon", logo: "/brands/motorola.svg", image: "motorola",
    models: [
      ...list("Motorola Razr ", "60 Ultra|60|50 Ultra|50|40 Ultra|40|2022|5G|2019"),
      ...list("Motorola Edge ", "70|60 Pro|60 Fusion|60|50 Ultra|50 Pro|50 Neo|50 Fusion|40 Pro|40 Neo|40|30 Ultra|30 Fusion|30 Neo|30 Pro|30|20 Pro|20|20 Lite|Plus"),
      "Motorola Edge",
      ...list("Moto G", "96|86|56|06|85|75|55|35|15|05|84|64|34|24|04|73|54|53|23|14|13|82|72|62|52|42|32|22|200|100|71|51|41|31|60s|60|50|30|20|10"),
      ...list("Moto G", "9 Power|9 Plus|9 Play|8 Power Lite|8 Power|8 Plus|8|7 Power|7 Plus|7 Play|7|6 Plus|6 Play|6|5S Plus|5S|5 Plus|5|4 Plus|4 Play|4"),
      "Moto G (2015)", "Moto G (2014)", "Moto G (2013)",
      ...list("Moto E", "40|32|30|22|20|15|14|13|7 Plus|7|6s|6 Plus|6|5 Plus|5|4 Plus|4|3"),
      "Moto E (2015)", "Moto E (2014)",
      ...list("Moto ", "Z3 Play|Z2 Force|Z2 Play|Z Force|Z Play|Z|X4|X Force|X Style|X Play|X (2014)|X (2013)"),
      ...list("Motorola One ", "Hyper|Fusion Plus|Zoom|Macro|Action|Vision"),
      "Motorola One",
    ],
    tablets: ["Moto Pad 60 Pro", "Moto Tab G70", "Moto Tab G62", "Moto Tab G20"] },

  { id: "nokia", name: "Nokia / HMD", type: "phone", section: "Telefoon", logo: "/brands/nokia.svg", image: "nokia",
    models: [
      ...list("HMD ", "Fusion|Skyline|Crest Max|Crest|Pulse Pro|Pulse Plus|Pulse"),
      ...list("Nokia ", "XR21|G60|G42|G22|C32|X30|G50|G21|G11|C21 Plus|C21|C31|C22|C12|XR20|X20|X10|G20|G10|C30|C20|C10|C01 Plus|8.3 5G|5.4|5.3|3.4|2.4|1.4|1.3|9 PureView|7.2|6.2|4.2|3.2|3.1 Plus|2.3|2.2|8.1|7.1|7 Plus|6.1 Plus|6.1|5.1 Plus|5.1|3.1|2.1|1 Plus|8 Sirocco|8|6|5|3|2|1"),
      ...list("Nokia Lumia ", "950 XL|950|650|550|640 XL|640|540|532|435|430|930|830|735|730|635|630|530|1520|1320|1020|928|925|720|625|620|520"),
    ],
    tablets: ["Nokia T21", "Nokia T20", "Nokia T10", "Nokia N1", "Nokia Lumia 2520"] },

  { id: "lg", name: "LG", type: "phone", section: "Telefoon", logo: "/brands/lg.svg", image: "lg",
    models: list("LG ", "Wing|Velvet|V60 ThinQ|K62|K52|K42|K41S|K61|K51S|K40S|V50 ThinQ|G8X ThinQ|G8S ThinQ|G8 ThinQ|K50|K40|Q60|V40 ThinQ|G7 ThinQ|G7 Fit|Q7|V30|Q6|G6|K10 (2017)|K8 (2017)|K4 (2017)|V20|G5|K10|K8|K4|V10|G4|G4c|Spirit|Leon|G Flex 2|G3|G3 S|L90|L70|L Bello|G2 Mini|G Flex|G2|G Pro 2|Optimus G Pro|Optimus L7 II"),
    tablets: list("LG ", "G Pad 5 10.1|G Pad III 8.0|G Pad II 10.1|G Pad 10.1|G Pad 8.3|G Pad 8.0|G Pad 7.0") },

  { id: "apple-ipad", name: "iPad", type: "tablet", section: "iPad/Tablet", logo: "/logos/apple.png", image: "apple",
    models: [
      ...list("iPad Pro ", "13 (M5)|11 (M5)|13 (M4)|11 (M4)|12.9 (2022)|11 (2022)|12.9 (2021)|11 (2021)|12.9 (2020)|11 (2020)|12.9 (2018)|11 (2018)|10.5 (2017)|12.9 (2017)|9.7 (2016)|12.9 (2015)"),
      ...list("iPad Air ", "13 (M4)|11 (M4)|13 (M3)|11 (M3)|13 (M2)|11 (M2)|5 (2022)|4 (2020)|3 (2019)|2 (2014)|1 (2013)"),
      ...list("iPad Mini ", "7 (2024)|6 (2021)|5 (2019)|4 (2015)|3 (2014)|2 (2013)"),
      ...list("iPad ", "11e generatie (2025)|10e generatie (2022)|9e generatie (2021)|8e generatie (2020)|7e generatie (2019)|6e generatie (2018)|5e generatie (2017)"),
    ] },

  { id: "samsung-tab-s", name: "Samsung Tab S", type: "tablet", section: "iPad/Tablet", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy Tab ", "S11 Ultra|S11|S10 Ultra|S10 Plus|S10 FE Plus|S10 FE|S10 Lite|S9 Ultra|S9 Plus|S9|S9 FE Plus|S9 FE|S8 Ultra|S8 Plus|S8|S7 FE|S7 Plus|S7|S6 Lite|S6|S5e|S4 10.5|S3 9.7|S2 9.7|S2 8.0|S 10.5|S 8.4") },

  { id: "samsung-tab-a", name: "Samsung Tab A", type: "tablet", section: "iPad/Tablet", logo: "/logos/samsung.png", image: "samsung",
    models: list("Galaxy Tab ", "A11 Plus|A11|A9 Plus|A9|A8 10.5 (2021)|A7 Lite|A7 10.4 (2020)|A 8.4 (2020)|A 10.1 (2019)|A 8.0 (2019)|A 10.5 (2018)|A 8.0 (2017)|A 7.0 (2016)|A 10.1 (2016)|A 9.7 (2015)|A 8.0 (2015)") },

  { id: "samsung-tab-overig", name: "Samsung Tab (overig)", type: "tablet", section: "iPad/Tablet", logo: "/logos/samsung.png", image: "samsung",
    models: [
      ...list("Galaxy Tab ", "Active5|Active4 Pro|Active3|Active Pro|Active2|Active|E 8.0|E 9.6|4 10.1|4 8.0|4 7.0|Pro 12.2|Pro 10.1|Pro 8.4|3 Lite 7.0|3 10.1|3 8.0|3 7.0"),
      "Galaxy TabPro S", "Galaxy Note Pro 12.2", "Galaxy Note 10.1 (2014)", "Galaxy Note 8.0",
    ] },
]

// Bekende foto-URL per toestelnaam; voor andere namen leidt seed-catalog.js het adres af uit de naam.
module.exports.images = require("./catalog-images.json")
