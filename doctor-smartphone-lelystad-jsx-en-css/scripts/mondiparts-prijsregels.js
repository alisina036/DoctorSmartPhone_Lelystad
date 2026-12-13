// Prijsregels voor scripts/mondiparts-prijzen.js. Dit zijn voorstellen: pas de bedragen hier aan
// en draai het script opnieuw. Verkoopprijs = inkoop ex. btw x 1,21 + arbeid + marge, omhoog afgerond op een 9.
module.exports = {
  btw: 0.21,

  // Toestelleeftijd in jaren (huidig jaar min introductiejaar). In 2026: nieuw = 2023 en later,
  // midden = 2020 t/m 2022, oud = 2019 en eerder.
  leeftijd: [
    { naam: "nieuw", tot: 3 },
    { naam: "midden", tot: 6 },
    { naam: "oud", tot: Infinity },
  ],
  // Gebruikt als het introductiejaar niet bekend is (de regel krijgt dan status "controleren").
  onbekendeLeeftijd: "midden",

  // Arbeidsvergoeding in euro's per soort reparatie en leeftijdsklasse.
  // "nieuw" is geijkt op de winkelprijzen van de iPhone 16 Pro Max en 17; "midden" en "oud" zijn daarvan
  // afgeleid (ongeveer 70% en 55%), want daarvoor staan nog geen winkelprijzen in de database.
  arbeid: {
    zwaar: { nieuw: 110, midden: 75, oud: 55 },
    normaal: { nieuw: 83, midden: 60, oud: 45 },
    batterij: { nieuw: 66, midden: 50, oud: 38 },
    klein: { nieuw: 35, midden: 25, oud: 20 },
    houder: { nieuw: 15, midden: 12, oud: 10 },
  },
  soort: {
    // Glas of behuizing vervangen is bewerkelijk.
    "Achterkant glas vervangen": "zwaar",
    "achterkant / behuizing vervangen": "zwaar",
    "Batterij vervangen": "batterij",
    "Cameralens vervangen": "klein",
    Simkaarthouder: "houder",
  },

  // Bij Samsung is het achterglas een gelijmde klep: gewoon arbeidsloon.
  soortSamsung: { "Achterkant glas vervangen": "normaal" },

  // Marge over de inkoopprijs ex. btw: duurdere onderdelen krijgen een hogere opslag.
  marge: [
    { tot: 20, procent: 0.2 },
    { tot: 75, procent: 0.3 },
    { tot: Infinity, procent: 0.35 },
  ],

  // Introductiejaar per toestel; de eerste passende regel telt.
  jaren: [
    // Samsung. Jaartal in de naam gaat voor: "Galaxy A7 (2018)".
    [/galaxy.*\((20\d\d)\)/i, (naam) => Number(naam.match(/\((20\d\d)\)/)[1])],
    [/\bs(2\d)/i, (naam) => 2000 + Number(naam.match(/\bs(2\d)/i)[1])],
    [/galaxy s10/i, 2019], [/galaxy s9/i, 2018], [/galaxy s8/i, 2017], [/galaxy s7/i, 2016], [/galaxy s6/i, 2015], [/galaxy s5/i, 2014], [/galaxy s4/i, 2013],
    [/note 20/i, 2020], [/note 10/i, 2019], [/note 9/i, 2018], [/note 8$/i, 2017], [/note fe/i, 2017], [/note 7/i, 2016], [/note 5/i, 2015], [/note (4|edge)/i, 2014], [/note 3/i, 2013],
    [/z (flip|fold)([3-9])/i, (naam) => 2018 + Number(naam.match(/(\d)/)[1])], [/z (flip|fold)2|z flip( 5g)?$/i, 2020], [/galaxy z? ?fold$/i, 2019],
    [/galaxy a0[23]/i, 2021], [/galaxy a04/i, 2022], [/galaxy a05/i, 2023], [/galaxy a06/i, 2024], [/galaxy a07/i, 2025], [/galaxy a01/i, 2020],
    [/galaxy a(21s)/i, 2020], [/galaxy a52s/i, 2021], [/galaxy a\d0(s|e)?\b/i, 2019],
    [/galaxy a\d[1-7]\b/i, (naam) => 2019 + Number(naam.match(/a\d(\d)/i)[1])],
    [/galaxy m\d0(s)?\b/i, 2019], [/galaxy m31s/i, 2020],
    [/galaxy m\d[1-6]\b/i, (naam) => 2019 + Number(naam.match(/m\d(\d)/i)[1])],
    [/galaxy j(4|6|8)/i, 2018], [/galaxy j.*(prime|core)/i, 2016],
    [/xcover 7/i, 2024], [/xcover 6/i, 2022], [/xcover 5/i, 2021], [/xcover pro/i, 2020], [/xcover (3|4)/i, 2017],
    [/tab s11/i, 2025], [/tab s10/i, 2024], [/tab s9/i, 2023], [/tab s8/i, 2022], [/tab (s7|s6 lite)/i, 2020], [/tab (s6|s5e)/i, 2019], [/tab s/i, 2016],
    [/tab a11/i, 2025], [/tab a9/i, 2023], [/tab a7 lite/i, 2021], [/tab active5/i, 2023], [/tab active4/i, 2022], [/tab active3/i, 2020],
    [/tab (e|3|4|pro|active)|note (pro|10\.1)/i, 2015],
    [/^iphone 5[sc]/i, 2013], [/^iphone se.*2016/i, 2016], [/^iphone 16e/i, 2025], [/^iphone 17e/i, 2026],
    [/^iphone 6s/i, 2015], [/^iphone 6/i, 2014], [/^iphone 7/i, 2016], [/^iphone (8|x$)/i, 2017],
    [/^iphone x[rs]/i, 2018], [/^iphone 11/i, 2019], [/^iphone se.*2022/i, 2022], [/^iphone se/i, 2020],
    [/^iphone 1[2-9]/i, (naam) => 2008 + Number(naam.match(/\d+/)[0])],
    [/^moto e3$/i, 2016], [/^moto e4/i, 2017], [/^moto e5/i, 2018], [/^moto e6s/i, 2020], [/^moto e6/i, 2019],
    [/^moto e7/i, 2020], [/^moto e[234]0$/i, 2021], [/^moto g9/i, 2020],
  ],
}
