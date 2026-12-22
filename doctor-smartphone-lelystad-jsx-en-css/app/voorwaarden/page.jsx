import Link from "next/link"
import { siteConfig, fullAddress, hasAddress, isFilled, mailHref, telHref } from "@/config/siteConfig"

export const metadata = {
  title: "Voorwaarden en garantie",
  description: `Onze voorwaarden en garantie bij ${siteConfig.name}: gratis diagnose, prijs vooraf, garantie op reparaties en hoe we met uw gegevens omgaan.`,
}

// De garantietermijnen komen uit de configuratie van de winkel, zodat deze pagina altijd klopt met de rest van de site.
const months = (n) => (n === 12 ? "1 jaar" : n % 12 === 0 ? `${n / 12} jaar` : `${n} maanden`)
const warrantyText = siteConfig.warranty
  ? `Op reparaties geven wij ${months(siteConfig.warranty.nonOriginalMonths)} garantie op niet-originele onderdelen en ${months(siteConfig.warranty.originalMonths)} garantie op originele onderdelen. De geldende termijn staat bij elke reparatie op uw offerte en bon.`
  : `Op reparaties geven wij ${months(siteConfig.warrantyMonths)} garantie, op de vervangen onderdelen en het uitgevoerde werk.`

const sections = [
  {
    title: "Wie zijn wij",
    body: () => (
      <>
        <p>
          {siteConfig.name}
          {hasAddress ? `, ${fullAddress}` : ""}.
          {isFilled(siteConfig.kvk) ? ` KvK ${siteConfig.kvk}.` : ""}
          {isFilled(siteConfig.btw) ? ` BTW ${siteConfig.btw}.` : ""}
        </p>
        <p>
          {isFilled(siteConfig.phone?.display) && (
            <>
              Telefoon <a href={telHref} className="text-primary hover:underline">{siteConfig.phone.display}</a>
              {isFilled(siteConfig.email) ? ", " : "."}
            </>
          )}
          {isFilled(siteConfig.email) && (
            <>
              e-mail <a href={mailHref} className="text-primary hover:underline">{siteConfig.email}</a>.
            </>
          )}
        </p>
      </>
    ),
  },
  {
    title: "Gratis diagnose en prijs",
    list: [
      "De diagnose is gratis en vrijblijvend.",
      "U hoort de prijs voordat we beginnen. We starten pas na uw akkoord. Alle prijzen zijn inclusief BTW.",
      "Blijkt tijdens de reparatie een extra defect, dan nemen we eerst contact met u op en doen we niets zonder uw akkoord.",
      "Een offerte is 14 dagen geldig.",
    ],
  },
  {
    title: "Garantie",
    list: [
      warrantyText,
      "De garantie gaat in op de dag dat u het toestel ophaalt. Neem het reparatienummer of uw factuur mee.",
      "Bij een gedekt defect herstellen of vervangen wij kosteloos. Is dat niet mogelijk, dan betalen wij het reparatiebedrag voor dat onderdeel terug.",
    ],
  },
  {
    title: "Wat valt niet onder de garantie",
    list: [
      "Nieuwe schade door vallen, stoten, druk of vocht na de reparatie.",
      "Diensten zoals waterschadebehandeling en softwarewerk: hierop geldt geen garantietermijn.",
      "Defecten die niets te maken hebben met de uitgevoerde reparatie.",
      "Toestellen waaraan na onze reparatie door anderen is gewerkt.",
      "Normale slijtage, zoals het afnemen van de batterijcapaciteit door gebruik.",
    ],
  },
  {
    title: "Uw gegevens op het toestel",
    list: [
      "Maak vooraf zelf een back-up. Bij sommige reparaties (bijvoorbeeld softwareherstel) kunnen gegevens verloren gaan. Wij zijn daar niet voor aansprakelijk.",
      "Een pincode vragen we alleen om het toestel te testen. We bewaren hem alleen in ons beheersysteem, sturen hem nooit per e-mail en wissen hem zodra u het toestel ophaalt.",
    ],
  },
  {
    title: "Reparatie niet mogelijk",
    list: [
      "Is een reparatie niet mogelijk, dan betaalt u niets voor de diagnose.",
      "Mislukt een reparatie door de aard van de schade (zoals bij waterschade), dan rekenen we alleen de onderdelen die al zijn vervangen en vooraf zijn afgesproken.",
    ],
  },
  {
    title: "Retourneren, ruilen en winkeltegoed",
    body: () => (
      <>
        <p>Heeft u een product bij ons gekocht en wilt u het toch niet houden? Wij nemen geen retouren aan met geld terug. U kunt wel kiezen uit:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Ruilen:</strong> voor een ander artikel van dezelfde waarde of hoger. Bij een duurder artikel betaalt u het verschil bij.</li>
          <li><strong>Winkeltegoed:</strong> ter waarde van het aankoopbedrag. Dit tegoed kunt u alleen bij onze eigen winkel besteden.</li>
        </ul>
        <p>Uw wettelijke rechten, bijvoorbeeld bij een defect product of een aankoop op afstand, blijven gewoon gelden.</p>
      </>
    ),
  },
  {
    title: "Niet-opgehaalde reparaties en apparatuur",
    list: [
      "We e-mailen of bellen u zodra uw toestel klaarligt. Betaling gebeurt bij het ophalen.",
      "Haal uw telefoon, tablet of ander apparaat na de reparatie of diagnose uiterlijk binnen 3 maanden na ons bericht op.",
      "Is het apparaat na 3 maanden niet opgehaald, dan mogen wij het innemen en verkopen of verwerken, om de gemaakte reparatie-, onderdelen- en opslagkosten te dekken.",
      "Voordat we dat doen, sturen we u een schriftelijke herinnering.",
    ],
  },
  {
    title: "Aansprakelijkheid",
    body: () => (
      <p>
        Onze aansprakelijkheid is beperkt tot het bedrag van de reparatie. Wij zijn niet aansprakelijk voor gevolgschade, tenzij er sprake is van opzet of grove schuld.
        Wettelijke rechten van consumenten blijven onverkort gelden.
      </p>
    ),
  },
  {
    title: "Privacy",
    body: () => (
      <p>
        We gebruiken uw naam, e-mailadres, telefoonnummer en toestelgegevens alleen om uw reparatie uit te voeren en contact met u te houden. We delen ze niet met derden.
        Administratieve gegevens bewaren we 7 jaar, de fiscale bewaarplicht. U kunt via e-mail vragen om inzage of verwijdering.
      </p>
    ),
  },
  {
    title: "Vragen of klachten",
    body: () => (
      <p>
        Neem eerst contact met ons op, dan zoeken we samen een oplossing. Op onze diensten is Nederlands recht van toepassing.
      </p>
    ),
  },
]

export default function VoorwaardenPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Voorwaarden en garantie</h1>
      <p className="mt-3 text-muted-foreground">
        Zo werken we bij {siteConfig.name}: duidelijk over prijs, garantie en uw gegevens.
      </p>

      <div className="mt-10 space-y-8">
        {sections.map((s, i) => (
          <section key={s.title} aria-labelledby={`vw-${i}`}>
            <h2 id={`vw-${i}`} className="text-xl font-bold text-foreground">
              <span className="text-primary">{i + 1}.</span> {s.title}
            </h2>
            <div className="mt-2 space-y-2 leading-relaxed text-foreground/90">
              {s.body && s.body()}
              {s.list && (
                <ul className="list-disc space-y-1.5 pl-5">
                  {s.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-12 text-sm text-muted-foreground">
        Heeft u een vraag over deze voorwaarden? <Link href="/contact" className="text-primary hover:underline">Neem contact op</Link>.
      </p>
    </div>
  )
}
