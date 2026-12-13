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
    scherm: { nieuw: 110, midden: 75, oud: 55 },
    normaal: { nieuw: 83, midden: 60, oud: 45 },
    batterij: { nieuw: 66, midden: 50, oud: 38 },
    klein: { nieuw: 35, midden: 25, oud: 20 },
    houder: { nieuw: 15, midden: 12, oud: 10 },
  },
  soort: {
    "Scherm vervangen": "scherm",
    // Glas of behuizing vervangen is net zo bewerkelijk als een scherm.
    "Achterkant glas vervangen": "scherm",
    "achterkant / behuizing vervangen": "scherm",
    "Batterij vervangen": "batterij",
    "Cameralens vervangen": "klein",
    Simkaarthouder: "houder",
  },

  // Marge over de inkoopprijs ex. btw: duurdere onderdelen krijgen een hogere opslag.
  marge: [
    { tot: 20, procent: 0.2 },
    { tot: 75, procent: 0.3 },
    { tot: Infinity, procent: 0.35 },
  ],

  // Introductiejaar per toestel; de eerste passende regel telt.
  jaren: [
    [/^iphone 5[sc]/i, 2013], [/^iphone se.*2016/i, 2016], [/^iphone 16e/i, 2025], [/^iphone 17e/i, 2026],
    [/^iphone 6s/i, 2015], [/^iphone 6/i, 2014], [/^iphone 7/i, 2016], [/^iphone (8|x$)/i, 2017],
    [/^iphone x[rs]/i, 2018], [/^iphone 11/i, 2019], [/^iphone se.*2022/i, 2022], [/^iphone se/i, 2020],
    [/^iphone 1[2-9]/i, (naam) => 2008 + Number(naam.match(/\d+/)[0])],
    [/^moto e3$/i, 2016], [/^moto e4/i, 2017], [/^moto e5/i, 2018], [/^moto e6s/i, 2020], [/^moto e6/i, 2019],
    [/^moto e7/i, 2020], [/^moto e[234]0$/i, 2021], [/^moto g9/i, 2020],
  ],
}
